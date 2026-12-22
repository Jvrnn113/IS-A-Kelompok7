import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'
import { GoogleButton } from '../components/GoogleButton'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function LoginPage() {
  const { user, signInWithEmail, signInWithGoogle } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signInWithEmail({ email, password })
      notify('Selamat datang kembali di Mango Scan.', 'success')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err?.message || 'Gagal masuk. Periksa kembali email dan password Anda.')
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
      setError(err?.message || 'Gagal masuk dengan Google.')
      setGoogleLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Masuk ke Mango Scan"
      subtitle="Lanjutkan analisis kematangan dan mutu Mangga Harum Manis Anda."
      footer={
        <>
          Belum punya akun?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#16A34A] hover:underline dark:text-[#22C55E]"
          >
            Daftar sekarang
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
          <label htmlFor="login-email" className="block text-sm font-medium text-ink">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@gmail.com"
            autoComplete="email"
            required
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 transition focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E] dark:focus:ring-[#22C55E]/20"
          />
        </div>

        <div className="space-y-1.5">
          <PasswordInput
            id="login-password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#EC5A0F] hover:underline dark:text-[#F97316]"
            >
              Lupa Password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1F12] dark:hover:bg-[#1EB254]"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? 'Memproses...' : 'Masuk'}</span>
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
          label="Masuk dengan Google"
        />
      </form>
    </AuthLayout>
  )
}
