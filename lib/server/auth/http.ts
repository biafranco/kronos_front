import { NextResponse, type NextRequest } from 'next/server';
import type { AuthConfig } from './config';

export const privateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

export function json(value: object, status = 200, headers?: HeadersInit) {
  return NextResponse.json(value, { status, headers: { ...privateHeaders, ...headers } });
}

export function redirect(url: string) {
  return NextResponse.redirect(url, { status: 303, headers: privateHeaders });
}

export function cookieName(config: AuthConfig, type: 'session' | 'login') {
  return `${config.secure ? '__Host-' : 'local-'}kronos-${type}`;
}

export function setCookie(response: NextResponse, config: AuthConfig, type: 'session' | 'login', value: string, maxAge: number) {
  response.cookies.set(cookieName(config, type), value, {
    httpOnly: true, secure: config.secure, sameSite: 'lax', path: '/', maxAge,
  });
}

export function sessionId(request: NextRequest, config: AuthConfig) {
  const id = request.cookies.get(cookieName(config, 'session'))?.value;
  return id && /^[\w-]{43}$/.test(id) ? id : undefined;
}

export function csrf(request: NextRequest, config: AuthConfig) {
  return request.headers.get('origin') === config.origin &&
    request.headers.get('x-kronos-request') === '1';
}
