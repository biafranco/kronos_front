import type { NextRequest } from 'next/server';
import { authConfig } from '@/lib/server/auth/config';
import { digest, equal, open, randomId, seal } from '@/lib/server/auth/crypto';
import { cookieName, csrf, json, redirect, sessionId, setCookie } from '@/lib/server/auth/http';
import { callbackPath, exchange, logoutAtProvider, protocolPath, RejectedGrant } from '@/lib/server/auth/oidc';
import { createSession, limitAuth, removeSession } from '@/lib/server/auth/store';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ action: string }> };
interface Attempt { state: string; nonce: string; verifier: string; expires: number }

export async function POST(request: NextRequest, context: Context) {
  const { action } = await context.params;
  try {
    const config = authConfig();
    if (!csrf(request, config)) return json({ message: 'Origem não permitida.' }, 403);
    if (action === 'logout') {
      const id = sessionId(request, config);
      const tokens = id ? await removeSession(config, id) : null;
      const providerEnded = tokens
        ? await logoutAtProvider(config, tokens.refresh).catch(() => false)
        : false;
      const logout = new URL(config.issuer + protocolPath + '/logout');
      logout.searchParams.set('client_id', config.clientId);
      logout.searchParams.set('post_logout_redirect_uri', config.origin + '/');
      const response = json({ location: providerEnded ? '/' : logout.href });
      setCookie(response, config, 'session', '', 0);
      setCookie(response, config, 'login', '', 0);
      return response;
    }
    if (!['login', 'register', 'recovery'].includes(action)) return json({ message: 'Rota indisponível.' }, 404);
    if (!(await limitAuth(config))) return json({ message: 'Tente novamente em alguns instantes.' }, 429, { 'Retry-After': '60' });
    const attempt = { state: randomId(), nonce: randomId(), verifier: randomId(), expires: Date.now() + 600000 };
    const endpoint = action === 'register'
      ? '/protocol/openid-connect/registrations'
      : protocolPath + '/auth';
    const authorize = new URL(config.issuer + endpoint);
    authorize.search = new URLSearchParams({
      client_id: config.clientId, response_type: 'code', scope: 'openid profile email',
      redirect_uri: config.origin + callbackPath,
      state: attempt.state, nonce: attempt.nonce,
      code_challenge_method: 'S256', code_challenge: digest(attempt.verifier),
      ...(action === 'login' ? { prompt: 'login' } : {}),
    }).toString();
    const response = json({ location: authorize.href });
    setCookie(response, config, 'login', seal(attempt, config.key, 'oidc-login'), 600);
    return response;
  } catch {
    return json({ message: 'Autenticação temporariamente indisponível.' }, 503);
  }
}

export async function GET(request: NextRequest, context: Context) {
  if ((await context.params).action !== 'callback') return json({ message: 'Método não permitido.' }, 405, { Allow: 'POST' });
  try {
    const config = authConfig();
    const fail = (reason: string) => {
      console.warn(`[Kronos OIDC] callback rejected: ${reason}`);
      const response = redirect(config.origin + '/?auth=failed');
      setCookie(response, config, 'login', '', 0);
      return response;
    };
    let stage = 'state';
    try {
      const encoded = request.cookies.get(cookieName(config, 'login'))?.value;
      if (!encoded) return fail('missing-attempt');
      const attempt = open<Attempt>(encoded, config.key, 'oidc-login');
      const params = request.nextUrl.searchParams;
      const state = params.get('state');
      const code = params.get('code');
      if (!state || !code || code.length > 4096 || params.has('error') ||
          params.getAll('state').length !== 1 || params.getAll('code').length !== 1 ||
          attempt.expires <= Date.now() || !equal(state, attempt.state) ||
          (params.has('iss') && params.get('iss') !== config.issuer)) return fail('invalid-state');
      stage = 'exchange';
      const tokens = await exchange(config, {
        grant_type: 'authorization_code', code,
        code_verifier: attempt.verifier,
        redirect_uri: config.origin + callbackPath,
      }, { nonce: attempt.nonce });
      stage = 'session-store';
      const id = await createSession(config, tokens, sessionId(request, config));
      const response = redirect(config.origin + '/');
      setCookie(response, config, 'login', '', 0);
      setCookie(response, config, 'session', id, config.absolute);
      return response;
    } catch (error) {
      return fail(error instanceof RejectedGrant ? error.reason : stage);
    }
  } catch {
    return json({ message: 'Autenticação temporariamente indisponível.' }, 503);
  }
}

function methodNotAllowed() {
  return json({ message: 'Método não permitido.' }, 405);
}
export { methodNotAllowed as HEAD, methodNotAllowed as OPTIONS };
