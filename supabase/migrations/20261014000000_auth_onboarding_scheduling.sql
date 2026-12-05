-- ============================================================================
-- TimeTrade - Auth, Guided Onboarding, Certificates Storage, and Time-Slot Scheduling
-- Migration: 20261014000000_auth_onboarding_scheduling.sql
-- ============================================================================

-- 1. EXTEND ENUM TYPES
DO $$ BEGIN
  ALTER TYPE exchange_status ADD VALUE IF NOT EXISTS 'expired';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE exchange_status ADD VALUE IF NOT EXISTS 'in_progress';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE verification_status ADD VALUE IF NOT EXISTS 'rejected';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. ENHANCE PROFILES TABLE
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS course TEXT DEFAULT 'B.Tech CSE';

-- 2b. ADD MISSING INSERT POLICY FOR PROFILES (Needed for client-side upsert fallback)
DO $$ BEGIN
  CREATE POLICY "Authenticated users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2c. ADD SCHEDULED_AT COLUMN TO TEACHING_SESSIONS (Required by accept_exchange_with_slot RPC)
ALTER TABLE public.teaching_sessions
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ DEFAULT NULL;

-- 3. ENHANCE TEACHER SKILLS TABLE (Storage path for certificates)
ALTER TABLE public.teacher_skills
  ADD COLUMN IF NOT EXISTS certificate_file_path TEXT,
  ADD COLUMN IF NOT EXISTS certificate_url TEXT;

-- 4. ENHANCE EXCHANGES TABLE (Preferred time slots & automated expiry)
ALTER TABLE public.exchanges
  ADD COLUMN IF NOT EXISTS preferred_slots JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS confirmed_slot JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ DEFAULT (now() + interval '24 hours');

-- 5. FUNCTION TO EXPIRE STALE EXCHANGES (Older than 24 hours without acceptance)
CREATE OR REPLACE FUNCTION public.expire_stale_exchanges()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count INTEGER;
BEGIN
  UPDATE public.exchanges
  SET status = 'expired'
  WHERE status = 'pending'
    AND (
      expires_at <= now()
      OR (requested_at <= (now() - interval '24 hours') AND expires_at IS NULL)
    );

  GET DIAGNOSTICS v_expired_count = ROW_COUNT;
  RETURN v_expired_count;
END;
$$;

-- 6. RPC TO ACCEPT EXCHANGE WITH CONFIRMED TIME SLOT
CREATE OR REPLACE FUNCTION public.accept_exchange_with_slot(
  p_exchange_id UUID,
  p_selected_slot JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exchange RECORD;
  v_caller_id UUID := auth.uid();
  v_overlap_count INTEGER := 0;
BEGIN
  -- 1. Fetch exchange
  SELECT * INTO v_exchange
  FROM public.exchanges
  WHERE id = p_exchange_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Exchange not found: %', p_exchange_id;
  END IF;

  -- 2. Verify caller is the provider (teacher)
  IF v_caller_id IS NOT NULL AND v_caller_id != v_exchange.provider_id THEN
    RAISE EXCEPTION 'Unauthorized: Only the assigned teacher can accept this exchange';
  END IF;

  -- 3. Verify status
  IF v_exchange.status != 'pending' THEN
    RAISE EXCEPTION 'Exchange is not in pending status (Current: %)', v_exchange.status;
  END IF;

  -- 4. Verify not expired
  IF v_exchange.expires_at IS NOT NULL AND v_exchange.expires_at <= now() THEN
    UPDATE public.exchanges SET status = 'expired' WHERE id = p_exchange_id;
    RAISE EXCEPTION 'This exchange request has expired after 24 hours of inactivity';
  END IF;

  -- 5. Check overlapping confirmed sessions for teacher at same date/startTime
  IF p_selected_slot ? 'date' AND p_selected_slot ? 'startTime' THEN
    SELECT COUNT(*) INTO v_overlap_count
    FROM public.exchanges
    WHERE (provider_id = v_exchange.provider_id OR requester_id = v_exchange.provider_id)
      AND status = 'accepted'
      AND confirmed_slot->>'date' = p_selected_slot->>'date'
      AND confirmed_slot->>'startTime' = p_selected_slot->>'startTime'
      AND id != p_exchange_id;

    IF v_overlap_count > 0 THEN
      RAISE EXCEPTION 'You already have another confirmed session scheduled at % %',
        p_selected_slot->>'date', p_selected_slot->>'startTime';
    END IF;
  END IF;

  -- 6. Update exchange status and confirmed slot
  UPDATE public.exchanges
  SET
    status = 'accepted',
    confirmed_slot = p_selected_slot
  WHERE id = p_exchange_id;

  -- 7. Ensure teaching_session is created or updated
  INSERT INTO public.teaching_sessions (
    exchange_id,
    teacher_id,
    student_id,
    skill_id,
    room_id,
    status,
    scheduled_at
  ) VALUES (
    v_exchange.id,
    v_exchange.provider_id,
    v_exchange.requester_id,
    v_exchange.skill_id,
    'room-' || v_exchange.id::text,
    'scheduled',
    (p_selected_slot->>'date') || ' ' || (p_selected_slot->>'startTime')
  )
  ON CONFLICT (room_id) DO UPDATE
  SET scheduled_at = (p_selected_slot->>'date') || ' ' || (p_selected_slot->>'startTime');

  RETURN jsonb_build_object(
    'success', true,
    'exchange_id', p_exchange_id,
    'status', 'accepted',
    'confirmed_slot', p_selected_slot
  );
END;
$$;

-- 7. SUPABASE STORAGE BUCKET CONFIGURATION FOR CERTIFICATES
-- Insert bucket if storage schema exists
DO $$ BEGIN
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'certificates',
    'certificates',
    false, -- Private bucket
    5242880, -- 5 MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
  ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
EXCEPTION
  WHEN undefined_table THEN null;
  WHEN others THEN null;
END $$;

-- STORAGE RLS POLICIES FOR CERTIFICATES BUCKET
DO $$ BEGIN
  -- Policy 1: Authenticated users can upload certificate to their own folder: userId/...
  CREATE POLICY "Users can upload certificate files to own folder"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'certificates' AND
      (storage.foldername(name))[1] = auth.uid()::text
    );
EXCEPTION
  WHEN duplicate_object THEN null;
  WHEN undefined_table THEN null;
END $$;

DO $$ BEGIN
  -- Policy 2: Users can view their own certificates or certificates submitted to their exchanges
  CREATE POLICY "Users can view relevant certificate files"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'certificates' AND
      (
        (storage.foldername(name))[1] = auth.uid()::text
        OR EXISTS (
          SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
        )
      )
    );
EXCEPTION
  WHEN duplicate_object THEN null;
  WHEN undefined_table THEN null;
END $$;
