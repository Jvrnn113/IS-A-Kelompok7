# Panduan Lengkap Setup & Deployment: Mango Scan (24/7)

Panduan ini berisi langkah demi langkah untuk menyiapkan **Database (Supabase)**, **Google OAuth**, **Backend ML (Docker + Hugging Face Spaces)**, dan **Frontend (React + Tailwind)** agar aplikasi **Mango Scan** dapat berjalan 24/7.

---

## Bagian 1: Setup Database & Storage (Supabase)

1. Buka [supabase.com](https://supabase.com) dan buat akun / login.
2. Klik **New Project**, isi:
   * **Name:** `mango-scan`
   * **Database Password:** Buat password kuat dan simpan baik-baik.
   * **Region:** Pilih terdekat (misal **Singapore** `ap-southeast-1`).
3. Setelah proyek siap, masuk ke **SQL Editor** → **New Query**, lalu jalankan:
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

## Bagian 3: Export Model dari Google Colab

Unduh 3 file artefak dari `/content/proyek_citra/06_model/` di Google Colab dan letakkan di `backend/model/`:
* `mobilenetv2_klasifikasi.keras`
* `metadata_model.json`
* `embedding_referensi.npz`

---

## Bagian 4: Setup & Deploy Backend ML (Docker + Hugging Face Spaces)

1. Buat **New Space** di [huggingface.co](https://huggingface.co):
   * **Space name:** `mango-scan-api`
   * **SDK:** **Docker** → **Blank**
   * **Hardware:** `CPU basic · 2 vCPU · 16 GB · Free`
   * **Visibility:** `Public`
2. Unggah isi folder `backend/` (termasuk 3 file di `backend/model/` dengan Git LFS untuk `.keras` dan `.npz`).
3. Tunggu status **Running** (hijau). URL permanen:
   * `https://<USERNAME-HF>-mango-scan-api.hf.space`
   * Cek kesehatan: `https://<USERNAME-HF>-mango-scan-api.hf.space/health`

---

## Bagian 5: Setup & Deploy Frontend (React + Tailwind)

1. Masuk ke `frontend/`, salin `.env.example` menjadi `.env`, dan isi:
   ```env
   VITE_SUPABASE_URL=https://<PROJECT-ID>.supabase.co
   VITE_SUPABASE_ANON_KEY=<ANON-KEY-ANDA>
   VITE_ML_API_URL=https://<USERNAME-HF>-mango-scan-api.hf.space
   ```
2. Jalankan lokal:
   ```bash
   npm install
   npm run dev
   ```
3. Deploy ke [vercel.com](https://vercel.com):
   * **Root Directory:** `frontend`
   * Tambahkan 3 Environment Variables di atas.
   * Klik **Deploy**, lalu perbarui **Site URL** & **Redirect URLs** di Supabase.

---

## Checklist Verifikasi Akhir
* [ ] Login & Register Email berfungsi, password ter-masking dengan toggle mata.
* [ ] Login / Daftar dengan Google berhasil dan diarahkan ke Dashboard.
* [ ] Reset password mengirim email ke Gmail dan link mengarahkan ke `/reset-password`.
* [ ] Tombol Scan di HP membuka opsi Kamera/Galeri; di Desktop membuka File Explorer.
* [ ] Output prediksi menampilkan foto bersih, kematangan, grade mutu, dan alasan visual.
* [ ] Riwayat analisis tersimpan permanen di Supabase dan muncul di halaman History.
* [ ] Mode Terang (kuning) dan Mode Gelap (hitam-abu-ungu) menyesuaikan teks, logo, dan navigasi dengan mulus.
