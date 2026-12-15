import { buildApiHeaders, normalizeBaseUrl } from './api';

const SESSION_KEY = 'mutumangga_auth_session';
const GOOGLE_CLIENT_ID_KEY = 'mutumangga_google_client_id';
const LOCAL_USERS_KEY = 'mutumangga_local_users';

export const USER_ROLES = [
  'Petani / Kebun',
  'Quality Control (QC)',
  'Pengepul / Distributor',
  'Peneliti / Mahasiswa',
  'Umum',
];

export function getGoogleClientId() {
  const fromEnv = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (fromEnv && !fromEnv.startsWith('your-')) {
    return fromEnv;
  }
  try {
    return (localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveGoogleClientId(clientId) {
  const clean = (clientId || '').trim();
  try {
    if (clean) {
      localStorage.setItem(GOOGLE_CLIENT_ID_KEY, clean);
    } else {
      localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
    }
  } catch {
    // Ignore storage issues
  }
  return clean;
}

export function isOriginSupportedForGoogleOAuth() {
  if (typeof window === 'undefined') return false;
  const { protocol, hostname } = window.location;
  return (
    protocol === 'https:' ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1'
  );
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.user?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
  return session;
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function parseAuthResponse(res) {
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = new Error(
      json?.detail || `Permintaan autentikasi gagal (HTTP ${res.status})`
    );
    err.status = res.status;
    if (res.status === 404) {
      err.code = 'AUTH_ENDPOINT_MISSING';
    }
    throw err;
  }

  if (!json) {
    throw new Error('Respons autentikasi server bukan JSON valid.');
  }
  return json;
}

function wrapNetworkError(err, cleanUrl) {
  if (err?.status) return err;
  const msg = String(err?.message || '');
  if (err?.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(msg)) {
    const wrapped = new Error(
      `Tidak dapat menghubungi backend Colab (${cleanUrl}). Pastikan sel FastAPI + ngrok di Colab sedang berjalan dan URL ngrok terbaru sudah dimasukkan di "Atur Server".`,
      { cause: err }
    );
    wrapped.code = 'BACKEND_OFFLINE';
    return wrapped;
  }
  err.code = err.code || 'BACKEND_OFFLINE';
  return err;
}

export async function registerWithBackend(baseUrl, payload) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) {
    const err = new Error('URL backend Colab belum dikonfigurasi.');
    err.code = 'BACKEND_OFFLINE';
    throw err;
  }

  try {
    const res = await fetch(`${cleanUrl}/auth/register`, {
      method: 'POST',
      headers: buildApiHeaders(null, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await parseAuthResponse(res);
    return saveSession({
      mode: 'colab',
      accessToken: data.access_token,
      user: data.user,
    });
  } catch (err) {
    throw wrapNetworkError(err, cleanUrl);
  }
}

export async function loginWithBackend(baseUrl, payload) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) {
    const err = new Error('URL backend Colab belum dikonfigurasi.');
    err.code = 'BACKEND_OFFLINE';
    throw err;
  }

  try {
    const res = await fetch(`${cleanUrl}/auth/login`, {
      method: 'POST',
      headers: buildApiHeaders(null, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await parseAuthResponse(res);
    return saveSession({
      mode: 'colab',
      accessToken: data.access_token,
      user: data.user,
    });
  } catch (err) {
    throw wrapNetworkError(err, cleanUrl);
  }
}

export async function fetchBackendProfile(baseUrl, accessToken) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl || !accessToken) return null;

  const res = await fetch(`${cleanUrl}/auth/me`, {
    method: 'GET',
    headers: buildApiHeaders(accessToken),
  });
  const data = await parseAuthResponse(res);
  return data.user;
}

export async function updateBackendProfile(baseUrl, accessToken, patch) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl || !accessToken) {
    throw new Error('Sesi backend tidak aktif.');
  }

  const res = await fetch(`${cleanUrl}/auth/me`, {
    method: 'PATCH',
    headers: buildApiHeaders(accessToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  const data = await parseAuthResponse(res);
  const current = getStoredSession();
  return saveSession({
    mode: 'colab',
    accessToken: current?.accessToken || accessToken,
    user: data.user,
  });
}

function waitForGoogleGsi(timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google.accounts.oauth2);
      return;
    }
    const started = Date.now();
    const timer = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(timer);
        resolve(window.google.accounts.oauth2);
      } else if (Date.now() - started > timeoutMs) {
        clearInterval(timer);
        reject(
          new Error(
            'Google Identity Services gagal dimuat. Periksa koneksi internet Anda.'
          )
        );
      }
    }, 100);
  });
}

/**
 * Best-practice SPA + FastAPI Google OAuth2 Authorization Code Flow:
 * 1. React opens Google's popup using ONLY the public Client ID (ux_mode: 'popup').
 * 2. Google returns a single-use authorization `code`.
 * 3. React posts `{ code }` to FastAPI `/auth/google`, where the backend exchanges it
 *    with Google using GOOGLE_CLIENT_SECRET stored securely in Colab Secrets.
 */
export async function loginWithGoogleOAuth(baseUrl, overrideClientId = '') {
  const clientId = (overrideClientId || getGoogleClientId()).trim();
  if (!clientId) {
    const err = new Error(
      'Google Client ID belum diisi. Tambahkan VITE_GOOGLE_CLIENT_ID di .env.local atau di pengaturan API.'
    );
    err.code = 'MISSING_CLIENT_ID';
    throw err;
  }

  if (!isOriginSupportedForGoogleOAuth()) {
    const err = new Error(
      `Google OAuth tidak mengizinkan origin HTTP LAN (${window.location.origin}). Gunakan http://localhost:5173 di PC atau tunnel HTTPS untuk uji Google Sign-In di HP.`
    );
    err.code = 'INSECURE_ORIGIN';
    throw err;
  }

  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) {
    const err = new Error('URL backend Colab belum diisi.');
    err.code = 'BACKEND_OFFLINE';
    throw err;
  }

  const oauth2 = await waitForGoogleGsi();

  const code = await new Promise((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: clientId,
      scope: 'openid email profile',
      ux_mode: 'popup',
      select_account: true,
      callback: (response) => {
        if (response?.error) {
          reject(new Error(`Google OAuth ditolak: ${response.error}`));
          return;
        }
        if (!response?.code) {
          reject(new Error('Google tidak mengembalikan kode otorisasi.'));
          return;
        }
        resolve(response.code);
      },
      error_callback: (errObj) => {
        const type = errObj?.type || 'popup_error';
        if (type === 'popup_closed') {
          reject(new Error('Popup login Google ditutup sebelum selesai.'));
        } else {
          reject(new Error(`Popup Google diblokir atau gagal (${type}).`));
        }
      },
    });
    client.requestCode();
  });

  try {
    const res = await fetch(`${cleanUrl}/auth/google`, {
      method: 'POST',
      headers: buildApiHeaders(null, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ code }),
    });
    const data = await parseAuthResponse(res);
    return saveSession({
      mode: 'colab',
      accessToken: data.access_token,
      user: data.user,
    });
  } catch (err) {
    throw wrapNetworkError(err, cleanUrl);
  }
}

// ============================================================================
// Local Sandbox Fallback (hanya untuk uji UI saat backend /auth belum aktif)
// ============================================================================

async function hashLocalPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (window.crypto?.subtle) {
    const buf = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback when testing over plain HTTP LAN IP where SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function loadLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function toPublicLocalUser(user) {
  return {
    user_id: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
    location: user.location,
    auth_provider: user.auth_provider,
    avatar_url: user.avatar_url,
    created_at: user.created_at,
  };
}

export async function registerLocalSandbox({ name, email, password, role, location }) {
  const cleanEmail = email.trim().toLowerCase();
  const users = loadLocalUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Email sudah terdaftar di mode akun lokal.');
  }
  const salt = Math.random().toString(36).slice(2, 10);
  const passwordHash = await hashLocalPassword(password, salt);
  const newUser = {
    user_id: Date.now(),
    name: name.trim(),
    email: cleanEmail,
    role: role || USER_ROLES[0],
    location: (location || '').trim(),
    auth_provider: 'email',
    avatar_url: null,
    created_at: new Date().toISOString(),
    salt,
    passwordHash,
  };
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([...users, newUser]));
  return saveSession({
    mode: 'local',
    accessToken: null,
    user: toPublicLocalUser(newUser),
  });
}

export async function loginLocalSandbox({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const users = loadLocalUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found) {
    throw new Error('Akun lokal belum ditemukan. Silakan daftar terlebih dahulu.');
  }
  const check = await hashLocalPassword(password, found.salt);
  if (check !== found.passwordHash) {
    throw new Error('Kata sandi tidak cocok.');
  }
  return saveSession({
    mode: 'local',
    accessToken: null,
    user: toPublicLocalUser(found),
  });
}

export function updateLocalSandboxProfile(patch) {
  const current = getStoredSession();
  if (!current?.user) throw new Error('Belum ada sesi lokal aktif.');
  const updatedUser = {
    ...current.user,
    ...patch,
  };
  const users = loadLocalUsers().map((u) =>
    u.email === updatedUser.email ? { ...u, ...patch } : u
  );
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  return saveSession({
    mode: 'local',
    accessToken: null,
    user: updatedUser,
  });
}
