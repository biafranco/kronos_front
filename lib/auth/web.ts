export type AuthAction = 'login' | 'register' | 'recovery' | 'logout';

export async function navigateAuth(action: AuthAction) {
  const response = await fetch(`/auth/${action}`, {
    method: 'POST', headers: { 'X-Kronos-Request': '1' }, cache: 'no-store',
  });
  if (!response.ok) throw new Error('Não foi possível abrir a autenticação.');
  const { location } = await response.json();
  if (action === 'logout' && typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('kronos-session');
    channel.postMessage('ended');
    channel.close();
  }
  window.location.assign(location);
}
