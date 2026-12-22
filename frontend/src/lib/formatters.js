export const RIPENESS_ORDER = ['Belum Matang', 'HampirMatang', 'Matang', 'TerlaluMatang']

export function normalizeRipenessKey(raw) {
  if (!raw) return 'Tidak Diketahui'
  const compact = String(raw).replace(/\s+/g, '').toLowerCase()
  if (compact === 'belummatang' || compact === 'mentah') return 'Belum Matang'
  if (compact === 'hampirmatang' || compact === 'setengahmatang') return 'HampirMatang'
  if (compact === 'matang') return 'Matang'
  if (compact === 'terlalumatang' || compact === 'busuk') return 'TerlaluMatang'
  return String(raw)
}

export function formatRipenessLabel(raw) {
  if (!raw) return 'Tidak Diketahui'
  const spaced = String(raw)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
  return spaced
}

export function getRipenessMeta(raw) {
  const key = normalizeRipenessKey(raw)
  switch (key) {
    case 'Belum Matang':
      return {
        label: 'Belum Matang',
        description: 'Masih keras dan hijau; cocok disimpan 3–5 hari di suhu ruang.',
        badgeClass:
          'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
        dotClass: 'bg-emerald-600 dark:bg-emerald-400',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
      }
    case 'HampirMatang':
      return {
        label: 'Hampir Matang',
        description: 'Mulai menguning dan harum ringan; siap dikonsumsi dalam 1–2 hari.',
        badgeClass:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
        dotClass: 'bg-amber-500 dark:bg-amber-400',
        barClass: 'bg-amber-500',
      }
    case 'Matang':
      return {
        label: 'Matang',
        description: 'Kematangan optimal dengan aroma harum manis; siap disantap.',
        badgeClass:
          'bg-green-50 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
        dotClass: 'bg-[#1DA24C] dark:bg-green-400',
        barClass: 'bg-[#1DA24C] dark:bg-green-500',
      }
    case 'TerlaluMatang':
      return {
        label: 'Terlalu Matang',
        description: 'Tekstur cenderung lunak; cocok segera diolah menjadi jus atau dessert.',
        badgeClass:
          'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
        dotClass: 'bg-[#EC5A0F] dark:bg-orange-400',
        barClass: 'bg-[#EC5A0F] dark:bg-orange-500',
      }
    default:
      return {
        label: formatRipenessLabel(raw),
        description: 'Status kematangan hasil klasifikasi model.',
        badgeClass:
          'bg-stone-100 text-stone-700 border-stone-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
        dotClass: 'bg-stone-500',
        barClass: 'bg-stone-500',
      }
  }
}

export const GRADE_FILTERS = ['Semua', 'A', 'B', 'C', 'PERLU CEK MANUAL']

export function getGradeMeta(grade) {
  const g = String(grade || '').toUpperCase().trim()
  if (g === 'A') {
    return {
      code: 'A',
      title: 'Mutu Grade A',
      subtitle: 'Kualitas sangat baik, minim bercak, warna merata.',
      solidClass: 'bg-[#16A34A] text-white dark:bg-[#22C55E] dark:text-[#0B1F12]',
      badgeClass:
        'bg-green-50 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
      ringClass: 'ring-green-500/25',
    }
  }
  if (g === 'B') {
    return {
      code: 'B',
      title: 'Mutu Grade B',
      subtitle: 'Kualitas baik dengan toleransi bercak atau variasi warna ringan.',
      solidClass: 'bg-[#EA580C] text-white dark:bg-[#F97316] dark:text-[#1E0F05]',
      badgeClass:
        'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
      ringClass: 'ring-orange-500/25',
    }
  }
  if (g === 'C') {
    return {
      code: 'C',
      title: 'Mutu Grade C',
      subtitle: 'Terdapat bercak atau ketidakseragaman warna yang signifikan.',
      solidClass: 'bg-red-600 text-white dark:bg-red-500 dark:text-white',
      badgeClass:
        'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
      ringClass: 'ring-red-500/25',
    }
  }
  return {
    code: g === 'TIDAK DAPAT DINILAI' ? '—' : '!',
    title: g || 'PERLU CEK MANUAL',
    subtitle: 'Keyakinan rendah atau bentuk/objek tidak sesuai; disarankan periksa fisik.',
    solidClass: 'bg-zinc-700 text-white dark:bg-zinc-600 dark:text-white',
    badgeClass:
      'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    ringClass: 'ring-zinc-400/25',
  }
}

export function formatPercent(value, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const num = Number(value)
  const pct = num <= 1.0001 && num >= 0 ? num * 100 : num
  return `${pct.toFixed(digits)}%`
}

export function formatScore(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return Number(value).toFixed(1)
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function classifyReason(text) {
  const s = String(text || '')
  if (s.startsWith('ATURAN KERAS:')) return 'hard_rule'
  if (s.startsWith('PERINGATAN:')) return 'warning'
  if (s.startsWith('CATATAN:')) return 'note'
  return 'info'
}

export function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/data:(.*?);base64/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/png'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export function getInitials(name, email) {
  const base = (name || email || 'MS').trim()
  const parts = base.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}
