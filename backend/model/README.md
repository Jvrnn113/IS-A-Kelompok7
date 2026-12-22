# Folder Artefak Model Mango Scan

Ketiga file artefak hasil pelatihan Google Colab (`/content/proyek_citra/06_model/`) diletakkan di folder ini sebelum diunggah ke **Hugging Face Spaces (Gradio SDK)**:

1. `mobilenetv2_klasifikasi.keras` — Bobot & arsitektur CNN MobileNetV2 hasil *fine-tuning*.
2. `metadata_model.json` — Daftar kelas, parameter preprocessing, `ref_kelas`, dan `profil_warna`.
3. `embedding_referensi.npz` — Vektor *embedding* citra referensi untuk fitur kemiripan Top-3.

> Gunakan **Git LFS** jika mengunggah file `.keras` atau `.npz` melalui `git push` ke Hugging Face Spaces.
