import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Camera,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Palette,
  Save,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getInitials } from '../lib/formatters'

export function AccountPage() {
  const {
    user,
    profile,
    isDemoMode,
    updateUsername,
    uploadAvatar,
    sendPasswordResetEmail,
    signOut,
  } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const avatarInputRef = useRef(null)

  const [username, setUsername] = useState(profile?.username || '')
  const [savingName, setSavingName] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  useEffect(() => {
    setUsername(profile?.username || user?.email?.split('@')[0] || '')
  }, [profile?.username, user?.email])

  const displayName = profile?.username || user?.email?.split('@')[0] || 'Pengguna'
  const initials = getInitials(displayName, user?.email)
  const isDirty = username.trim() !== (profile?.username || '').trim()

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingAvatar(true)
    try {
      await uploadAvatar(file)
      notify('Foto profil berhasil diperbarui.', 'success')
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah foto profil.', 'error')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveUsername = async (e) => {
    e.preventDefault()
    if (!isDirty) return
    setSavingName(true)
    try {
      await updateUsername(username)
      notify('Username berhasil disimpan.', 'success')
    } catch (err) {
      notify(err?.message || 'Gagal memperbarui username.', 'error')
    } finally {
      setSavingName(false)
    }
  }

  const handleSendPasswordReset = async () => {
    if (!user?.email) return
    setSendingReset(true)
    try {
      await sendPasswordResetEmail(user.email)
      setResetSent(true)
      notify(
        isDemoMode
          ? 'Mode demo: tautan simulasi ganti password siap dibuka.'
          : `Tautan ganti password telah dikirim ke ${user.email}.`,
        'success'
      )
    } catch (err) {
      notify(err?.message || 'Gagal mengirim tautan ganti password.', 'error')
    } finally {
      setSendingReset(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    notify('Anda berhasil keluar dari Mango Scan.', 'success')
    navigate('/login', { replace: true })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mx-auto max-w-2xl space-y-6"
    >
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
          Pengaturan Akun
        </h1>
        <p className="text-sm text-ink-muted">
          Kelola profil, keamanan password, dan preferensi tema Mango Scan.
        </p>
      </header>

      {/* Profil & Avatar */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative self-start">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="h-20 w-20 rounded-full border border-line object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1DA24C]/15 font-display text-2xl font-bold text-[#15803D] dark:bg-[#22C55E]/20 dark:text-[#4ADE80]">
                {initials}
              </div>
            )}

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
              aria-label="Upload foto profil"
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Ganti foto profil"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-[#EC5A0F] text-white shadow-sm transition hover:bg-[#D14D08] disabled:opacity-60"
            >
              {uploadingAvatar ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" strokeWidth={2} />
              )}
            </button>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="truncate font-display text-lg font-bold text-ink">
              {displayName}
            </h2>
            <p className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="truncate">{user?.email}</span>
            </p>
            <p className="text-xs text-ink-muted">
              {isDemoMode
                ? 'Profil tersimpan lokal di browser (mode demo).'
                : 'Klik ikon kamera untuk mengunggah foto profil ke Supabase Storage.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveUsername} className="mt-6 space-y-3 border-t border-line pt-5">
          <label htmlFor="account-username" className="block text-sm font-medium text-ink">
            Username
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id="account-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={2}
              required
              className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E]"
            />
            <button
              type="submit"
              disabled={!isDirty || savingName}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1DA24C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#22C55E] dark:text-[#0B1F12]"
            >
              {savingName ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={1.85} />
              )}
              <span>Simpan</span>
            </button>
          </div>
        </form>
      </section>

      {/* Keamanan Password */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-[#EC5A0F] dark:text-[#F97316]">
            <KeyRound className="h-5 w-5" strokeWidth={1.85} />
          </span>
          <div className="flex-1 space-y-1">
            <h2 className="font-display text-base font-bold text-ink">
              Ganti Password
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Demi keamanan, perubahan password dilakukan melalui tautan verifikasi yang dikirim ke email terdaftar (<strong>{user?.email}</strong>).
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={sendingReset}
            onClick={handleSendPasswordReset}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60"
          >
            {sendingReset ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : resetSent ? (
              <Check className="h-4 w-4 text-[#16A34A] dark:text-[#22C55E]" />
            ) : (
              <KeyRound className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>
              {resetSent ? 'Link Terkirim — Kirim Ulang' : 'Kirim Link Ganti Password'}
            </span>
          </button>

          {resetSent && isDemoMode && (
            <Link
              to={`/reset-password?demo_email=${encodeURIComponent(user?.email || '')}`}
              className="text-xs font-semibold text-[#16A34A] hover:underline dark:text-[#22C55E]"
            >
              Buka halaman reset password →
            </Link>
          )}
        </div>
      </section>

      {/* Preferensi Tema */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-ink">
              <Palette className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold text-ink">
                Tema Tampilan
              </h2>
              <p className="text-xs text-ink-muted">
                Pilih Mode Terang (kuning) atau Mode Gelap (hitam-abu-ungu).
              </p>
            </div>
          </div>
          <div className="w-full sm:w-52">
            <ThemeToggle variant="pill" layoutId="accountThemeIndicator" />
          </div>
        </div>
      </section>

      {/* Keluar */}
      <section className="card-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Sesi Akun
            </h2>
            <p className="text-xs text-ink-muted">
              Keluar dari akun Mango Scan di perangkat ini.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/60 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100/70 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.85} />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </section>
    </motion.div>
  )
}
