-- ============================================================
-- Mango Scan - Kebijakan Storage Buckets (Supabase Storage)
-- Prasyarat: Buat bucket publik "avatars" dan "scan-images"
-- di menu Storage Supabase, atau jalankan bagian INSERT di bawah.
-- ============================================================

-- Buat bucket jika belum ada (opsional jika sudah dibuat manual via UI)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('scan-images', 'scan-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- ============================================================
-- Bucket: avatars (path: {user_id}/avatar_xxx.ext)
-- ============================================================
DROP POLICY IF EXISTS "Avatar publik dapat dibaca" ON storage.objects;
CREATE POLICY "Avatar publik dapat dibaca" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "User upload avatar ke folder sendiri" ON storage.objects;
CREATE POLICY "User upload avatar ke folder sendiri" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "User update avatar di folder sendiri" ON storage.objects;
CREATE POLICY "User update avatar di folder sendiri" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "User hapus avatar di folder sendiri" ON storage.objects;
CREATE POLICY "User hapus avatar di folder sendiri" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- Bucket: scan-images (path: {user_id}/original|clean_xxx.ext)
-- ============================================================
DROP POLICY IF EXISTS "Scan image publik dapat dibaca" ON storage.objects;
CREATE POLICY "Scan image publik dapat dibaca" ON storage.objects
  FOR SELECT USING (bucket_id = 'scan-images');

DROP POLICY IF EXISTS "User upload scan image ke folder sendiri" ON storage.objects;
CREATE POLICY "User upload scan image ke folder sendiri" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'scan-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "User update scan image di folder sendiri" ON storage.objects;
CREATE POLICY "User update scan image di folder sendiri" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'scan-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "User hapus scan image di folder sendiri" ON storage.objects;
CREATE POLICY "User hapus scan image di folder sendiri" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'scan-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
