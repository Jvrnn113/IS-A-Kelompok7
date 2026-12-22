-- ============================================================
-- Mango Scan - Skema Database Utama (Supabase PostgreSQL)
-- Jalankan di: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Tabel Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT,
  email TEXT,
  avatar_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Scan History
CREATE TABLE IF NOT EXISTS public.scan_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  original_image_url TEXT,
  clean_image_url TEXT,
  predicted_label TEXT NOT NULL,
  confidence FLOAT,
  grade TEXT,
  skor_mutu FLOAT,
  perlu_cek_manual BOOLEAN DEFAULT FALSE,
  alasan JSONB DEFAULT '[]'::jsonb,
  metrik_visual JSONB DEFAULT '{}'::jsonb,
  top3 JSONB DEFAULT '[]'::jsonb,
  mirip JSONB DEFAULT '[]'::jsonb,
  waktu_ms JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indeks untuk query riwayat terbaru per user agar cepat
CREATE INDEX IF NOT EXISTS idx_scan_history_user_created
  ON public.scan_history (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_scan_history_grade
  ON public.scan_history (user_id, grade);

-- 3. Aktifkan Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;

-- 4. Kebijakan RLS Profiles (idempotent: drop jika sudah ada)
DROP POLICY IF EXISTS "User bisa lihat profil sendiri" ON public.profiles;
CREATE POLICY "User bisa lihat profil sendiri" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "User bisa buat profil sendiri" ON public.profiles;
CREATE POLICY "User bisa buat profil sendiri" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "User bisa update profil sendiri" ON public.profiles;
CREATE POLICY "User bisa update profil sendiri" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 5. Kebijakan RLS Scan History (idempotent)
DROP POLICY IF EXISTS "User bisa lihat history sendiri" ON public.scan_history;
CREATE POLICY "User bisa lihat history sendiri" ON public.scan_history
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User bisa tambah history sendiri" ON public.scan_history;
CREATE POLICY "User bisa tambah history sendiri" ON public.scan_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User bisa hapus history sendiri" ON public.scan_history;
CREATE POLICY "User bisa hapus history sendiri" ON public.scan_history
  FOR DELETE USING (auth.uid() = user_id);

-- 6. Trigger otomatis perbarui updated_at pada profiles
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- 7. Trigger otomatis buat profile saat user baru daftar (Email / Google)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(NEW.email, '@', 1)
    ),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
