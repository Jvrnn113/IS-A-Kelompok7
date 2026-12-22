import { motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export function ThemeToggle({ variant = 'pill', layoutId = 'themeToggleIndicator' }) {
  const { isDark, setTheme, toggleTheme } = useTheme()

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
        title={isDark ? 'Mode Gelap aktif — klik untuk Mode Terang' : 'Mode Terang aktif — klik untuk Mode Gelap'}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 ${
          isDark
            ? 'border-[#3A3347] bg-[#1F1B24] text-[#F4F4F6] hover:bg-[#292431]'
            : 'border-[#EAB308]/50 bg-[#FACC15] text-[#141316] hover:bg-[#F5C108]'
        }`}
      >
        {isDark ? (
          <Moon className="h-4 w-4" strokeWidth={1.9} />
        ) : (
          <Sun className="h-4 w-4" strokeWidth={2} />
        )}
      </button>
    )
  }

  return (
    <div
      role="group"
      aria-label="Pilih tema tampilan"
      className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-muted p-1"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={!isDark}
        className={`relative flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
          !isDark ? 'text-[#141316]' : 'text-ink-muted hover:text-ink'
        }`}
      >
        {!isDark && (
          <motion.span
            layoutId={layoutId}
            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
            className="absolute inset-0 rounded-lg bg-[#FACC15] shadow-sm"
          />
        )}
        <Sun className="relative z-10 h-3.5 w-3.5" strokeWidth={2} />
        <span className="relative z-10">Terang</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={isDark}
        className={`relative flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
          isDark ? 'text-[#F4F4F6]' : 'text-ink-muted hover:text-ink'
        }`}
      >
        {isDark && (
          <motion.span
            layoutId={layoutId}
            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
            className="absolute inset-0 rounded-lg border border-[#3B3548] bg-[#1F1B24] shadow-sm"
          />
        )}
        <Moon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.9} />
        <span className="relative z-10">Gelap</span>
      </button>
    </div>
  )
}
