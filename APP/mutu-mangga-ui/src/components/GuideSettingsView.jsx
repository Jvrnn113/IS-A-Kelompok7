import { BookOpen, Camera, ShieldCheck } from 'lucide-react';
import {
  MATURITY_META,
  QUALITY_RULES_GUIDE,
} from '../utils/mangoDomain';

export default function GuideSettingsView() {
  return (
    <div className="space-y-4 pb-6">
      {/* Photo Capture Guide */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[#1B4332]" />
          <h2 className="text-sm font-bold text-[#17211B]">
            Panduan Pengambilan Foto
          </h2>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="font-bold text-[#1B4332]">1 Buah</p>
            <p className="mt-1 text-[11px] leading-snug text-[#5A665E]">
              Letakkan satu mangga utuh tepat di tengah frame
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="font-bold text-[#1B4332]">Cahaya Rata</p>
            <p className="mt-1 text-[11px] leading-snug text-[#5A665E]">
              Hindari pantulan lampu keras atau bayangan pekat
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-3">
            <p className="font-bold text-[#1B4332]">Latar Kontras</p>
            <p className="mt-1 text-[11px] leading-snug text-[#5A665E]">
              Gunakan alas polos agar pemisahan objek akurat
            </p>
          </div>
        </div>
      </section>

      {/* Maturity Classes Guide */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#1B4332]" />
          <h2 className="text-sm font-bold text-[#17211B]">
            4 Kelas Kematangan Harum Manis
          </h2>
        </div>
        <div className="mt-3 space-y-2">
          {Object.entries(MATURITY_META).map(([key, meta]) => (
            <div
              key={key}
              className="rounded-2xl border border-[#E4E2D8] bg-[#FAF9F6] p-3"
            >
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                <span className="text-xs font-bold text-[#17211B]">
                  {meta.label}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5A665E]">
                {meta.recommendation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Grading Rules */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1B4332]" />
          <h2 className="text-sm font-bold text-[#17211B]">
            Standar Penilaian Grade Mutu
          </h2>
        </div>

        <div className="mt-3 space-y-2">
          {QUALITY_RULES_GUIDE.bobot.map((b) => (
            <div
              key={b.name}
              className="flex items-start justify-between gap-3 rounded-2xl bg-[#F7F6F2] p-3 text-xs"
            >
              <div>
                <p className="font-bold text-[#17211B]">{b.name}</p>
                <p className="mt-0.5 leading-relaxed text-[#5A665E]">{b.desc}</p>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-2 py-1 font-mono text-xs font-bold text-[#1B4332] ring-1 ring-[#E4E2D8] tabular-nums">
                {b.weight}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          {QUALITY_RULES_GUIDE.grades.map((g) => (
            <div
              key={g.grade}
              className="rounded-2xl border border-[#E4E2D8] p-2.5"
            >
              <p className="font-mono text-sm font-extrabold text-[#17211B]">
                Grade {g.grade}
              </p>
              <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#1B4332]">
                {g.range}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#5A665E]">
                {g.req}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
