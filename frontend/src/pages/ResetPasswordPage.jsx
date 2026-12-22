import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function ResetPasswordPage() {
  const { user, loading, isDemoMode, isPasswordRecovery, updatePassword } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const demoEmail = searchParams.get('demo_email') || user?.email || ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const canReset = isDemoMode || Boolean(user) || isPasswordRecovery

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password baru minimal 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password baru tidak cocok.')
      return
    }

    setSubmitting(true)
    try {
      await updatePassword(password, demoEmail)
      notify('Password berhasil diperbarui! Silakan masuk dengan password baru.', 'success')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err?.message || 'Gagal memperbarui password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Buat Password Baru"
      subtitle="Masukkan password baru yang kuat untuk mengamankan akun Mango Scan Anda."
      footer={
        <Link to="/login" className="font-medium text-ink-muted hover:text-ink">
          Kembali ke Login
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Memverifikasi tautan reset...</span>
        </div>
      ) : !canReset ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50/80 p-4 text-xs text-orange-900 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-200">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-orange-600 dark:text-orange-400" />
            <p className="leading-relaxed">
              Tautan reset password tidak valid atau sudah kedaluwarsa. Minta tautan baru melalui halaman Lupa Password.
            </p>
          </div>
          <Link
            to="/forgot-password"
            className="flex w-full items-center justify-center rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12]"
          >
            Minta Link Reset Baru
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          <PasswordInput
            id="new-password"
            label="Password Baru"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            helper="Minimal 6 karakter."
          />

          <PasswordInput
            id="confirm-new-password"
            label="Konfirmasi Password Baru"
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
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1F12] dark:hover:bg-[#1EB254]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Menyimpan...' : 'Simpan Password Baru'}</span>
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
