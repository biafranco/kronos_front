import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AuthConfig } from './config';
import { equal } from './crypto';

export const callbackPath = '/auth/callback';
export const protocolPath = '/protocol/openid-connect';
const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export class RejectedGrant extends Error {
  constructor(readonly reason = 'grant') { super('OIDC grant rejected.'); }
}

export interface Tokens {
  access: string;
  refresh: string;
  subject: string;
  expires: number;
}

export async function exchange(config: AuthConfig, fields: Record<string, string>, expected: { nonce: string } | { subject: string }): Promise<Tokens> {
  const response = await fetch(config.issuer + protocolPath + '/token', {
    method: 'POST',
    body: new URLSearchParams({ ...fields, client_id: config.clientId, client_secret: config.secret }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if ([400, 401].includes(response.status)) throw new RejectedGrant();
  if (!response.ok) throw new Error('OIDC temporarily unavailable.');
  const data = await response.json();
  if (typeof data.access_token !== 'string' || typeof data.refresh_token !== 'string') throw new RejectedGrant();
  let keys = jwks.get(config.issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(config.issuer + protocolPath + '/certs'), { timeoutDuration: 3500 });
    jwks.set(config.issuer, keys);
  }
  const options = { issuer: config.issuer, algorithms: ['RS256'], requiredClaims: ['exp', 'iat', 'sub'] };
  try {
    const { payload: access } = await jwtVerify(data.access_token, keys, { ...options, audience: config.audience });
    if (!access.sub || access.typ !== 'Bearer' || access.azp !== config.clientId || !access.exp) throw new RejectedGrant('access-claims');
    if ('nonce' in expected) {
      const { payload: identity } = await jwtVerify(data.id_token, keys, { ...options, audience: config.clientId });
      if (typeof identity.nonce !== 'string' || !equal(identity.nonce, expected.nonce) ||
          identity.sub !== access.sub ||
          (identity.azp !== undefined && identity.azp !== config.clientId) ||
          (Array.isArray(identity.aud) && identity.aud.length > 1 && identity.azp !== config.clientId)) {
        throw new RejectedGrant('identity-claims');
      }
    } else if (expected.subject !== access.sub) {
      throw new RejectedGrant('refresh-subject');
    }
    return { access: data.access_token, refresh: data.refresh_token, subject: access.sub, expires: access.exp };
  } catch (error) {
    if (error instanceof RejectedGrant) throw error;
    // Cryptographic rejection must never disclose the JWT or JOSE error details.
    throw new RejectedGrant('jwt-verification');
  }
}

export async function logoutAtProvider(config: AuthConfig, refresh: string) {
  const response = await fetch(config.issuer + protocolPath + '/logout', {
    method: 'POST',
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.secret, refresh_token: refresh }),
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(3500),
  });
  return response.ok;
}
