const CLIENT_ID = "e38671c7efb346619edd5ebd66d5427d";
const REDIRECT_URI = import.meta.env.DEV
  ? "http://127.0.0.1:5173/api/auth/callback/spotify"
  : "https://listentoalbums.com/api/auth/callback/spotify";

const SCOPES = [
  "user-read-email",
  "user-read-private",
  "user-library-read",
  "user-library-modify",
  "streaming",
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-recently-played",
  "playlist-read-private",
  "user-follow-read",
].join(" ");

const STORAGE_KEYS = {
  accessToken: "lta_access_token",
  refreshToken: "lta_refresh_token",
  expiresAt: "lta_expires_at",
  codeVerifier: "lta_code_verifier",
};

// ── PKCE helpers ──────────────────────────────────────────────────────────────

function generateRandomString(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join("");
}

async function sha256(plain: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return crypto.subtle.digest("SHA-256", data);
}

function base64URLEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = "";
  for (const byte of bytes) str += String.fromCharCode(byte);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

// ── Auth flow ─────────────────────────────────────────────────────────────────

export async function redirectToSpotify(): Promise<void> {
  const verifier = generateRandomString(64);
  const challenge = base64URLEncode(await sha256(verifier));
  const state = generateRandomString(16);

  localStorage.setItem(STORAGE_KEYS.codeVerifier, verifier);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
  });

  window.location.href = `https://accounts.spotify.com/authorize?${params}`;
}

export async function handleCallback(code: string): Promise<void> {
  const verifier = localStorage.getItem(STORAGE_KEYS.codeVerifier);
  if (!verifier) throw new Error("Missing code verifier");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error_description ?? "Token exchange failed");
  }

  const data = await res.json();
  storeTokens(data);
  localStorage.removeItem(STORAGE_KEYS.codeVerifier);
}

function storeTokens(data: {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}): void {
  localStorage.setItem(STORAGE_KEYS.accessToken, data.access_token);
  localStorage.setItem(STORAGE_KEYS.refreshToken, data.refresh_token);
  localStorage.setItem(
    STORAGE_KEYS.expiresAt,
    String(Date.now() + data.expires_in * 1000)
  );
}

export async function getAccessToken(): Promise<string | null> {
  const token = localStorage.getItem(STORAGE_KEYS.accessToken);
  const expiresAt = Number(localStorage.getItem(STORAGE_KEYS.expiresAt) ?? 0);

  if (!token) return null;

  // Refresh if expiring within 5 minutes
  if (Date.now() > expiresAt - 5 * 60 * 1000) {
    return refreshAccessToken();
  }

  return token;
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
  if (!refreshToken) return null;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: CLIENT_ID,
    }),
  });

  if (!res.ok) {
    logout();
    return null;
  }

  const data = await res.json();
  storeTokens({ ...data, refresh_token: data.refresh_token ?? refreshToken });
  return data.access_token;
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem(STORAGE_KEYS.accessToken);
}

export function logout(): void {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
}
