import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import AuthView from './AuthView';
import {
  USER_ROLES,
  updateBackendProfile,
  updateLocalSandboxProfile,
} from '../services/auth';

function getInitials(name, email) {
  const source = (name || email || 'MM').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AccountView({
  apiUrl,
  session,
  historyItems,
  onAuthenticated,
  onSessionUpdated,
  onLogout,
}) {
  const user = session?.user;
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editRole, setEditRole] = useState(user?.role || USER_ROLES[0]);
  const [editLocation, setEditLocation] = useState(user?.location || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');

  const stats = useMemo(() => {
    const total = historyItems.length;
    const gradeA = historyItems.filter((i) => i.grade === 'A').length;
    const scored = historyItems.filter((i) => typeof i.skor_mutu === 'number');
    const avg =
      scored.length > 0
        ? scored.reduce((s, i) => s + i.skor_mutu, 0) / scored.length
        : null;
    return { total, gradeA, avg };
  }, [historyItems]);

  if (!user) {
    return <AuthView apiUrl={apiUrl} onAuthenticated={onAuthenticated} />;
  }

  const startEditing = () => {
    setEditName(user.name || '');
    setEditRole(user.role || USER_ROLES[0]);
    setEditLocation(user.location || '');
    setSaveFeedback('');
    setIsEditing(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (editName.trim().length < 2) return;
    setIsSaving(true);
    setSaveFeedback('');

    const patch = {
      name: editName.trim(),
      role: editRole,
      location: editLocation.trim(),
    };

    try {
      const updatedSession =
        session.mode === 'colab' && session.accessToken
          ? await updateBackendProfile(apiUrl, session.accessToken, patch)
          : updateLocalSandboxProfile(patch);
      onSessionUpdated(updatedSession);
      setIsEditing(false);
      setSaveFeedback('Profil berhasil diperbarui.');
    } catch (err) {
      setSaveFeedback(err?.message || 'Gagal menyimpan profil.');
    } finally {
      setIsSaving(false);
    }
  };

  const isGoogleUser = user.auth_provider === 'google';
  const isLocalSandbox = session.mode === 'local';

  return (
    <div className="space-y-4 pb-6">
      {/* Profile Identity Card */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-2xl border border-[#E4E2D8] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1B4332] text-base font-extrabold text-white">
                {getInitials(user.name, user.email)}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold text-[#17211B]">
                {user.name}
              </h2>
              <p className="truncate text-xs text-[#5A665E]">{user.email}</p>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isGoogleUser
                      ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-200'
                      : 'bg-[#E9F3ED] text-[#156038]'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {isGoogleUser ? 'Akun Google' : 'Akun Email'}
                </span>

                {isLocalSandbox && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                    Mode Lokal
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={startEditing}
              aria-label="Edit profil"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E2D8] bg-[#F7F6F2] text-[#17211B] active:scale-95"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Role & Location summary or Edit Form */}
        {!isEditing ? (
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-2xl bg-[#F7F6F2] p-3">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#88938B]">
                <UserIcon className="h-3 w-3" />
                Peran
              </span>
              <p className="mt-1 font-semibold text-[#17211B]">
                {user.role || 'Petani / Kebun'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F6F2] p-3">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#88938B]">
                <MapPin className="h-3 w-3" />
                Lokasi / Kebun
              </span>
              <p className="mt-1 truncate font-semibold text-[#17211B]">
                {user.location || 'Belum diatur'}
              </p>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSaveProfile}
            className="mt-4 space-y-3 border-t border-[#E4E2D8] pt-3.5"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39473E]">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#D8D5C9] bg-[#F7F6F2] px-3 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39473E]">
                Peran
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#D8D5C9] bg-[#F7F6F2] px-3 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39473E]">
                Lokasi / Kebun
              </label>
              <input
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                placeholder="Contoh: Kab. Probolinggo"
                className="min-h-[42px] w-full rounded-xl border border-[#D8D5C9] bg-[#F7F6F2] px-3 text-sm text-[#17211B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-4 text-xs font-bold text-white active:scale-95 disabled:opacity-60"
              >
                {isSaving ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Simpan Profil
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="min-h-[42px] rounded-xl border border-[#E4E2D8] bg-[#F7F6F2] px-4 text-xs font-semibold text-[#5A665E]"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {saveFeedback && (
          <p className="mt-2.5 text-xs font-medium text-[#15803D]">
            {saveFeedback}
          </p>
        )}
      </section>

      {/* Account Activity Metrics */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <h3 className="text-sm font-bold text-[#17211B]">
          Ringkasan Aktivitas Akun
        </h3>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="text-[11px] text-[#5A665E]">Inspeksi</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#17211B] tabular-nums">
              {stats.total}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="text-[11px] text-[#5A665E]">Grade A</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#15803D] tabular-nums">
              {stats.gradeA}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="text-[11px] text-[#5A665E]">Rata Skor</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#1B4332] tabular-nums">
              {stats.avg != null ? stats.avg.toFixed(1) : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={onLogout}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 transition-transform active:scale-[0.98]"
      >
        <LogOut className="h-4 w-4" />
        Keluar dari Akun
      </button>
    </div>
  );
}
