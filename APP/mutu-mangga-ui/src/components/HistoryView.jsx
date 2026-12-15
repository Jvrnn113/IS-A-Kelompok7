import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import {
  formatUtcTimestamp,
  getGradeMeta,
  getMaturityMeta,
} from '../utils/mangoDomain';

const FILTERS = [
  { id: 'ALL', label: 'Semua' },
  { id: 'A', label: 'Grade A' },
  { id: 'B', label: 'Grade B' },
  { id: 'C', label: 'Grade C' },
  { id: 'MANUAL', label: 'Cek Manual' },
];

export default function HistoryView({
  items,
  isLoading,
  errorMsg,
  onRefresh,
}) {
  const [filter, setFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);

  const stats = useMemo(() => {
    const total = items.length;
    const scored = items.filter((i) => typeof i.skor_mutu === 'number');
    const avgScore =
      scored.length > 0
        ? scored.reduce((sum, i) => sum + i.skor_mutu, 0) / scored.length
        : null;
    const gradeA = items.filter((i) => i.grade === 'A').length;
    return { total, avgScore, gradeA };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return items;
    if (filter === 'MANUAL') {
      return items.filter(
        (i) => i.perlu_cek_manual || i.grade === 'PERLU CEK MANUAL'
      );
    }
    return items.filter((i) => i.grade === filter);
  }, [items, filter]);

  return (
    <div className="space-y-4 pb-6">
      {/* Header & Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#17211B]">Riwayat Inspeksi</h2>
          <p className="text-xs text-[#5A665E]">
            Catatan hasil sortir mangga Anda
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E4E2D8] bg-white px-3 py-1.5 text-xs font-bold text-[#17211B] shadow-2xs active:scale-95 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-[#E4E2D8] bg-white p-3">
          <p className="text-[11px] font-medium text-[#5A665E]">Total Sampel</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#17211B] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E2D8] bg-white p-3">
          <p className="text-[11px] font-medium text-[#5A665E]">Rata-rata Skor</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#1B4332] tabular-nums">
            {stats.avgScore != null ? stats.avgScore.toFixed(1) : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E2D8] bg-white p-3">
          <p className="text-[11px] font-medium text-[#5A665E]">Grade A</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#15803D] tabular-nums">
            {stats.gradeA}
          </p>
        </div>
      </div>

      {/* Horizontal Filter Chips */}
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              filter === f.id
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#E4E2D8] bg-white text-[#5A665E]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="flex-1">
              <p className="font-bold">Riwayat Belum Dapat Dimuat</p>
              <p className="mt-1 leading-relaxed text-amber-900">{errorMsg}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="mt-2.5 rounded-xl bg-white px-3 py-1.5 font-bold text-amber-900 ring-1 ring-amber-300 active:scale-95"
              >
                Coba Muat Ulang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading && items.length === 0 ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-22 animate-pulse rounded-2xl border border-[#E4E2D8] bg-white/70"
            />
          ))}
        </div>
      ) : filtered.length === 0 && !errorMsg ? (
        <div className="rounded-3xl border border-[#E4E2D8] bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F0EFE9] text-[#5A665E]">
            <Database className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#17211B]">
            Belum Ada Data Riwayat
          </p>
          <p className="mt-1 text-xs text-[#5A665E]">
            {filter === 'ALL'
              ? 'Hasil pemeriksaan mangga yang terhubung ke Colab akan tercatat otomatis di sini.'
              : 'Tidak ada sampel yang cocok dengan filter ini.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const key = `${item._isDemo ? 'demo' : 'srv'}-${item.inference_id}`;
            const isOpen = expandedId === key;
            const gradeMeta = getGradeMeta(item.grade);
            const maturityMeta = getMaturityMeta(item.kelas);

            return (
              <article
                key={key}
                className="overflow-hidden rounded-2xl border border-[#E4E2D8] bg-white shadow-[0_1px_2px_rgba(23,33,27,0.03)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : key)}
                  className="flex w-full items-center justify-between gap-3 p-3.5 text-left active:bg-[#F7F6F2]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border font-mono text-base font-extrabold ${gradeMeta.pillBg} ${gradeMeta.pillText} ${gradeMeta.pillBorder}`}
                    >
                      {gradeMeta.badgeText}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#17211B]">
                          {maturityMeta.label}
                        </span>
                        {item._isDemo && (
                          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            DEMO
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5A665E]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {item._isDemo
                            ? 'Sesi lokal'
                            : formatUtcTimestamp(item.created_at)}
                        </span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {item.keyakinan != null
                            ? `${(item.keyakinan * 100).toFixed(0)}% yakin`
                            : '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <span className="block font-mono text-sm font-bold text-[#17211B] tabular-nums">
                        {item.skor_mutu != null ? item.skor_mutu.toFixed(1) : '—'}
                      </span>
                      <span className="block text-[10px] text-[#88938B]">skor</span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#88938B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#88938B]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#E4E2D8] bg-[#FAF9F6] px-3.5 py-3 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-[#5A665E]">
                      <span>ID Inferensi: #{item.inference_id}</span>
                      <span>Image ID: #{item.image_id}</span>
                    </div>

                    {item.perlu_cek_manual && (
                      <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 font-medium text-amber-900 ring-1 ring-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        Ditandai perlu cek manual petugas
                      </div>
                    )}

                    {Array.isArray(item.alasan) && item.alasan.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 text-[#39473E]">
                        {item.alasan.map((line, idx) => (
                          <li key={idx} className="leading-relaxed">
                            • {line}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
