import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Image as ImageIcon, X } from 'lucide-react'

export function ScanActionSheet({ open, onClose, onSelectFile }) {
  const cameraInputRef = useRef(null)
  const galleryInputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const handleChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
      onClose()
      onSelectFile(file)
    }
  }

  return (
    <>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleChange}
        className="hidden"
        aria-label="Ambil foto mangga dari kamera"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        aria-label="Pilih foto mangga dari galeri"
      />

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center md:hidden">
            <motion.button
              type="button"
              aria-label="Tutup pilihan sumber foto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Pilih sumber foto mangga"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              className="relative w-full rounded-t-3xl border-t border-line bg-surface px-5 pt-3 pb-safe shadow-elevated"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Pindai Mangga
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Pilih cara mengambil foto Mangga Harum Manis
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup"
                  className="rounded-xl p-2 text-ink-muted transition hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pb-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-surface-muted/70 p-4 text-left transition active:scale-[0.98]"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1DA24C] text-white">
                    <Camera className="h-5 w-5" strokeWidth={1.85} />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-ink">
                      Ambil Foto (Kamera)
                    </p>
                    <p className="text-xs text-ink-muted">
                      Gunakan kamera belakang untuk memotret langsung
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-surface-muted/70 p-4 text-left transition active:scale-[0.98]"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EC5A0F] text-white">
                    <ImageIcon className="h-5 w-5" strokeWidth={1.85} />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-ink">
                      Pilih dari Galeri
                    </p>
                    <p className="text-xs text-ink-muted">
                      Unggah foto JPG, PNG, atau WEBP dari penyimpanan HP
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
