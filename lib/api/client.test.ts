import { expect, it, vi } from 'vitest';
import { createApiClient, type ApiTransport } from './client';

it('keeps resource paths and payloads usable with a transport independent of web sessions', async () => {
  const transport = vi.fn<ApiTransport>(async () => Response.json({ id: 'fixture' }, { status: 201 }));
  const request = createApiClient(transport);
  const body = JSON.stringify({ title: 'Fixture' });

  await expect(request('/tasks', { method: 'POST', body })).resolves.toEqual({ id: 'fixture' });
  const [path, options] = transport.mock.calls[0];
  expect(path).toBe('/tasks');
  expect(options).toMatchObject({ method: 'POST', body });
  expect(new Headers(options.headers).get('content-type')).toBe('application/json');
  expect(options.credentials).toBeUndefined();
});
