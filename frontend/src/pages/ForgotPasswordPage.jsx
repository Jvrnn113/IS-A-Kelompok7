import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function ForgotPasswordPage() {
  const { sendPasswordResetEmail, isDemoMode } = useAuth()
  const { notify } = useToast()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await sendPasswordResetEmail(email)
      setSent(true)
      notify(
        isDemoMode
          ? 'Mode demo: link simulasi siap dibuka.'
          : 'Tautan reset password telah dikirim ke email Anda.',
        'success'
      )
    } catch (err) {
      setError(err?.message || 'Gagal mengirim tautan reset password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Masukkan email terdaftar untuk menerima tautan pengaturan ulang password di Gmail."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Kembali ke Halaman Login</span>
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50/80 p-4 text-sm text-green-900 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-200">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A] dark:text-[#22C55E]" />
            <div className="space-y-1">
              <p className="font-semibold">Periksa Email Anda</p>
              <p className="text-xs leading-relaxed opacity-90">
                {isDemoMode ? (
                  <>
                    Karena Supabase belum dihubungkan, tidak ada email asli yang dikirim. Klik tombol di bawah untuk menguji halaman <strong>Password Baru</strong> untuk <strong>{email}</strong>.
                  </>
                ) : (
                  <>
                    Kami telah mengirim tautan reset password ke <strong>{email}</strong>. Buka kotak masuk atau folder <strong>Spam</strong> Gmail Anda lalu ikuti tautan menuju halaman password baru.
                  </>
                )}
              </p>
            </div>
          </div>

          {isDemoMode ? (
            <Link
              to={`/reset-password?demo_email=${encodeURIComponent(email.trim())}`}
              className="flex w-full items-center justify-center rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] dark:bg-[#22C55E] dark:text-[#0B1F12]"
            >
              Lanjut ke Halaman Reset Password
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setSent(false)}
              className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-muted"
            >
              Kirim Ulang ke Email Lain
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-sm font-medium text-ink">
              Email Terdaftar
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@gmail.com"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 transition focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 dark:focus:border-[#22C55E] dark:focus:ring-[#22C55E]/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DA24C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17873E] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1F12] dark:hover:bg-[#1EB254]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Mengirim...' : 'Kirim Link Reset'}</span>
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
