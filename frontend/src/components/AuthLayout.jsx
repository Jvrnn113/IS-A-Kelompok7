import { motion } from 'framer-motion'
import { MangoLogo } from './MangoLogo'
import { ThemeToggle } from './ThemeToggle'
import { useAuth } from '../context/AuthContext'

export function AuthLayout({ title, subtitle, children, footer }) {
  const { isDemoMode } = useAuth()

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <div className="grid min-h-dvh lg:grid-cols-12">
        {/* Panel Brand Kiri (Desktop) */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:col-span-5 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#1DA24C]/[0.08] blur-3xl dark:bg-[#22C55E]/[0.10]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#EC5A0F]/[0.08] blur-3xl dark:bg-[#F97316]/[0.10]"
          />

          <div className="relative z-10 flex items-center justify-between">
            <MangoLogo variant="full" size="lg" />
          </div>

          <div className="relative z-10 max-w-md space-y-6">
            <h1 className="font-display text-3xl font-bold leading-tight tracking-[-0.03em] text-ink xl:text-4xl">
              Sortir mutu Mangga Harum Manis dalam hitungan detik.
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              Unggah atau potret mangga untuk menghapus latar belakang otomatis, memprediksi tingkat kematangan dengan CNN MobileNetV2, dan menilai mutu berbasis aturan Knowledge Graph.
            </p>

            <div className="grid grid-cols-3 gap-2.5 pt-2">
              {[
                { grade: 'A', label: 'Sangat Baik', tone: 'border-green-200 bg-green-50/70 text-green-800 dark:border-green-500/25 dark:bg-green-500/10 dark:text-green-300' },
                { grade: 'B', label: 'Baik', tone: 'border-orange-200 bg-orange-50/70 text-orange-800 dark:border-orange-500/25 dark:bg-orange-500/10 dark:text-orange-300' },
                { grade: 'C', label: 'Cacat / Cek', tone: 'border-red-200 bg-red-50/70 text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300' },
              ].map((item) => (
                <div
                  key={item.grade}
                  className={`rounded-2xl border p-3 ${item.tone}`}
                >
                  <p className="font-display text-xl font-extrabold">{item.grade}</p>
                  <p className="text-[11px] font-medium opacity-85">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-ink-muted">
            Mango Scan · Computer Vision &amp; Knowledge Graph
          </p>
        </aside>

        {/* Panel Form Kanan */}
        <main className="flex flex-col px-5 py-6 sm:px-8 lg:col-span-7 lg:px-14">
          <div className="flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <MangoLogo variant="full" size="md" />
            </div>
            <ThemeToggle variant="compact" />
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="card-surface rounded-3xl p-6 sm:p-8"
            >
              {isDemoMode && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                  <strong>Mode Demo Lokal:</strong> Supabase belum diisi di{' '}
                  <code className="font-mono text-[11px]">.env</code>. Anda dapat mendaftar atau masuk dengan data lokal browser.
                </div>
              )}

              <div className="mb-6 space-y-1.5">
                <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-sm text-ink-muted">{subtitle}</p>
                )}
              </div>

              {children}
            </motion.div>

            {footer && (
              <div className="mt-5 text-center text-sm text-ink-muted">{footer}</div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
