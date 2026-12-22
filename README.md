# Mango Scan — Klasifikasi Kematangan & Grade Mutu Mangga Harum Manis

Aplikasi web *full-stack* **Mango Scan** berbasis *Computer Vision* (`rembg` + CNN **MobileNetV2**) dan penalaran aturan berbasis *Knowledge Graph* untuk menganalisis tingkat kematangan serta *grade* mutu (**A / B / C / PERLU CEK MANUAL**) buah **Mangga Harum Manis** secara instan.

## Struktur Monorepo

```text
├── frontend/                  # UI/UX: React (Vite) + Tailwind CSS + Framer Motion
├── backend/                   # Backend ML: FastAPI + TensorFlow + Docker (HF Spaces port 7860)
├── database/                  # Skema Database PostgreSQL & Kebijakan Storage Supabase
├── PRD_Mango_Scan.md          # Product Requirements Document lengkap
└── SETUP_GUIDE.md             # Panduan setup & deployment 24/7 (Supabase, Google OAuth, HF, Vercel)
```

## Menjalankan Frontend Lokal

```bash
cd frontend
cp .env.example .env
# Isi VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dan VITE_ML_API_URL
# (Jika belum diisi, aplikasi otomatis berjalan dalam Mode Demo Lokal agar UI dapat langsung dicoba.)
npm install
npm run dev
```

## Menjalankan Backend ML (Docker)

Letakkan ketiga artefak model dari Google Colab (`/content/proyek_citra/06_model/`) ke `backend/model/`, lalu jalankan:

```bash
cd backend
docker build -t mango-scan-api .
docker run -p 7860:7860 mango-scan-api
```

Cek status API di `http://localhost:7860/health`.

## Dokumentasi Lengkap

- [PRD_Mango_Scan.md](PRD_Mango_Scan.md) — Spesifikasi produk, desain dual-mode, arsitektur, dan kontrak API.
- [SETUP_GUIDE.md](SETUP_GUIDE.md) — Panduan langkah demi langkah deployment 24/7 gratis.
