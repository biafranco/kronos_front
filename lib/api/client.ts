import { apiTransport } from './transport';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export type ApiTransport = (path: string, options: RequestInit) => Promise<Response>;

// The UI depends on this HTTP contract. A future native composition can
// provide its own transport while keeping the resource clients and types.
export function createApiClient(transport: ApiTransport) {
  return async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await transport(path, { ...options, headers });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new ApiError(response.status, error?.message || `HTTP error: ${response.status}`);
    }
    return response.status === 204 ? undefined as T : response.json() as Promise<T>;
  };
}

export const apiFetch = createApiClient(apiTransport);
