import { runLocalPreviewAnalysis } from './localDemoStore'

const rawApiUrl = (import.meta.env.VITE_ML_API_URL || '').trim().replace(/\/+$/, '')

const isPlaceholder =
  !rawApiUrl ||
  rawApiUrl.includes('YOUR_USERNAME') ||
  rawApiUrl.includes('<USERNAME-HF>')

export const ML_API_URL = isPlaceholder ? '' : rawApiUrl
export const isMlApiConfigured = Boolean(ML_API_URL)

const PREDICT_TIMEOUT_MS = 90000
const HEALTH_TIMEOUT_MS = 12000

export async function checkMlHealth() {
  if (!isMlApiConfigured) {
    return {
      configured: false,
      online: false,
      modelLoaded: false,
      message: 'VITE_ML_API_URL belum dikonfigurasi (menggunakan simulasi lokal).',
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS)

  try {
    const res = await fetch(`${ML_API_URL}/health`, {
      method: 'GET',
      signal: controller.signal,
    })
    if (!res.ok) {
      return {
        configured: true,
        online: false,
        modelLoaded: false,
        message: `Server ML merespons status ${res.status}.`,
      }
    }
    const payload = await res.json()
    return {
      configured: true,
      online: true,
      modelLoaded: payload.model_loaded !== false && payload.status === 'ok',
      kelas: payload.kelas || [],
      modelVersion: payload.model_version || null,
      message: payload.message || null,
    }
  } catch (err) {
    const isAbort = err?.name === 'AbortError'
    return {
      configured: true,
      online: false,
      modelLoaded: false,
      message: isAbort
        ? 'Server ML sedang bangun (cold start). Coba pindai langsung untuk membangunkannya.'
        : 'Tidak dapat menghubungi server ML saat ini.',
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function predictMangoImage(file, { onStage } = {}) {
  if (!isMlApiConfigured) {
    return runLocalPreviewAnalysis(file, onStage)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PREDICT_TIMEOUT_MS)
  const slowTimer = setTimeout(() => {
    onStage?.('Server AI sedang bangun (cold start), mohon tunggu sebentar...')
  }, 5500)
  const midTimer = setTimeout(() => {
    onStage?.('Menghapus latar belakang & mengevaluasi grade mutu...')
  }, 2200)

  try {
    onStage?.('Mengunggah foto ke server Mango Scan AI...')
    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch(`${ML_API_URL}/predict`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    })

    let payload = null
    try {
      payload = await res.json()
    } catch {
      payload = null
    }

    if (!res.ok) {
      const detail = payload?.detail || `Permintaan gagal (${res.status}).`
      throw new Error(detail)
    }

    if (!payload?.data) {
      throw new Error('Format respons dari server ML tidak valid.')
    }

    return {
      ...payload.data,
      is_demo_simulation: false,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'Waktu tunggu habis (90 detik). Server Hugging Face Spaces mungkin sedang memuat ulang—silakan coba kembali.'
      )
    }
    throw new Error(
      err?.message || 'Gagal menganalisis gambar. Periksa koneksi internet dan URL ML API.'
    )
  } finally {
    clearTimeout(timer)
    clearTimeout(slowTimer)
    clearTimeout(midTimer)
  }
}
