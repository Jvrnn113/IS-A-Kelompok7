import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ScanLine,
  Upload,
} from 'lucide-react'
import { AnalysisResultCard } from '../components/AnalysisResultCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { isMlApiConfigured, predictMangoImage } from '../lib/mlApi'
import { saveScanResult } from '../lib/scanService'

const MAX_FILE_SIZE = 15 * 1024 * 1024

export function DashboardPage() {
  const { user, profile } = useAuth()
  const { notify } = useToast()
  const { pendingScanFile, clearPendingScanFile, openMobileScanner } =
    useOutletContext() || {}

  const fileInputRef = useRef(null)
  const previewUrlRef = useRef(null)

  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedName, setSelectedName] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [stageText, setStageText] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  const runScan = useCallback(
    async (file) => {
      if (!file) return
      if (!file.type.startsWith('image/')) {
        notify('Format file tidak didukung. Pilih foto JPG, PNG, atau WEBP.', 'error')
        return
      }
      if (file.size > MAX_FILE_SIZE) {
        notify('Ukuran foto terlalu besar (maksimal 15 MB).', 'error')
        return
      }

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
      const nextPreview = URL.createObjectURL(file)
      previewUrlRef.current = nextPreview

      setPreviewUrl(nextPreview)
      setSelectedName(file.name || 'mangga.jpg')
      setResult(null)
      setSavedNotice(false)
      setError('')
      setScanning(true)
      setStageText('Menyiapkan foto mangga...')

      try {
        const prediction = await predictMangoImage(file, {
          onStage: (text) => setStageText(text),
        })
        setResult(prediction)

        if (user?.id) {
          setStageText('Menyimpan hasil ke riwayat...')
          try {
            await saveScanResult({
              userId: user.id,
              originalFile: file,
              prediction,
            })
            setSavedNotice(true)
          } catch (saveErr) {
            console.warn('Gagal simpan riwayat:', saveErr)
            notify(
              `Analisis selesai, tetapi riwayat gagal disimpan: ${saveErr?.message || 'cek kebijakan Supabase.'}`,
              'error'
            )
          }
        }
      } catch (err) {
        const message =
          err?.message || 'Terjadi kesalahan saat menganalisis foto mangga.'
        setError(message)
        notify(message, 'error')
      } finally {
        setScanning(false)
        setStageText('')
      }
    },
    [user?.id, notify]
  )

  // Tangani file yang dipilih dari tombol Scan tengah di Bottom Nav Mobile
  useEffect(() => {
    if (pendingScanFile) {
      const file = pendingScanFile
      clearPendingScanFile?.()
      runScan(file)
    }
  }, [pendingScanFile, clearPendingScanFile, runScan])

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) runScan(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) runScan(file)
  }

  const handleReset = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewUrl(null)
    setSelectedName('')
    setResult(null)
    setSavedNotice(false)
    setError('')
  }

  const firstName =
    (profile?.username || user?.email?.split('@')[0] || 'Teman')
      .trim()
      .split(/\s+/)[0]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="space-y-6"
    >
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
            Halo, {firstName}
          </h1>
          <p className="text-sm text-ink-muted">
            Pindai Mangga Harum Manis untuk mengetahui kematangan dan grade mutu secara instan.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih foto mangga dari file explorer"
        />

        {result && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-surface-muted sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
            <span>Pindai Foto Baru</span>
          </button>
        )}
      </header>

      {!isMlApiConfigured && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
          Backend ML 24/7 (<code className="font-mono text-[11px]">VITE_ML_API_URL</code>) belum diatur di <code className="font-mono text-[11px]">.env</code>. Saat ini dashboard berjalan dalam <strong>mode simulasi lokal</strong> berbasis statistik warna canvas agar alur pemindaian tetap dapat diuji.
        </div>
      )}

      {/* Grid Utama: Desktop 2 Kolom | Mobile 1 Kolom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Kolom Kiri: Area Upload / Pratinjau */}
        <section className="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
          <div className="card-surface rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink">
                Input Foto Mangga
              </h2>
              {selectedName && (
                <span className="max-w-[180px] truncate font-mono text-[11px] text-ink-muted">
                  {selectedName}
                </span>
              )}
            </div>

            {previewUrl ? (
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-muted">
                  <img
                    src={previewUrl}
                    alt="Pratinjau foto mangga"
                    className={`aspect-square w-full object-cover transition duration-300 ${
                      scanning ? 'scale-[1.02] brightness-75' : ''
                    }`}
                  />
                  {scanning && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/40 p-4 text-center text-white backdrop-blur-[2px]">
                      <Loader2 className="h-8 w-8 animate-spin text-[#FACC15]" />
                      <p className="font-display text-sm font-semibold">
                        Menganalisis mangga...
                      </p>
                      {stageText && (
                        <p className="max-w-[220px] text-xs text-white/85">
                          {stageText}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Tombol Ganti Foto adaptif Desktop / Mobile */}
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="hidden w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60 md:flex"
                >
                  <Upload className="h-4 w-4" strokeWidth={1.85} />
                  <span>Pilih Foto Lain (File Explorer)</span>
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => openMobileScanner?.()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60 md:hidden"
                >
                  <Camera className="h-4 w-4" strokeWidth={1.85} />
                  <span>Ganti Foto (Kamera / Galeri)</span>
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Dropzone -> File Explorer */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`hidden cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition md:flex ${
                    isDragging
                      ? 'border-[#1DA24C] bg-[#1DA24C]/10'
                      : 'border-line bg-surface-muted/50 hover:border-[#1DA24C]/60 hover:bg-surface-muted'
                  }`}
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DA24C]/15 text-[#1DA24C] dark:bg-[#22C55E]/20 dark:text-[#4ADE80]">
                    <Upload className="h-6 w-6" strokeWidth={1.85} />
                  </span>
                  <p className="mt-4 font-display text-base font-bold text-ink">
                    Seret &amp; lepas foto mangga
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    atau klik untuk membuka File Explorer (JPG, PNG, WEBP · maks. 15 MB)
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12]">
                    <ScanLine className="h-4 w-4" strokeWidth={2} />
                    <span>Pilih Foto Mangga</span>
                  </span>
                </div>

                {/* Mobile Compact Trigger -> Bottom Action Sheet */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface-muted/50 px-5 py-10 text-center md:hidden">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DA24C]/15 text-[#1DA24C] dark:bg-[#22C55E]/20 dark:text-[#4ADE80]">
                    <Camera className="h-6 w-6" strokeWidth={1.85} />
                  </span>
                  <p className="mt-4 font-display text-base font-bold text-ink">
                    Ambil atau Pilih Foto
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Ketuk tombol Scan hijau di bawah layar atau tombol di bawah ini untuk membuka Kamera / Galeri.
                  </p>
                  <button
                    type="button"
                    onClick={() => openMobileScanner?.()}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1DA24C] px-5 py-2.5 text-sm font-semibold text-white active:scale-95 dark:bg-[#22C55E] dark:text-[#0B1F12]"
                  >
                    <ScanLine className="h-4 w-4" strokeWidth={2} />
                    <span>Pindai Sekarang</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Panduan Foto Optimal */}
          <div className="card-surface rounded-3xl p-5">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Tips Foto Optimal
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1DA24C]" />
                <span>Gunakan pencahayaan alami yang merata dan hindari bayangan keras.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EC5A0F]" />
                <span>Tampilkan seluruh bentuk buah mangga agar pemotongan latar bersih optimal.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FACC15]" />
                <span>Latar polos memudahkan deteksi bercak gelap dan keseragaman warna kulit.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Kolom Kanan: Panel Hasil Analisis */}
        <section className="lg:col-span-7">
          {error ? (
            <div className="card-surface rounded-3xl p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                <ScanLine className="h-6 w-6" strokeWidth={1.85} />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-ink">
                Analisis Belum Berhasil
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 hidden items-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12] md:inline-flex"
              >
                <span>Coba Foto Lain</span>
              </button>
              <button
                type="button"
                onClick={() => openMobileScanner?.()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12] md:hidden"
              >
                <span>Coba Foto Lain</span>
              </button>
            </div>
          ) : result ? (
            <motion.div
              key={result.file + String(result.waktu_ms?.total)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="card-surface space-y-5 rounded-3xl p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Hasil Analisis
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Mangga Harum Manis · Resolusi asli{' '}
                    <span className="font-mono tabular-nums">
                      {result.ukuran_asli?.[0]}×{result.ukuran_asli?.[1]}
                    </span>
                  </p>
                </div>
                {savedNotice && (
                  <Link
                    to="/history"
                    className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-800 transition hover:bg-green-100 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Tersimpan di Riwayat</span>
                  </Link>
                )}
              </div>

              <AnalysisResultCard
                originalUrl={previewUrl}
                cleanUrl={result.gambar_bersih_base64}
                predictedLabel={result.kelas}
                confidence={result.keyakinan}
                grade={result.mutu?.grade}
                skorMutu={result.mutu?.skor_total}
                perluCekManual={result.mutu?.perlu_cek_manual}
                alasan={result.mutu?.alasan}
                metrikVisual={result.mutu?.metrik ? {
                  ...result.mutu.metrik,
                  skor: result.mutu.skor,
                  kontribusi: result.mutu.kontribusi,
                } : {}}
                top3={result.top3}
                mirip={result.mirip}
                waktuMs={result.waktu_ms}
                isDemoSimulation={result.is_demo_simulation}
              />
            </motion.div>
          ) : (
            <div className="card-surface flex min-h-[340px] flex-col items-center justify-center rounded-3xl p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted text-ink-muted">
                <ScanLine className="h-7 w-7" strokeWidth={1.6} />
              </div>
              <h2 className="mt-5 font-display text-lg font-bold text-ink">
                {scanning ? 'Sedang Memproses Citra...' : 'Siap Menganalisis Mangga'}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
                {scanning
                  ? stageText || 'Server AI sedang menghapus latar belakang dan menilai mutu buah.'
                  : 'Setelah Anda mengunggah foto, hasil perbandingan citra bersih, status kematangan, grade mutu, dan alasan penalaran akan tampil di sini.'}
              </p>

              {!scanning && (
                <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2.5 text-left">
                  {[
                    { step: '01', title: 'Remove BG', desc: 'Latar putih bersih' },
                    { step: '02', title: 'MobileNetV2', desc: 'Klasifikasi kematangan' },
                    { step: '03', title: 'Grade A–C', desc: 'Aturan penalaran KG' },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-line bg-surface-muted/50 p-3"
                    >
                      <p className="font-mono text-[10px] font-semibold text-[#1DA24C] dark:text-[#22C55E]">
                        {item.step}
                      </p>
                      <p className="mt-1 font-display text-xs font-bold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  )
}
