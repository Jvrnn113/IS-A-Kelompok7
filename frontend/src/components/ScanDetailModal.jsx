import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trash2, X } from 'lucide-react'
import { AnalysisResultCard } from './AnalysisResultCard'
import { formatDateTime } from '../lib/formatters'

export function ScanDetailModal({ record, onClose, onDelete, deleting = false }) {
  useEffect(() => {
    if (!record) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [record, onClose])

  return (
    <AnimatePresence>
      {record && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.button
            type="button"
            aria-label="Tutup detail riwayat"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Detail hasil analisis mangga"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-line bg-canvas shadow-elevated sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-line bg-surface px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Detail Analisis Mangga
                </h2>
                <p className="font-mono text-xs text-ink-muted">
                  {formatDateTime(record.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {onDelete && (
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => onDelete(record)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                    <span>Hapus</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup modal"
                  className="rounded-xl p-2 text-ink-muted transition hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-5">
              <AnalysisResultCard
                originalUrl={record.original_image_url}
                cleanUrl={record.clean_image_url}
                predictedLabel={record.predicted_label}
                confidence={record.confidence}
                grade={record.grade}
                skorMutu={record.skor_mutu}
                perluCekManual={record.perlu_cek_manual}
                alasan={record.alasan}
                metrikVisual={record.metrik_visual}
                top3={record.top3}
                mirip={record.mirip}
                waktuMs={record.waktu_ms}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
