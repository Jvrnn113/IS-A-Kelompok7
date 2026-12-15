import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Image as ImageIcon,
  RefreshCw,
  ScanLine,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import InspectionResult from './InspectionResult';

const PIPELINE_STEPS = [
  { id: 0, label: 'Mengunggah & mengoptimalkan citra' },
  { id: 1, label: 'Menghapus latar belakang (rembg)' },
  { id: 2, label: 'Ekstraksi fitur & CNN MobileNetV2' },
  { id: 3, label: 'Penalaran grade mutu Harum Manis' },
];

export default function InspectView({
  isAnalyzing,
  errorMsg,
  result,
  selectedFile,
  previewUrl,
  onSelectFile,
  onAnalyze,
  onRunDemo,
  onReset,
}) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) return;
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSec((Date.now() - start) / 1000);
    }, 100);
    return () => {
      clearInterval(timer);
      setElapsedSec(0);
    };
  }, [isAnalyzing]);

  const activeStepIdx = !isAnalyzing
    ? -1
    : elapsedSec < 0.8
    ? 0
    : elapsedSec < 3.2
    ? 1
    : elapsedSec < 5.5
    ? 2
    : 3;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  if (result) {
    return (
      <InspectionResult
        result={result}
        originalPreviewUrl={previewUrl}
        onReset={onReset}
      />
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Hidden native mobile inputs: camera & gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Capture / Preview Frame */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-3.5 shadow-[0_1px_2px_rgba(23,33,27,0.04)]">
        <div className="relative overflow-hidden rounded-2xl border border-[#E4E2D8] bg-[#F7F6F2]">
          {/* Optical viewfinder corner ticks */}
          <span className="pointer-events-none absolute top-3 left-3 z-10 h-4 w-4 rounded-tl-md border-t-2 border-l-2 border-[#1B4332]/45" />
          <span className="pointer-events-none absolute top-3 right-3 z-10 h-4 w-4 rounded-tr-md border-t-2 border-r-2 border-[#1B4332]/45" />
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-[#1B4332]/45" />
          <span className="pointer-events-none absolute right-3 bottom-3 z-10 h-4 w-4 rounded-br-md border-r-2 border-b-2 border-[#1B4332]/45" />

          {previewUrl ? (
            <div className="relative aspect-4/3 w-full bg-[#111914]/5">
              <img
                src={previewUrl}
                alt="Pratinjau mangga yang akan diperiksa"
                className="h-full w-full object-contain"
              />

              {isAnalyzing && (
                <>
                  <div className="absolute inset-0 bg-[#17211B]/20 backdrop-blur-[1px]" />
                  <div className="animate-scan-line pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_12px_rgba(245,158,11,0.8)]" />
                </>
              )}

              {!isAnalyzing && (
                <button
                  type="button"
                  onClick={onReset}
                  aria-label="Hapus foto"
                  className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#17211B]/75 text-white backdrop-blur-xs transition-transform active:scale-90"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex aspect-4/3 w-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9F3ED] text-[#1B4332]">
                <ScanLine className="h-7 w-7" />
              </div>
              <h2 className="mt-3.5 text-base font-bold text-[#17211B]">
                Pindai Mangga Harum Manis
              </h2>
              <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#5A665E]">
                Ambil foto 1 buah mangga secara utuh dengan cahaya cukup. Latar belakang akan dibersihkan otomatis oleh server.
              </p>
            </div>
          )}
        </div>

        {/* File info bar when selected */}
        {selectedFile && !isAnalyzing && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#F7F6F2] px-3 py-2 text-xs">
            <span className="truncate font-mono font-medium text-[#17211B]">
              {selectedFile.name}
            </span>
            <span className="shrink-0 font-mono text-[#5A665E] tabular-nums">
              {(selectedFile.size / 1024).toFixed(0)} KB
            </span>
          </div>
        )}

        {/* Analyzing pipeline progress */}
        {isAnalyzing && (
          <div className="mt-3.5 rounded-2xl border border-[#E4E2D8] bg-[#F7F6F2] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#1B4332]">
                Memproses di Server Colab...
              </span>
              <span className="font-mono font-semibold text-[#5A665E] tabular-nums">
                {elapsedSec.toFixed(1)} dtk
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {PIPELINE_STEPS.map((step, idx) => {
                const done = idx < activeStepIdx;
                const current = idx === activeStepIdx;
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-2.5 text-xs ${
                      done
                        ? 'text-[#15803D]'
                        : current
                        ? 'font-semibold text-[#17211B]'
                        : 'text-[#88938B]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                        done
                          ? 'bg-[#15803D] text-white'
                          : current
                          ? 'bg-[#1B4332] text-white'
                          : 'bg-[#E4E2D8] text-[#5A665E]'
                      }`}
                    >
                      {done ? (
                        <Check className="h-2.5 w-2.5" />
                      ) : current ? (
                        <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Error alert */}
        {errorMsg && !isAnalyzing && (
          <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div className="flex-1">
                <p className="font-semibold">Gagal Memproses Foto</p>
                <p className="mt-0.5 leading-relaxed text-red-800">{errorMsg}</p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onAnalyze}
                className="rounded-xl bg-white px-3 py-1.5 font-semibold text-red-900 ring-1 ring-red-200 active:scale-95"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={onRunDemo}
                className="rounded-xl bg-red-900 px-3 py-1.5 font-semibold text-white active:scale-95"
              >
                Lihat Contoh Hasil
              </button>
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        {!isAnalyzing && (
          <div className="mt-3.5 space-y-2.5">
            {!selectedFile ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-4 py-3 text-sm font-bold text-white shadow-xs transition-transform active:scale-[0.98]"
                  >
                    <Camera className="h-4.5 w-4.5" />
                    Kamera
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-[#D8D5C9] bg-[#F7F6F2] px-4 py-3 text-sm font-bold text-[#17211B] transition-transform active:scale-[0.98]"
                  >
                    <ImageIcon className="h-4.5 w-4.5 text-[#1B4332]" />
                    Galeri
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onRunDemo}
                  className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D5D2C6] bg-transparent px-3 py-2 text-xs font-semibold text-[#5A665E] transition-colors hover:bg-[#F7F6F2] active:scale-[0.99]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  Lihat Contoh Hasil Inspeksi
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onAnalyze}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-4 py-3 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
                >
                  <Upload className="h-4.5 w-4.5" />
                  Analisis Mutu Mangga
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#F0EFE9] px-3 text-xs font-semibold text-[#17211B] active:scale-95"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Foto Ulang
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#F0EFE9] px-3 text-xs font-semibold text-[#17211B] active:scale-95"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Pilih File Lain
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Field QC Tips */}
      <section className="rounded-3xl border border-[#E4E2D8] bg-white p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A665E]">
          Panduan Foto Optimal
        </h3>
        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[11px] text-[#39473E]">
          <div className="rounded-2xl bg-[#F7F6F2] p-2.5">
            <p className="font-bold text-[#1B4332]">1 Buah</p>
            <p className="mt-0.5 leading-snug text-[#5A665E]">Fokus tunggal di tengah</p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-2.5">
            <p className="font-bold text-[#1B4332]">Cahaya Rata</p>
            <p className="mt-0.5 leading-snug text-[#5A665E]">Hindari bayangan pekat</p>
          </div>
          <div className="rounded-2xl bg-[#F7F6F2] p-2.5">
            <p className="font-bold text-[#1B4332]">Latar Kontras</p>
            <p className="mt-0.5 leading-snug text-[#5A665E]">Mempermudah rembg</p>
          </div>
        </div>
      </section>
    </div>
  );
}
