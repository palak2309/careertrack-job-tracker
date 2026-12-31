-- CareerTrack USP 4: Career Growth Planner (Local Migration — Review Before Remote Apply)
-- Note: public.notes enforces note_has_parent (requiring application_id, company_id, contact_id, or interview_id),
-- so standalone Career Growth Planner goals require a dedicated user-owned table.

CREATE TABLE IF NOT EXISTS public.career_growth_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_role text NOT NULL,
  objective text NOT NULL,
  target_skills text[] NOT NULL DEFAULT '{}'::text[],
  weekly_learning_goal text,
  application_target_per_week integer NOT NULL DEFAULT 0 CHECK (application_target_per_week >= 0),
  target_date date,
  status text NOT NULL DEFAULT 'Not Started' CHECK (
    status IN ('Not Started', 'In Progress', 'Completed', 'Paused')
  ),
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  progress_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_growth_goals_user_status
  ON public.career_growth_goals USING btree (user_id, status, created_at DESC);

DROP TRIGGER IF EXISTS set_career_growth_goals_updated_at ON public.career_growth_goals;
CREATE TRIGGER set_career_growth_goals_updated_at
  BEFORE UPDATE ON public.career_growth_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.career_growth_goals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.career_growth_goals FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.career_growth_goals TO authenticated;

DROP POLICY IF EXISTS "Users can view their own growth goals" ON public.career_growth_goals;
CREATE POLICY "Users can view their own growth goals"
  ON public.career_growth_goals
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own growth goals" ON public.career_growth_goals;
CREATE POLICY "Users can create their own growth goals"
  ON public.career_growth_goals
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own growth goals" ON public.career_growth_goals;
CREATE POLICY "Users can update their own growth goals"
  ON public.career_growth_goals
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own growth goals" ON public.career_growth_goals;
CREATE POLICY "Users can delete their own growth goals"
  ON public.career_growth_goals
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
