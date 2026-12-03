import { getKeycloak } from '../auth/keycloak';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const keycloak = getKeycloak();

  if (!keycloak.authenticated) {
    throw new Error('User not authenticated');
  }

  await keycloak.updateToken(30);

  const headers = new Headers(options.headers);

  headers.set('Authorization', `Bearer ${keycloak.token}`);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.message || `HTTP error: ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}