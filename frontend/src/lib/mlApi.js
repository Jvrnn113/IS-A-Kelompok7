import { Client, handle_file } from '@gradio/client'
import { runLocalPreviewAnalysis } from './localDemoStore'

const rawApiUrl = (import.meta.env.VITE_ML_API_URL || '').trim().replace(/\/+$/, '')

function normalizeSpaceRef(raw) {
  if (!raw) return ''
  const upper = raw.toUpperCase()
  if (
    upper.includes('YOUR_USERNAME') ||
    upper.includes('YOUR_SPACE') ||
    upper.includes('<USERNAME-HF>') ||
    upper.includes('<URL-')
  ) {
    return ''
  }
  const hfPageMatch = raw.match(
    /^https?:\/\/huggingface\.co\/spaces\/([^/]+\/[^/?#]+)/i
  )
  if (hfPageMatch) return hfPageMatch[1]
  return raw
}

export const ML_API_URL = normalizeSpaceRef(rawApiUrl)
export const isMlApiConfigured = Boolean(ML_API_URL)

const PREDICT_TIMEOUT_MS = 120000
const HEALTH_TIMEOUT_MS = 20000

let cachedClientPromise = null
let cachedClientRef = ''

function withTimeout(promise, ms, message) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(message)
      err.name = 'TimeoutError'
      reject(err)
    }, ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

function getGradioClient(timeoutMs) {
  if (!isMlApiConfigured) {
    return Promise.reject(new Error('VITE_ML_API_URL belum dikonfigurasi.'))
  }
  if (!cachedClientPromise || cachedClientRef !== ML_API_URL) {
    cachedClientRef = ML_API_URL
    cachedClientPromise = Client.connect(ML_API_URL).catch((err) => {
      cachedClientPromise = null
      throw err
    })
  }
  return withTimeout(
    cachedClientPromise,
    timeoutMs,
    'Server Hugging Face Spaces sedang bangun (cold start). Silakan coba lagi sebentar lagi.'
  )
}

function resetClientCache() {
  cachedClientPromise = null
}

function unwrapPayload(raw) {
  if (!raw) return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  return raw
}

export async function checkMlHealth() {
  if (!isMlApiConfigured) {
    return {
      configured: false,
      online: false,
      modelLoaded: false,
      message: 'VITE_ML_API_URL belum dikonfigurasi (menggunakan simulasi lokal).',
    }
  }

  try {
    const client = await getGradioClient(HEALTH_TIMEOUT_MS)
    const res = await withTimeout(
      client.predict('/health', []),
      HEALTH_TIMEOUT_MS,
      'Server ML sedang bangun (cold start). Coba pindai langsung untuk membangunkannya.'
    )
    const payload = unwrapPayload(Array.isArray(res?.data) ? res.data[0] : res?.data)
    if (!payload || typeof payload !== 'object') {
      return {
        configured: true,
        online: true,
        modelLoaded: false,
        message: 'Space aktif, tetapi respons /health tidak sesuai format.',
      }
    }
    return {
      configured: true,
      online: true,
      modelLoaded: payload.model_loaded !== false && payload.status === 'ok',
      kelas: payload.kelas || [],
      modelVersion: payload.model_version || null,
      message: payload.message || null,
    }
  } catch (err) {
    resetClientCache()
    const isTimeout = err?.name === 'TimeoutError'
    return {
      configured: true,
      online: false,
      modelLoaded: false,
      message: isTimeout
        ? 'Server Hugging Face Spaces sedang bangun (cold start). Coba pindai langsung untuk membangunkannya.'
        : 'Tidak dapat menghubungi Space Gradio saat ini.',
    }
  }
}

export async function predictMangoImage(file, { onStage } = {}) {
  if (!isMlApiConfigured) {
    return runLocalPreviewAnalysis(file, onStage)
  }

  const midTimer = setTimeout(() => {
    onStage?.('Menghapus latar belakang & mengevaluasi grade mutu...')
  }, 2600)
  const slowTimer = setTimeout(() => {
    onStage?.('Hugging Face Space sedang bangun / memproses model, mohon tunggu...')
  }, 7500)

  try {
    onStage?.('Menghubungi server Mango Scan (Hugging Face Gradio)...')
    const client = await getGradioClient(PREDICT_TIMEOUT_MS)

    onStage?.('Mengunggah foto ke Hugging Face Space...')
    const res = await withTimeout(
      client.predict('/predict', [handle_file(file)]),
      PREDICT_TIMEOUT_MS,
      'Waktu tunggu habis (120 detik). Space mungkin sedang memuat ulang—silakan coba kembali.'
    )

    // Gradio /predict outputs: [clean_image, summary_markdown, json_payload]
    const rawList = Array.isArray(res?.data) ? res.data : []
    const payload = unwrapPayload(rawList[2] ?? rawList[0])

    if (!payload || typeof payload !== 'object') {
      throw new Error('Format respons dari Gradio Space tidak valid.')
    }

    if (payload.status === 'error') {
      throw new Error(payload.detail || 'Gagal memproses gambar di server ML.')
    }

    if (!payload.data) {
      throw new Error('Respons server ML tidak memuat data prediksi.')
    }

    return {
      ...payload.data,
      is_demo_simulation: false,
    }
  } catch (err) {
    resetClientCache()
    if (err?.name === 'TimeoutError') {
      throw err
    }
    throw new Error(
      err?.message ||
        'Gagal menganalisis gambar melalui Hugging Face Space. Pastikan Space berstatus Running dan Public.'
    )
  } finally {
    clearTimeout(midTimer)
    clearTimeout(slowTimer)
  }
}
