import Keycloak from 'keycloak-js';

let keycloak: Keycloak | null = null;
let initialization: Promise<boolean> | null = null;

export function getKeycloak(): Keycloak {
  if (typeof window === 'undefined') {
    throw new Error('Keycloak must run in the browser');
  }

  if (!keycloak) {
    keycloak = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL!,
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM!,
      clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID!,
    });
  }

  return keycloak;
}

export function initializeKeycloak(): Promise<boolean> {
  if (!initialization) {
    initialization = getKeycloak().init({
      // Keep the app shell available for an EntreTempo-branded entry screen;
      // credentials still go only to Keycloak's OIDC authorization endpoint.
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
    });
  }

  return initialization;
}
