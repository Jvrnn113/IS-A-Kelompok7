import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Clock,
  Home,
  LogOut,
  Moon,
  ScanLine,
  Sun,
  User,
} from 'lucide-react'
import { MangoLogo } from './MangoLogo'
import { ThemeToggle } from './ThemeToggle'
import { ScanActionSheet } from './ScanActionSheet'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { checkMlHealth } from '../lib/mlApi'
import { getInitials } from '../lib/formatters'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/history', label: 'Riwayat', icon: Clock },
  { to: '/account', label: 'Akun', icon: User },
]

export function AppShell() {
  const { user, profile, isDemoMode, signOut } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [sheetOpen, setSheetOpen] = useState(false)
  const [pendingScanFile, setPendingScanFile] = useState(null)
  const [apiStatus, setApiStatus] = useState({ configured: false, online: false, modelLoaded: false })

  useEffect(() => {
    let active = true
    checkMlHealth().then((status) => {
      if (active) setApiStatus(status)
    })
    return () => {
      active = false
    }
  }, [])

  const handleLogout = async () => {
    try {
      await signOut()
      notify('Anda berhasil keluar dari Mango Scan.', 'success')
      navigate('/login', { replace: true })
    } catch (err) {
      notify(err?.message || 'Gagal keluar.', 'error')
    }
  }

  const handleMobileSelectFile = (file) => {
    setPendingScanFile(file)
    if (location.pathname !== '/dashboard') {
      navigate('/dashboard')
    }
  }

  const displayName = profile?.username || user?.email?.split('@')[0] || 'Pengguna'
  const initials = getInitials(displayName, user?.email)

  const statusTone = !apiStatus.configured
    ? 'bg-amber-500'
    : apiStatus.online && apiStatus.modelLoaded
      ? 'bg-[#16A34A] dark:bg-[#22C55E]'
      : apiStatus.online
        ? 'bg-orange-500'
        : 'bg-zinc-400'

  const statusText = !apiStatus.configured
    ? 'Simulasi Lokal'
    : apiStatus.online && apiStatus.modelLoaded
      ? 'AI Online'
      : apiStatus.online
        ? 'Model Kosong'
        : 'AI Standby'

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Desktop Left Sidebar (>= 768px) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-line bg-surface md:flex">
        <div className="flex h-20 items-center px-6">
          <Link to="/dashboard" className="focus-visible:rounded-lg">
            <MangoLogo variant="full" size="md" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname.startsWith(item.to)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeTabIndicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-xl border border-[#16A34A]/20 bg-[#16A34A]/10 dark:border-[#22C55E]/25 dark:bg-[#22C55E]/15"
                  />
                )}
                <Icon
                  className={`relative z-10 h-[18px] w-[18px] shrink-0 transition ${
                    isActive
                      ? 'text-[#16A34A] dark:text-[#22C55E]'
                      : 'text-ink-muted'
                  }`}
                  strokeWidth={isActive ? 2 : 1.75}
                />
                <span className="relative z-10">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-3 border-t border-line p-4">
          <div className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
              <span className={`h-2 w-2 rounded-full ${statusTone}`} />
              {statusText}
            </span>
            {isDemoMode && (
              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                Demo DB
              </span>
            )}
          </div>

          <ThemeToggle variant="pill" layoutId="sidebarThemeIndicator" />

          <Link
            to="/account"
            className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-surface-muted"
          >
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="h-9 w-9 shrink-0 rounded-full border border-line object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1DA24C]/15 font-display text-xs font-bold text-[#15803D] dark:bg-[#22C55E]/20 dark:text-[#4ADE80]">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
              <p className="truncate text-xs text-ink-muted">{user?.email}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (< 768px) */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur-md md:hidden">
        <Link to="/dashboard">
          <MangoLogo variant="full" size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <span
            title={statusText}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-muted"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusTone}`} />
            <span className="hidden sm:inline">{statusText}</span>
          </span>
          <ThemeToggle variant="compact" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="bottom-nav-offset md:ml-[248px] md:pb-12">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet
            context={{
              pendingScanFile,
              clearPendingScanFile: () => setPendingScanFile(null),
              openMobileScanner: () => setSheetOpen(true),
              apiStatus,
            }}
          />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar with Center Floating Scan Button (< 768px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-2">
          <div className="flex flex-1 items-center justify-around">
            <MobileNavTab to="/dashboard" label="Home" icon={Home} />
            <MobileNavTab to="/history" label="Riwayat" icon={Clock} />
          </div>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Pindai mangga"
            className="-mt-7 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-canvas bg-[#1DA24C] text-white shadow-elevated transition active:scale-95 dark:bg-[#22C55E] dark:text-[#0B1F12]"
          >
            <ScanLine className="h-6 w-6" strokeWidth={2} />
          </button>

          <div className="flex flex-1 items-center justify-around">
            <MobileNavTab to="/account" label="Akun" icon={User} />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-ink-muted transition active:scale-95"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-lg transition ${
                  isDark
                    ? 'bg-[#1F1B24] text-[#F4F4F6] ring-1 ring-[#3B3548]'
                    : 'bg-[#FACC15] text-[#141316]'
                }`}
              >
                {isDark ? (
                  <Moon className="h-3.5 w-3.5" strokeWidth={2} />
                ) : (
                  <Sun className="h-3.5 w-3.5" strokeWidth={2} />
                )}
              </span>
              <span>Tema</span>
            </button>
          </div>
        </div>
      </nav>

      <ScanActionSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSelectFile={handleMobileSelectFile}
      />
    </div>
  )
}

function MobileNavTab({ to, label, icon }) {
  const Icon = icon
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
          isActive
            ? 'text-[#16A34A] dark:text-[#22C55E]'
            : 'text-ink-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="h-5 w-5" strokeWidth={isActive ? 2.1 : 1.75} />
          <span>{label}</span>
          {isActive && (
            <motion.span
              layoutId="mobileActiveDot"
              className="absolute -bottom-0.5 h-1 w-4 rounded-full bg-[#16A34A] dark:bg-[#22C55E]"
            />
          )}
        </>
      )}
    </NavLink>
  )
}
