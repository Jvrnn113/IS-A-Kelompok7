# Folder Artefak Model Mango Scan

Letakkan ketiga file artefak hasil pelatihan Google Colab (`/content/proyek_citra/06_model/`) di folder ini sebelum menjalankan Docker / push ke Hugging Face Spaces:

1. `mobilenetv2_klasifikasi.keras` — Bobot & arsitektur CNN MobileNetV2 hasil *fine-tuning*.
2. `metadata_model.json` — Daftar kelas, parameter preprocessing, `ref_kelas`, dan `profil_warna`.
3. `embedding_referensi.npz` — Vektor *embedding* citra referensi untuk fitur kemiripan Top-3.

> Gunakan **Git LFS** jika mengunggah file `.keras` dan `.npz` melalui `git push` ke Hugging Face Spaces.
