-- ============================================================================
-- TimeTrade - AI Certificate Relevance Analysis Schema Enhancement
-- Migration: 20261014010000_ai_certificate_analysis.sql
-- ============================================================================

-- 1. ENHANCE TEACHER SKILLS WITH AI ANALYSIS COLUMNS
ALTER TABLE public.teacher_skills
  ADD COLUMN IF NOT EXISTS ai_analysis JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS ai_analysis_status TEXT DEFAULT 'not_analyzed',
  ADD COLUMN IF NOT EXISTS ai_analyzed_at TIMESTAMPTZ DEFAULT NULL;

-- 2. CREATE FUNCTION TO INVALIDATE AI ANALYSIS ON EVIDENCE/SKILL UPDATE
CREATE OR REPLACE FUNCTION public.invalidate_ai_analysis_on_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- If certificate file path or evidence URL changed, reset AI analysis
  IF (OLD.certificate_file_path IS DISTINCT FROM NEW.certificate_file_path) OR
     (OLD.certificate_url IS DISTINCT FROM NEW.certificate_url) OR
     (OLD.evidence_url IS DISTINCT FROM NEW.evidence_url) THEN
    NEW.ai_analysis := NULL;
    NEW.ai_analysis_status := 'not_analyzed';
    NEW.ai_analyzed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_invalidate_ai_analysis ON public.teacher_skills;
CREATE TRIGGER trg_invalidate_ai_analysis
  BEFORE UPDATE ON public.teacher_skills
  FOR EACH ROW
  EXECUTE FUNCTION public.invalidate_ai_analysis_on_change();

-- 3. ENSURE TEACHERS CAN UPDATE AI ANALYSIS RESULTS ON THEIR OWN SKILLS
DO $$ BEGIN
  CREATE POLICY "Teachers can update ai analysis on own skills"
    ON public.teacher_skills FOR UPDATE
    TO authenticated
    USING (auth.uid() = teacher_id)
    WITH CHECK (auth.uid() = teacher_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
