# Product Requirements Document (PRD): Mango Scan

**Versi Dokumen:** 1.1 (Migrasi Backend ke Hugging Face Spaces — Gradio SDK)  
**Nama Produk:** Mango Scan  
**Tujuan:** Dokumen spesifikasi teknis dan fungsional lengkap (blueprint) untuk pembangunan aplikasi Full-Stack *Mango Scan* menggunakan **React + Tailwind CSS** (Frontend + `@gradio/client`), **Supabase** (Database, Auth, Storage), dan **Gradio SDK di Hugging Face Spaces** (Backend ML 24/7).

---

## 1. Ringkasan Produk & Tujuan
**Mango Scan** adalah aplikasi web cerdas berbasis *Computer Vision* dan *Knowledge Graph* untuk menganalisis tingkat kematangan dan mutu (*grade*) buah **Mangga Harum Manis** secara instan melalui foto.

### Nilai Utama (Core Value)
* **Analisis Instan & Akurat:** Menghapus latar belakang otomatis (`rembg`), mengekstraksi fitur visual (warna, bentuk, cacat, tekstur), memprediksi kematangan dengan **CNN MobileNetV2**, dan menentukan mutu (**Grade A / B / C / PERLU CEK MANUAL**) melalui aturan penalaran berbasis *Knowledge Graph*.
* **Pengalaman Lintas Perangkat (Responsive & Dynamic):** Tata letak adaptif yang dioptimalkan secara terpisah untuk pengalaman *Mobile* (akses kamera/galeri langsung, *bottom scan button*) dan *Desktop* (upload *file explorer*, navigasi *left sidebar* yang halus).
* **Arsitektur 24/7 Gratis & Andal:** Backend ML di-host permanen menggunakan **Gradio SDK** di Hugging Face Spaces (`CPU basic · 2 vCPU · 16 GB RAM Free`), terpisah dari database/autentikasi cloud di Supabase.

---

## 2. Arsitektur Workspace (Monorepo Best Practice)
Proyek dipisahkan menjadi tiga domain utama dalam satu *workspace*:

```text
├── frontend/                  # UI/UX: React (Vite) + Tailwind CSS + Framer Motion + @gradio/client
├── backend/                   # Backend ML: Gradio SDK (Hugging Face Spaces)
│   ├── app.py                 # Antarmuka Gradio & endpoint API (/predict, /health)
│   ├── inference.py           # Engine rembg, MobileNetV2 (Keras 3.15 compat), KG grading
│   ├── requirements.txt       # Dependensi Python (tanpa duplikasi gradio)
│   ├── packages.txt           # Dependensi sistem (libgl1, libglib2.0-0)
│   ├── README.md              # Konfigurasi YAML header Hugging Face (sdk: gradio)
│   └── model/                 # Artefak model dari Google Colab (06_model/)
├── database/                  # Skema Database & Kebijakan Keamanan (Supabase SQL)
├── SETUP_GUIDE.md             # Panduan lengkap setup dari nol sampai deploy 24/7
└── PRD_Mango_Scan.md          # Dokumen ini
```

---

## 3. Spesifikasi Sistem Desain & Identitas Visual
* **Logomark:** Siluet buah mangga terbelah horizontal (`#1DA24C` hijau daun di atas dengan tangkai dan daun kecil, `#EC5A0F` oranye matang di bawah).
* **Wordmark:** Teks **"Mango Scan"** dengan `Plus Jakarta Sans`, otomatis beradaptasi: hitam arang pekat (`#141316`) pada *Light Mode* dan putih bersih (`#F4F4F6`) pada *Dark Mode*.
* **Tipografi:**
  * Heading / Brand: `Plus Jakarta Sans` (600, 700)
  * Body / UI: `DM Sans` (400, 500)
  * Angka / Skor / Data: `JetBrains Mono` (`tabular-nums`)
* **Dual-Mode Palette:**
  * Light Mode: bg `#FAFAF8`, surface `#FFFFFF`, border `#E6E4DD`, text primary `#141316`, text secondary `#5C5A63`, brand primary `#16A34A`, brand secondary `#EA580C`, toggle active `#FACC15`.
  * Dark Mode: bg `#121116`, surface `#1B1921`, border `#2B2834`, text primary `#F4F4F6`, text secondary `#9F9CA8`, brand primary `#22C55E`, brand secondary `#F97316`, toggle active `#1F1B24`.

---

## 4. Fitur & Halaman
1. `/login` & `/register` — Email/password dengan toggle hide/show mata, Google OAuth 2.0 via Supabase.
2. `/forgot-password` & `/reset-password` — Reset password via link email Supabase.
3. `/dashboard` — Scan mangga (Desktop: dropzone + File Explorer; Mobile: floating center button + Action Sheet Kamera/Galeri). Output menampilkan perbandingan foto asli vs bersih, kematangan, confidence, Top-3, grade mutu, skor 0–100, metrik visual, alasan KG reasoning, referensi mirip Top-3, dan auto-save ke `scan_history`.
4. `/history` — Daftar riwayat, filter grade & kematangan, pencarian, toggle Grid/Table (Desktop), modal detail lengkap, hapus satuan.
5. `/account` — Avatar (upload ke Supabase bucket `avatars`), username editable, email, tombol kirim link ganti password, toggle mode terang/gelap, logout.

---

## 5. Kontrak Backend ML Gradio (`backend/app.py`)
Dipanggil dari frontend melalui library resmi **`@gradio/client`** (`Client.connect(VITE_ML_API_URL)`):
* **`/health`** (`client.predict("/health", [])`) → `{ status, model_loaded, komoditas, model_version, kelas, message }`
* **`/predict`** (`client.predict("/predict", [handle_file(file)])`) → `[clean_image, summary_markdown, { status, data }]`
  * Di mana `data` memuat: `file`, `ukuran_asli`, `kelas`, `keyakinan`, `top3`, `mirip`, `mutu` (`grade`, `skor_total`, `skor`, `kontribusi`, `metrik`, `alasan`, `perlu_cek_manual`), `gambar_bersih_base64`, dan `waktu_ms`.
* Mendukung format `VITE_ML_API_URL` baik `https://<username>-<space>.hf.space` maupun `username/<space>`.
