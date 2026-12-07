import type { NextRequest } from 'next/server';
import { authConfig } from '@/lib/server/auth/config';
import { csrf, json, privateHeaders, sessionId, setCookie } from '@/lib/server/auth/http';
import { allowedMethods, upstreamMethod } from '@/lib/server/auth/routes';
import { sessionTokens } from '@/lib/server/auth/store';

export const dynamic = 'force-dynamic';

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await context.params;
  if (parts.some((part) => !part || /[^A-Za-z0-9_-]/.test(part))) return json({ message: 'Rota indisponível.' }, 404);
  const path = parts.join('/');
  const allowed = allowedMethods(path);
  if (!allowed) return json({ message: 'Rota indisponível.' }, 404);
  if (!allowed.includes(request.method)) return json({ message: 'Método não permitido.' }, 405, { Allow: allowed.join(', ') });
  if (request.nextUrl.search.length > 2048) return json({ message: 'Consulta muito extensa.' }, 414);
  try {
    const config = authConfig();
    if (request.method !== 'GET' && !csrf(request, config)) return json({ message: 'Origem não permitida.' }, 403);
    const id = sessionId(request, config);
    const unauthorized = () => {
      const response = json({ message: 'Sessão encerrada.' }, 401);
      setCookie(response, config, 'session', '', 0);
      return response;
    };
    if (!id) return unauthorized();
    const method = upstreamMethod(path, request.method);
    const headers = new Headers({ Accept: 'application/json' });
    let body: string | undefined;
    if (request.body) {
      const reader = request.body.getReader();
      const decoder = new TextDecoder();
      const chunks: string[] = [];
      let size = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value.byteLength && (method === 'GET' ||
            !/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? ''))) {
          await reader.cancel();
          return json({ message: 'Formato não permitido.' }, 415);
        }
        size += value.byteLength;
        if (size > 65536) {
          await reader.cancel();
          return json({ message: 'Requisição muito grande.' }, 413);
        }
        chunks.push(decoder.decode(value, { stream: true }));
      }
      if (size) {
        body = chunks.join('') + decoder.decode();
        headers.set('Content-Type', 'application/json');
      }
    }

    const tokens = await sessionTokens(config, id);
    if (!tokens) return unauthorized();
    headers.set('Authorization', `Bearer ${tokens.access}`);
    const response = await fetch(`${config.api}/${path}${request.nextUrl.search}`, {
      method, headers, body, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(25000),
    });
    if (response.status >= 500) return json({ message: 'Serviço temporariamente indisponível.' }, 503);
    if (response.status === 204) return new Response(null, { status: 204, headers: privateHeaders });
    if (!/^application\/json\b/i.test(response.headers.get('content-type') ?? '')) {
      return json({ message: 'Resposta inválida do serviço.' }, 502);
    }
    const responseHeaders: Record<string, string> = { ...privateHeaders, 'Content-Type': 'application/json' };
    const retry = response.headers.get('retry-after');
    if (retry && /^\d{1,8}$/.test(retry)) responseHeaders['Retry-After'] = retry;
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch {
    return json({ message: 'Serviço temporariamente indisponível.' }, 503);
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE, proxy as HEAD, proxy as OPTIONS };
