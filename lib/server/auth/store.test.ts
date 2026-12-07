import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthConfig } from './config';
import { digest, seal } from './crypto';
import { sessionTokens } from './store';
import { exchange, RejectedGrant } from './oidc';

const db = vi.hoisted(() => ({ query: vi.fn(), release: vi.fn() }));
vi.mock('pg', () => ({
  Pool: class { on() {} connect() { return Promise.resolve(db); } },
}));
vi.mock('./oidc', () => ({
  RejectedGrant: class extends Error {},
  exchange: vi.fn(),
}));

const config: AuthConfig = {
  database: '', api: 'https://api.example.test/api', issuer: 'https://identity.example.test',
  origin: 'https://web.example.test', clientId: 'web-client', secret: 'synthetic',
  audience: 'kronos-api', secure: true, key: Buffer.alloc(32), idle: 1800, absolute: 86400,
};
const id = 'synthetic-session';
const expiredAccess = {
  access: 'synthetic-access-token', refresh: 'synthetic-refresh-token', subject: 'synthetic-user', expires: 1,
};
function persistedSession(active = true) {
  db.query.mockImplementation(async (sql: string) => ({
    rowCount: 1,
    rows: sql.includes('SELECT payload') ? [{ active, payload: seal(expiredAccess, config.key, digest(id)) }] : [],
  }));
}
afterEach(() => { vi.resetAllMocks(); });

describe('Session renewal failure handling', () => {
  it('deletes an expired session without asking the provider to renew', async () => {
    persistedSession(false);
    expect(await sessionTokens(config, id)).toBeNull();
    expect(exchange).not.toHaveBeenCalled();
    expect(db.query).toHaveBeenCalledWith('DELETE FROM "WebSession" WHERE id = $1', [digest(id)]);
    expect(db.query).toHaveBeenCalledWith('COMMIT');
  });

  it('invalidates the session when the refresh grant is rejected', async () => {
    persistedSession();
    vi.mocked(exchange).mockRejectedValueOnce(new RejectedGrant());
    expect(await sessionTokens(config, id)).toBeNull();
    expect(db.query).toHaveBeenCalledWith('DELETE FROM "WebSession" WHERE id = $1', [digest(id)]);
    expect(db.query).toHaveBeenCalledWith('COMMIT');
  });

  it('rolls back the session transaction on temporary identity failure', async () => {
    persistedSession();
    vi.mocked(exchange).mockRejectedValueOnce(new Error('temporarily offline'));
    await expect(sessionTokens(config, id)).rejects.toThrow('temporarily offline');
    expect(db.query).toHaveBeenCalledWith('ROLLBACK');
    expect(db.query.mock.calls.every(([sql]) => !sql.includes('DELETE FROM'))).toBe(true);
    expect(db.release).toHaveBeenCalled();
  });
});
