-- ============================================================================
-- CareerTrack Phase 2 Security & Performance Hardening Migration
-- ============================================================================
-- Migration : 20261228093658_harden_grants_and_rls_initplan.sql
-- Purpose   :
--   1. Enforce least-privilege table grants across all 9 user-owned tables
--      (revoke `anon` grants and revoke `TRUNCATE`, `TRIGGER`, `REFERENCES`
--      from `authenticated` while preserving required CRUD + `service_role`).
--   2. Optimize all 33 `public` RLS policies flagged by `auth_rls_initplan`
--      using `(SELECT auth.uid())` via atomic `ALTER POLICY` (zero `DROP`).
--
-- Verified untouched:
--   - `public.application_status_history` already restricts `anon` (none) and
--     `authenticated` (`SELECT` only), and its RLS policy already wraps
--     `(SELECT auth.uid())`.
--   - `storage.objects` resume policies already wrap `(SELECT auth.uid())`.
--   - All 4 `public` trigger functions already restrict `EXECUTE` to
--     `postgres` and `service_role` (`PUBLIC`/`anon`/`authenticated` have none).
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. LEAST-PRIVILEGE TABLE GRANTS (`anon` & `authenticated`)
-- ============================================================================

REVOKE ALL ON TABLE
    public.profiles,
    public.career_profiles,
    public.companies,
    public.contacts,
    public.resumes,
    public.job_applications,
    public.interviews,
    public.reminders,
    public.notes
FROM anon;

REVOKE ALL ON TABLE
    public.profiles,
    public.career_profiles,
    public.companies,
    public.contacts,
    public.resumes,
    public.job_applications,
    public.interviews,
    public.reminders,
    public.notes
FROM authenticated;

-- Profiles are created by `on_auth_user_created` and cascaded on auth.users deletion
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- Career profiles are owned per-user (SELECT, INSERT, UPDATE policies)
GRANT SELECT, INSERT, UPDATE ON TABLE public.career_profiles TO authenticated;

-- Full user-scoped CRUD on core workspace tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.companies,
    public.contacts,
    public.resumes,
    public.job_applications,
    public.interviews,
    public.reminders,
    public.notes
TO authenticated;


-- ============================================================================
-- 2. RLS `auth_rls_initplan` OPTIMIZATION (`(SELECT auth.uid())`, 33 policies)
-- ============================================================================

-- public.profiles (2 policies)
ALTER POLICY "Users can view their own profile"
    ON public.profiles
    USING (((SELECT auth.uid()) = id));

ALTER POLICY "Users can update their own profile"
    ON public.profiles
    USING (((SELECT auth.uid()) = id))
    WITH CHECK (((SELECT auth.uid()) = id));

-- public.career_profiles (3 policies)
ALTER POLICY "Users can view their own career profile"
    ON public.career_profiles
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own career profile"
    ON public.career_profiles
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own career profile"
    ON public.career_profiles
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

-- public.companies (4 policies)
ALTER POLICY "Users can view their own companies"
    ON public.companies
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own companies"
    ON public.companies
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own companies"
    ON public.companies
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own companies"
    ON public.companies
    USING (((SELECT auth.uid()) = user_id));

-- public.contacts (4 policies)
ALTER POLICY "Users can view their own contacts"
    ON public.contacts
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own contacts"
    ON public.contacts
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own contacts"
    ON public.contacts
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own contacts"
    ON public.contacts
    USING (((SELECT auth.uid()) = user_id));

-- public.resumes (4 policies)
ALTER POLICY "Users can view their own resumes"
    ON public.resumes
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can upload their own resumes"
    ON public.resumes
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own resumes"
    ON public.resumes
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own resumes"
    ON public.resumes
    USING (((SELECT auth.uid()) = user_id));

-- public.job_applications (4 policies)
ALTER POLICY "Users can view their own applications"
    ON public.job_applications
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own applications"
    ON public.job_applications
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own applications"
    ON public.job_applications
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own applications"
    ON public.job_applications
    USING (((SELECT auth.uid()) = user_id));

-- public.interviews (4 policies)
ALTER POLICY "Users can view their own interviews"
    ON public.interviews
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own interviews"
    ON public.interviews
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own interviews"
    ON public.interviews
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own interviews"
    ON public.interviews
    USING (((SELECT auth.uid()) = user_id));

-- public.reminders (4 policies)
ALTER POLICY "Users can view their own reminders"
    ON public.reminders
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own reminders"
    ON public.reminders
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own reminders"
    ON public.reminders
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own reminders"
    ON public.reminders
    USING (((SELECT auth.uid()) = user_id));

-- public.notes (4 policies)
ALTER POLICY "Users can view their own notes"
    ON public.notes
    USING (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can create their own notes"
    ON public.notes
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can update their own notes"
    ON public.notes
    USING (((SELECT auth.uid()) = user_id))
    WITH CHECK (((SELECT auth.uid()) = user_id));

ALTER POLICY "Users can delete their own notes"
    ON public.notes
    USING (((SELECT auth.uid()) = user_id));

COMMIT;
