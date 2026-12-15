const STORAGE_KEY = 'mutumangga_api_url';
export const DEFAULT_COLAB_URL =
  import.meta.env.VITE_API_URL || 'https://ribcage-gawk-sandpaper.ngrok-free.dev';

export function normalizeBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  return trimmed.replace(/\/+$/, '');
}

export function getInitialApiUrl() {
  const fromEnv = normalizeBaseUrl(import.meta.env.VITE_API_URL || '');
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('api');
    if (fromQuery) {
      const normalized = normalizeBaseUrl(fromQuery);
      if (normalized) {
        localStorage.setItem(STORAGE_KEY, normalized);
        return normalized;
      }
    }
    if (fromEnv) return fromEnv;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeBaseUrl(saved);
  } catch {
    // Ignore storage access errors in restricted webviews
  }
  return fromEnv || DEFAULT_COLAB_URL;
}

export function saveApiUrl(url) {
  const normalized = normalizeBaseUrl(url);
  try {
    if (normalized) {
      localStorage.setItem(STORAGE_KEY, normalized);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

const NGROK_HEADERS = {
  'ngrok-skip-browser-warning': 'true',
};

export function buildApiHeaders(authToken, extra = {}) {
  const headers = { ...NGROK_HEADERS, ...extra };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      text?.slice(0, 120) || `Respons bukan JSON valid (HTTP ${res.status})`
    );
  }
}

export async function checkHealth(baseUrl, timeoutMs = 8000) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) throw new Error('URL backend belum diisi.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();

  try {
    const res = await fetch(`${cleanUrl}/health`, {
      method: 'GET',
      headers: NGROK_HEADERS,
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) {
      throw new Error(`Server merespons HTTP ${res.status}`);
    }
    const json = await parseJsonSafe(res);
    return { ...json, latencyMs };
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Koneksi timeout. Server belum merespons.', {
        cause: err,
      });
    }
    if (err.name === 'TypeError' || /failed to fetch|networkerror/i.test(err.message || '')) {
      throw new Error('Layanan tidak dapat dihubungi saat ini.', { cause: err });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Downscales large mobile camera photos (e.g. 12MP+) before upload so mobile
 * inference over ngrok stays fast without losing mango color/shape fidelity.
 */
export async function prepareImageForUpload(file, maxDim = 1280) {
  if (!file || !file.type?.startsWith('image/')) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const { naturalWidth: w, naturalHeight: h } = img;
      const longest = Math.max(w, h);

      if (longest <= maxDim && file.size <= 900 * 1024) {
        resolve(file);
        return;
      }

      const scale = longest > maxDim ? maxDim / longest : 1;
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = (file.name || 'mangga.jpg').replace(/\.[^.]+$/, '');
          const optimized = new File([blob], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(optimized);
        },
        'image/jpeg',
        0.88
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function predictMango(
  baseUrl,
  file,
  authToken = null,
  timeoutMs = 60000
) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) throw new Error('URL backend belum dikonfigurasi.');

  const preparedFile = await prepareImageForUpload(file);
  const formData = new FormData();
  formData.append('file', preparedFile, preparedFile.name || 'mangga.jpg');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${cleanUrl}/predict`, {
      method: 'POST',
      headers: buildApiHeaders(authToken),
      body: formData,
      signal: controller.signal,
    });

    const json = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(json?.detail || `Gagal menganalisis citra (HTTP ${res.status})`);
    }
    if (json?.status !== 'success' || !json?.data) {
      throw new Error('Format respons /predict tidak sesuai.');
    }
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(
        'Proses terlalu lama (>60 dtk). Periksa koneksi internet atau ukuran foto.',
        { cause: err }
      );
    }
    if (err.name === 'TypeError' || /failed to fetch|networkerror/i.test(err.message || '')) {
      throw new Error('Gagal terhubung ke server analisis. Coba beberapa saat lagi.', {
        cause: err,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHistory(
  baseUrl,
  limit = 30,
  authToken = null,
  timeoutMs = 10000
) {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  if (!cleanUrl) throw new Error('URL backend belum dikonfigurasi.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${cleanUrl}/history?limit=${encodeURIComponent(limit)}`, {
      method: 'GET',
      headers: buildApiHeaders(authToken),
      signal: controller.signal,
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(json?.detail || `Gagal memuat riwayat (HTTP ${res.status})`);
    }
    return Array.isArray(json?.data) ? json.data : [];
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Permintaan riwayat timeout.', { cause: err });
    }
    if (err.name === 'TypeError' || /failed to fetch|networkerror/i.test(err.message || '')) {
      throw new Error('Riwayat belum dapat dimuat karena layanan sedang offline.', {
        cause: err,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
