export const MATURITY_META = {
  'Belum Matang': {
    label: 'Belum Matang',
    short: 'Mentah',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
    dot: 'bg-emerald-600',
    bar: 'bg-emerald-600',
    recommendation:
      'Masih keras & dominan hijau muda. Perlu pemeraman 3–5 hari pada suhu ruang sebelum konsumsi.',
  },
  HampirMatang: {
    label: 'Hampir Matang',
    short: 'Hampir Matang',
    badgeBg: 'bg-lime-50',
    badgeText: 'text-lime-800',
    badgeBorder: 'border-lime-200',
    dot: 'bg-lime-600',
    bar: 'bg-lime-600',
    recommendation:
      'Ideal untuk distribusi & stok ritel (1–2 hari menuju kematangan optimal).',
  },
  Matang: {
    label: 'Matang',
    short: 'Matang',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-200',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    recommendation:
      'Kematangan optimal dengan aroma Harum Manis kuat. Siap konsumsi & penjualan langsung.',
  },
  TerlaluMatang: {
    label: 'Terlalu Matang',
    short: 'Terlalu Matang',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-800',
    badgeBorder: 'border-orange-200',
    dot: 'bg-orange-600',
    bar: 'bg-orange-600',
    recommendation:
      'Daging buah sangat lunak dan rentan memar. Prioritaskan konsumsi segera atau olahan.',
  },
};

export function getMaturityMeta(kelas) {
  if (!kelas) {
    return {
      label: 'Tidak Diketahui',
      short: '-',
      badgeBg: 'bg-stone-100',
      badgeText: 'text-stone-700',
      badgeBorder: 'border-stone-200',
      dot: 'bg-stone-500',
      bar: 'bg-stone-500',
      recommendation: 'Kelas kematangan tidak teridentifikasi.',
    };
  }
  return (
    MATURITY_META[kelas] || {
      label: kelas,
      short: kelas,
      badgeBg: 'bg-stone-100',
      badgeText: 'text-stone-700',
      badgeBorder: 'border-stone-200',
      dot: 'bg-stone-500',
      bar: 'bg-stone-500',
      recommendation: `Terklasifikasi sebagai ${kelas}.`,
    }
  );
}

export const GRADE_META = {
  A: {
    title: 'Grade A · Mutu Prima',
    badgeText: 'A',
    pillBg: 'bg-[#E6F4EC]',
    pillText: 'text-[#156038]',
    pillBorder: 'border-[#B9DFC8]',
    accentHex: '#15803D',
    ringBg: 'bg-[#15803D]',
    summary: 'Layak pasar premium. Bercak gelap minimal (≤2%) dan warna seragam.',
  },
  B: {
    title: 'Grade B · Mutu Standar',
    badgeText: 'B',
    pillBg: 'bg-[#FEF3C7]',
    pillText: 'text-[#92400E]',
    pillBorder: 'border-[#FDE68A]',
    accentHex: '#D97706',
    ringBg: 'bg-[#D97706]',
    summary: 'Layak pasar reguler. Terdapat sedikit variasi warna atau bercak ringan.',
  },
  C: {
    title: 'Grade C · Mutu Ekonomis',
    badgeText: 'C',
    pillBg: 'bg-[#FEE2E2]',
    pillText: 'text-[#991B1B]',
    pillBorder: 'border-[#FECACA]',
    accentHex: '#DC2626',
    ringBg: 'bg-[#DC2626]',
    summary: 'Perlu sortir lanjutan / olahan. Bercak atau ketidakteraturan warna cukup tinggi.',
  },
  'PERLU CEK MANUAL': {
    title: 'Perlu Cek Manual',
    badgeText: '!',
    pillBg: 'bg-slate-100',
    pillText: 'text-slate-700',
    pillBorder: 'border-slate-300',
    accentHex: '#475569',
    ringBg: 'bg-slate-600',
    summary: 'Keyakinan model rendah atau bentuk menyimpang jauh. Verifikasi fisik disarankan.',
  },
  'TIDAK DAPAT DINILAI': {
    title: 'Tidak Dapat Dinilai',
    badgeText: '?',
    pillBg: 'bg-stone-100',
    pillText: 'text-stone-700',
    pillBorder: 'border-stone-300',
    accentHex: '#57534E',
    ringBg: 'bg-stone-500',
    summary: 'Objek mangga tidak terdeteksi jelas pada citra. Ambil ulang foto lebih dekat.',
  },
};

export function getGradeMeta(grade) {
  return GRADE_META[grade] || GRADE_META['PERLU CEK MANUAL'];
}

export const QUALITY_FACTORS = [
  {
    key: 'cacat',
    label: 'Kebersihan Kulit (Bebas Bercak)',
    maxWeight: 50,
    metricLabel: (m) =>
      m?.rasio_cacat != null ? `Bercak gelap ${(m.rasio_cacat * 100).toFixed(1)}%` : null,
  },
  {
    key: 'keyakinan',
    label: 'Keyakinan Model CNN',
    maxWeight: 20,
    metricLabel: (_, data) =>
      data?.keyakinan != null ? `Probabilitas ${(data.keyakinan * 100).toFixed(1)}%` : null,
  },
  {
    key: 'warna',
    label: 'Keseragaman Warna Kulit',
    maxWeight: 15,
    metricLabel: (m) =>
      m?.keseragaman_warna != null
        ? `Seragam ${(m.keseragaman_warna * 100).toFixed(0)}% · ${m.warna_nama || '-'}`
        : null,
  },
  {
    key: 'bentuk',
    label: 'Proporsi & Bentuk Buah',
    maxWeight: 15,
    metricLabel: (m) =>
      m?.aspect != null ? `Aspect ${m.aspect.toFixed(2)} · Extent ${(m.extent * 100).toFixed(0)}%` : null,
  },
];

export const QUALITY_RULES_GUIDE = {
  bobot: [
    { name: 'Bebas Cacat / Bercak Gelap', weight: '50%', desc: 'Toleransi ideal ≤ 1%, batas maksimal Grade A ≤ 2%, Grade B ≤ 8%.' },
    { name: 'Keyakinan Klasifikasi CNN', weight: '20%', desc: 'Minimal 60%. Di bawah 60% otomatis memicu status Perlu Cek Manual.' },
    { name: 'Keseragaman Warna Kulit', weight: '15%', desc: 'Toleransi hue ±45°. Minimal seragam 70% untuk Grade A, 50% untuk Grade B.' },
    { name: 'Bentuk & Proporsi Visual', weight: '15%', desc: 'Dibandingkan terhadap median aspect ratio & extent kelas dari Knowledge Graph.' },
  ],
  grades: [
    { grade: 'A', range: 'Skor ≥ 80', req: 'Bercak ≤ 2% dan keseragaman warna ≥ 70%.' },
    { grade: 'B', range: 'Skor 60 – 79.9', req: 'Bercak ≤ 8% dan keseragaman warna ≥ 50%.' },
    { grade: 'C', range: 'Skor < 60', req: 'Atau bercak > 8%, seragam < 50%, atau warna dominan coklat/hitam.' },
  ],
};

export function formatUtcTimestamp(ts) {
  if (!ts) return '-';
  // SQLite CURRENT_TIMESTAMP format: "YYYY-MM-DD HH:MM:SS" (UTC)
  const iso = ts.includes('T') ? ts : ts.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return ts;

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Generates a realistic offline demo image + response matching Colab FastAPI
 * schema so the user can test every interaction on mobile even if Colab sleeps.
 */
export async function buildDemoPrediction(sourceFile) {
  const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224">
    <rect width="224" height="224" fill="#FFFFFF"/>
    <defs>
      <radialGradient id="m" cx="42%" cy="38%" r="58%">
        <stop offset="0%" stop-color="#84CC16"/>
        <stop offset="55%" stop-color="#4D7C0F"/>
        <stop offset="100%" stop-color="#365314"/>
      </radialGradient>
    </defs>
    <path d="M138 38C115 38 96 52 88 73C68 78 52 99 52 128C52 162 76 186 112 186C150 186 172 154 172 110C172 70 158 38 138 38Z" fill="url(#m)"/>
    <ellipse cx="102" cy="86" rx="14" ry="8" transform="rotate(-25 102 86)" fill="#BEF264" opacity="0.4"/>
  </svg>`;
  const cleanB64 = `data:image/svg+xml;base64,${btoa(sampleSvg)}`;

  await new Promise((r) => setTimeout(r, 1400));

  return {
    _isDemo: true,
    file: sourceFile?.name || 'contoh_harum_manis.jpg',
    ukuran_asli: [1080, 1440],
    kelas: 'Matang',
    keyakinan: 0.874,
    top3: [
      ['Matang', 0.874],
      ['HampirMatang', 0.098],
      ['TerlaluMatang', 0.021],
    ],
    mirip: [
      { image_id: 104, file: 'IMG-312.jpeg', label: 'Matang', kemiripan: 0.9182 },
      { image_id: 118, file: 'IMG-326.jpeg', label: 'Matang', kemiripan: 0.8841 },
      { image_id: 72, file: 'IMG-281.jpeg', label: 'HampirMatang', kemiripan: 0.8105 },
    ],
    mutu: {
      grade: 'A',
      skor_total: 88.2,
      skor: {
        warna: 0.912,
        cacat: 0.945,
        bentuk: 0.867,
        keyakinan: 0.783,
      },
      kontribusi: {
        warna: 13.68,
        cacat: 47.25,
        bentuk: 13.01,
        keyakinan: 14.26,
      },
      metrik: {
        objek_terdeteksi: true,
        keseragaman_warna: 0.824,
        rasio_cacat: 0.016,
        aspect: 0.742,
        extent: 0.761,
        warna_nama: 'hijau',
        rasio_luas_objek: 0.514,
      },
      alasan: [
        'Keseragaman warna 82% (baik).',
        'Bercak gelap 1.6% dari area objek (baik).',
        "Bentuk menyimpang 5% dari bentuk khas kelas 'Matang' (baik).",
        'Keyakinan klasifikasi 87% (sedang).',
        "Warna dominan 'hijau' sesuai profil Knowledge Graph kelas ('hijau').",
      ],
      perlu_cek_manual: false,
    },
    waktu_ms: {
      baca_gambar: 18.4,
      hapus_background: 1840.2,
      crop_resize: 24.7,
      cnn: 142.6,
      grade_mutu: 31.5,
      total: 2057.4,
    },
    image_id: 999,
    _inference_id: 999,
    gambar_bersih_base64: cleanB64,
  };
}
