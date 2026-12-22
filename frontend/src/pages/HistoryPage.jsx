import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Clock,
  LayoutGrid,
  List,
  Loader2,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react'
import { ScanDetailModal } from '../components/ScanDetailModal'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { deleteScanRecord, listScanHistory } from '../lib/scanService'
import {
  GRADE_FILTERS,
  formatDateTime,
  formatPercent,
  formatScore,
  getGradeMeta,
  getRipenessMeta,
  normalizeRipenessKey,
} from '../lib/formatters'

const RIPENESS_FILTER_OPTIONS = [
  { value: 'Semua', label: 'Semua Kematangan' },
  { value: 'Belum Matang', label: 'Belum Matang' },
  { value: 'HampirMatang', label: 'Hampir Matang' },
  { value: 'Matang', label: 'Matang' },
  { value: 'TerlaluMatang', label: 'Terlalu Matang' },
]

export function HistoryPage() {
  const { user } = useAuth()
  const { notify } = useToast()

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [gradeFilter, setGradeFilter] = useState('Semua')
  const [ripenessFilter, setRipenessFilter] = useState('Semua')
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid')
  const [selected, setSelected] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadHistory = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const data = await listScanHistory(user.id)
      setRecords(data)
    } catch (err) {
      setError(err?.message || 'Gagal memuat riwayat analisis.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter((item) => {
      if (gradeFilter !== 'Semua') {
        const g = String(item.grade || '').toUpperCase().trim()
        if (gradeFilter === 'PERLU CEK MANUAL') {
          if (g !== 'PERLU CEK MANUAL' && g !== 'TIDAK DAPAT DINILAI') return false
        } else if (g !== gradeFilter) {
          return false
        }
      }
      if (ripenessFilter !== 'Semua') {
        if (normalizeRipenessKey(item.predicted_label) !== ripenessFilter) return false
      }
      if (q) {
        const haystack = [
          item.predicted_label,
          item.grade,
          item.metrik_visual?.warna_nama,
          ...(item.alasan || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [records, gradeFilter, ripenessFilter, query])

  const stats = useMemo(() => {
    return {
      total: records.length,
      gradeA: records.filter((r) => String(r.grade).toUpperCase() === 'A').length,
      gradeB: records.filter((r) => String(r.grade).toUpperCase() === 'B').length,
      manual: records.filter((r) => {
        const g = String(r.grade || '').toUpperCase()
        return g === 'C' || g === 'PERLU CEK MANUAL' || g === 'TIDAK DAPAT DINILAI'
      }).length,
    }
  }, [records])

  const confirmDelete = async () => {
    if (!pendingDelete || !user?.id) return
    setDeleting(true)
    try {
      await deleteScanRecord({ userId: user.id, record: pendingDelete })
      setRecords((prev) => prev.filter((r) => r.id !== pendingDelete.id))
      if (selected?.id === pendingDelete.id) setSelected(null)
      setPendingDelete(null)
      notify('Riwayat analisis berhasil dihapus.', 'success')
    } catch (err) {
      notify(err?.message || 'Gagal menghapus riwayat.', 'error')
    } finally {
      setDeleting(false)
    }
  }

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
            Riwayat Analisis
          </h1>
          <p className="text-sm text-ink-muted">
            Semua hasil pemindaian mangga Anda tersimpan dan terurut dari yang terbaru.
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12] sm:self-auto"
        >
          <ScanLine className="h-4 w-4" strokeWidth={2} />
          <span>Scan Baru</span>
        </Link>
      </header>

      {/* Ringkasan Riwayat */}
      {records.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryCard label="Total Scan" value={stats.total} tone="neutral" />
          <SummaryCard label="Grade A" value={stats.gradeA} tone="green" />
          <SummaryCard label="Grade B" value={stats.gradeB} tone="orange" />
          <SummaryCard label="C / Cek Manual" value={stats.manual} tone="red" />
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="card-surface space-y-3 rounded-3xl p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari warna, kematangan, catatan..."
              className="w-full rounded-xl border border-line bg-surface-muted/50 py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/75 focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ripenessFilter}
              onChange={(e) => setRipenessFilter(e.target.value)}
              aria-label="Filter kematangan"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-[#16A34A] focus:outline-none"
            >
              {RIPENESS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="hidden items-center rounded-xl border border-line bg-surface-muted p-0.5 md:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan kartu"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Tampilan tabel"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'table'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        {/* Grade Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          {GRADE_FILTERS.map((grade) => {
            const active = gradeFilter === grade
            return (
              <button
                key={grade}
                type="button"
                onClick={() => setGradeFilter(grade)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-[#1DA24C] bg-[#1DA24C] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0B1F12]'
                    : 'border-line bg-surface text-ink-muted hover:border-ink-muted/50 hover:text-ink'
                }`}
              >
                {grade === 'Semua'
                  ? 'Semua Grade'
                  : grade === 'PERLU CEK MANUAL'
                    ? 'Perlu Cek Manual'
                    : `Grade ${grade}`}
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="card-surface flex items-center justify-center gap-2 rounded-3xl py-16 text-sm text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-[#1DA24C]" />
          <span>Memuat riwayat analisis...</span>
        </div>
      ) : error ? (
        <div className="card-surface rounded-3xl p-8 text-center">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            type="button"
            onClick={loadHistory}
            className="mt-4 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
          >
            Muat Ulang
          </button>
        </div>
      ) : records.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-ink-muted">
            <Clock className="h-6 w-6" strokeWidth={1.7} />
          </span>
          <h2 className="mt-4 font-display text-base font-bold text-ink">
            Belum ada riwayat analisis
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-ink-muted">
            Mulai pindai foto Mangga Harum Manis di Dashboard. Setiap hasil akan tersimpan otomatis di sini.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12]"
          >
            <ScanLine className="h-4 w-4" strokeWidth={2} />
            <span>Mulai Scan Pertama</span>
          </Link>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="card-surface rounded-3xl p-10 text-center">
          <p className="text-sm text-ink-muted">
            Tidak ada riwayat yang cocok dengan filter yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setGradeFilter('Semua')
              setRipenessFilter('Semua')
              setQuery('')
            }}
            className="mt-3 text-xs font-semibold text-[#16A34A] hover:underline dark:text-[#22C55E]"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Compact List (< 768px) */}
          <div className="space-y-3 md:hidden">
            {filteredRecords.map((item) => {
              const ripeness = getRipenessMeta(item.predicted_label)
              const gradeMeta = getGradeMeta(item.grade)
              const thumb = item.clean_image_url || item.original_image_url
              return (
                <article
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className="card-surface flex cursor-pointer items-center gap-3.5 rounded-2xl p-3 transition active:scale-[0.99]"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-white">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={ripeness.label}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-surface-muted text-ink-muted">
                        <ScanLine className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${gradeMeta.badgeClass}`}
                      >
                        {gradeMeta.code === '!' ? 'Cek Manual' : `Grade ${gradeMeta.code}`}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {formatScore(item.skor_mutu)}
                      </span>
                    </div>
                    <p className="truncate font-display text-sm font-bold text-ink">
                      {ripeness.label}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <span className="font-mono tabular-nums">
                        {formatPercent(item.confidence, 0)} yakin
                      </span>
                      <span>{formatDateTime(item.created_at)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus riwayat"
                    onClick={(e) => {
                      e.stopPropagation()
                      setPendingDelete(item)
                    }}
                    className="rounded-lg p-2 text-ink-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </article>
              )
            })}
          </div>

          {/* Desktop Grid / Table (>= 768px) */}
          {viewMode === 'grid' ? (
            <div className="hidden grid-cols-2 gap-4 md:grid lg:grid-cols-3">
              {filteredRecords.map((item) => {
                const ripeness = getRipenessMeta(item.predicted_label)
                const gradeMeta = getGradeMeta(item.grade)
                const thumb = item.clean_image_url || item.original_image_url
                return (
                  <article
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="card-surface group flex cursor-pointer flex-col overflow-hidden rounded-3xl transition hover:-translate-y-0.5 hover:border-[#1DA24C]/40"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-white">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={ripeness.label}
                          className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-surface-muted text-ink-muted">
                          <ScanLine className="h-8 w-8" />
                        </div>
                      )}
                      <span
                        className={`absolute left-3 top-3 rounded-xl px-2.5 py-1 font-display text-xs font-extrabold shadow-sm ${gradeMeta.solidClass}`}
                      >
                        {gradeMeta.code === '!' ? 'Cek' : `Grade ${gradeMeta.code}`}
                      </span>
                      <button
                        type="button"
                        aria-label="Hapus riwayat"
                        onClick={(e) => {
                          e.stopPropagation()
                          setPendingDelete(item)
                        }}
                        className="absolute right-3 top-3 rounded-xl bg-white/90 p-2 text-zinc-600 opacity-0 shadow-sm transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ripeness.badgeClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${ripeness.dotClass}`} />
                            {ripeness.label}
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {formatPercent(item.confidence, 1)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
                        <span className="font-mono tabular-nums">
                          Skor <strong className="text-ink">{formatScore(item.skor_mutu)}</strong>
                        </span>
                        <span>{formatDateTime(item.created_at)}</span>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="card-surface hidden overflow-hidden rounded-3xl md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-surface-muted/60 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Citra</th>
                      <th className="px-4 py-3">Kematangan</th>
                      <th className="px-4 py-3">Keyakinan</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-4 py-3">Skor</th>
                      <th className="px-4 py-3">Waktu Scan</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredRecords.map((item) => {
                      const ripeness = getRipenessMeta(item.predicted_label)
                      const gradeMeta = getGradeMeta(item.grade)
                      const thumb = item.clean_image_url || item.original_image_url
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelected(item)}
                          className="cursor-pointer transition hover:bg-surface-muted/50"
                        >
                          <td className="px-4 py-3">
                            <div className="h-11 w-11 overflow-hidden rounded-xl border border-line bg-white">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={ripeness.label}
                                  className="h-full w-full object-contain p-0.5"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                  <ScanLine className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ripeness.badgeClass}`}
                            >
                              {ripeness.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs tabular-nums">
                            {formatPercent(item.confidence, 1)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-bold ${gradeMeta.badgeClass}`}
                            >
                              {item.grade}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">
                            {formatScore(item.skor_mutu)}
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-muted">
                            {formatDateTime(item.created_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              aria-label="Hapus riwayat"
                              onClick={(e) => {
                                e.stopPropagation()
                                setPendingDelete(item)
                              }}
                              className="rounded-lg p-2 text-ink-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Detail Analisis */}
      <ScanDetailModal
        record={selected}
        onClose={() => setSelected(null)}
        onDelete={(rec) => setPendingDelete(rec)}
        deleting={deleting}
      />

      {/* Modal Konfirmasi Hapus */}
      <AnimatePresence>
        {pendingDelete && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.button
              type="button"
              aria-label="Batal hapus"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deleting && setPendingDelete(null)}
              className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            />
            <motion.div
              role="alertdialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="card-surface relative w-full max-w-sm rounded-3xl p-6 shadow-elevated"
            >
              <h3 className="font-display text-base font-bold text-ink">
                Hapus riwayat ini?
              </h3>
              <p className="mt-2 text-sm text-ink-muted">
                Data hasil analisis tanggal{' '}
                <strong>{formatDateTime(pendingDelete.created_at)}</strong> akan dihapus permanen.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPendingDelete(null)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-muted"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={confirmDelete}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Hapus</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function SummaryCard({ label, value, tone }) {
  const toneClass =
    tone === 'green'
      ? 'text-[#16A34A] dark:text-[#22C55E]'
      : tone === 'orange'
        ? 'text-[#EA580C] dark:text-[#F97316]'
        : tone === 'red'
          ? 'text-red-600 dark:text-red-400'
          : 'text-ink'
  return (
    <div className="card-surface rounded-2xl px-4 py-3.5">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${toneClass}`}>
        {value}
      </p>
    </div>
  )
}
