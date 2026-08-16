-- =============================================
-- UMURIMO APP - SUPABASE DATABASE SCHEMA
-- Run this entire script in Supabase SQL Editor
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLE: profiles
-- =============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL,
  email           TEXT NOT NULL,
  phone           TEXT,
  role            TEXT NOT NULL DEFAULT 'creator' CHECK (role IN ('creator', 'admin')),
  level           INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
  a2_certificate_url  TEXT,
  certificate_status  TEXT NOT NULL DEFAULT 'pending' CHECK (certificate_status IN ('pending', 'approved', 'rejected')),
  wallet_balance  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_earned    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- TABLE: channels
-- =============================================
CREATE TABLE IF NOT EXISTS public.channels (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel_name    TEXT NOT NULL,
  channel_url     TEXT NOT NULL,
  youtube_channel_id  TEXT,
  platform        TEXT NOT NULL DEFAULT 'youtube',
  assigned_by     UUID REFERENCES public.profiles(id),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- TABLE: tasks
-- =============================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel_id      UUID REFERENCES public.channels(id) ON DELETE SET NULL,
  submission_url  TEXT NOT NULL,
  video_id        TEXT,
  video_title     TEXT,
  channel_name    TEXT,
  thumbnail_url   TEXT,
  platform        TEXT NOT NULL DEFAULT 'youtube',
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  earnings_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  reviewed_at     TIMESTAMPTZ,
  reviewed_by     UUID REFERENCES public.profiles(id),
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- TABLE: wallet_transactions
-- =============================================
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type            TEXT NOT NULL CHECK (type IN ('credit', 'debit', 'payout')),
  amount          NUMERIC(12, 2) NOT NULL,
  description     TEXT,
  task_id         UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- TABLE: notifications
-- =============================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- PROFILES: Users can read their own, admins can read all
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ));

-- CHANNELS: Creators see their own, admins see all
CREATE POLICY "channels_select" ON public.channels
  FOR SELECT USING (
    creator_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "channels_admin_all" ON public.channels
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "channels_creator_select" ON public.channels
  FOR SELECT USING (creator_id = auth.uid());

-- TASKS: Creators see their own, admins see all
CREATE POLICY "tasks_creator_select" ON public.tasks
  FOR SELECT USING (creator_id = auth.uid());

CREATE POLICY "tasks_creator_insert" ON public.tasks
  FOR INSERT WITH CHECK (creator_id = auth.uid());

CREATE POLICY "tasks_admin_all" ON public.tasks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- WALLET TRANSACTIONS: Creators see their own, admins see all
CREATE POLICY "wallet_creator_select" ON public.wallet_transactions
  FOR SELECT USING (creator_id = auth.uid());

CREATE POLICY "wallet_admin_all" ON public.wallet_transactions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "wallet_creator_insert" ON public.wallet_transactions
  FOR INSERT WITH CHECK (creator_id = auth.uid());

-- NOTIFICATIONS: Users see their own
CREATE POLICY "notif_own" ON public.notifications
  FOR ALL USING (user_id = auth.uid());

-- =============================================
-- STORAGE BUCKET: documents (for certificates)
-- =============================================
-- Run this in Supabase Dashboard > Storage > New Bucket
-- Or via SQL:
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "documents_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents');

CREATE POLICY "documents_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');

CREATE POLICY "documents_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- =============================================
-- SEED: Create default admin user
-- NOTE: First register via the app with your admin email/password,
--       then run this UPDATE to promote them to admin:
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
-- =============================================

-- =============================================
-- USEFUL QUERIES
-- =============================================
-- View all creators with their stats:
-- SELECT p.full_name, p.email, p.level, p.wallet_balance, p.total_earned,
--        COUNT(t.id) as total_tasks,
--        COUNT(CASE WHEN t.status='approved' THEN 1 END) as approved_tasks
-- FROM profiles p
-- LEFT JOIN tasks t ON t.creator_id = p.id
-- WHERE p.role = 'creator'
-- GROUP BY p.id;
