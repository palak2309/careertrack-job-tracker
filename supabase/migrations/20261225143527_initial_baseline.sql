-- ============================================================================
-- CareerTrack Initial Baseline Migration
-- ============================================================================
-- Migration filename : 20261225143527_initial_baseline.sql
-- Target Supabase ref: ypidvsrecxdvstxcwabf
-- Recovery method    : Read-only catalog reconstruction via
--                      `supabase db query --linked` (pg_catalog,
--                      information_schema, pg_policies, storage.buckets)
--                      because Docker Desktop and pg_dump are not installed
--                      locally, and `supabase_migrations.schema_migrations`
--                      does not yet exist on the remote database.
--
-- IMPORTANT:
--   - Sections 1 through 7 reproduce the EXACT existing live remote schema
--     and security configuration without modification.
--   - Section 8 records clearly separated, COMMENTED-OUT proposed hardening
--     and performance improvements identified during the audit (not live).
--   - Do NOT execute against the live remote database directly; establish
--     migration history first with `supabase migration repair`.
-- ============================================================================


-- ============================================================================
-- SECTION 1: EXTENSIONS (Live in `extensions` / `vault` / `pg_catalog`)
-- ============================================================================
-- Note: `plpgsql` (pg_catalog), `pg_stat_statements` (extensions), and
-- `supabase_vault` (vault) are Supabase platform-managed extensions present on
-- the live instance and are not recreated here.

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;


-- ============================================================================
-- SECTION 2: TABLES & CONSTRAINTS (Live `public` schema, dependency order)
-- ============================================================================

-- 1. public.profiles
CREATE TABLE public.profiles (
    id uuid NOT NULL,
    email text NOT NULL,
    full_name text,
    avatar_url text,
    timezone text NOT NULL DEFAULT 'Asia/Kolkata'::text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT profiles_pkey PRIMARY KEY (id),
    CONSTRAINT profiles_email_key UNIQUE (email),
    CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- 2. public.companies
CREATE TABLE public.companies (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    name text NOT NULL,
    website text,
    industry text,
    location text,
    linkedin_url text,
    logo_url text,
    description text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT companies_pkey PRIMARY KEY (id),
    CONSTRAINT companies_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT unique_company_per_user UNIQUE (user_id, name),
    CONSTRAINT companies_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- 3. public.contacts
CREATE TABLE public.contacts (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    company_id uuid,
    name text NOT NULL,
    designation text,
    email text,
    phone text,
    linkedin_url text,
    notes text,
    last_contacted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT contacts_pkey PRIMARY KEY (id),
    CONSTRAINT contacts_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT contacts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT contacts_company_owner_fk FOREIGN KEY (company_id, user_id) REFERENCES public.companies(id, user_id) ON DELETE SET NULL (company_id)
);

-- 4. public.resumes
CREATE TABLE public.resumes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    title text NOT NULL,
    file_name text NOT NULL,
    storage_path text NOT NULL,
    file_size bigint NOT NULL,
    mime_type text NOT NULL,
    description text,
    skills jsonb NOT NULL DEFAULT '[]'::jsonb,
    version integer NOT NULL DEFAULT 1,
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT resumes_pkey PRIMARY KEY (id),
    CONSTRAINT resumes_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT resumes_storage_path_key UNIQUE (storage_path),
    CONSTRAINT resumes_file_size_check CHECK (file_size > 0),
    CONSTRAINT resumes_mime_type_check CHECK (mime_type = ANY (ARRAY['application/pdf'::text, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'::text])),
    CONSTRAINT resumes_version_check CHECK (version > 0),
    CONSTRAINT resumes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- 5. public.career_profiles
CREATE TABLE public.career_profiles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    headline text,
    summary text,
    current_location text,
    target_roles text[] NOT NULL DEFAULT '{}'::text[],
    target_locations text[] NOT NULL DEFAULT '{}'::text[],
    preferred_work_modes text[] NOT NULL DEFAULT '{}'::text[],
    years_of_experience numeric(4,1) NOT NULL DEFAULT 0,
    linkedin_url text,
    github_url text,
    portfolio_url text,
    skills jsonb NOT NULL DEFAULT '[]'::jsonb,
    education jsonb NOT NULL DEFAULT '[]'::jsonb,
    work_experience jsonb NOT NULL DEFAULT '[]'::jsonb,
    projects jsonb NOT NULL DEFAULT '[]'::jsonb,
    certifications jsonb NOT NULL DEFAULT '[]'::jsonb,
    source_resume_id uuid,
    ai_extracted_at timestamp with time zone,
    ai_extraction_version text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT career_profiles_pkey PRIMARY KEY (id),
    CONSTRAINT career_profiles_user_id_key UNIQUE (user_id),
    CONSTRAINT career_profiles_years_of_experience_check CHECK (years_of_experience >= 0::numeric),
    CONSTRAINT career_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT career_profiles_resume_owner_fk FOREIGN KEY (source_resume_id, user_id) REFERENCES public.resumes(id, user_id) ON DELETE SET NULL (source_resume_id)
);

-- 6. public.job_applications
CREATE TABLE public.job_applications (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    company_id uuid,
    contact_id uuid,
    resume_id uuid,
    company_name text NOT NULL,
    job_title text NOT NULL,
    job_description text,
    job_url text,
    location text,
    work_mode text,
    employment_type text,
    salary_min numeric(12,2),
    salary_max numeric(12,2),
    salary_currency text DEFAULT 'INR'::text,
    status text NOT NULL DEFAULT 'Saved'::text,
    priority text NOT NULL DEFAULT 'Medium'::text,
    application_date date,
    deadline date,
    status_updated_at timestamp with time zone NOT NULL DEFAULT now(),
    kanban_order integer NOT NULL DEFAULT 0,
    notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT job_applications_pkey PRIMARY KEY (id),
    CONSTRAINT job_applications_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT job_applications_employment_type_check CHECK (employment_type = ANY (ARRAY['Full-time'::text, 'Part-time'::text, 'Internship'::text, 'Contract'::text, 'Freelance'::text])),
    CONSTRAINT job_applications_priority_check CHECK (priority = ANY (ARRAY['Low'::text, 'Medium'::text, 'High'::text])),
    CONSTRAINT job_applications_status_check CHECK (status = ANY (ARRAY['Saved'::text, 'Applied'::text, 'Assessment'::text, 'Screening'::text, 'Interview'::text, 'Technical Round'::text, 'HR Round'::text, 'Offer Received'::text, 'Rejected'::text, 'Withdrawn'::text])),
    CONSTRAINT job_applications_work_mode_check CHECK (work_mode = ANY (ARRAY['Remote'::text, 'Hybrid'::text, 'Onsite'::text])),
    CONSTRAINT valid_application_dates CHECK (application_date IS NULL OR deadline IS NULL OR deadline >= application_date),
    CONSTRAINT valid_salary_range CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min),
    CONSTRAINT job_applications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT job_applications_company_owner_fk FOREIGN KEY (company_id, user_id) REFERENCES public.companies(id, user_id) ON DELETE SET NULL (company_id),
    CONSTRAINT job_applications_contact_owner_fk FOREIGN KEY (contact_id, user_id) REFERENCES public.contacts(id, user_id) ON DELETE SET NULL (contact_id),
    CONSTRAINT job_applications_resume_owner_fk FOREIGN KEY (resume_id, user_id) REFERENCES public.resumes(id, user_id) ON DELETE SET NULL (resume_id)
);

-- 7. public.application_status_history
CREATE TABLE public.application_status_history (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    application_id uuid NOT NULL,
    previous_status text,
    new_status text NOT NULL,
    changed_at timestamp with time zone NOT NULL DEFAULT now(),
    notes text,
    CONSTRAINT application_status_history_pkey PRIMARY KEY (id),
    CONSTRAINT valid_new_status CHECK (new_status = ANY (ARRAY['Saved'::text, 'Applied'::text, 'Assessment'::text, 'Screening'::text, 'Interview'::text, 'Technical Round'::text, 'HR Round'::text, 'Offer Received'::text, 'Rejected'::text, 'Withdrawn'::text])),
    CONSTRAINT valid_previous_status CHECK (previous_status IS NULL OR (previous_status = ANY (ARRAY['Saved'::text, 'Applied'::text, 'Assessment'::text, 'Screening'::text, 'Interview'::text, 'Technical Round'::text, 'HR Round'::text, 'Offer Received'::text, 'Rejected'::text, 'Withdrawn'::text]))),
    CONSTRAINT application_status_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT status_history_application_owner_fk FOREIGN KEY (application_id, user_id) REFERENCES public.job_applications(id, user_id) ON DELETE CASCADE
);

-- 8. public.interviews
CREATE TABLE public.interviews (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    application_id uuid NOT NULL,
    round_name text NOT NULL,
    interview_type text,
    scheduled_at timestamp with time zone NOT NULL,
    duration_minutes integer,
    meeting_link text,
    location text,
    interviewer_name text,
    interviewer_email text,
    preparation_notes text,
    feedback text,
    result text DEFAULT 'Pending'::text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT interviews_pkey PRIMARY KEY (id),
    CONSTRAINT interviews_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT interviews_duration_minutes_check CHECK (duration_minutes IS NULL OR duration_minutes > 0),
    CONSTRAINT interviews_interview_type_check CHECK (interview_type = ANY (ARRAY['Online'::text, 'Phone'::text, 'In-person'::text])),
    CONSTRAINT interviews_result_check CHECK (result = ANY (ARRAY['Pending'::text, 'Passed'::text, 'Failed'::text, 'Rescheduled'::text, 'Cancelled'::text])),
    CONSTRAINT interviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT interviews_application_owner_fk FOREIGN KEY (application_id, user_id) REFERENCES public.job_applications(id, user_id) ON DELETE CASCADE
);

-- 9. public.reminders
CREATE TABLE public.reminders (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    application_id uuid,
    interview_id uuid,
    contact_id uuid,
    title text NOT NULL,
    description text,
    reminder_type text NOT NULL DEFAULT 'Other'::text,
    due_at timestamp with time zone NOT NULL,
    priority text NOT NULL DEFAULT 'Medium'::text,
    status text NOT NULL DEFAULT 'Pending'::text,
    completed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT reminders_pkey PRIMARY KEY (id),
    CONSTRAINT reminders_priority_check CHECK (priority = ANY (ARRAY['Low'::text, 'Medium'::text, 'High'::text])),
    CONSTRAINT reminders_reminder_type_check CHECK (reminder_type = ANY (ARRAY['Follow-up'::text, 'Interview Preparation'::text, 'Application Deadline'::text, 'Assessment'::text, 'Recruiter Contact'::text, 'Other'::text])),
    CONSTRAINT reminders_status_check CHECK (status = ANY (ARRAY['Pending'::text, 'Completed'::text, 'Dismissed'::text])),
    CONSTRAINT reminders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT reminders_application_owner_fk FOREIGN KEY (application_id, user_id) REFERENCES public.job_applications(id, user_id) ON DELETE CASCADE,
    CONSTRAINT reminders_interview_owner_fk FOREIGN KEY (interview_id, user_id) REFERENCES public.interviews(id, user_id) ON DELETE CASCADE,
    CONSTRAINT reminders_contact_owner_fk FOREIGN KEY (contact_id, user_id) REFERENCES public.contacts(id, user_id) ON DELETE SET NULL (contact_id)
);

-- 10. public.notes
CREATE TABLE public.notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    application_id uuid,
    company_id uuid,
    contact_id uuid,
    interview_id uuid,
    title text NOT NULL,
    content text NOT NULL DEFAULT ''::text,
    is_pinned boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT notes_pkey PRIMARY KEY (id),
    CONSTRAINT note_has_parent CHECK (application_id IS NOT NULL OR company_id IS NOT NULL OR contact_id IS NOT NULL OR interview_id IS NOT NULL),
    CONSTRAINT notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT notes_application_owner_fk FOREIGN KEY (application_id, user_id) REFERENCES public.job_applications(id, user_id) ON DELETE CASCADE,
    CONSTRAINT notes_company_owner_fk FOREIGN KEY (company_id, user_id) REFERENCES public.companies(id, user_id) ON DELETE CASCADE,
    CONSTRAINT notes_contact_owner_fk FOREIGN KEY (contact_id, user_id) REFERENCES public.contacts(id, user_id) ON DELETE CASCADE,
    CONSTRAINT notes_interview_owner_fk FOREIGN KEY (interview_id, user_id) REFERENCES public.interviews(id, user_id) ON DELETE CASCADE
);


-- ============================================================================
-- SECTION 3: INDEXES (Non-constraint indexes in `public` schema)
-- ============================================================================
-- Note: Primary key and UNIQUE constraint backing indexes are created
-- automatically by the constraints in Section 2.

-- public.companies
CREATE INDEX idx_companies_user_id ON public.companies USING btree (user_id);

-- public.contacts
CREATE INDEX idx_contacts_company_id ON public.contacts USING btree (company_id);
CREATE INDEX idx_contacts_company_owner ON public.contacts USING btree (company_id, user_id) WHERE (company_id IS NOT NULL);
CREATE INDEX idx_contacts_user_id ON public.contacts USING btree (user_id);

-- public.resumes
CREATE UNIQUE INDEX idx_one_default_resume_per_user ON public.resumes USING btree (user_id) WHERE (is_default = true);
CREATE INDEX idx_resumes_default ON public.resumes USING btree (user_id, is_default);
CREATE INDEX idx_resumes_user_id ON public.resumes USING btree (user_id);

-- public.career_profiles
CREATE INDEX idx_career_profiles_source_resume_owner ON public.career_profiles USING btree (source_resume_id, user_id) WHERE (source_resume_id IS NOT NULL);

-- public.job_applications
CREATE INDEX idx_applications_application_date ON public.job_applications USING btree (user_id, application_date);
CREATE INDEX idx_applications_company_id ON public.job_applications USING btree (company_id);
CREATE INDEX idx_applications_contact_id ON public.job_applications USING btree (contact_id);
CREATE INDEX idx_applications_status ON public.job_applications USING btree (user_id, status);
CREATE INDEX idx_applications_user_id ON public.job_applications USING btree (user_id);
CREATE INDEX idx_job_applications_company_owner ON public.job_applications USING btree (company_id, user_id) WHERE (company_id IS NOT NULL);
CREATE INDEX idx_job_applications_contact_owner ON public.job_applications USING btree (contact_id, user_id) WHERE (contact_id IS NOT NULL);
CREATE INDEX idx_job_applications_resume_owner ON public.job_applications USING btree (resume_id, user_id) WHERE (resume_id IS NOT NULL);

-- public.application_status_history
CREATE INDEX idx_status_history_application ON public.application_status_history USING btree (application_id, changed_at DESC);
CREATE INDEX idx_status_history_application_owner ON public.application_status_history USING btree (application_id, user_id);
CREATE INDEX idx_status_history_user ON public.application_status_history USING btree (user_id);
CREATE INDEX idx_status_history_user_recent ON public.application_status_history USING btree (user_id, changed_at DESC);

-- public.interviews
CREATE INDEX idx_interviews_application_id ON public.interviews USING btree (application_id);
CREATE INDEX idx_interviews_application_owner ON public.interviews USING btree (application_id, user_id);
CREATE INDEX idx_interviews_scheduled_at ON public.interviews USING btree (user_id, scheduled_at);
CREATE INDEX idx_interviews_user_id ON public.interviews USING btree (user_id);

-- public.reminders
CREATE INDEX idx_reminders_application_id ON public.reminders USING btree (application_id);
CREATE INDEX idx_reminders_contact_owner ON public.reminders USING btree (contact_id, user_id) WHERE (contact_id IS NOT NULL);
CREATE INDEX idx_reminders_due_at ON public.reminders USING btree (user_id, due_at);
CREATE INDEX idx_reminders_interview_owner ON public.reminders USING btree (interview_id, user_id) WHERE (interview_id IS NOT NULL);
CREATE INDEX idx_reminders_pending_due ON public.reminders USING btree (user_id, due_at) WHERE (status = 'Pending'::text);
CREATE INDEX idx_reminders_status ON public.reminders USING btree (user_id, status);
CREATE INDEX idx_reminders_user_id ON public.reminders USING btree (user_id);

-- public.notes
CREATE INDEX idx_notes_application_id ON public.notes USING btree (application_id);
CREATE INDEX idx_notes_application_owner ON public.notes USING btree (application_id, user_id) WHERE (application_id IS NOT NULL);
CREATE INDEX idx_notes_company_id ON public.notes USING btree (company_id);
CREATE INDEX idx_notes_company_owner ON public.notes USING btree (company_id, user_id) WHERE (company_id IS NOT NULL);
CREATE INDEX idx_notes_contact_id ON public.notes USING btree (contact_id);
CREATE INDEX idx_notes_contact_owner ON public.notes USING btree (contact_id, user_id) WHERE (contact_id IS NOT NULL);
CREATE INDEX idx_notes_interview_id ON public.notes USING btree (interview_id);
CREATE INDEX idx_notes_interview_owner ON public.notes USING btree (interview_id, user_id) WHERE (interview_id IS NOT NULL);
CREATE INDEX idx_notes_pinned ON public.notes USING btree (user_id, is_pinned);
CREATE INDEX idx_notes_user_id ON public.notes USING btree (user_id);
CREATE INDEX idx_notes_user_recent ON public.notes USING btree (user_id, updated_at DESC);


-- ============================================================================
-- SECTION 4: FUNCTIONS (`public` schema)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        avatar_url
    )
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            NEW.raw_user_meta_data ->> 'name'
        ),
        NEW.raw_user_meta_data ->> 'avatar_url'
    );

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_initial_application_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.application_status_history (
        user_id,
        application_id,
        previous_status,
        new_status,
        changed_at,
        notes
    )
    VALUES (
        NEW.user_id,
        NEW.id,
        NULL,
        NEW.status,
        NOW(),
        'Application created'
    );

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_application_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN

        INSERT INTO public.application_status_history (
            user_id,
            application_id,
            previous_status,
            new_status,
            changed_at,
            notes
        )
        VALUES (
            NEW.user_id,
            NEW.id,
            OLD.status,
            NEW.status,
            NOW(),
            'Application status updated'
        );

        NEW.status_updated_at = NOW();

    END IF;

    RETURN NEW;
END;
$function$;


-- ============================================================================
-- SECTION 5: TRIGGERS (`public` tables and `auth.users`)
-- ============================================================================

CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_companies_updated_at
    BEFORE UPDATE ON public.companies
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_contacts_updated_at
    BEFORE UPDATE ON public.contacts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_resumes_updated_at
    BEFORE UPDATE ON public.resumes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_career_profiles_updated_at
    BEFORE UPDATE ON public.career_profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_job_applications_updated_at
    BEFORE UPDATE ON public.job_applications
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trg_application_status_change
    BEFORE UPDATE OF status ON public.job_applications
    FOR EACH ROW
    WHEN (old.status IS DISTINCT FROM new.status)
    EXECUTE FUNCTION public.record_application_status_change();

CREATE TRIGGER trg_initial_application_status
    AFTER INSERT ON public.job_applications
    FOR EACH ROW EXECUTE FUNCTION public.record_initial_application_status();

CREATE TRIGGER set_interviews_updated_at
    BEFORE UPDATE ON public.interviews
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_reminders_updated_at
    BEFORE UPDATE ON public.reminders
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER set_notes_updated_at
    BEFORE UPDATE ON public.notes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Supabase-managed auth schema trigger (excluded by standard `supabase db dump`,
-- captured explicitly from pg_trigger for complete fresh-environment replay):
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================================
-- SECTION 6: ROW LEVEL SECURITY & POLICIES (`public` schema)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- public.profiles (2 policies)
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING ((auth.uid() = id));

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((auth.uid() = id))
    WITH CHECK ((auth.uid() = id));

-- public.companies (4 policies)
CREATE POLICY "Users can view their own companies"
    ON public.companies FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own companies"
    ON public.companies FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own companies"
    ON public.companies FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own companies"
    ON public.companies FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.contacts (4 policies)
CREATE POLICY "Users can view their own contacts"
    ON public.contacts FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own contacts"
    ON public.contacts FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own contacts"
    ON public.contacts FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own contacts"
    ON public.contacts FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.resumes (4 policies)
CREATE POLICY "Users can view their own resumes"
    ON public.resumes FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can upload their own resumes"
    ON public.resumes FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own resumes"
    ON public.resumes FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own resumes"
    ON public.resumes FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.career_profiles (3 policies)
CREATE POLICY "Users can view their own career profile"
    ON public.career_profiles FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own career profile"
    ON public.career_profiles FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own career profile"
    ON public.career_profiles FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

-- public.job_applications (4 policies)
CREATE POLICY "Users can view their own applications"
    ON public.job_applications FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own applications"
    ON public.job_applications FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own applications"
    ON public.job_applications FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own applications"
    ON public.job_applications FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.application_status_history (1 policy)
CREATE POLICY "Users can view own status history"
    ON public.application_status_history FOR SELECT
    TO authenticated
    USING (((SELECT auth.uid() AS uid) = user_id));

-- public.interviews (4 policies)
CREATE POLICY "Users can view their own interviews"
    ON public.interviews FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own interviews"
    ON public.interviews FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own interviews"
    ON public.interviews FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own interviews"
    ON public.interviews FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.reminders (4 policies)
CREATE POLICY "Users can view their own reminders"
    ON public.reminders FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own reminders"
    ON public.reminders FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own reminders"
    ON public.reminders FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own reminders"
    ON public.reminders FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));

-- public.notes (4 policies)
CREATE POLICY "Users can view their own notes"
    ON public.notes FOR SELECT
    TO authenticated
    USING ((auth.uid() = user_id));

CREATE POLICY "Users can create their own notes"
    ON public.notes FOR INSERT
    TO authenticated
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can update their own notes"
    ON public.notes FOR UPDATE
    TO authenticated
    USING ((auth.uid() = user_id))
    WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can delete their own notes"
    ON public.notes FOR DELETE
    TO authenticated
    USING ((auth.uid() = user_id));


-- ============================================================================
-- SECTION 7: TABLE GRANTS & STORAGE CONFIGURATION (Existing live state)
-- ============================================================================

-- Live `application_status_history` privileges:
-- `anon` has no privileges; `authenticated` has SELECT only (writes occur via
-- SECURITY DEFINER triggers on `public.job_applications`).
REVOKE ALL ON TABLE public.application_status_history FROM anon, authenticated;
GRANT SELECT ON TABLE public.application_status_history TO authenticated;
GRANT ALL ON TABLE public.application_status_history TO service_role;

-- Live privileges on the remaining 9 `public` tables match Supabase defaults
-- (`anon`, `authenticated`, `service_role` hold all table privileges; RLS
-- policies restrict access to `authenticated`).
GRANT ALL ON TABLE public.profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.companies TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.contacts TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.resumes TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.career_profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.job_applications TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.interviews TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.reminders TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.notes TO anon, authenticated, service_role;

-- Supabase Storage bucket (`storage.buckets` & `storage.objects` policies)
-- Note: Excluded by default `supabase db dump`; included here to capture the
-- live private `resumes` bucket configuration and user-folder RLS policies.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resumes',
    'resumes',
    false,
    10485760,
    ARRAY[
        'application/pdf'::text,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'::text
    ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can view own resumes"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (((bucket_id = 'resumes'::text) AND ((storage.foldername(name))[1] = ((SELECT auth.uid() AS uid))::text)));

CREATE POLICY "Users can upload own resumes"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (((bucket_id = 'resumes'::text) AND ((storage.foldername(name))[1] = ((SELECT auth.uid() AS uid))::text)));

CREATE POLICY "Users can update own resumes"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (((bucket_id = 'resumes'::text) AND ((storage.foldername(name))[1] = ((SELECT auth.uid() AS uid))::text)))
    WITH CHECK (((bucket_id = 'resumes'::text) AND ((storage.foldername(name))[1] = ((SELECT auth.uid() AS uid))::text)));

CREATE POLICY "Users can delete own resumes"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (((bucket_id = 'resumes'::text) AND ((storage.foldername(name))[1] = ((SELECT auth.uid() AS uid))::text)));


-- ============================================================================
-- SECTION 8: PROPOSED IMPROVEMENTS (NOT IN LIVE DB — COMMENTED OUT ONLY)
-- ============================================================================
-- These items were surfaced during the Phase 2 audit and are intentionally
-- NOT active in this baseline. Review and place them in a separate future
-- hardening migration AFTER establishing the baseline history.
--
-- 1. Least-privilege table grants (remove `anon` and `TRUNCATE`/`TRIGGER`/
--    `REFERENCES` grants on all private user tables):
--    REVOKE ALL ON TABLE
--      public.profiles, public.companies, public.contacts, public.resumes,
--      public.career_profiles, public.job_applications, public.interviews,
--      public.reminders, public.notes
--    FROM anon, authenticated;
--    GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
--    GRANT SELECT, INSERT, UPDATE ON TABLE public.career_profiles TO authenticated;
--    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
--      public.companies, public.contacts, public.resumes,
--      public.job_applications, public.interviews, public.reminders,
--      public.notes
--    TO authenticated;
--
-- 2. RLS `auth_rls_initplan` performance optimization (31 policies):
--    Replace bare `auth.uid()` with `(SELECT auth.uid())` across policies on
--    `profiles`, `companies`, `contacts`, `resumes`, `career_profiles`,
--    `job_applications`, `interviews`, `reminders`, and `notes` so Postgres
--    caches the UID per statement instead of re-evaluating per row.
--
-- 3. `supabase_auth_admin` execution / trigger hardening:
--    Review function EXECUTE grants (`REVOKE ALL ON FUNCTION ... FROM PUBLIC`)
--    and consider adding `DELETE` policies for `profiles` / `career_profiles`
--    if user self-deletion outside auth cascade is desired.
