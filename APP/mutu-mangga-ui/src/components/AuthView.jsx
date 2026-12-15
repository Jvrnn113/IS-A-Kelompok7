import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import {
  USER_ROLES,
  getGoogleClientId,
  isOriginSupportedForGoogleOAuth,
  loginLocalSandbox,
  loginWithBackend,
  loginWithGoogleOAuth,
  registerLocalSandbox,
  registerWithBackend,
} from '../services/auth';

function GoogleLogo() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.11c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', barColor: 'bg-[#E4E2D8]' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Lemah', barColor: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Cukup', barColor: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Baik', barColor: 'bg-lime-600' };
  return { score: 4, label: 'Kuat', barColor: 'bg-[#15803D]' };
}

export default function AuthView({ apiUrl, onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(USER_ROLES[0]);
  const [location, setLocation] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCode, setErrorCode] = useState('');

  const googleOriginOk = isOriginSupportedForGoogleOAuth();
  const pwStrength = useMemo(() => getPasswordStrength(password), [password]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setErrorCode('');
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setErrorCode('');
    const clientId = getGoogleClientId();
    if (!clientId) {
      setErrorMsg(
        'Konfigurasi Google Sign-In belum lengkap (VITE_GOOGLE_CLIENT_ID belum diisi di .env.local).'
      );
      return;
    }

    setIsGoogleLoading(true);
    try {
      const session = await loginWithGoogleOAuth(apiUrl, clientId);
      onAuthenticated(session);
    } catch (err) {
      setErrorCode(err?.code || '');
      if (err?.code === 'BACKEND_OFFLINE') {
        setErrorMsg(
          'Layanan autentikasi sedang tidak terhubung. Silakan pastikan backend aktif atau masuk menggunakan email.'
        );
      } else if (err?.code === 'AUTH_ENDPOINT_MISSING') {
        setErrorMsg(
          'Layanan masuk dengan Google belum aktif di server saat ini.'
        );
      } else {
        setErrorMsg(err?.message || 'Gagal masuk dengan Google.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setErrorCode('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setErrorMsg('Nama lengkap minimal 2 karakter.');
        return;
      }
      if (password.length < 8) {
        setErrorMsg('Kata sandi minimal 8 karakter untuk keamanan akun.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const session =
        mode === 'register'
          ? await registerWithBackend(apiUrl, {
              name: name.trim(),
              email: cleanEmail,
              password,
              role,
              location: location.trim(),
            })
          : await loginWithBackend(apiUrl, {
              email: cleanEmail,
              password,
            });
      onAuthenticated(session);
    } catch (err) {
      setErrorCode(err?.code || '');
      if (err?.code === 'BACKEND_OFFLINE' || err?.code === 'AUTH_ENDPOINT_MISSING') {
        setErrorMsg(
          'Server autentikasi sedang offline. Anda dapat melanjutkan dengan akun lokal di perangkat ini.'
        );
      } else {
        setErrorMsg(err?.message || 'Autentikasi gagal.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalSandbox = async () => {
    setErrorMsg('');
    setErrorCode('');
    if (!email.trim() || !password) {
      setErrorMsg('Isi email dan kata sandi terlebih dahulu.');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setErrorMsg('Kata sandi minimal 8 karakter.');
      return;
    }
    setIsSubmitting(true);
    try {
      const session =
        mode === 'register'
          ? await registerLocalSandbox({
              name: name.trim() || 'Pengguna MutuMangga',
              email,
              password,
              role,
              location,
            })
          : await loginLocalSandbox({ email, password });
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memproses akun lokal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canOfferLocalFallback =
    errorCode === 'AUTH_ENDPOINT_MISSING' || errorCode === 'BACKEND_OFFLINE';

  return (
    <div className="safe-top safe-bottom flex min-h-full flex-col justify-between px-4 pt-6 pb-6">
      <div className="space-y-5">
        {/* Clean Brand Header */}
        <div className="flex items-center gap-3">
          <img
            src="/mango-mark.svg"
            alt="Logo MutuMangga"
            className="h-11 w-11 rounded-2xl shadow-xs"
          />
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#17211B]">
              MutuMangga
            </span>
            <span className="block text-xs font-medium text-[#5A665E]">
              Inspeksi Mutu Mangga Harum Manis
            </span>
          </div>
        </div>

        {/* Headline */}
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B9DFC8] bg-[#E6F4EC] px-2.5 py-1 text-[11px] font-bold text-[#156038]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Akses Petugas &amp; QC
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#17211B]">
            {mode === 'login' ? 'Masuk ke akun Anda' : 'Buat akun baru'}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#5A665E]">
            {mode === 'login'
              ? 'Masuk untuk mulai memindai kematangan mangga, melihat grade mutu, dan menyimpan riwayat sortir.'
              : 'Daftarkan akun agar seluruh hasil inspeksi dan riwayat grade tersimpan rapi untuk Anda.'}
          </p>
        </div>

        {/* Auth Card */}
        <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_2px_12px_rgba(23,33,27,0.04)]">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 rounded-2xl bg-[#F0EFE9] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`min-h-[42px] rounded-xl transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#17211B] shadow-2xs'
                  : 'text-[#5A665E]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`min-h-[42px] rounded-xl transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#17211B] shadow-2xs'
                  : 'text-[#5A665E]'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Google Sign-In */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading || isSubmitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[#D8D5C9] bg-white px-4 text-sm font-bold text-[#17211B] shadow-2xs transition-transform hover:bg-[#FAF9F6] active:scale-[0.98] disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin text-[#1B4332]" />
              ) : (
                <GoogleLogo />
              )}
              <span>
                {mode === 'login'
                  ? 'Masuk dengan Google'
                  : 'Daftar dengan Google'}
              </span>
            </button>

            {!googleOriginOk && (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                Login dengan Google memerlukan koneksi aman (<code className="font-mono">https://</code>) atau <code className="font-mono">localhost</code>. Pada jaringan Wi-Fi lokal, gunakan form email &amp; kata sandi di bawah.
              </p>
            )}
          </div>

          {/* Divider */}
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E4E2D8]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#88938B]">
              atau dengan email
            </span>
            <div className="h-px flex-1 bg-[#E4E2D8]" />
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block text-xs font-semibold text-[#39473E]"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#88938B]" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="min-h-[46px] w-full rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] pr-3.5 pl-10 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-semibold text-[#39473E]"
              >
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#88938B]" />
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="min-h-[46px] w-full rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] pr-3.5 pl-10 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-semibold text-[#39473E]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#88938B]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? 'Minimal 8 karakter'
                      : 'Masukkan kata sandi'
                  }
                  className="min-h-[46px] w-full rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] pr-11 pl-10 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#5A665E]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {mode === 'register' && password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="grid flex-1 grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 rounded-full ${
                          pwStrength.score >= step
                            ? pwStrength.barColor
                            : 'bg-[#E4E2D8]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-[#5A665E]">
                    {pwStrength.label}
                  </span>
                </div>
              )}
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-role"
                    className="mb-1 block text-xs font-semibold text-[#39473E]"
                  >
                    Peran Pengguna
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="min-h-[46px] w-full rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] px-3 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  >
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="auth-location"
                    className="mb-1 block text-xs font-semibold text-[#39473E]"
                  >
                    Lokasi / Kebun
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#88938B]" />
                    <input
                      id="auth-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Probolinggo"
                      className="min-h-[46px] w-full rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] pr-3 pl-9 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorMsg && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <p className="flex-1 leading-relaxed">{errorMsg}</p>
                </div>
                {canOfferLocalFallback && (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={handleLocalSandbox}
                      className="rounded-xl bg-[#1B4332] px-3 py-1.5 font-bold text-white active:scale-95"
                    >
                      {mode === 'register'
                        ? 'Daftar di Mode Lokal'
                        : 'Masuk di Mode Lokal'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-4 text-sm font-bold text-white shadow-xs transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : mode === 'register' ? (
                <UserPlus className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {mode === 'login' ? 'Masuk ke Aplikasi' : 'Daftar & Masuk'}
              </span>
            </button>
          </form>
        </section>
      </div>

      {/* Footer */}
      <p className="mt-6 text-center text-[11px] text-[#88938B]">
        MutuMangga · Klasifikasi Mutu Mangga Harum Manis
      </p>
    </div>
  );
}
