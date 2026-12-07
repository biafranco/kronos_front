import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authConfig } from './config';

describe('web session lifetime', () => {
  beforeEach(() => {
    vi.stubEnv('KRONOS_WEB_ORIGIN', 'https://app.example.test');
    vi.stubEnv('KRONOS_OIDC_ISSUER', 'https://id.example.test/realms/kronos');
    vi.stubEnv('KRONOS_API_URL', 'https://api.example.test/api');
    vi.stubEnv('KRONOS_SESSION_DATABASE_URL', 'postgresql://db.example.test/test?sslmode=verify-full');
    vi.stubEnv('KRONOS_SESSION_KEY', Buffer.alloc(32).toString('base64'));
    vi.stubEnv('KRONOS_OIDC_CLIENT_ID', 'test');
    vi.stubEnv('KRONOS_OIDC_CLIENT_SECRET', 'test');
    vi.stubEnv('KRONOS_OIDC_API_AUDIENCE', 'kronos-api');
    vi.stubEnv('KRONOS_SESSION_IDLE_SECONDS', undefined);
    vi.stubEnv('KRONOS_SESSION_ABSOLUTE_SECONDS', undefined);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('defaults to 30 minutes idle and 24 hours absolute', () => {
    expect(authConfig()).toMatchObject({ idle: 1800, absolute: 86400 });
  });

  it('accepts two hours idle and seven days absolute', () => {
    vi.stubEnv('KRONOS_SESSION_IDLE_SECONDS', '7200');
    vi.stubEnv('KRONOS_SESSION_ABSOLUTE_SECONDS', '604800');
    expect(authConfig()).toMatchObject({ idle: 7200, absolute: 604800 });
  });

  it('bounds idle by the absolute deadline and rejects out-of-range values', () => {
    vi.stubEnv('KRONOS_SESSION_IDLE_SECONDS', '7200');
    vi.stubEnv('KRONOS_SESSION_ABSOLUTE_SECONDS', '45');
    expect(authConfig()).toMatchObject({ idle: 45, absolute: 45 });
    vi.stubEnv('KRONOS_SESSION_IDLE_SECONDS', '7201');
    expect(() => authConfig()).toThrow('Invalid session duration');
    vi.stubEnv('KRONOS_SESSION_IDLE_SECONDS', '7200');
    vi.stubEnv('KRONOS_SESSION_ABSOLUTE_SECONDS', '604801');
    expect(() => authConfig()).toThrow('Invalid session duration');
  });
});
