-- ============================================================================
-- TimeTrade - PostgreSQL Schema & Row Level Security (RLS) Policies
-- Migration: 20261013000000_init_timetrade_schema.sql
-- ============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS & DOMAINS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('self-declared', 'pending_review', 'verified', 'needs_revision');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE exchange_status AS ENUM ('pending', 'accepted', 'completed', 'rejected', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE session_status AS ENUM ('scheduled', 'active', 'ended');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE transaction_type AS ENUM ('signup_bonus', 'teaching_reward', 'learning_cost', 'adjustment');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. PROFILES TABLE (Linked with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT DEFAULT 'https://picsum.photos/id/1012/200/200',
  bio TEXT DEFAULT 'Eager student ready to share skills and learn on TimeTrade.',
  college TEXT DEFAULT 'University Campus',
  year TEXT DEFAULT '2nd Year B.Tech CSE',
  credits INTEGER NOT NULL DEFAULT 10 CHECK (credits >= 0),
  hours_helped NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (hours_helped >= 0),
  hours_learned NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (hours_learned >= 0),
  role user_role NOT NULL DEFAULT 'student',
  skills_wanted TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. SKILLS CATALOGUE TABLE
CREATE TABLE IF NOT EXISTS public.skills (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  credits_per_hour INTEGER NOT NULL DEFAULT 1 CHECK (credits_per_hour > 0),
  tags TEXT[] DEFAULT '{}',
  availability TEXT DEFAULT 'Flexible',
  image_url TEXT DEFAULT 'https://picsum.photos/id/0/600/400',
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.0,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. TEACHER SKILLS & VERIFICATION TABLE
CREATE TABLE IF NOT EXISTS public.teacher_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  status verification_status NOT NULL DEFAULT 'self-declared',
  evidence_url TEXT,
  portfolio_url TEXT,
  experience_notes TEXT,
  review_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_teacher_skill UNIQUE (teacher_id, skill_id)
);

-- 6. EXCHANGES TABLE (Peer tutoring requests)
CREATE TABLE IF NOT EXISTS public.exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id TEXT NOT NULL REFERENCES public.skills(id),
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status exchange_status NOT NULL DEFAULT 'pending',
  duration INTEGER NOT NULL DEFAULT 1 CHECK (duration > 0),
  message TEXT DEFAULT '',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  CONSTRAINT no_self_exchange CHECK (requester_id != provider_id)
);

-- 7. CREDIT TRANSACTIONS LEDGER TABLE (Immutable transaction record)
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exchange_id UUID REFERENCES public.exchanges(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  transaction_type transaction_type NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. TEACHING SESSIONS TABLE (Live audio/video rooms)
CREATE TABLE IF NOT EXISTS public.teaching_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exchange_id UUID REFERENCES public.exchanges(id) ON DELETE SET NULL,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES public.skills(id),
  room_id TEXT NOT NULL UNIQUE,
  status session_status NOT NULL DEFAULT 'scheduled',
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT no_self_session CHECK (teacher_id != student_id)
);

-- 9. TEMPORARY SESSION CHAT MESSAGES
CREATE TABLE IF NOT EXISTS public.session_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.teaching_sessions(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exchange_id UUID REFERENCES public.exchanges(id) ON DELETE SET NULL,
  skill_id TEXT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_teacher_skills_teacher ON public.teacher_skills(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_skills_skill ON public.teacher_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_participants ON public.exchanges(requester_id, provider_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user ON public.credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_room ON public.teaching_sessions(room_id);
CREATE INDEX IF NOT EXISTS idx_session_messages_session ON public.session_messages(session_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teaching_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES POLICIES
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- 2. SKILLS POLICIES
CREATE POLICY "Skills are viewable by everyone"
  ON public.skills FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert new skills"
  ON public.skills FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- 3. TEACHER SKILLS POLICIES
CREATE POLICY "Teacher skills are viewable by everyone"
  ON public.teacher_skills FOR SELECT
  USING (true);

CREATE POLICY "Teachers can submit or update their own skills"
  ON public.teacher_skills FOR INSERT
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can update their own unverified skill entries"
  ON public.teacher_skills FOR UPDATE
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

-- 4. EXCHANGES POLICIES
CREATE POLICY "Users can view exchanges where they are participants"
  ON public.exchanges FOR SELECT
  USING (auth.uid() = requester_id OR auth.uid() = provider_id);

CREATE POLICY "Requesters can create exchanges"
  ON public.exchanges FOR INSERT
  WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Participants can update exchange status"
  ON public.exchanges FOR UPDATE
  USING (auth.uid() = requester_id OR auth.uid() = provider_id);

-- 5. CREDIT TRANSACTIONS POLICIES (Users can view their ledger, insert managed by RPC)
CREATE POLICY "Users can view their own credit transactions"
  ON public.credit_transactions FOR SELECT
  USING (auth.uid() = user_id);

-- 6. TEACHING SESSIONS POLICIES
CREATE POLICY "Participants can view their teaching sessions"
  ON public.teaching_sessions FOR SELECT
  USING (auth.uid() = teacher_id OR auth.uid() = student_id);

CREATE POLICY "Participants can create sessions"
  ON public.teaching_sessions FOR INSERT
  WITH CHECK (auth.uid() = teacher_id OR auth.uid() = student_id);

CREATE POLICY "Participants can update sessions"
  ON public.teaching_sessions FOR UPDATE
  USING (auth.uid() = teacher_id OR auth.uid() = student_id);

-- 7. SESSION MESSAGES POLICIES
CREATE POLICY "Participants can view session messages"
  ON public.session_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.teaching_sessions s
      WHERE s.id = session_id
        AND (s.teacher_id = auth.uid() OR s.student_id = auth.uid())
    )
  );

CREATE POLICY "Participants can send messages during active sessions"
  ON public.session_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.teaching_sessions s
      WHERE s.id = session_id
        AND s.status = 'active'
        AND (s.teacher_id = auth.uid() OR s.student_id = auth.uid())
    )
  );

-- 8. REVIEWS POLICIES
CREATE POLICY "Reviews are viewable by everyone"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can submit reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = reviewer_id);

-- ============================================================================
-- ATOMIC STORED FUNCTION: COMPLETE EXCHANGE & RECORD LEDGER TRANSACTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.complete_exchange_and_transfer_credits(
  p_exchange_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_exchange RECORD;
  v_provider RECORD;
  v_requester RECORD;
  v_amount INTEGER;
BEGIN
  -- 1. Fetch and lock exchange record to prevent race conditions & double-spend
  SELECT * INTO v_exchange
  FROM public.exchanges
  WHERE id = p_exchange_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Exchange not found: %', p_exchange_id;
  END IF;

  -- 2. Verify authorization
  IF v_caller_id IS NOT NULL AND v_caller_id != v_exchange.requester_id AND v_caller_id != v_exchange.provider_id THEN
    RAISE EXCEPTION 'Unauthorized: Caller is not a participant in this exchange';
  END IF;

  -- 3. Verify status
  IF v_exchange.status = 'completed' THEN
    RAISE EXCEPTION 'Exchange is already completed. Duplicate rewards are prohibited.';
  END IF;

  IF v_exchange.status != 'accepted' THEN
    RAISE EXCEPTION 'Exchange must be in accepted status before completion. Current status: %', v_exchange.status;
  END IF;

  v_amount := v_exchange.duration;

  -- 4. Lock and check requester balance
  SELECT * INTO v_requester
  FROM public.profiles
  WHERE id = v_exchange.requester_id
  FOR UPDATE;

  IF v_requester.credits < v_amount THEN
    RAISE EXCEPTION 'Requester has insufficient credits balance (% available, % needed)', v_requester.credits, v_amount;
  END IF;

  -- 5. Lock provider
  SELECT * INTO v_provider
  FROM public.profiles
  WHERE id = v_exchange.provider_id
  FOR UPDATE;

  -- 6. Update requester profile
  UPDATE public.profiles
  SET
    credits = credits - v_amount,
    hours_learned = hours_learned + v_amount,
    updated_at = now()
  WHERE id = v_exchange.requester_id;

  -- 7. Update provider profile
  UPDATE public.profiles
  SET
    credits = credits + v_amount,
    hours_helped = hours_helped + v_amount,
    updated_at = now()
  WHERE id = v_exchange.provider_id;

  -- 8. Mark exchange completed
  UPDATE public.exchanges
  SET
    status = 'completed',
    completed_at = now()
  WHERE id = p_exchange_id;

  -- 9. Insert immutable credit ledger records
  INSERT INTO public.credit_transactions (
    user_id, exchange_id, amount, transaction_type, balance_after, description
  ) VALUES (
    v_exchange.provider_id,
    p_exchange_id,
    v_amount,
    'teaching_reward',
    v_provider.credits + v_amount,
    format('Earned %s credit(s) for completing teaching session', v_amount)
  );

  INSERT INTO public.credit_transactions (
    user_id, exchange_id, amount, transaction_type, balance_after, description
  ) VALUES (
    v_exchange.requester_id,
    p_exchange_id,
    -v_amount,
    'learning_cost',
    v_requester.credits - v_amount,
    format('Deducted %s credit(s) for completed learning session', v_amount)
  );

  RETURN jsonb_build_object(
    'success', true,
    'exchange_id', p_exchange_id,
    'credits_transferred', v_amount,
    'provider_balance', v_provider.credits + v_amount,
    'requester_balance', v_requester.credits - v_amount
  );
END;
$$;

-- ============================================================================
-- AUTH SIGNUP TRIGGER (Automatically populates public.profiles on new signup)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    name,
    email,
    avatar_url,
    credits
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', 'https://picsum.photos/id/1012/200/200'),
    10 -- Initial bonus: 10 Time Credits
  )
  ON CONFLICT (id) DO NOTHING;

  -- Also record signup bonus in ledger
  INSERT INTO public.credit_transactions (
    user_id, amount, transaction_type, balance_after, description
  ) VALUES (
    NEW.id, 10, 'signup_bonus', 10, 'Welcome bonus: 10 Time Credits'
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable Supabase Realtime replication on relevant tables
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.exchanges;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.teaching_sessions;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.session_messages;
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN duplicate_object THEN null;
END $$;
