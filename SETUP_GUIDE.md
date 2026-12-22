# Panduan Lengkap Setup & Deployment: Mango Scan (24/7)

Panduan ini berisi langkah demi langkah untuk menyiapkan **Database (Supabase)**, **Google OAuth**, **Backend ML (Hugging Face Spaces — Gradio SDK)**, dan **Frontend (React + Tailwind + Vercel)** agar aplikasi **Mango Scan** berjalan 24/7 secara gratis.

---

## Bagian 1: Setup Database & Storage (Supabase)

1. Buka [supabase.com](https://supabase.com) dan buat akun / login.
2. Klik **New Project**, isi:
   * **Name:** `mango-scan`
   * **Database Password:** Buat password kuat dan simpan baik-baik.
   * **Region:** Pilih terdekat (misal **Singapore** `ap-southeast-1`).
3. Masuk ke **SQL Editor** → **New Query**, lalu jalankan:
   * `database/schema.sql` (tabel `profiles`, `scan_history`, indeks, RLS, dan trigger otomatis).
   * `database/storage_policies.sql` (bucket publik `avatars` & `scan-images` beserta kebijakan akses berbasis folder `user_id`).
4. Catat kredensial di **Project Settings** → **API**:
   * **Project URL** (`VITE_SUPABASE_URL`)
   * **anon public key** (`VITE_SUPABASE_ANON_KEY`)

---

## Bagian 2: Setup Masuk & Daftar dengan Google (Google OAuth 24/7)

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan buat proyek **Mango Scan Auth**.
2. Masuk ke **APIs & Services** → **OAuth consent screen**: pilih **External**, isi **App name** (`Mango Scan`), support email, dan developer contact email, lalu klik **Publish App**.
3. Masuk ke **Credentials** → **+ Create Credentials** → **OAuth client ID**:
   * **Application type:** `Web application`
   * **Authorized redirect URIs:** Salin Callback URL dari Supabase (**Authentication** → **Providers** → **Google**), format: `https://<PROJECT-ID>.supabase.co/auth/v1/callback`.
4. Tempel **Client ID** dan **Client Secret** di Supabase (**Authentication** → **Providers** → **Google**) lalu klik **Save**.
5. Atur **Authentication** → **URL Configuration**:
   * **Site URL:** `http://localhost:5173` (dev) atau domain produksi Vercel (prod).
   * **Redirect URLs:**
     * `http://localhost:5173/dashboard`
     * `http://localhost:5173/reset-password`
     * `https://<domain-anda>/dashboard`
     * `https://<domain-anda>/reset-password`

---

## Bagian 3: Cek Artefak Model (`backend/model/`)

Pastikan ketiga file hasil ekspor Google Colab (`/content/proyek_citra/06_model/`) sudah ada di `backend/model/`:
* `mobilenetv2_klasifikasi.keras`
* `metadata_model.json`
* `embedding_referensi.npz`

---

## Bagian 4: Setup & Deploy Backend ML (Hugging Face Spaces — Gradio SDK)

> **Catatan:** Dengan **Gradio SDK** di Hugging Face Spaces, Anda **tidak perlu Docker** dan **tidak perlu Back4App**. Tier gratis menyediakan **CPU basic · 2 vCPU · 16 GB RAM Free**, sangat lega untuk TensorFlow + `rembg`.

1. Buka [huggingface.co](https://huggingface.co) dan login / daftar.
2. Klik profil di kanan atas → **New Space**.
3. Isi detail Space:
   * **Space name:** `mango-scan-api`
   * **License:** `MIT`
   * **Select the Space SDK:** **Gradio**
   * **Space hardware:** `CPU basic · 2 vCPU · 16 GB · Free`
   * **Visibility:** **Public** *(wajib Public agar frontend React bisa memanggil endpoint tanpa token)*
4. **Unggah isi folder `backend/` langsung ke root Space Anda** (bukan dibungkus folder `backend/`):
   ```text
   app.py
   inference.py
   requirements.txt
   packages.txt
   README.md
   model/
   ├── mobilenetv2_klasifikasi.keras
   ├── metadata_model.json
   └── embedding_referensi.npz
   ```
   * **Penting:** Timpa `README.md` bawaan Space dengan `backend/README.md` agar `sdk: gradio`, `sdk_version: "5.31.0"`, `python_version: "3.10"`, dan `app_file: app.py` aktif.
   * Bisa upload lewat tab **Files → Add file → Upload files** di browser, atau `git push` ke repo Space *(pastikan Git LFS aktif untuk `.keras` dan `.npz` jika lewat git)*.
5. Tunggu status berubah menjadi **Running** (hijau).
6. Buka halaman Space Anda:
   * **UI Interaktif:** `https://huggingface.co/spaces/<USERNAME-HF>/mango-scan-api`
   * **URL Endpoint Langsung:** `https://<USERNAME-HF>-mango-scan-api.hf.space`
   * Buka accordion **Status Sistem (API /health)** di bagian bawah UI — pastikan `"status": "ok"` dan `"model_loaded": true`.

---

## Bagian 5: Setup & Deploy Frontend (React + Tailwind + Vercel)

1. Masuk ke folder `frontend/`, salin `.env.example` menjadi `.env.local` (untuk lokal), dan isi:
   ```env
   VITE_SUPABASE_URL=https://<PROJECT-ID>.supabase.co
   VITE_SUPABASE_ANON_KEY=<ANON-KEY-ANDA>
   VITE_ML_API_URL=https://<USERNAME-HF>-mango-scan-api.hf.space
   ```
   *(Juga mendukung format `username/mango-scan-api` karena frontend memakai `@gradio/client` resmi.)*
2. Uji di lokal:
   ```bash
   npm install
   npm run dev
   ```
3. Deploy ke [vercel.com](https://vercel.com):
   * **Framework Preset:** `Vite`
   * **Root Directory:** `frontend`
   * Tambahkan 3 **Environment Variables** yang sama (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ML_API_URL`).
   * Klik **Deploy**.
4. Setelah domain Vercel aktif, perbarui **Site URL** & **Redirect URLs** di Supabase (Bagian 2 langkah 5).

---

## Checklist Verifikasi Akhir
* [ ] Hugging Face Space Gradio berstatus **Running** dan accordion **Status Sistem** menampilkan `"model_loaded": true`.
* [ ] Login & Register Email berfungsi, password ter-masking dengan toggle mata.
* [ ] Login / Daftar dengan Google berhasil dan diarahkan ke Dashboard.
* [ ] Reset password mengirim email ke Gmail dan link mengarahkan ke `/reset-password`.
* [ ] Tombol Scan di HP membuka opsi Kamera/Galeri; di Desktop membuka File Explorer.
* [ ] Status di sidebar/header frontend menampilkan **AI Online** (bukan *Simulasi Lokal*).
* [ ] Output prediksi menampilkan foto bersih, kematangan, grade mutu, dan alasan visual.
* [ ] Riwayat analisis tersimpan permanen di Supabase dan muncul di halaman History.
* [ ] Mode Terang (kuning) dan Mode Gelap (hitam-abu-ungu) menyesuaikan teks, logo, dan navigasi dengan mulus.
