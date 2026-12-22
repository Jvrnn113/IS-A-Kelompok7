"""Mango Scan Gradio Space (Hugging Face Spaces — Native Gradio SDK).

Menyediakan antarmuka web interaktif sekaligus endpoint API Gradio:
- `/health`  -> status server & kesiapan model
- `/predict` -> klasifikasi kematangan, hapus latar belakang, & evaluasi grade mutu
"""

from __future__ import annotations

import base64
import io
import logging
import os
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

# Pastikan cache model rembg berada di direktori yang selalu writable pada HF Spaces
# dan paksa TensorFlow berjalan di mode CPU agar aman walau berjalan pada hardware ZeroGPU
os.environ.setdefault("CUDA_VISIBLE_DEVICES", "-1")
os.environ.setdefault("U2NET_HOME", "/tmp/.u2net")

import gradio as gr
from PIL import Image, UnidentifiedImageError

from inference import MangoScanEngine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("mango-scan-gradio")

MAX_UPLOAD_BYTES = (
    int((os.getenv("MAX_UPLOAD_MB") or "15").strip() or "15") * 1024 * 1024
)

engine = MangoScanEngine()
logger.info("Memuat artefak model Mango Scan dari %s ...", engine.model_dir)
try:
    engine.load()
    if engine.loaded:
        logger.info(
            "Model siap: %s | kelas=%s",
            engine.model_version,
            engine.nama_kelas,
        )
    else:
        logger.warning(engine.load_error)
except Exception as exc:  # pragma: no cover
    engine.loaded = False
    engine.load_error = f"Gagal memuat model: {exc}"
    logger.exception("Gagal inisialisasi model Mango Scan")


def get_health() -> Dict[str, Any]:
    """Mengembalikan status kesehatan server & artefak model."""
    return {
        "status": "ok" if engine.loaded else "model_missing",
        "model_loaded": engine.loaded,
        "komoditas": engine.komoditas,
        "model_version": engine.model_version,
        "kelas": engine.nama_kelas,
        "message": None if engine.loaded else engine.load_error,
    }


def _decode_clean_preview(data_url: Optional[str]) -> Optional[Image.Image]:
    if not data_url or "," not in data_url:
        return None
    try:
        raw = base64.b64decode(data_url.split(",", 1)[1])
        return Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        return None


def _format_summary_md(hasil: Dict[str, Any]) -> str:
    mutu = hasil.get("mutu") or {}
    kelas = hasil.get("kelas", "-")
    keyakinan = float(hasil.get("keyakinan", 0.0)) * 100
    grade = mutu.get("grade", "-")
    skor = mutu.get("skor_total")
    skor_txt = f"{skor}/100" if skor is not None else "—"
    alasan = mutu.get("alasan") or []
    waktu_total = (hasil.get("waktu_ms") or {}).get("total")

    lines = [
        f"### Kematangan: **{kelas}** ({keyakinan:.1f}%)",
        f"**Grade Mutu:** `{grade}` · **Skor Total:** `{skor_txt}`",
    ]
    if waktu_total is not None:
        lines.append(f"*Waktu proses:* `{waktu_total} ms`")
    if alasan:
        lines.append("\n**Alasan Penalaran (Knowledge Graph):**")
        for item in alasan:
            lines.append(f"- {item}")
    return "\n".join(lines)


def predict_mango(
    image_path: Optional[str],
) -> Tuple[Optional[Image.Image], str, Dict[str, Any]]:
    """Menjalankan pipeline rembg + MobileNetV2 + Knowledge Graph grading."""
    if not engine.loaded:
        detail = (
            engine.load_error
            or "Model ML belum tersedia di server. Letakkan 3 file model di folder model/."
        )
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}

    if not image_path:
        detail = "Silakan unggah atau potret gambar mangga terlebih dahulu."
        return None, f"**Perhatian:** {detail}", {"status": "error", "detail": detail}

    path = Path(image_path)
    if not path.exists():
        detail = "File gambar tidak ditemukan di server."
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}

    contents = path.read_bytes()
    if not contents:
        detail = "File gambar kosong."
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}

    if len(contents) > MAX_UPLOAD_BYTES:
        detail = (
            f"Ukuran gambar melebihi batas maksimum "
            f"{MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
        )
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}

    try:
        hasil = engine.predict_bytes(contents, path.name or "mangga.jpg")
        clean_img = _decode_clean_preview(hasil.get("gambar_bersih_base64"))
        summary_md = _format_summary_md(hasil)
        return clean_img, summary_md, {"status": "success", "data": hasil}
    except UnidentifiedImageError:
        detail = "File tidak dapat dibaca sebagai gambar yang valid (JPG/PNG/WEBP)."
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}
    except Exception as exc:
        logger.exception("Error inferensi untuk %s", path.name)
        detail = f"Gagal memproses gambar: {exc}"
        return None, f"**Error:** {detail}", {"status": "error", "detail": detail}


THEME = gr.themes.Soft(
    primary_hue="green",
    secondary_hue="orange",
    neutral_hue="stone",
)

with gr.Blocks(title="Mango Scan API", theme=THEME) as demo:
    gr.Markdown(
        "# Mango Scan API\n"
        "Klasifikasi tingkat kematangan dan evaluasi *grade* mutu buah **Mangga Harum Manis** "
        "menggunakan `rembg`, CNN **MobileNetV2**, dan penalaran aturan berbasis *Knowledge Graph*."
    )

    with gr.Row():
        with gr.Column(scale=5):
            image_input = gr.Image(
                type="filepath",
                sources=["upload", "webcam"],
                label="Foto Mangga Harum Manis",
            )
            predict_btn = gr.Button("Analisis Mangga", variant="primary")
        with gr.Column(scale=7):
            clean_output = gr.Image(
                type="pil",
                label="Foto Bersih (Latar Putih)",
            )
            summary_output = gr.Markdown(
                value="*Unggah foto mangga lalu klik **Analisis Mangga** untuk melihat hasil.*"
            )

    with gr.Accordion("Response JSON (API /predict)", open=False):
        json_output = gr.JSON(label="Output JSON")

    with gr.Accordion("Status Sistem (API /health)", open=False):
        health_btn = gr.Button("Cek Status Model", size="sm")
        health_output = gr.JSON(value=get_health(), label="Health Status")

    predict_btn.click(
        fn=predict_mango,
        inputs=[image_input],
        outputs=[clean_output, summary_output, json_output],
        api_name="predict",
    )
    health_btn.click(
        fn=get_health,
        inputs=None,
        outputs=[health_output],
        api_name="health",
    )


if __name__ == "__main__":
    demo.queue().launch()
