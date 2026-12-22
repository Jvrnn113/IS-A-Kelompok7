import { isSupabaseConfigured, supabase } from './supabaseClient'
import { dataUrlToBlob, fileToDataUrl } from './formatters'
import { addDemoScan, deleteDemoScan, listDemoScans } from './localDemoStore'

const SCAN_BUCKET = 'scan-images'

function extractStoragePath(publicUrl, bucket) {
  if (!publicUrl || !publicUrl.includes(`/${bucket}/`)) return null
  const idx = publicUrl.indexOf(`/${bucket}/`)
  return decodeURIComponent(publicUrl.slice(idx + bucket.length + 2).split('?')[0])
}

async function uploadImageToBucket(path, blobOrFile, contentType) {
  const { error } = await supabase.storage
    .from(SCAN_BUCKET)
    .upload(path, blobOrFile, {
      contentType,
      upsert: false,
      cacheControl: '3600',
    })
  if (error) throw error
  const { data } = supabase.storage.from(SCAN_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function listScanHistory(userId) {
  if (!userId) return []
  if (!isSupabaseConfigured) {
    return listDemoScans(userId)
  }

  const { data, error } = await supabase
    .from('scan_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Gagal memuat riwayat analisis.')
  return data || []
}

async function fileToCompactDataUrl(file, maxSide = 480) {
  try {
    const bitmap = await createImageBitmap(file)
    const ratio = Math.min(maxSide / bitmap.width, maxSide / bitmap.height, 1)
    const w = Math.max(1, Math.round(bitmap.width * ratio))
    const h = Math.max(1, Math.round(bitmap.height * ratio))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close?.()
    return canvas.toDataURL('image/jpeg', 0.8)
  } catch {
    return fileToDataUrl(file)
  }
}

export async function saveScanResult({ userId, originalFile, prediction }) {
  const mutu = prediction.mutu || {}

  if (!isSupabaseConfigured) {
    const originalDataUrl = await fileToCompactDataUrl(originalFile, 480)
    return addDemoScan({
      user_id: userId,
      original_image_url: originalDataUrl,
      clean_image_url: prediction.gambar_bersih_base64 || originalDataUrl,
      predicted_label: prediction.kelas,
      confidence: prediction.keyakinan,
      grade: mutu.grade || 'PERLU CEK MANUAL',
      skor_mutu: mutu.skor_total ?? null,
      perlu_cek_manual: Boolean(mutu.perlu_cek_manual),
      alasan: mutu.alasan || [],
      metrik_visual: {
        ...(mutu.metrik || {}),
        skor: mutu.skor || {},
        kontribusi: mutu.kontribusi || {},
        ukuran_asli: prediction.ukuran_asli || null,
        is_demo_simulation: Boolean(prediction.is_demo_simulation),
      },
      top3: prediction.top3 || [],
      mirip: prediction.mirip || [],
      waktu_ms: prediction.waktu_ms || {},
    })
  }

  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  const ext = (originalFile.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')

  let originalUrl = null
  let cleanUrl = null

  try {
    originalUrl = await uploadImageToBucket(
      `${userId}/orig_${stamp}.${ext || 'jpg'}`,
      originalFile,
      originalFile.type || 'image/jpeg'
    )
  } catch (err) {
    console.warn('Upload foto asli ke storage gagal, menggunakan fallback:', err?.message)
  }

  if (prediction.gambar_bersih_base64) {
    try {
      const cleanBlob = dataUrlToBlob(prediction.gambar_bersih_base64)
      cleanUrl = await uploadImageToBucket(
        `${userId}/clean_${stamp}.png`,
        cleanBlob,
        'image/png'
      )
    } catch (err) {
      console.warn('Upload foto bersih ke storage gagal:', err?.message)
      cleanUrl = null
    }
  }

  const basePayload = {
    user_id: userId,
    original_image_url: originalUrl,
    clean_image_url: cleanUrl,
    predicted_label: prediction.kelas,
    confidence: prediction.keyakinan,
    grade: mutu.grade || 'PERLU CEK MANUAL',
    skor_mutu: mutu.skor_total ?? null,
    perlu_cek_manual: Boolean(mutu.perlu_cek_manual),
    alasan: mutu.alasan || [],
    metrik_visual: {
      ...(mutu.metrik || {}),
      skor: mutu.skor || {},
      kontribusi: mutu.kontribusi || {},
      ukuran_asli: prediction.ukuran_asli || null,
      mirip: prediction.mirip || [],
      waktu_ms: prediction.waktu_ms || {},
    },
    top3: prediction.top3 || [],
  }

  // Coba insert lengkap jika kolom mirip/waktu_ms sudah ada di skema database
  let { data, error } = await supabase
    .from('scan_history')
    .insert({
      ...basePayload,
      mirip: prediction.mirip || [],
      waktu_ms: prediction.waktu_ms || {},
    })
    .select()
    .single()

  if (error && /column .* does not exist/i.test(error.message || '')) {
    const retry = await supabase
      .from('scan_history')
      .insert(basePayload)
      .select()
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) {
    throw new Error(error.message || 'Gagal menyimpan riwayat analisis ke database.')
  }

  return data
}

export async function deleteScanRecord({ userId, record }) {
  if (!isSupabaseConfigured) {
    deleteDemoScan(userId, record.id)
    return
  }

  const { error } = await supabase
    .from('scan_history')
    .delete()
    .eq('id', record.id)
    .eq('user_id', userId)

  if (error) throw new Error(error.message || 'Gagal menghapus riwayat analisis.')

  // Bersihkan file di bucket storage secara best-effort
  const pathsToRemove = [
    extractStoragePath(record.original_image_url, SCAN_BUCKET),
    extractStoragePath(record.clean_image_url, SCAN_BUCKET),
  ].filter(Boolean)

  if (pathsToRemove.length > 0) {
    await supabase.storage.from(SCAN_BUCKET).remove(pathsToRemove).catch(() => {})
  }
}
