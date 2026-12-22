# Mango Scan — Klasifikasi Kematangan & Grade Mutu Mangga Harum Manis

Aplikasi web *full-stack* **Mango Scan** berbasis *Computer Vision* (`rembg` + CNN **MobileNetV2**) dan penalaran aturan berbasis *Knowledge Graph* untuk menganalisis tingkat kematangan serta *grade* mutu (**A / B / C / PERLU CEK MANUAL**) buah **Mangga Harum Manis** secara instan.

## Struktur Monorepo

```text
├── frontend/                  # UI/UX: React (Vite) + Tailwind CSS + Framer Motion + @gradio/client
├── backend/                   # Backend ML: Gradio SDK (Hugging Face Spaces) + TensorFlow + rembg
├── database/                  # Skema Database PostgreSQL & Kebijakan Storage Supabase
├── PRD_Mango_Scan.md          # Product Requirements Document lengkap
└── SETUP_GUIDE.md             # Panduan setup & deployment 24/7 (Supabase, Google OAuth, HF Gradio, Vercel)
```

## Menjalankan Frontend Lokal

```bash
cd frontend
cp .env.example .env.local
# Isi VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dan VITE_ML_API_URL (URL Space Gradio)
# (Jika belum diisi, aplikasi otomatis berjalan dalam Mode Demo Lokal agar UI dapat langsung dicoba.)
npm install
npm run dev
```

## Menjalankan Backend ML (Gradio Lokal — Opsional)

Pastikan ketiga artefak model dari Google Colab (`/content/proyek_citra/06_model/`) ada di `backend/model/`, lalu jalankan:

```bash
cd backend
pip install gradio==5.31.0 -r requirements.txt
python app.py
```

Untuk deployment 24/7 gratis, unggah seluruh isi folder `backend/` langsung ke **Hugging Face Spaces (Gradio SDK)**.

## Dokumentasi Lengkap

- [PRD_Mango_Scan.md](PRD_Mango_Scan.md) — Spesifikasi produk, desain dual-mode, arsitektur, dan kontrak API Gradio.
- [SETUP_GUIDE.md](SETUP_GUIDE.md) — Panduan langkah demi langkah deployment 24/7 gratis.
