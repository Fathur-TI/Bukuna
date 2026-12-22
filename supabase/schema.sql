-- =============================================================================
-- BUKUNA WEB — SKEMA DATABASE SUPABASE (PROFIL, CERITA, STORAGE, ULASAN & ADMIN)
-- =============================================================================
-- CARA MENJALANKAN DI SUPABASE DASHBOARD:
-- 1. Buka proyek Anda di https://supabase.com/dashboard
-- 2. Klik menu "SQL Editor" di bilah kiri, lalu klik "+ New query"
-- 3. Salin seluruh isi file supabase/schema.sql ini dan tempelkan ke editor
-- 4. Klik tombol "Run" (atau tekan Ctrl+Enter) hingga muncul pesan "Success"
-- =============================================================================

-- =============================================================================
-- BAGIAN 1: TABEL PROFIL PENGGUNA (public.profiles)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama_akun TEXT NOT NULL DEFAULT 'Guru & Orang Tua Bukuna',
  full_name TEXT NULL,
  peran TEXT NOT NULL DEFAULT 'guru',
  role TEXT NOT NULL DEFAULT 'ORANG TUA',
  plan_tier TEXT NOT NULL DEFAULT 'FREE',
  dibuat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nama_akun TEXT NOT NULL DEFAULT 'Guru & Orang Tua Bukuna';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS peran TEXT NOT NULL DEFAULT 'guru';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'ORANG TUA';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'FREE';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dibuat TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_peran_check;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_plan_tier_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_peran_check
  CHECK (UPPER(peran) IN ('GURU', 'ORANG_TUA', 'ORANG TUA', 'USER', 'EDITOR', 'ADMIN'));

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (UPPER(role) IN ('GURU', 'ORANG_TUA', 'ORANG TUA', 'USER', 'EDITOR', 'ADMIN'));

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_plan_tier_check
  CHECK (UPPER(plan_tier) IN ('FREE', 'PREMIUM_GENERAL', 'PREMIUM_GURU'));

COMMENT ON TABLE public.profiles IS 'Profil akun Guru, Orang Tua, & Admin BUKUNA yang terhubung ke auth.users.';

CREATE OR REPLACE FUNCTION public.is_bukuna_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND (UPPER(COALESCE(role, '')) = 'ADMIN' OR UPPER(COALESCE(peran, '')) = 'ADMIN')
  );
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO anon, authenticated;
GRANT INSERT ON TABLE public.profiles TO authenticated;
GRANT UPDATE ON TABLE public.profiles TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_bukuna_admin() TO anon, authenticated;

DROP POLICY IF EXISTS "Pengguna hanya dapat membaca profilnya sendiri" ON public.profiles;
DROP POLICY IF EXISTS "Profil publik dapat dibaca untuk menampilkan nama penulis ulasan" ON public.profiles;
DROP POLICY IF EXISTS "Pengguna hanya dapat membuat profilnya sendiri dengan peran guru" ON public.profiles;
DROP POLICY IF EXISTS "Pengguna hanya dapat mengubah profilnya sendiri tanpa mengubah peran" ON public.profiles;
DROP POLICY IF EXISTS "Admin dapat mengubah seluruh profil pengguna" ON public.profiles;

CREATE POLICY "Profil publik dapat dibaca untuk menampilkan nama penulis ulasan"
  ON public.profiles
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Pengguna hanya dapat membuat profilnya sendiri dengan peran guru"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND UPPER(COALESCE(peran, 'guru')) <> 'ADMIN'
    AND UPPER(COALESCE(role, 'USER')) <> 'ADMIN'
  );

CREATE POLICY "Pengguna hanya dapat mengubah profilnya sendiri tanpa mengubah peran"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin dapat mengubah seluruh profil pengguna"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_bukuna_admin())
  WITH CHECK (public.is_bukuna_admin());

CREATE OR REPLACE FUNCTION public.sync_and_protect_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.nama_akun IS NULL OR TRIM(NEW.nama_akun) = '' THEN
    NEW.nama_akun := COALESCE(NULLIF(TRIM(NEW.full_name), ''), 'Guru & Orang Tua Bukuna');
  END IF;
  IF NEW.full_name IS NULL OR TRIM(NEW.full_name) = '' THEN
    NEW.full_name := NEW.nama_akun;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF (current_user IN ('authenticated', 'anon') OR auth.role() IN ('authenticated', 'anon'))
       AND NOT public.is_bukuna_admin() THEN
      NEW.peran := OLD.peran;
      NEW.role := OLD.role;
      NEW.plan_tier := OLD.plan_tier;
      NEW.dibuat := OLD.dibuat;
      NEW.created_at := OLD.created_at;
      RETURN NEW;
    END IF;

    IF UPPER(COALESCE(NEW.role, '')) = 'ADMIN' AND UPPER(COALESCE(OLD.role, '')) <> 'ADMIN' THEN
      NEW.peran := 'admin';
      NEW.role := 'ADMIN';
    ELSIF UPPER(COALESCE(NEW.peran, '')) = 'ADMIN' AND UPPER(COALESCE(OLD.peran, '')) <> 'ADMIN' THEN
      NEW.role := 'ADMIN';
      NEW.peran := 'admin';
    END IF;
  ELSE
    IF NOT public.is_bukuna_admin() THEN
      NEW.plan_tier := 'FREE';
    END IF;
    IF UPPER(COALESCE(NEW.role, '')) = 'ADMIN' OR UPPER(COALESCE(NEW.peran, '')) = 'ADMIN' THEN
      NEW.role := 'ADMIN';
      NEW.peran := 'admin';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
DROP TRIGGER IF EXISTS trg_sync_and_protect_profiles ON public.profiles;
CREATE TRIGGER trg_sync_and_protect_profiles
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_and_protect_profile_columns();

CREATE OR REPLACE FUNCTION public.handle_new_bukuna_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nama TEXT;
BEGIN
  v_nama := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'nama_akun'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'nama'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    SPLIT_PART(COALESCE(NEW.email, 'Sahabat Bukuna'), '@', 1)
  );

  INSERT INTO public.profiles (id, nama_akun, full_name, peran, role, dibuat, created_at)
  VALUES (
    NEW.id,
    v_nama,
    v_nama,
    'guru',
    'USER',
    COALESCE(NEW.created_at, NOW()),
    COALESCE(NEW.created_at, NOW())
  )
  ON CONFLICT (id) DO UPDATE
    SET nama_akun = EXCLUDED.nama_akun,
        full_name = EXCLUDED.full_name;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_bukuna_user();


-- =============================================================================
-- BAGIAN 2: TABEL KOLEKSI CERITA PUBLIK (public.stories)
-- Menyimpan cerita bawaan, cerita yang ditambah Admin, serta cerita yang dibuat
-- oleh seluruh pengguna (dengan kolom user_id, author_name, title, synopsis,
-- category, age_group, cover_url, dan pages jsonb).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.stories (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug TEXT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'Guru & Orang Tua Bukuna',
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Petualangan',
  age_group TEXT NOT NULL DEFAULT '4-5 Tahun',
  age_category TEXT NOT NULL DEFAULT '4-5 Tahun',
  cover_url TEXT NOT NULL DEFAULT '/stories/kucing-hutan/cover.webp',
  moral_value TEXT NOT NULL DEFAULT '',
  moral_lesson TEXT NOT NULL DEFAULT '',
  pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  quizzes JSONB NULL,
  quiz JSONB NULL,
  status TEXT NOT NULL DEFAULT 'terbit',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  teacher_guide JSONB NULL,
  created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  content TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pastikan semua kolom yang dibutuhkan tersedia meskipun tabel stories sudah dibuat sebelumnya
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS slug TEXT NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'Guru & Orang Tua Bukuna';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Cerita Tanpa Judul';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS synopsis TEXT NOT NULL DEFAULT '';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Petualangan';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS age_group TEXT NOT NULL DEFAULT '4-5 Tahun';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS age_category TEXT NOT NULL DEFAULT '4-5 Tahun';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS cover_url TEXT NOT NULL DEFAULT '/stories/kucing-hutan/cover.webp';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS moral_value TEXT NOT NULL DEFAULT '';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS moral_lesson TEXT NOT NULL DEFAULT '';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS teacher_guide JSONB NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS pages JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS quizzes JSONB NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS quiz JSONB NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'terbit';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS content TEXT NULL;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_stories_created_at ON public.stories (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON public.stories (user_id);

COMMENT ON TABLE public.stories IS 'Koleksi buku cerita anak BUKUNA (publik untuk semua akun & pengunjung).';

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.stories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.stories TO authenticated;

DROP POLICY IF EXISTS "Semua pengunjung dapat membaca katalog cerita" ON public.stories;
DROP POLICY IF EXISTS "Hanya Admin yang dapat menambah cerita" ON public.stories;
DROP POLICY IF EXISTS "Hanya Admin yang dapat mengubah cerita" ON public.stories;
DROP POLICY IF EXISTS "Hanya Admin yang dapat menghapus cerita" ON public.stories;
DROP POLICY IF EXISTS "Pengguna login dapat membuat cerita baru" ON public.stories;
DROP POLICY IF EXISTS "Pemilik cerita atau Admin dapat mengubah cerita" ON public.stories;
DROP POLICY IF EXISTS "Pemilik cerita atau Admin dapat menghapus cerita" ON public.stories;

-- A. SELECT: Semua pengunjung (anon & authenticated) dapat membaca seluruh cerita dari semua akun
CREATE POLICY "Semua pengunjung dapat membaca katalog cerita"
  ON public.stories
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- B. INSERT: Pengguna yang sudah login (authenticated) atau Admin dapat membuat cerita baru
CREATE POLICY "Pengguna login dapat membuat cerita baru"
  ON public.stories
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    OR auth.uid() = user_id
    OR (created_by IS NULL AND user_id IS NULL)
    OR public.is_bukuna_admin()
  );

-- C. UPDATE: Pemilik cerita (auth.uid() = created_by/user_id) atau Admin dapat mengubah cerita
CREATE POLICY "Pemilik cerita atau Admin dapat mengubah cerita"
  ON public.stories
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by OR auth.uid() = user_id OR public.is_bukuna_admin())
  WITH CHECK (auth.uid() = created_by OR auth.uid() = user_id OR public.is_bukuna_admin());

-- D. DELETE: Pemilik cerita (auth.uid() = created_by/user_id) atau Admin dapat menghapus cerita
CREATE POLICY "Pemilik cerita atau Admin dapat menghapus cerita"
  ON public.stories
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by OR auth.uid() = user_id OR public.is_bukuna_admin());


-- =============================================================================
-- BAGIAN 3: BUCKET SUPABASE STORAGE (story-images)
-- Menyimpan gambar sampul (cover) dan gambar tiap halaman cerita yang diunggah user
-- =============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('story-images', 'story-images', true)
ON CONFLICT (id) DO UPDATE
  SET public = true;

DROP POLICY IF EXISTS "Gambar cerita publik dapat dilihat semua orang" ON storage.objects;
DROP POLICY IF EXISTS "Pengguna login dapat mengunggah gambar cerita" ON storage.objects;
DROP POLICY IF EXISTS "Pengguna login dapat memperbarui gambar cerita" ON storage.objects;
DROP POLICY IF EXISTS "Pengguna login dapat menghapus gambar cerita" ON storage.objects;

CREATE POLICY "Gambar cerita publik dapat dilihat semua orang"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'story-images');

CREATE POLICY "Pengguna login dapat mengunggah gambar cerita"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'story-images');

CREATE POLICY "Pengguna login dapat memperbarui gambar cerita"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'story-images');

CREATE POLICY "Pengguna login dapat menghapus gambar cerita"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'story-images');


-- =============================================================================
-- BAGIAN 4: TABEL CATATAN & ULASAN ORANG TUA (public.story_comments)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.story_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID NULL REFERENCES public.story_comments(id) ON DELETE CASCADE,
  rating INTEGER NULL DEFAULT 5 CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  comment TEXT NOT NULL CHECK (char_length(trim(comment)) >= 2 AND char_length(comment) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.story_comments
  ADD COLUMN IF NOT EXISTS parent_id UUID NULL REFERENCES public.story_comments(id) ON DELETE CASCADE;

ALTER TABLE public.story_comments
  ALTER COLUMN rating DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_story_comments_story_created
  ON public.story_comments (story_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_story_comments_parent_id
  ON public.story_comments (parent_id);

COMMENT ON TABLE public.story_comments IS 'Catatan & ulasan orang tua/guru beserta balasan komentar pada setiap cerita anak di BUKUNA.';

ALTER TABLE public.story_comments ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.story_comments TO anon, authenticated;
GRANT INSERT (story_id, user_id, parent_id, rating, comment) ON TABLE public.story_comments TO authenticated;
GRANT DELETE ON TABLE public.story_comments TO authenticated;

DROP POLICY IF EXISTS "Semua pengunjung dapat membaca ulasan cerita" ON public.story_comments;
DROP POLICY IF EXISTS "Pengguna login dapat menulis ulasan atas namanya sendiri" ON public.story_comments;
DROP POLICY IF EXISTS "Pengguna hanya dapat menghapus ulasannya sendiri" ON public.story_comments;
DROP POLICY IF EXISTS "Pemilik ulasan atau Admin dapat menghapus komentar" ON public.story_comments;

CREATE POLICY "Semua pengunjung dapat membaca ulasan cerita"
  ON public.story_comments
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Pengguna login dapat menulis ulasan atas namanya sendiri"
  ON public.story_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pemilik ulasan atau Admin dapat menghapus komentar"
  ON public.story_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_bukuna_admin());


-- =============================================================================
-- BAGIAN 5: TABEL CERITA FAVORIT PENGGUNA (public.favorites)
-- Menyimpan daftar story_id favorit milik masing-masing pengguna (user_id, story_id)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, story_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON public.favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_story_id ON public.favorites (story_id);

COMMENT ON TABLE public.favorites IS 'Daftar cerita favorit milik pengguna BUKUNA (user_id dan story_id).';

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON TABLE public.favorites TO authenticated;

DROP POLICY IF EXISTS "Pengguna dapat membaca daftar favoritnya sendiri" ON public.favorites;
DROP POLICY IF EXISTS "Pengguna dapat menambahkan cerita ke favoritnya sendiri" ON public.favorites;
DROP POLICY IF EXISTS "Pengguna dapat menghapus cerita dari favoritnya sendiri" ON public.favorites;

CREATE POLICY "Pengguna dapat membaca daftar favoritnya sendiri"
  ON public.favorites
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat menambahkan cerita ke favoritnya sendiri"
  ON public.favorites
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat menghapus cerita dari favoritnya sendiri"
  ON public.favorites
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);


-- =============================================================================
-- BAGIAN 6: TABEL KOLEKSI CERITA PENGGUNA (public.collections & public.collection_items)
-- - public.collections: id, user_id, name, description
-- - public.collection_items: collection_id, user_id, story_id
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collections_user_id ON public.collections (user_id);

COMMENT ON TABLE public.collections IS 'Daftar koleksi cerita yang dibuat oleh pengguna BUKUNA.';

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.collections TO authenticated;

DROP POLICY IF EXISTS "Pengguna dapat membaca koleksinya sendiri" ON public.collections;
DROP POLICY IF EXISTS "Pengguna dapat membuat koleksinya sendiri" ON public.collections;
DROP POLICY IF EXISTS "Pengguna dapat mengubah koleksinya sendiri" ON public.collections;
DROP POLICY IF EXISTS "Pengguna dapat menghapus koleksinya sendiri" ON public.collections;

CREATE POLICY "Pengguna dapat membaca koleksinya sendiri"
  ON public.collections
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat membuat koleksinya sendiri"
  ON public.collections
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat mengubah koleksinya sendiri"
  ON public.collections
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat menghapus koleksinya sendiri"
  ON public.collections
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (collection_id, story_id)
);

CREATE INDEX IF NOT EXISTS idx_collection_items_collection_id ON public.collection_items (collection_id);
CREATE INDEX IF NOT EXISTS idx_collection_items_user_id ON public.collection_items (user_id);

COMMENT ON TABLE public.collection_items IS 'Daftar cerita (story_id) di dalam masing-masing koleksi pengguna BUKUNA.';

ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON TABLE public.collection_items TO authenticated;

DROP POLICY IF EXISTS "Pengguna dapat membaca item koleksinya sendiri" ON public.collection_items;
DROP POLICY IF EXISTS "Pengguna dapat menambah cerita ke koleksinya sendiri" ON public.collection_items;
DROP POLICY IF EXISTS "Pengguna dapat menghapus cerita dari koleksinya sendiri" ON public.collection_items;

CREATE POLICY "Pengguna dapat membaca item koleksinya sendiri"
  ON public.collection_items
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat menambah cerita ke koleksinya sendiri"
  ON public.collection_items
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pengguna dapat menghapus cerita dari koleksinya sendiri"
  ON public.collection_items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =============================================================================
-- BAGIAN 7: TABEL TRANSAKSI PEMBAYARAN QRIS & UPGRADE PAKET (public.transactions)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT UNIQUE DEFAULT ('QRIS-' || gen_random_uuid()::text),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT NULL,
  plan TEXT NULL,
  plan_tier TEXT NULL,
  amount INTEGER NOT NULL DEFAULT 0 CHECK (amount >= 0),
  sender_name TEXT NULL,
  snap_token TEXT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  paid_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS order_id TEXT;
ALTER TABLE public.transactions ALTER COLUMN order_id DROP NOT NULL;
ALTER TABLE public.transactions ALTER COLUMN order_id SET DEFAULT ('QRIS-' || gen_random_uuid()::text);
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS user_email TEXT NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS plan TEXT NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS plan_tier TEXT NULL;
ALTER TABLE public.transactions ALTER COLUMN plan_tier DROP NOT NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS amount INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS sender_name TEXT NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS snap_token TEXT NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ NULL;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_plan_tier_check;
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_plan_check;
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_status_check;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_status_check
  CHECK (UPPER(status) IN ('PENDING', 'APPROVED', 'REJECTED', 'PAID', 'FAILED', 'EXPIRED'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_order_id ON public.transactions (order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions (status);

COMMENT ON TABLE public.transactions IS 'Catatan transaksi pembayaran paket Bukuna Premium (Simulasi QRIS dengan verifikasi Admin & arsip Midtrans).';

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.transactions TO authenticated;

DROP POLICY IF EXISTS "Pengguna dapat membaca riwayat transaksinya sendiri" ON public.transactions;
DROP POLICY IF EXISTS "Pengguna dapat mengirim konfirmasi pembayaran QRIS sendiri" ON public.transactions;
DROP POLICY IF EXISTS "Admin dapat memverifikasi status transaksi pembayaran" ON public.transactions;

CREATE POLICY "Pengguna dapat membaca riwayat transaksinya sendiri"
  ON public.transactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_bukuna_admin());

CREATE POLICY "Pengguna dapat mengirim konfirmasi pembayaran QRIS sendiri"
  ON public.transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND UPPER(COALESCE(status, 'PENDING')) = 'PENDING'
  );

CREATE POLICY "Admin dapat memverifikasi status transaksi pembayaran"
  ON public.transactions
  FOR UPDATE
  TO authenticated
  USING (public.is_bukuna_admin())
  WITH CHECK (public.is_bukuna_admin());
