---
title: Mango Scan API
emoji: 🥭
colorFrom: green
colorTo: yellow
sdk: gradio
sdk_version: "5.31.0"
python_version: "3.10"
app_file: app.py
pinned: false
---

# Mango Scan API (Hugging Face Spaces — Gradio)

Backend **Gradio SDK** stateless untuk aplikasi **Mango Scan**: klasifikasi kematangan dan evaluasi *grade* mutu buah **Mangga Harum Manis** menggunakan `rembg`, CNN **MobileNetV2**, dan penalaran aturan berbasis *Knowledge Graph*.

## Struktur File di Root Hugging Face Space
Unggah seluruh isi folder `backend/` langsung ke root Space:
- `app.py` — UI interaktif Gradio + endpoint API (`/predict`, `/health`)
- `inference.py` — engine `MangoScanEngine` (termasuk compat loader Keras 3.15)
- `requirements.txt` — dependensi Python (Gradio dipasang otomatis sesuai `sdk_version`)
- `packages.txt` — dependensi sistem Linux (`libgl1`, `libglib2.0-0`)
- `model/` — 3 artefak model dari Google Colab:
  - `mobilenetv2_klasifikasi.keras`
  - `metadata_model.json`
  - `embedding_referensi.npz`

## Endpoint API (dipanggil dari React via `@gradio/client`)
- `client.predict("/health")` — cek kesehatan server & status artefak model.
- `client.predict("/predict", [handle_file(file)])` — mengembalikan `[clean_image, summary_markdown, { status, data }]`.

## Menjalankan Lokal (Opsional)
```bash
pip install gradio==5.31.0 -r requirements.txt
python app.py
```
