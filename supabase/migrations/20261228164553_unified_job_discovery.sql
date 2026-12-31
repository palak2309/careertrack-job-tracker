-- CareerTrack USP 3: Unified Job Discovery (Local Migration — Review Before Remote Apply)
-- Preserves existing public.job_applications and RLS security boundaries.

CREATE TABLE IF NOT EXISTS public.discovered_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_key text NOT NULL CHECK (
    source_key IN ('manual', 'linkedin', 'wellfound', 'internshala', 'public_api')
  ),
  source_label text NOT NULL,
  external_job_id text,
  canonical_url text,
  job_url text,
  company_name text NOT NULL,
  job_title text NOT NULL,
  description text,
  requirements text,
  required_skills text[] NOT NULL DEFAULT '{}'::text[],
  preferred_skills text[] NOT NULL DEFAULT '{}'::text[],
  location text,
  work_mode text NOT NULL DEFAULT 'Remote' CHECK (work_mode IN ('Remote', 'Hybrid', 'Onsite')),
  employment_type text NOT NULL DEFAULT 'Full-time' CHECK (
    employment_type IN ('Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance')
  ),
  experience_level text,
  salary_min numeric,
  salary_max numeric,
  salary_currency text NOT NULL DEFAULT 'INR',
  salary_display text,
  posted_at timestamptz,
  application_deadline date,
  is_saved boolean NOT NULL DEFAULT false,
  is_viewed boolean NOT NULL DEFAULT false,
  viewed_at timestamptz,
  imported_application_id uuid,
  duplicate_of_job_id uuid,
  raw_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT discovered_jobs_id_user_id_unique UNIQUE (id, user_id),
  CONSTRAINT discovered_jobs_imported_application_owner_fk
    FOREIGN KEY (imported_application_id, user_id)
    REFERENCES public.job_applications(id, user_id)
    ON DELETE SET NULL (imported_application_id),
  CONSTRAINT discovered_jobs_duplicate_owner_fk
    FOREIGN KEY (duplicate_of_job_id, user_id)
    REFERENCES public.discovered_jobs(id, user_id)
    ON DELETE SET NULL (duplicate_of_job_id),
  CONSTRAINT discovered_jobs_salary_range_check CHECK (
    salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discovered_jobs_user_source_ext
  ON public.discovered_jobs USING btree (user_id, source_key, external_job_id)
  WHERE external_job_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_discovered_jobs_user_saved
  ON public.discovered_jobs USING btree (user_id, is_saved, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_discovered_jobs_user_canonical_url
  ON public.discovered_jobs USING btree (user_id, canonical_url)
  WHERE canonical_url IS NOT NULL;

DROP TRIGGER IF EXISTS set_discovered_jobs_updated_at ON public.discovered_jobs;
CREATE TRIGGER set_discovered_jobs_updated_at
  BEFORE UPDATE ON public.discovered_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.discovered_jobs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.discovered_jobs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.discovered_jobs TO authenticated;

DROP POLICY IF EXISTS "Users can view their own discovered jobs" ON public.discovered_jobs;
CREATE POLICY "Users can view their own discovered jobs"
  ON public.discovered_jobs
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own discovered jobs" ON public.discovered_jobs;
CREATE POLICY "Users can create their own discovered jobs"
  ON public.discovered_jobs
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own discovered jobs" ON public.discovered_jobs;
CREATE POLICY "Users can update their own discovered jobs"
  ON public.discovered_jobs
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own discovered jobs" ON public.discovered_jobs;
CREATE POLICY "Users can delete their own discovered jobs"
  ON public.discovered_jobs
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
