import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  ShieldAlert,
  Sparkles,
  Timer,
} from 'lucide-react'
import {
  classifyReason,
  formatPercent,
  formatRipenessLabel,
  formatScore,
  getGradeMeta,
  getRipenessMeta,
} from '../lib/formatters'

const SCORE_LABELS = [
  { key: 'cacat', label: 'Bebas Bercak', max: 50 },
  { key: 'keyakinan', label: 'Keyakinan AI', max: 20 },
  { key: 'warna', label: 'Keseragaman Warna', max: 15 },
  { key: 'bentuk', label: 'Proporsi Bentuk', max: 15 },
]

export function AnalysisResultCard({
  originalUrl,
  cleanUrl,
  predictedLabel,
  confidence,
  grade,
  skorMutu,
  perluCekManual = false,
  alasan = [],
  metrikVisual = {},
  top3 = [],
  mirip = [],
  waktuMs = {},
  isDemoSimulation = false,
  compact = false,
}) {
  const [imageTab, setImageTab] = useState(cleanUrl ? 'compare' : 'original')
  const [showTiming, setShowTiming] = useState(false)

  const ripeness = getRipenessMeta(predictedLabel)
  const gradeMeta = getGradeMeta(grade)
  const skor = metrikVisual?.skor || {}
  const kontribusi = metrikVisual?.kontribusi || {}
  const resolvedMirip = mirip?.length ? mirip : metrikVisual?.mirip || []
  const resolvedWaktu = Object.keys(waktuMs || {}).length
    ? waktuMs
    : metrikVisual?.waktu_ms || {}
  const showDemoTag = isDemoSimulation || Boolean(metrikVisual?.is_demo_simulation)

  const hasTiming = Object.keys(resolvedWaktu).length > 0

  return (
    <div className="space-y-5">
      {showDemoTag && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.85} />
          <p className="leading-relaxed">
            <strong>Simulasi Lokal:</strong> Hasil ini dihitung dari statistik warna piksel di browser karena{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-500/20">
              VITE_ML_API_URL
            </code>{' '}
            belum terhubung ke Hugging Face Space Gradio (MobileNetV2 + rembg).
          </p>
        </div>
      )}

      {/* Perbandingan Foto Asli vs Foto Bersih */}
      {(originalUrl || cleanUrl) && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              Pratinjau Citra
            </h3>
            {originalUrl && cleanUrl && (
              <div className="inline-flex rounded-xl border border-line bg-surface-muted p-0.5 text-xs">
                {[
                  { id: 'compare', label: 'Bandingan' },
                  { id: 'original', label: 'Asli' },
                  { id: 'clean', label: 'Bersih' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setImageTab(tab.id)}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      imageTab === tab.id
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {imageTab === 'compare' && originalUrl && cleanUrl ? (
            <div className="grid grid-cols-2 gap-3">
              <ImageFrame src={originalUrl} label="Foto Asli" alt="Foto mangga asli" />
              <ImageFrame
                src={cleanUrl}
                label="Foto Bersih"
                alt="Foto mangga tanpa latar belakang"
                whiteBg
              />
            </div>
          ) : imageTab === 'clean' && cleanUrl ? (
            <ImageFrame
              src={cleanUrl}
              label="Foto Bersih (Latar Putih)"
              alt="Foto mangga bersih"
              whiteBg
              tall
            />
          ) : originalUrl ? (
            <ImageFrame
              src={originalUrl}
              label="Foto Asli"
              alt="Foto mangga asli"
              tall
            />
          ) : null}
        </div>
      )}

      {/* Ringkasan Utama: Grade Mutu + Kematangan */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface-muted/60 p-4 sm:col-span-5">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-3xl font-extrabold ring-4 ${gradeMeta.solidClass} ${gradeMeta.ringClass}`}
          >
            {gradeMeta.code}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Grade Mutu
            </p>
            <p className="font-display text-base font-bold leading-tight text-ink">
              {gradeMeta.title}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              Skor {formatScore(skorMutu)} / 100
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-2xl border border-line bg-surface-muted/60 p-4 sm:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${ripeness.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${ripeness.dotClass}`} />
              {ripeness.label}
            </span>
            <span className="font-mono text-sm font-semibold text-ink tabular-nums">
              {formatPercent(confidence, 1)}
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-line">
            <div
              className={`h-full rounded-full transition-all duration-500 ${ripeness.barClass}`}
              style={{ width: `${Math.min(100, Math.max(0, Number(confidence || 0) * 100))}%` }}
            />
          </div>

          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            {perluCekManual
              ? 'Disarankan melakukan inspeksi visual manual sebelum penyortiran akhir.'
              : ripeness.description}
          </p>
        </div>
      </div>

      {/* Top-3 Probabilitas Kematangan */}
      {top3?.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Distribusi Keyakinan Kelas (Top-3)
          </h4>
          <div className="mt-3 space-y-2.5">
            {top3.map(([label, prob], idx) => {
              const pct = Math.min(100, Math.max(0, Number(prob || 0) * 100))
              return (
                <div key={`${label}_${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={idx === 0 ? 'font-semibold text-ink' : 'text-ink-muted'}>
                      {formatRipenessLabel(label)}
                    </span>
                    <span className="font-mono text-ink-muted tabular-nums">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        idx === 0
                          ? 'bg-[#1DA24C] dark:bg-[#22C55E]'
                          : 'bg-ink-muted/35'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Metrik Visual + Kontribusi Skor */}
      <div className={`grid grid-cols-1 gap-4 ${compact ? '' : 'lg:grid-cols-2'}`}>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Metrik Visual
          </h4>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <MetricTile
              label="Keseragaman Warna"
              value={formatPercent(metrikVisual?.keseragaman_warna, 0)}
            />
            <MetricTile
              label="Bercak Gelap"
              value={formatPercent(metrikVisual?.rasio_cacat, 1)}
            />
            <MetricTile
              label="Warna Dominan"
              value={
                metrikVisual?.warna_nama
                  ? metrikVisual.warna_nama.charAt(0).toUpperCase() +
                    metrikVisual.warna_nama.slice(1)
                  : '—'
              }
            />
            <MetricTile
              label="Rasio Bentuk"
              value={
                metrikVisual?.aspect
                  ? Number(metrikVisual.aspect).toFixed(2)
                  : '—'
              }
            />
          </div>
        </div>

        {Object.keys(kontribusi).length > 0 && (
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Komponen Skor Mutu
            </h4>
            <div className="mt-3 space-y-2.5">
              {SCORE_LABELS.map(({ key, label, max }) => {
                const value = Number(kontribusi[key] ?? 0)
                const ratio = Math.min(100, Math.max(0, (value / max) * 100))
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{label}</span>
                      <span className="font-mono font-medium text-ink tabular-nums">
                        {value.toFixed(1)}
                        <span className="text-ink-muted">/{max}</span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          Number(skor[key] ?? ratio / 100) >= 0.8
                            ? 'bg-[#16A34A] dark:bg-[#22C55E]'
                            : Number(skor[key] ?? ratio / 100) >= 0.5
                              ? 'bg-[#EA580C] dark:bg-[#F97316]'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Alasan Penalaran Knowledge Graph */}
      {alasan?.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#EC5A0F] dark:text-[#F97316]" strokeWidth={1.85} />
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Alasan Penalaran Mutu (Knowledge Graph)
            </h4>
          </div>
          <ul className="mt-3 space-y-2">
            {alasan.map((item, idx) => {
              const kind = classifyReason(item)
              if (kind === 'hard_rule') {
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-900 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200"
                  >
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" strokeWidth={2} />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                )
              }
              if (kind === 'warning') {
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50/80 px-3 py-2 text-xs text-orange-900 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-200"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400" strokeWidth={2} />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                )
              }
              if (kind === 'note') {
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-muted/70 px-3 py-2 text-xs text-ink-muted"
                  >
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                )
              }
              return (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-ink">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A] dark:text-[#22C55E]"
                    strokeWidth={2}
                  />
                  <span className="leading-relaxed">{item}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Referensi Gambar Mirip (Top-3) */}
      {resolvedMirip?.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Kemiripan Data Referensi (Top-3)
          </h4>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {resolvedMirip.map((ref, idx) => (
              <div
                key={`${ref.image_id}_${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/50 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink" title={ref.file}>
                    {ref.file}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {formatRipenessLabel(ref.label)}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-[#16A34A] tabular-nums dark:text-[#22C55E]">
                  {formatPercent(ref.kemiripan, 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Waktu Pemrosesan (Collapsible) */}
      {hasTiming && (
        <div className="rounded-2xl border border-line bg-surface-muted/40">
          <button
            type="button"
            onClick={() => setShowTiming((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-xs text-ink-muted transition hover:text-ink"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Timer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Waktu pemrosesan:
              <span className="font-mono font-semibold text-ink tabular-nums">
                {resolvedWaktu.total ? `${Math.round(resolvedWaktu.total)} ms` : '—'}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${showTiming ? 'rotate-180' : ''}`}
              strokeWidth={1.75}
            />
          </button>
          {showTiming && (
            <div className="grid grid-cols-2 gap-2 border-t border-line px-4 py-3 text-[11px] sm:grid-cols-3">
              {[
                ['Baca Gambar', resolvedWaktu.baca_gambar],
                ['Remove BG', resolvedWaktu.hapus_background],
                ['Crop & Resize', resolvedWaktu.crop_resize],
                ['CNN MobileNetV2', resolvedWaktu.cnn],
                ['Grade Mutu', resolvedWaktu.grade_mutu],
                ['Total', resolvedWaktu.total],
              ].map(([label, ms]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">{label}</span>
                  <span className="font-mono text-ink tabular-nums">
                    {ms !== undefined ? `${ms} ms` : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ImageFrame({ src, label, alt, whiteBg = false, tall = false }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div
        className={`relative flex items-center justify-center overflow-hidden ${
          tall ? 'aspect-[4/3] max-h-72 w-full' : 'aspect-square w-full'
        } ${whiteBg ? 'checker-white' : 'bg-surface-muted'}`}
      >
        <img
          src={src}
          alt={alt}
          className={`h-full w-full ${whiteBg ? 'object-contain p-2' : 'object-cover'}`}
        />
        <span className="absolute bottom-2 left-2 rounded-lg bg-[#141316]/75 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          {label}
        </span>
      </div>
    </div>
  )
}

function MetricTile({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/50 px-3 py-2.5">
      <p className="text-[11px] text-ink-muted">{label}</p>
      <p className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums">
        {value}
      </p>
    </div>
  )
}
