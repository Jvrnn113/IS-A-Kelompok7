/**
 * Penyimpanan lokal khusus Mode Demo ketika VITE_SUPABASE_URL atau
 * VITE_ML_API_URL belum dikonfigurasi di file .env.
 * Ketika kredensial produksi tersedia, modul ini tidak digunakan untuk auth/DB/ML.
 */

const USERS_KEY = 'mango_scan_demo_users_v1'
const SESSION_KEY = 'mango_scan_demo_session_v1'
const HISTORY_KEY = 'mango_scan_demo_history_v1'

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function getDemoSession() {
  const sessionId = localStorage.getItem(SESSION_KEY)
  if (!sessionId) return null
  const users = readJson(USERS_KEY, [])
  return users.find((u) => u.id === sessionId) || null
}

export function signInDemo(email, password) {
  const norm = email.trim().toLowerCase()
  const users = readJson(USERS_KEY, [])
  const user = users.find((u) => u.email.toLowerCase() === norm)
  if (!user || user.password !== password) {
    throw new Error('Email atau password tidak sesuai. Anda juga dapat mendaftar akun demo baru.')
  }
  localStorage.setItem(SESSION_KEY, user.id)
  return { ...user }
}

export function signUpDemo({ username, email, password }) {
  const norm = email.trim().toLowerCase()
  const users = readJson(USERS_KEY, [])
  if (users.some((u) => u.email.toLowerCase() === norm)) {
    throw new Error('Email sudah terdaftar di mode demo lokal.')
  }
  const newUser = {
    id: makeId('demo'),
    username: username.trim() || norm.split('@')[0],
    email: norm,
    password,
    avatar_url: null,
    updated_at: new Date().toISOString(),
  }
  users.push(newUser)
  writeJson(USERS_KEY, users)
  localStorage.setItem(SESSION_KEY, newUser.id)
  return { ...newUser }
}

export function signInDemoGoogle() {
  const email = 'pengguna.demo@mangoscan.local'
  const users = readJson(USERS_KEY, [])
  let user = users.find((u) => u.email === email)
  if (!user) {
    user = {
      id: 'demo_google_user',
      username: 'Pengguna Demo',
      email,
      password: null,
      avatar_url: null,
      provider: 'google',
      updated_at: new Date().toISOString(),
    }
    users.push(user)
    writeJson(USERS_KEY, users)
  }
  localStorage.setItem(SESSION_KEY, user.id)
  return { ...user }
}

export function signOutDemo() {
  localStorage.removeItem(SESSION_KEY)
}

export function updateDemoProfile(userId, patch) {
  const users = readJson(USERS_KEY, [])
  const idx = users.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('Profil demo tidak ditemukan.')
  users[idx] = {
    ...users[idx],
    ...patch,
    updated_at: new Date().toISOString(),
  }
  writeJson(USERS_KEY, users)
  return { ...users[idx] }
}

export function updateDemoPassword(email, newPassword) {
  const norm = (email || '').trim().toLowerCase()
  const users = readJson(USERS_KEY, [])
  const target = norm
    ? users.find((u) => u.email.toLowerCase() === norm)
    : users.find((u) => u.id === localStorage.getItem(SESSION_KEY))
  if (!target) {
    throw new Error('Akun demo tidak ditemukan.')
  }
  target.password = newPassword
  target.updated_at = new Date().toISOString()
  writeJson(USERS_KEY, users)
}

export function listDemoScans(userId) {
  const all = readJson(HISTORY_KEY, [])
  return all
    .filter((item) => item.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export function addDemoScan(record) {
  const all = readJson(HISTORY_KEY, [])
  const saved = {
    ...record,
    id: makeId('scan'),
    created_at: new Date().toISOString(),
  }
  all.unshift(saved)
  // Batasi agar localStorage tidak melebihi kuota browser
  writeJson(HISTORY_KEY, all.slice(0, 30))
  return saved
}

export function deleteDemoScan(userId, scanId) {
  const all = readJson(HISTORY_KEY, [])
  writeJson(
    HISTORY_KEY,
    all.filter((item) => !(item.id === scanId && item.user_id === userId))
  )
}

/**
 * Simulasi lokal berbasis analisis piksel HTML5 Canvas (HSV) agar UI Dashboard
 * dapat diuji secara interaktif sebelum server Hugging Face Spaces dihubungkan.
 * Hasil selalu ditandai dengan `is_demo_simulation: true`.
 */
export async function runLocalPreviewAnalysis(file, onStage) {
  const t0 = performance.now()
  onStage?.('Membaca gambar & mengekstrak statistik warna lokal...')

  const bitmap = await createImageBitmap(file)
  const origW = bitmap.width
  const origH = bitmap.height

  const sampleSize = 160
  const canvas = document.createElement('canvas')
  const ratio = Math.min(sampleSize / origW, sampleSize / origH, 1)
  canvas.width = Math.max(1, Math.round(origW * ratio))
  canvas.height = Math.max(1, Math.round(origH * ratio))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let greenHits = 0
  let yellowHits = 0
  let orangeBrownHits = 0
  let darkHits = 0
  let count = 0
  let hueSumCos = 0
  let hueSumSin = 0

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255
    const g = data[i + 1] / 255
    const b = data[i + 2] / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const d = max - min
    const v = max
    const s = max === 0 ? 0 : d / max

    // Abaikan latar sangat putih
    if (v > 0.94 && s < 0.08) continue
    count += 1

    let h = 0
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6
      else if (max === g) h = (b - r) / d + 2
      else h = (r - g) / d + 4
      h *= 60
      if (h < 0) h += 360
    }

    if (v < 0.25) darkHits += 1
    if (s > 0.16 && v > 0.15) {
      const rad = (h * Math.PI) / 180
      hueSumCos += Math.cos(rad)
      hueSumSin += Math.sin(rad)
      if (h >= 70 && h <= 165) greenHits += 1
      else if (h >= 42 && h < 70) yellowHits += 1
      else if (h < 42 || h >= 345) orangeBrownHits += 1
    }
  }

  onStage?.('Simulasi pemrosesan latar putih & aturan mutu...')
  await new Promise((r) => setTimeout(r, 450))

  const total = Math.max(count, 1)
  const gRatio = greenHits / total
  const yRatio = yellowHits / total
  const obRatio = orangeBrownHits / total
  const rasioCacat = Math.min(0.3, darkHits / total)

  let kelas = 'Matang'
  let warnaNama = 'hijau'
  if (obRatio > 0.28 || rasioCacat > 0.11) {
    kelas = 'TerlaluMatang'
    warnaNama = rasioCacat > 0.11 ? 'coklat' : 'oranye'
  } else if (gRatio > 0.55 && yRatio < 0.12) {
    kelas = 'Belum Matang'
    warnaNama = 'hijau'
  } else if (yRatio > 0.22) {
    kelas = 'Matang'
    warnaNama = 'kuning'
  } else {
    kelas = 'HampirMatang'
    warnaNama = 'hijau'
  }

  const meanHueAngle =
    (Math.atan2(hueSumSin / total, hueSumCos / total) * 180) / Math.PI
  const concentration = Math.min(
    1,
    Math.hypot(hueSumCos / total, hueSumSin / total)
  )
  const keseragaman = Math.max(0.45, Math.min(0.95, 0.45 + concentration * 0.55))

  const probsMap = {
    'Belum Matang': kelas === 'Belum Matang' ? 0.78 : 0.08,
    HampirMatang: kelas === 'HampirMatang' ? 0.76 : 0.1,
    Matang: kelas === 'Matang' ? 0.84 : 0.07,
    TerlaluMatang: kelas === 'TerlaluMatang' ? 0.75 : 0.05,
  }
  const sumP = Object.values(probsMap).reduce((a, b) => a + b, 0)
  const sortedProbs = Object.entries(probsMap)
    .map(([k, v]) => [k, Number((v / sumP).toFixed(4))])
    .sort((a, b) => b[1] - a[1])

  const keyakinan = sortedProbs[0][1]

  const skorWarna = Math.min(1, Math.max(0, (keseragaman - 0.55) / 0.3))
  const skorCacat = Math.min(1, Math.max(0, (0.12 - rasioCacat) / 0.11))
  const skorBentuk = 0.82
  const skorKeyakinan = Math.min(1, Math.max(0, (keyakinan - 0.6) / 0.35))

  const kontribusi = {
    warna: Number((15 * skorWarna).toFixed(2)),
    cacat: Number((50 * skorCacat).toFixed(2)),
    bentuk: Number((15 * skorBentuk).toFixed(2)),
    keyakinan: Number((20 * skorKeyakinan).toFixed(2)),
  }
  const skorTotal = Number(
    Object.values(kontribusi)
      .reduce((a, b) => a + b, 0)
      .toFixed(1)
  )

  let grade = skorTotal >= 80 ? 'A' : skorTotal >= 60 ? 'B' : 'C'
  const alasan = [
    `Keseragaman warna ${(keseragaman * 100).toFixed(0)}% (${skorWarna >= 0.8 ? 'baik' : skorWarna >= 0.5 ? 'sedang' : 'kurang'}).`,
    `Bercak gelap ${(rasioCacat * 100).toFixed(1)}% dari area objek (${skorCacat >= 0.8 ? 'baik' : skorCacat >= 0.5 ? 'sedang' : 'kurang'}).`,
    `Dominan warna terdeteksi '${warnaNama}' (sudut hue ~${Math.round((meanHueAngle + 360) % 360)}°).`,
    `Keyakinan klasifikasi ${(keyakinan * 100).toFixed(0)}% (mode simulasi lokal).`,
  ]
  if (rasioCacat > 0.08) {
    grade = 'C'
    alasan.push('ATURAN KERAS: bercak gelap > 8% -> grade maksimal C.')
  } else if (rasioCacat > 0.02 && grade === 'A') {
    grade = 'B'
    alasan.push('ATURAN KERAS: bercak gelap > 2% -> grade maksimal B.')
  }
  if (keseragaman < 0.5) {
    grade = 'C'
    alasan.push('ATURAN KERAS: warna seragam < 50% -> grade maksimal C.')
  } else if (keseragaman < 0.7 && grade === 'A') {
    grade = 'B'
    alasan.push('ATURAN KERAS: warna seragam < 70% -> grade maksimal B.')
  }
  alasan.push(
    'CATATAN: Hasil ini adalah simulasi lokal browser karena VITE_ML_API_URL belum terhubung ke Hugging Face Space Gradio.'
  )

  // Buat pratinjau ter-pad putih agar tata letak Foto Asli vs Foto Bersih terlihat rapi
  const outSize = 360
  const padCanvas = document.createElement('canvas')
  padCanvas.width = outSize
  padCanvas.height = outSize
  const pCtx = padCanvas.getContext('2d')
  pCtx.fillStyle = '#FFFFFF'
  pCtx.fillRect(0, 0, outSize, outSize)
  const scale = Math.min((outSize * 0.86) / origW, (outSize * 0.86) / origH)
  const dw = origW * scale
  const dh = origH * scale
  pCtx.drawImage(bitmap, (outSize - dw) / 2, (outSize - dh) / 2, dw, dh)
  bitmap.close?.()

  const totalMs = Math.round(performance.now() - t0)

  return {
    file: file.name,
    ukuran_asli: [origW, origH],
    kelas,
    keyakinan,
    top3: sortedProbs.slice(0, 3),
    mirip: [],
    mutu: {
      grade,
      skor_total: skorTotal,
      skor: {
        warna: Number(skorWarna.toFixed(3)),
        cacat: Number(skorCacat.toFixed(3)),
        bentuk: skorBentuk,
        keyakinan: Number(skorKeyakinan.toFixed(3)),
      },
      kontribusi,
      metrik: {
        objek_terdeteksi: true,
        keseragaman_warna: Number(keseragaman.toFixed(4)),
        rasio_cacat: Number(rasioCacat.toFixed(4)),
        aspect: Number((origW / origH).toFixed(4)),
        extent: 0.74,
        warna_nama: warnaNama,
        rasio_luas_objek: Number((total / (canvas.width * canvas.height)).toFixed(4)),
      },
      alasan,
      perlu_cek_manual: false,
    },
    gambar_bersih_base64: padCanvas.toDataURL('image/png'),
    waktu_ms: {
      baca_gambar: 14,
      hapus_background: 0,
      crop_resize: 28,
      cnn: 0,
      grade_mutu: 12,
      total: totalMs,
    },
    is_demo_simulation: true,
  }
}
