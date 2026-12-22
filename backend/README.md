---
title: Mango Scan API
emoji: 🥭
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Mango Scan ML API

Backend **FastAPI** stateless untuk aplikasi **Mango Scan**: klasifikasi kematangan dan evaluasi *grade* mutu buah **Mangga Harum Manis** menggunakan `rembg`, CNN **MobileNetV2**, dan penalaran aturan berbasis *Knowledge Graph*.

## Endpoint
- `GET /health` — cek kesehatan server & status artefak model.
- `POST /predict` — unggah `multipart/form-data` dengan field `file` (JPG/PNG/WEBP).

## Artefak Model Wajib
Letakkan ketiga file hasil ekspor Google Colab (`/content/proyek_citra/06_model/`) di folder `model/`:
- `mobilenetv2_klasifikasi.keras`
- `metadata_model.json`
- `embedding_referensi.npz`

## Menjalankan Lokal (Docker)
```bash
docker build -t mango-scan-api .
docker run -p 7860:7860 mango-scan-api
```
