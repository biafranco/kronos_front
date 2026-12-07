import type { ApiTransport } from './client';

const postRead = /^(\/users\/me|\/focus\/active|\/gamification\/overview)$/i;

export const apiTransport: ApiTransport = async (path, options) => {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Invalid API path.');
  const method = options.method ?? (postRead.test(path) ? 'POST' : 'GET');
  const headers = new Headers(options.headers);
  headers.delete('Authorization');
  if (method !== 'GET') headers.set('X-Kronos-Request', '1');
  const response = await fetch(`/bff${path}`, { ...options, method, headers, credentials: 'same-origin', cache: 'no-store' });
  if (response.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('kronos-session-ended'));
  return response;
};
