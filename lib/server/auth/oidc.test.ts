import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exchange, RejectedGrant } from './oidc';
import type { AuthConfig } from './config';

afterEach(() => vi.unstubAllGlobals());

describe('OIDC token verification', () => {
  const keys = generateKeyPair('RS256', { extractable: true });

  async function verify(test: string, change?: 'nonce' | 'issuer' | 'audience' | 'signature' | 'expiry' | 'subject' | 'grant') {
    const issuer = `https://${test}.example.test/realms/kronos`;
    const config: AuthConfig = {
      issuer, origin: 'https://kronos.example.test', api: 'https://api.example.test/api',
      clientId: 'kronos-web-bff', secret: 'synthetic', audience: 'kronos-api',
      key: Buffer.alloc(32), database: '', secure: true, idle: 1800, absolute: 86400,
    };
    const { publicKey, privateKey } = await keys;
    const signingKey = change === 'signature' ? (await generateKeyPair('RS256')).privateKey : privateKey;
    const sign = (payload: JWTPayload, audience: string, subject: string) => new SignJWT(payload)
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuer(change === 'issuer' ? 'https://wrong.example.test' : issuer)
      .setAudience(change === 'audience' ? 'unexpected' : audience)
      .setSubject(subject)
      .setIssuedAt()
      .setExpirationTime(change === 'expiry' ? '1 second ago' : '5m')
      .sign(signingKey);
    const [access, identity] = await Promise.all([
      sign({ azp: config.clientId, typ: 'Bearer' }, config.audience, 'subject-1'),
      sign({ nonce: change === 'nonce' ? 'unexpected' : 'nonce' }, config.clientId, change === 'subject' ? 'subject-2' : 'subject-1'),
    ]);
    const jwk = { ...await exportJWK(publicKey), kid: 'test-key', alg: 'RS256' };
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      if (String(input).endsWith('/certs')) return Response.json({ keys: [jwk] });
      if (change === 'grant') return new Response('upstream body never propagated', { status: 400 });
      return Response.json({ access_token: access, id_token: identity, refresh_token: 'synthetic-refresh' });
    }));
    return exchange(config, { grant_type: 'authorization_code', code: 'synthetic' }, { nonce: 'nonce' });
  }

  it('accepts matching signed access and identity tokens', async () => {
    await expect(verify('valid')).resolves.toMatchObject({ subject: 'subject-1' });
  });

  it.each(['nonce', 'issuer', 'audience', 'signature', 'expiry', 'subject', 'grant'] as const)(
    'rejects invalid %s without exposing token material',
    async change => { await expect(verify(change, change)).rejects.toBeInstanceOf(RejectedGrant); },
  );
});
