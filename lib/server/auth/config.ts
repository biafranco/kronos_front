function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error('OIDC server configuration is incomplete.');
  return value;
}

function endpoint(name: string, local: boolean) {
  const url = new URL(required(name));
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(local && url.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) {
    throw new Error('Invalid OIDC server endpoint configuration.');
  }
  return url;
}

export function authConfig() {
  const local = process.env.KRONOS_AUTH_LOCAL_HTTP === '1' && process.env.VERCEL !== '1';
  const web = endpoint('KRONOS_WEB_ORIGIN', local);
  const issuer = endpoint('KRONOS_OIDC_ISSUER', local);
  const api = endpoint('KRONOS_API_URL', local);
  if (web.pathname !== '/' || api.pathname.replace(/\/$/, '') !== '/api') {
    throw new Error('Invalid origin or API base path.');
  }
  const database = new URL(required('KRONOS_SESSION_DATABASE_URL'));
  if (!['postgresql:', 'postgres:'].includes(database.protocol) ||
      (web.protocol === 'https:' && database.searchParams.get('sslmode') !== 'verify-full')) {
    throw new Error('Invalid session database configuration.');
  }
  const key = Buffer.from(required('KRONOS_SESSION_KEY'), 'base64');
  if (key.length !== 32) throw new Error('Invalid session key.');
  const seconds = (name: string, fallback: number, maximum: number) => {
    const value = Number(process.env[name] ?? fallback);
    if (!Number.isInteger(value) || value < 1 || value > maximum) throw new Error('Invalid session duration.');
    return value;
  };
  const absolute = seconds('KRONOS_SESSION_ABSOLUTE_SECONDS', 86400, 604800);
  return {
    origin: web.origin,
    issuer: issuer.href.replace(/\/$/, ''),
    api: api.href.replace(/\/$/, ''),
    clientId: required('KRONOS_OIDC_CLIENT_ID'),
    secret: required('KRONOS_OIDC_CLIENT_SECRET'),
    audience: required('KRONOS_OIDC_API_AUDIENCE'),
    database: database.href,
    key,
    secure: web.protocol === 'https:',
    idle: Math.min(absolute, seconds('KRONOS_SESSION_IDLE_SECONDS', 1800, 7200)),
    absolute,
  };
}
export type AuthConfig = ReturnType<typeof authConfig>;
