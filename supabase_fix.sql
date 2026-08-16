-- =============================================
-- UMURIMO - DATABASE FIX SCRIPT
-- Run this in Supabase SQL Editor to fix the
-- 401 error on profile creation
-- =============================================

-- =============================================
-- STEP 1: DROP old broken RLS policies
-- =============================================
DROP POLICY IF EXISTS "profiles_select_own"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"    ON public.profiles;
DROP POLICY IF EXISTS "channels_select"        ON public.channels;
DROP POLICY IF EXISTS "channels_admin_all"     ON public.channels;
DROP POLICY IF EXISTS "channels_creator_select" ON public.channels;
DROP POLICY IF EXISTS "tasks_creator_select"   ON public.tasks;
DROP POLICY IF EXISTS "tasks_creator_insert"   ON public.tasks;
DROP POLICY IF EXISTS "tasks_admin_all"        ON public.tasks;
DROP POLICY IF EXISTS "wallet_creator_select"  ON public.wallet_transactions;
DROP POLICY IF EXISTS "wallet_admin_all"       ON public.wallet_transactions;
DROP POLICY IF EXISTS "wallet_creator_insert"  ON public.wallet_transactions;
DROP POLICY IF EXISTS "notif_own"              ON public.notifications;

-- =============================================
-- STEP 2: Auto-create profile trigger
-- This runs as SECURITY DEFINER (bypasses RLS)
-- whenever a new user signs up
-- =============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone,
    role,
    level,
    certificate_status,
    wallet_balance,
    total_earned
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Creator'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'creator',
    1,
    'pending',
    0,
    0
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- STEP 3: Helper function to check if admin
-- (avoids recursive RLS policy lookups)
-- =============================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- =============================================
-- STEP 4: Clean RLS Policies for PROFILES
-- =============================================

-- Anyone authenticated can read their own profile; admins can read all
CREATE POLICY "profiles_select"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

-- Only the trigger (SECURITY DEFINER) inserts — but allow service_role too
CREATE POLICY "profiles_insert"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Users update their own; admins update any
CREATE POLICY "profiles_update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- =============================================
-- STEP 5: Clean RLS Policies for CHANNELS
-- =============================================

CREATE POLICY "channels_select"
  ON public.channels FOR SELECT
  USING (creator_id = auth.uid() OR public.is_admin());

CREATE POLICY "channels_insert"
  ON public.channels FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "channels_update"
  ON public.channels FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "channels_delete"
  ON public.channels FOR DELETE
  USING (public.is_admin());

-- =============================================
-- STEP 6: Clean RLS Policies for TASKS
-- =============================================

CREATE POLICY "tasks_select"
  ON public.tasks FOR SELECT
  USING (creator_id = auth.uid() OR public.is_admin());

CREATE POLICY "tasks_insert"
  ON public.tasks FOR INSERT
  WITH CHECK (creator_id = auth.uid());

CREATE POLICY "tasks_update"
  ON public.tasks FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "tasks_delete"
  ON public.tasks FOR DELETE
  USING (public.is_admin());

-- =============================================
-- STEP 7: Clean RLS Policies for WALLET TRANSACTIONS
-- =============================================

CREATE POLICY "wallet_select"
  ON public.wallet_transactions FOR SELECT
  USING (creator_id = auth.uid() OR public.is_admin());

CREATE POLICY "wallet_insert"
  ON public.wallet_transactions FOR INSERT
  WITH CHECK (public.is_admin() OR creator_id = auth.uid());

CREATE POLICY "wallet_update"
  ON public.wallet_transactions FOR UPDATE
  USING (public.is_admin());

-- =============================================
-- STEP 8: Clean RLS Policies for NOTIFICATIONS
-- =============================================

CREATE POLICY "notif_select"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "notif_insert"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin() OR user_id = auth.uid());

CREATE POLICY "notif_update"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid());

-- =============================================
-- STEP 9: Disable email confirmation (recommended for dev)
-- Do this in Supabase Dashboard:
--   Authentication → Settings → Email → Confirm email: OFF
-- =============================================

-- =============================================
-- STEP 10: Make an existing user admin
-- Replace with your actual admin email:
-- =============================================
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
