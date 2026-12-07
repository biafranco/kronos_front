import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/bff/[...path]/route';
import { POST as authAction } from '@/app/auth/[action]/route';

const session = vi.hoisted(() => vi.fn());
vi.mock('./store', () => ({
  sessionTokens: session,
  limitAuth: async () => true,
  removeSession: async () => null,
}));
vi.mock('./config', () => ({
  authConfig: () => ({
    issuer: 'https://identity.example.test/realms/kronos',
    origin: 'https://kronos.example.test', api: 'https://api.example.test/api',
    clientId: 'web-client', secure: true, key: Buffer.alloc(32),
  }),
}));

const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });
const web = 'https://kronos.example.test';
const cookie = `__Host-kronos-session=${'a'.repeat(43)}`;
afterEach(() => { session.mockReset(); vi.unstubAllGlobals(); });

describe('Web boundary', () => {
  it('blocks missing sessions, unapproved routes and path traversal', async () => {
    expect((await GET(new NextRequest(web + '/bff/tasks'), ctx(['tasks']))).status).toBe(401);
    expect((await GET(new NextRequest(web), ctx(['whatsapp', 'webhook']))).status).toBe(404);
    expect((await GET(new NextRequest(web), ctx(['..', 'https://elsewhere.example.test']))).status).toBe(404);
    expect((await GET(new NextRequest(web), ctx(['users', 'me']))).status).toBe(405);
    expect(session).not.toHaveBeenCalled();
  });

  it('requires the custom header and configured Origin before mutations', async () => {
    const invalid = [
      new Headers({ origin: web }),
      new Headers({ origin: 'https://foreign.example.test', 'X-Kronos-Request': '1' }),
    ];
    for (const headers of invalid) {
      const request = new NextRequest(web + '/bff/tasks', { method: 'POST', headers });
      expect((await POST(request, ctx(['tasks']))).status).toBe(403);
    }
    expect(session).not.toHaveBeenCalled();
  });

  it('sends only the dedicated server bearer and does not relay headers or cache responses', async () => {
    session.mockResolvedValueOnce({ access: 'server-only-a' }).mockResolvedValueOnce({ access: 'server-only-b' });
    const upstream = vi.fn(async (_url: string, options: RequestInit) => Response.json(
      { owner: new Headers(options.headers).get('authorization') === 'Bearer server-only-a' ? 'a' : 'b' },
      { headers: { 'Set-Cookie': 'leak=1', 'Cache-Control': 'public, max-age=3600', 'X-Private': 'internal' } },
    ));
    vi.stubGlobal('fetch', upstream);
    const get = () => GET(new NextRequest(web + '/bff/tasks', {
      headers: { cookie, Authorization: 'Bearer forged', 'X-Forwarded-Host': 'foreign.example.test' },
    }), ctx(['tasks']));
    const first = await get();
    const second = await get();
    expect(await first.json()).toEqual({ owner: 'a' });
    expect(await second.json()).toEqual({ owner: 'b' });
    expect(first.headers.get('set-cookie')).toBeNull();
    expect(first.headers.get('x-private')).toBeNull();
    expect(first.headers.get('cache-control')).toContain('no-store');
    expect(upstream.mock.calls[0][0]).toBe('https://api.example.test/api/tasks');
    expect(upstream.mock.calls[0][1]).toMatchObject({ redirect: 'error', cache: 'no-store' });
    expect(Object.fromEntries(new Headers(upstream.mock.calls[0][1].headers))).toEqual({
      authorization: 'Bearer server-only-a', accept: 'application/json',
    });
  });

  it('accepts an empty browser POST stream for the session bootstrap', async () => {
    session.mockResolvedValueOnce({ access: 'server-only' });
    const upstream = vi.fn(async () => Response.json({ id: 'synthetic-user' }));
    vi.stubGlobal('fetch', upstream);
    const response = await POST(new NextRequest(web + '/bff/users/me', {
      method: 'POST', headers: { cookie, origin: web, 'X-Kronos-Request': '1' }, body: '',
    }), ctx(['users', 'me']));
    expect(response.status).toBe(200);
    expect(upstream).toHaveBeenCalledWith('https://api.example.test/api/users/me', expect.objectContaining({ method: 'GET', body: undefined }));
  });

  it('returns a generic error without logging session contents during an outage', async () => {
    session.mockRejectedValueOnce(new Error('sensitive synthetic material'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const response = await GET(new NextRequest(web + '/bff/tasks', { headers: { cookie } }), ctx(['tasks']));
      expect(response.status).toBe(503);
      expect(await response.text()).not.toContain('sensitive synthetic material');
      expect(log).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
      warn.mockRestore();
    }
  });

  it('uses only configured redirect targets and creates an HttpOnly flow cookie', async () => {
    const response = await authAction(new NextRequest(web + '/auth/login?return=https://foreign.example.test', {
      method: 'POST', headers: { origin: web, 'X-Kronos-Request': '1' },
    }), { params: Promise.resolve({ action: 'login' }) });
    const authorize = new URL((await response.json()).location);
    expect(authorize.origin).toBe('https://identity.example.test');
    expect(authorize.searchParams.get('redirect_uri')).toBe(web + '/auth/callback');
    expect(authorize.searchParams.get('code_challenge_method')).toBe('S256');
    const value = response.headers.get('set-cookie');
    expect(value).toMatch(/^__Host-kronos-login=/);
    expect(value).toMatch(/HttpOnly/i);
    expect(value).toMatch(/Secure/i);
    expect(value).toMatch(/SameSite=lax/i);
    expect(value).not.toMatch(/Domain=/i);
  });
});
