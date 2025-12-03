/**
 * Zitadel OAuth2 Authentication Utilities
 */

const ZITADEL_ISSUER = import.meta.env.VITE_ZITADEL_ISSUER || '';
const ZITADEL_CLIENT_ID = import.meta.env.VITE_ZITADEL_CLIENT_ID || '';
const ZITADEL_REDIRECT_URI = import.meta.env.VITE_ZITADEL_REDIRECT_URI || `${globalThis.location.origin}/auth/callback`;

/**
 * Check if Zitadel is configured and enabled
 */
export const isZitadelEnabled = (): boolean => {
  return !!(ZITADEL_ISSUER && ZITADEL_CLIENT_ID);
};

/**
 * Generate a random string for PKCE code verifier
 */
function generateRandomString(length: number): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let result = '';
  const values = crypto.getRandomValues(new Uint8Array(length));
  for (let i = 0; i < length; i++) {
    result += charset[values[i] % charset.length];
  }
  return result;
}

/**
 * Generate code challenge from verifier (SHA256)
 */
async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  // Convert bytes to base64 string
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/**
 * Initialize Zitadel login - redirects to Zitadel authorization endpoint
 */
export async function initiateZitadelLogin(): Promise<void> {
  if (!isZitadelEnabled()) {
    throw new Error('Zitadel is not configured. Please set VITE_ZITADEL_ISSUER and VITE_ZITADEL_CLIENT_ID to enable Zitadel login.');
  }

  // Generate PKCE parameters
  const codeVerifier = generateRandomString(128);
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  
  // Store code verifier for later use
  sessionStorage.setItem('zitadel_code_verifier', codeVerifier);
  sessionStorage.setItem('zitadel_redirect_uri', ZITADEL_REDIRECT_URI);

  // Build authorization URL
  const authUrl = new URL(`${ZITADEL_ISSUER}/oauth/v2/authorize`);
  authUrl.searchParams.set('client_id', ZITADEL_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', ZITADEL_REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid profile email');
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('state', generateRandomString(32)); // Optional: for CSRF protection

  // Log the redirect URI for debugging
  console.log('Zitadel Login - Redirect URI:', ZITADEL_REDIRECT_URI);
  console.log('Zitadel Login - Full Auth URL:', authUrl.toString());

  // Redirect to Zitadel
  globalThis.location.href = authUrl.toString();
}

/**
 * Handle OAuth callback - exchange code for token
 */
export async function handleZitadelCallback(code: string): Promise<{ access_token: string; refresh_token?: string }> {
  const codeVerifier = sessionStorage.getItem('zitadel_code_verifier');
  const redirectUri = sessionStorage.getItem('zitadel_redirect_uri') || ZITADEL_REDIRECT_URI;

  if (!codeVerifier) {
    throw new Error('Code verifier not found. Please try logging in again.');
  }

  // Exchange code for token
  const tokenUrl = `${ZITADEL_ISSUER}/oauth/v2/token`;
  
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: ZITADEL_CLIENT_ID,
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  const data = await response.json();
  
  // Clean up session storage
  sessionStorage.removeItem('zitadel_code_verifier');
  sessionStorage.removeItem('zitadel_redirect_uri');

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  };
}

/**
 * Get user info from Zitadel using access token
 */
export async function getZitadelUserInfo(accessToken: string): Promise<any> {
  const userInfoUrl = `${ZITADEL_ISSUER}/oidc/v1/userinfo`;
  
  const response = await fetch(userInfoUrl, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user info');
  }

  return response.json();
}

