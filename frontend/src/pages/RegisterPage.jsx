import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'
import { GoogleButton } from '../components/GoogleButton'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function RegisterPage() {
  const { user, signUpWithEmail, signInWithGoogle } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [needsConfirm, setNeedsConfirm] = useState(false)

  if (user && !needsConfirm) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (username.trim().length < 2) {
      setError('Username minimal 2 karakter.')
      return
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setSubmitting(true)
    try {
      const res = await signUpWithEmail({ username, email, password })
      if (res?.needsEmailConfirm) {
        setNeedsConfirm(true)
        notify('Akun dibuat! Cek kotak masuk email Anda untuk verifikasi.', 'success')
      } else {
        notify('Akun berhasil dibuat. Selamat datang di Mango Scan!', 'success')
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err?.message || 'Gagal mendaftar. Silakan coba kembali.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      const res = await signInWithGoogle()
      if (res?.demo) {
        notify('Masuk sebagai Pengguna Demo lokal.', 'success')
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err?.message || 'Gagal mendaftar dengan Google.')
      setGoogleLoading(false)
    }
  }

  if (needsConfirm) {
    return (
      <AuthLayout
        title="Konfirmasi Email Anda"
        subtitle="Satu langkah lagi sebelum mulai memindai mangga."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50/70 p-4 text-sm text-green-900 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A] dark:text-[#22C55E]" />
            <p className="leading-relaxed">
              Kami telah mengirim tautan konfirmasi ke <strong>{email}</strong>. Periksa kotak masuk atau folder spam Gmail Anda, lalu klik tautan tersebut untuk mengaktifkan akun.
            </p>
          </div>
          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12]"
          >
            Kembali ke Halaman Login
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Buat Akun Baru"
      subtitle="Simpan riwayat analisis dan kelola mutu mangga Anda di mana saja."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#16A34A] hover:underline dark:text-[#22C55E]"
          >
            Masuk di sini
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="register-username" className="block text-sm font-medium text-ink">
            Username
          </label>
          <input
            id="register-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            autoComplete="name"
            required
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 transition focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E] dark:focus:ring-[#22C55E]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-sm font-medium text-ink">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@gmail.com"
            autoComplete="email"
            required
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 transition focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E] dark:focus:ring-[#22C55E]/20"
          />
        </div>

        <PasswordInput
          id="register-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          helper="Minimal 6 karakter."
        />

        <PasswordInput
          id="register-confirm"
          label="Konfirmasi Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          error={
            confirmPassword && confirmPassword !== password
              ? 'Password belum cocok.'
              : ''
          }
        />

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1F12] dark:hover:bg-[#1EB254]"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? 'Mendaftarkan...' : 'Daftar'}</span>
        </button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-line" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-surface px-3 text-xs text-ink-muted">atau</span>
          </div>
        </div>

        <GoogleButton
          onClick={handleGoogle}
          loading={googleLoading}
          label="Daftar dengan Google"
        />
      </form>
    </AuthLayout>
  )
}
