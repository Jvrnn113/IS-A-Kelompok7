import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Info,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  QUALITY_FACTORS,
  getGradeMeta,
  getMaturityMeta,
} from '../utils/mangoDomain';

function ScoreArc({ score, accentHex }) {
  const safeScore = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0;
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeScore / 100);

  return (
    <div className="relative flex h-22 w-22 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#ECEAE2"
          strokeWidth="7"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={accentHex}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={score == null ? circumference : dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold tracking-tight text-[#17211B] tabular-nums">
          {score != null ? score.toFixed(0) : '—'}
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#6E7A72]">
          / 100
        </span>
      </div>
    </div>
  );
}

function classifyReason(text) {
  if (text.startsWith('ATURAN KERAS:')) {
    return {
      tone: 'border-l-red-500 bg-red-50/70 text-red-950',
      icon: ShieldAlert,
      iconColor: 'text-red-600',
    };
  }
  if (text.startsWith('PERINGATAN:')) {
    return {
      tone: 'border-l-amber-500 bg-amber-50/80 text-amber-950',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    };
  }
  if (text.startsWith('CATATAN:')) {
    return {
      tone: 'border-l-slate-400 bg-slate-50 text-slate-800',
      icon: Info,
      iconColor: 'text-slate-500',
    };
  }
  return {
    tone: 'border-l-[#1B4332]/40 bg-[#F7F6F2] text-[#1F2D24]',
    icon: CheckCircle2,
    iconColor: 'text-[#1B4332]',
  };
}

export default function InspectionResult({ result, originalPreviewUrl, onReset }) {
  const [imageMode, setImageMode] = useState('split');
  const [showTechDetails, setShowTechDetails] = useState(false);

  const mutu = result?.mutu || {};
  const gradeMeta = getGradeMeta(mutu.grade);
  const maturityMeta = getMaturityMeta(result?.kelas);
  const metrik = mutu.metrik || {};
  const skor = mutu.skor || {};
  const kontribusi = mutu.kontribusi || {};
  const top3 = Array.isArray(result?.top3) ? result.top3 : [];
  const alasan = Array.isArray(mutu.alasan) ? mutu.alasan : [];
  const mirip = Array.isArray(result?.mirip) ? result.mirip : [];
  const waktu = result?.waktu_ms || {};

  return (
    <div className="space-y-3.5 pb-6">
      {result?._isDemo && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>Mode Simulasi Demo</strong> — Data contoh ditampilkan untuk uji UI tanpa koneksi Colab.
          </span>
        </div>
      )}

      {/* 1. Primary Verdict Card */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide ${gradeMeta.pillBg} ${gradeMeta.pillText} ${gradeMeta.pillBorder}`}
              >
                {gradeMeta.title}
              </span>
              {result?.image_id && !result?._isDemo && (
                <span className="font-mono text-[11px] text-[#7D8981] tabular-nums">
                  #{result.image_id}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-sm font-semibold ${maturityMeta.badgeBg} ${maturityMeta.badgeText} ${maturityMeta.badgeBorder}`}
              >
                <span className={`h-2 w-2 rounded-full ${maturityMeta.dot}`} />
                {maturityMeta.label}
              </span>
              <span className="font-mono text-xs font-medium text-[#5A665E] tabular-nums">
                Keyakinan {((result?.keyakinan || 0) * 100).toFixed(1)}%
              </span>
            </div>

            <p className="mt-2.5 text-[13px] leading-relaxed text-[#4E5B53]">
              {gradeMeta.summary}
            </p>
          </div>

          <ScoreArc score={mutu.skor_total} accentHex={gradeMeta.accentHex} />
        </div>

        {/* Post-harvest recommendation */}
        <div className="mt-3.5 rounded-2xl bg-[#F7F6F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#39473E]">
          <span className="font-semibold text-[#1B4332]">Saran Penanganan: </span>
          {maturityMeta.recommendation}
        </div>

        {/* Manual check alert */}
        {mutu.perlu_cek_manual && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Perlu Inspeksi Manual Petugas</p>
              <p className="mt-0.5 text-amber-900/90">
                Sistem menandai sampel ini untuk pemeriksaan fisik langsung sebelum penentuan grade akhir.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. Visual Segmentation Proof */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#1B4332]" />
            <h2 className="text-sm font-bold text-[#17211B]">Segmentasi Citra</h2>
          </div>

          <div className="inline-flex rounded-xl bg-[#F0EFE9] p-0.5 text-[11px] font-semibold">
            {[
              { id: 'split', label: 'Banding' },
              { id: 'clean', label: 'Bersih' },
              { id: 'raw', label: 'Asli' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setImageMode(tab.id)}
                className={`rounded-lg px-2.5 py-1 transition-colors ${
                  imageMode === tab.id
                    ? 'bg-white text-[#17211B] shadow-xs'
                    : 'text-[#5A665E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {imageMode === 'split' ? (
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="overflow-hidden rounded-2xl border border-[#E4E2D8] bg-[#F7F6F2]">
              <div className="aspect-square w-full overflow-hidden">
                {originalPreviewUrl ? (
                  <img
                    src={originalPreviewUrl}
                    alt="Foto asli mangga"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[#88938B]">
                    Tidak ada pratinjau
                  </div>
                )}
              </div>
              <div className="border-t border-[#E4E2D8] px-2.5 py-1.5 text-[11px] font-medium text-[#5A665E]">
                Asli ({result?.ukuran_asli?.[0] || '-'}×{result?.ukuran_asli?.[1] || '-'})
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E4E2D8] bg-white">
              <div className="aspect-square w-full overflow-hidden bg-white">
                {result?.gambar_bersih_base64 ? (
                  <img
                    src={result.gambar_bersih_base64}
                    alt="Hasil segmentasi latar putih 224x224"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[#88938B]">
                    Citra bersih belum tersedia
                  </div>
                )}
              </div>
              <div className="border-t border-[#E4E2D8] bg-[#F7F6F2] px-2.5 py-1.5 text-[11px] font-medium text-[#1B4332]">
                Segmentasi 224×224
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-2xl border border-[#E4E2D8] bg-white">
            <div className="aspect-4/3 w-full overflow-hidden bg-[#F7F6F2]">
              <img
                src={
                  imageMode === 'clean' && result?.gambar_bersih_base64
                    ? result.gambar_bersih_base64
                    : originalPreviewUrl
                }
                alt={imageMode === 'clean' ? 'Citra bersih' : 'Citra asli'}
                className={`h-full w-full ${
                  imageMode === 'clean' ? 'bg-white object-contain' : 'object-cover'
                }`}
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. 4-Factor Quality Breakdown */}
      {Object.keys(skor).length > 0 && (
        <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#17211B]">Rincian Skor Mutu</h2>
            <span className="font-mono text-xs text-[#5A665E] tabular-nums">
              Total {mutu.skor_total ?? '-'} / 100
            </span>
          </div>

          <div className="mt-3.5 space-y-3.5">
            {QUALITY_FACTORS.map((factor) => {
              const rawScore = skor[factor.key] ?? 0;
              const points = kontribusi[factor.key] ?? 0;
              const pct = Math.max(0, Math.min(100, rawScore * 100));
              const subtitle = factor.metricLabel(metrik, result);
              const barColor =
                pct >= 80
                  ? 'bg-[#15803D]'
                  : pct >= 50
                  ? 'bg-[#D97706]'
                  : 'bg-[#DC2626]';

              return (
                <div key={factor.key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#17211B]">
                      {factor.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#17211B] tabular-nums">
                      {points.toFixed(1)}{' '}
                      <span className="font-normal text-[#88938B]">
                        / {factor.maxWeight}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F0EFE9]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {subtitle && (
                    <p className="mt-1 font-mono text-[11px] text-[#5A665E] tabular-nums">
                      {subtitle}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Top-3 Class Probabilities */}
      {top3.length > 0 && (
        <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
          <h2 className="text-sm font-bold text-[#17211B]">
            Distribusi Klasifikasi CNN
          </h2>
          <div className="mt-3 space-y-2.5">
            {top3.map(([clsName, prob], idx) => {
              const meta = getMaturityMeta(clsName);
              const pct = Math.max(0, Math.min(100, (prob || 0) * 100));
              return (
                <div key={clsName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-medium ${
                        idx === 0 ? 'font-bold text-[#17211B]' : 'text-[#5A665E]'
                      }`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-mono font-semibold text-[#17211B] tabular-nums">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EFE9]">
                    <div
                      className={`h-full rounded-full ${
                        idx === 0 ? meta.bar : 'bg-[#CBD2CD]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Reasoning & Hard Rules */}
      {alasan.length > 0 && (
        <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
          <h2 className="text-sm font-bold text-[#17211B]">
            Alasan & Evaluasi Aturan
          </h2>
          <ul className="mt-3 space-y-2">
            {alasan.map((item, idx) => {
              const style = classifyReason(item);
              const Icon = style.icon;
              return (
                <li
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-xl border-l-3 px-3 py-2 text-xs leading-relaxed ${style.tone}`}
                >
                  <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${style.iconColor}`} />
                  <span>{item}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 6. Similar Dataset Images & Pipeline Telemetry (Expandable) */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <button
          type="button"
          onClick={() => setShowTechDetails((prev) => !prev)}
          className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#1B4332]" />
            <span className="text-sm font-bold text-[#17211B]">
              Referensi Serupa & Telemetri
            </span>
          </div>
          <div className="flex items-center gap-2">
            {waktu.total != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#F0EFE9] px-2 py-0.5 font-mono text-[11px] text-[#5A665E] tabular-nums">
                <Clock className="h-3 w-3" />
                {(waktu.total / 1000).toFixed(2)}s
              </span>
            )}
            {showTechDetails ? (
              <ChevronUp className="h-4 w-4 text-[#5A665E]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#5A665E]" />
            )}
          </div>
        </button>

        {showTechDetails && (
          <div className="space-y-4 border-t border-[#E4E2D8] px-4 py-3.5">
            {mirip.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A665E]">
                  3 Sampel Dataset Paling Mirip (Embedding)
                </h3>
                <div className="mt-2 space-y-1.5">
                  {mirip.map((m) => {
                    const meta = getMaturityMeta(m.label);
                    return (
                      <div
                        key={m.image_id}
                        className="flex items-center justify-between rounded-xl bg-[#F7F6F2] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-mono font-medium text-[#17211B]">
                            {m.file}
                          </span>
                          <span className="ml-2 text-[#5A665E]">({meta.label})</span>
                        </div>
                        <span className="ml-2 shrink-0 font-mono font-semibold text-[#1B4332] tabular-nums">
                          {(m.kemiripan * 100).toFixed(1)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {Object.keys(waktu).length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A665E]">
                  Latensi Pipeline Backend
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                  {[
                    ['Baca Gambar', waktu.baca_gambar],
                    ['Hapus Latar (rembg)', waktu.hapus_background],
                    ['Crop & Resize', waktu.crop_resize],
                    ['CNN MobileNetV2', waktu.cnn],
                    ['Penalaran Grade', waktu.grade_mutu],
                    ['Total Proses', waktu.total],
                  ].map(([label, ms]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-xl bg-[#F7F6F2] px-2.5 py-1.5"
                    >
                      <span className="font-sans text-[#5A665E]">{label}</span>
                      <span className="font-semibold text-[#17211B]">
                        {ms != null ? `${ms} ms` : '-'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Reset Action */}
      <button
        type="button"
        onClick={onReset}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-4 py-3 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
      >
        <RotateCcw className="h-4 w-4" />
        Periksa Mangga Lain
      </button>
    </div>
  );
}
