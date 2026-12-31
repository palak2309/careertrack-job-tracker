-- CareerTrack Cross-User Isolation pgTAP Test Suite
-- Run locally (requires Docker): supabase test db
-- All test users and records are created inside a rolled-back transaction.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(93);

-- ============================================================================
-- Setup: Two isolated test identities in auth.users (triggers public.profiles)
-- ============================================================================
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'pgtap-user-a@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"pgTAP User A"}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'pgtap-user-b@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"pgTAP User B"}'::jsonb,
    now(),
    now()
  )
ON CONFLICT (id) DO NOTHING;

-- Helper: switch active authenticated JWT context without using service_role
CREATE OR REPLACE FUNCTION pg_temp.act_as(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user_id::text, 'role', 'authenticated')::text,
    true
  );
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
END;
$$;

-- ============================================================================
-- 1. public.profiles (SELECT, UPDATE)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT is(
  (SELECT count(*)::int FROM public.profiles WHERE id = '11111111-1111-4111-8111-111111111111'),
  1,
  'profiles: User A can SELECT own profile'
);
SELECT throws_ok(
  $$UPDATE public.profiles SET id = '22222222-2222-4222-8222-222222222222' WHERE id = '11111111-1111-4111-8111-111111111111'$$,
  '42501',
  NULL,
  'profiles: User A cannot transfer profile id to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.profiles WHERE id = '11111111-1111-4111-8111-111111111111'),
  0,
  'profiles: User B cannot SELECT User A profile'
);
SELECT is(
  (WITH u AS (UPDATE public.profiles SET full_name = 'Tampered' WHERE id = '11111111-1111-4111-8111-111111111111' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'profiles: User B UPDATE on User A profile affects 0 rows'
);

-- ============================================================================
-- 2. public.resumes (SELECT, INSERT, UPDATE, DELETE)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.resumes (id, user_id, title, file_name, storage_path, file_size, mime_type)
    VALUES ('aaaa0001-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'User A Resume', 'a.pdf', '11111111-1111-4111-8111-111111111111/a.pdf', 1024, 'application/pdf')$$,
  'resumes: User A can INSERT own resume'
);
SELECT is(
  (SELECT count(*)::int FROM public.resumes WHERE id = 'aaaa0001-0000-4000-8000-000000000001'),
  1,
  'resumes: User A can SELECT own resume'
);
SELECT throws_ok(
  $$UPDATE public.resumes SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0001-0000-4000-8000-000000000001'$$,
  '42501',
  NULL,
  'resumes: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.resumes WHERE id = 'aaaa0001-0000-4000-8000-000000000001'),
  0,
  'resumes: User B cannot SELECT User A resume'
);
SELECT throws_ok(
  $$INSERT INTO public.resumes (user_id, title, file_name, storage_path, file_size, mime_type)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed', 'b.pdf', '11111111-1111-4111-8111-111111111111/b.pdf', 1024, 'application/pdf')$$,
  '42501',
  NULL,
  'resumes: User B cannot INSERT resume with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.resumes SET title = 'Hacked' WHERE id = 'aaaa0001-0000-4000-8000-000000000001' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'resumes: User B UPDATE on User A resume affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.resumes WHERE id = 'aaaa0001-0000-4000-8000-000000000001' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'resumes: User B DELETE on User A resume affects 0 rows'
);

-- ============================================================================
-- 3. public.career_profiles (SELECT, INSERT, UPDATE + source_resume_id FK)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.career_profiles (id, user_id, headline, source_resume_id)
    VALUES ('aaaa0002-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'User A Engineer', 'aaaa0001-0000-4000-8000-000000000001')$$,
  'career_profiles: User A can INSERT own career_profile'
);
SELECT is(
  (SELECT count(*)::int FROM public.career_profiles WHERE id = 'aaaa0002-0000-4000-8000-000000000002'),
  1,
  'career_profiles: User A can SELECT own career_profile'
);
SELECT throws_ok(
  $$UPDATE public.career_profiles SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0002-0000-4000-8000-000000000002'$$,
  '42501',
  NULL,
  'career_profiles: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.career_profiles WHERE id = 'aaaa0002-0000-4000-8000-000000000002'),
  0,
  'career_profiles: User B cannot SELECT User A career_profile'
);
SELECT throws_ok(
  $$INSERT INTO public.career_profiles (user_id, headline)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed')$$,
  '42501',
  NULL,
  'career_profiles: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.career_profiles SET headline = 'Hacked' WHERE id = 'aaaa0002-0000-4000-8000-000000000002' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'career_profiles: User B UPDATE on User A career_profile affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.career_profiles (user_id, headline, source_resume_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross FK', 'aaaa0001-0000-4000-8000-000000000001')$$,
  '23503',
  NULL,
  'career_profiles: User B cannot reference User A source_resume_id (composite FK)'
);

-- ============================================================================
-- 4. public.companies (SELECT, INSERT, UPDATE, DELETE)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.companies (id, user_id, name)
    VALUES ('aaaa0003-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'User A Co')$$,
  'companies: User A can INSERT own company'
);
SELECT is(
  (SELECT count(*)::int FROM public.companies WHERE id = 'aaaa0003-0000-4000-8000-000000000003'),
  1,
  'companies: User A can SELECT own company'
);
SELECT throws_ok(
  $$UPDATE public.companies SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0003-0000-4000-8000-000000000003'$$,
  '42501',
  NULL,
  'companies: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.companies WHERE id = 'aaaa0003-0000-4000-8000-000000000003'),
  0,
  'companies: User B cannot SELECT User A company'
);
SELECT throws_ok(
  $$INSERT INTO public.companies (user_id, name) VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed Co')$$,
  '42501',
  NULL,
  'companies: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.companies SET name = 'Hacked' WHERE id = 'aaaa0003-0000-4000-8000-000000000003' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'companies: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.companies WHERE id = 'aaaa0003-0000-4000-8000-000000000003' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'companies: User B DELETE affects 0 rows'
);

-- ============================================================================
-- 5. public.contacts (SELECT, INSERT, UPDATE, DELETE + company_id FK)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.contacts (id, user_id, name, company_id)
    VALUES ('aaaa0004-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Recruiter A', 'aaaa0003-0000-4000-8000-000000000003')$$,
  'contacts: User A can INSERT own contact'
);
SELECT is(
  (SELECT count(*)::int FROM public.contacts WHERE id = 'aaaa0004-0000-4000-8000-000000000004'),
  1,
  'contacts: User A can SELECT own contact'
);
SELECT throws_ok(
  $$UPDATE public.contacts SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0004-0000-4000-8000-000000000004'$$,
  '42501',
  NULL,
  'contacts: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.contacts WHERE id = 'aaaa0004-0000-4000-8000-000000000004'),
  0,
  'contacts: User B cannot SELECT User A contact'
);
SELECT throws_ok(
  $$INSERT INTO public.contacts (user_id, name) VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed Contact')$$,
  '42501',
  NULL,
  'contacts: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.contacts SET name = 'Hacked' WHERE id = 'aaaa0004-0000-4000-8000-000000000004' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'contacts: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.contacts WHERE id = 'aaaa0004-0000-4000-8000-000000000004' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'contacts: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.contacts (user_id, name, company_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross FK', 'aaaa0003-0000-4000-8000-000000000003')$$,
  '23503',
  NULL,
  'contacts: User B cannot reference User A company_id (composite FK)'
);

-- ============================================================================
-- 6. public.job_applications (SELECT, INSERT, UPDATE, DELETE + 3 composite FKs)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.job_applications (id, user_id, company_name, job_title, company_id, contact_id, resume_id)
    VALUES ('aaaa0005-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'User A Co', 'Engineer', 'aaaa0003-0000-4000-8000-000000000003', 'aaaa0004-0000-4000-8000-000000000004', 'aaaa0001-0000-4000-8000-000000000001')$$,
  'job_applications: User A can INSERT own application'
);
SELECT is(
  (SELECT count(*)::int FROM public.job_applications WHERE id = 'aaaa0005-0000-4000-8000-000000000005'),
  1,
  'job_applications: User A can SELECT own application'
);
SELECT throws_ok(
  $$UPDATE public.job_applications SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0005-0000-4000-8000-000000000005'$$,
  '42501',
  NULL,
  'job_applications: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.job_applications WHERE id = 'aaaa0005-0000-4000-8000-000000000005'),
  0,
  'job_applications: User B cannot SELECT User A application'
);
SELECT throws_ok(
  $$INSERT INTO public.job_applications (user_id, company_name, job_title)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed', 'Role')$$,
  '42501',
  NULL,
  'job_applications: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.job_applications SET job_title = 'Hacked' WHERE id = 'aaaa0005-0000-4000-8000-000000000005' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'job_applications: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.job_applications WHERE id = 'aaaa0005-0000-4000-8000-000000000005' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'job_applications: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.job_applications (user_id, company_name, job_title, company_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross', 'Role', 'aaaa0003-0000-4000-8000-000000000003')$$,
  '23503',
  NULL,
  'job_applications: User B cannot reference User A company_id (composite FK)'
);
SELECT throws_ok(
  $$INSERT INTO public.job_applications (user_id, company_name, job_title, resume_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross', 'Role', 'aaaa0001-0000-4000-8000-000000000001')$$,
  '23503',
  NULL,
  'job_applications: User B cannot reference User A resume_id (composite FK)'
);

-- ============================================================================
-- 7. public.application_status_history (SELECT only; trigger-managed)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT is(
  (SELECT count(*)::int FROM public.application_status_history WHERE application_id = 'aaaa0005-0000-4000-8000-000000000005'),
  1,
  'application_status_history: User A can SELECT trigger-created history'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.application_status_history WHERE application_id = 'aaaa0005-0000-4000-8000-000000000005'),
  0,
  'application_status_history: User B cannot SELECT User A history'
);
SELECT throws_ok(
  $$INSERT INTO public.application_status_history (user_id, application_id, new_status)
    VALUES ('22222222-2222-4222-8222-222222222222', 'aaaa0005-0000-4000-8000-000000000005', 'Applied')$$,
  '42501',
  NULL,
  'application_status_history: authenticated cannot directly INSERT (read-only)'
);

-- ============================================================================
-- 8. public.interviews (SELECT, INSERT, UPDATE, DELETE + application_id FK)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.interviews (id, user_id, application_id, round_name, scheduled_at)
    VALUES ('aaaa0006-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'aaaa0005-0000-4000-8000-000000000005', 'Tech Screen', now())$$,
  'interviews: User A can INSERT own interview'
);
SELECT is(
  (SELECT count(*)::int FROM public.interviews WHERE id = 'aaaa0006-0000-4000-8000-000000000006'),
  1,
  'interviews: User A can SELECT own interview'
);
SELECT throws_ok(
  $$UPDATE public.interviews SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0006-0000-4000-8000-000000000006'$$,
  '42501',
  NULL,
  'interviews: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.interviews WHERE id = 'aaaa0006-0000-4000-8000-000000000006'),
  0,
  'interviews: User B cannot SELECT User A interview'
);
SELECT throws_ok(
  $$INSERT INTO public.interviews (user_id, application_id, round_name, scheduled_at)
    VALUES ('11111111-1111-4111-8111-111111111111', 'aaaa0005-0000-4000-8000-000000000005', 'Spoofed', now())$$,
  '42501',
  NULL,
  'interviews: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.interviews SET round_name = 'Hacked' WHERE id = 'aaaa0006-0000-4000-8000-000000000006' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'interviews: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.interviews WHERE id = 'aaaa0006-0000-4000-8000-000000000006' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'interviews: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.interviews (user_id, application_id, round_name, scheduled_at)
    VALUES ('22222222-2222-4222-8222-222222222222', 'aaaa0005-0000-4000-8000-000000000005', 'Cross FK', now())$$,
  '23503',
  NULL,
  'interviews: User B cannot reference User A application_id (composite FK)'
);

-- ============================================================================
-- 9. public.reminders (SELECT, INSERT, UPDATE, DELETE + composite FKs)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.reminders (id, user_id, title, due_at, application_id)
    VALUES ('aaaa0007-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'Follow up', now() + interval '1 day', 'aaaa0005-0000-4000-8000-000000000005')$$,
  'reminders: User A can INSERT own reminder'
);
SELECT is(
  (SELECT count(*)::int FROM public.reminders WHERE id = 'aaaa0007-0000-4000-8000-000000000007'),
  1,
  'reminders: User A can SELECT own reminder'
);
SELECT throws_ok(
  $$UPDATE public.reminders SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0007-0000-4000-8000-000000000007'$$,
  '42501',
  NULL,
  'reminders: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.reminders WHERE id = 'aaaa0007-0000-4000-8000-000000000007'),
  0,
  'reminders: User B cannot SELECT User A reminder'
);
SELECT throws_ok(
  $$INSERT INTO public.reminders (user_id, title, due_at)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed', now())$$,
  '42501',
  NULL,
  'reminders: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.reminders SET title = 'Hacked' WHERE id = 'aaaa0007-0000-4000-8000-000000000007' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'reminders: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.reminders WHERE id = 'aaaa0007-0000-4000-8000-000000000007' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'reminders: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.reminders (user_id, title, due_at, application_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross FK', now(), 'aaaa0005-0000-4000-8000-000000000005')$$,
  '23503',
  NULL,
  'reminders: User B cannot reference User A application_id (composite FK)'
);

-- ============================================================================
-- 10. public.notes (SELECT, INSERT, UPDATE, DELETE + composite parent FKs)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.notes (id, user_id, title, application_id)
    VALUES ('aaaa0008-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'Prep Note', 'aaaa0005-0000-4000-8000-000000000005')$$,
  'notes: User A can INSERT own note'
);
SELECT is(
  (SELECT count(*)::int FROM public.notes WHERE id = 'aaaa0008-0000-4000-8000-000000000008'),
  1,
  'notes: User A can SELECT own note'
);
SELECT throws_ok(
  $$UPDATE public.notes SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0008-0000-4000-8000-000000000008'$$,
  '42501',
  NULL,
  'notes: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.notes WHERE id = 'aaaa0008-0000-4000-8000-000000000008'),
  0,
  'notes: User B cannot SELECT User A note'
);
SELECT throws_ok(
  $$INSERT INTO public.notes (user_id, title, application_id)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed', 'aaaa0005-0000-4000-8000-000000000005')$$,
  '42501',
  NULL,
  'notes: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.notes SET title = 'Hacked' WHERE id = 'aaaa0008-0000-4000-8000-000000000008' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'notes: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.notes WHERE id = 'aaaa0008-0000-4000-8000-000000000008' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'notes: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.notes (user_id, title, application_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Cross FK', 'aaaa0005-0000-4000-8000-000000000005')$$,
  '23503',
  NULL,
  'notes: User B cannot reference User A application_id (composite FK)'
);

-- ============================================================================
-- 11. public.discovered_jobs (SELECT, INSERT, UPDATE, DELETE + composite FKs)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.discovered_jobs (id, user_id, source_key, source_label, company_name, job_title, imported_application_id)
    VALUES ('aaaa0009-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', 'manual', 'Manual', 'User A Co', 'Engineer', 'aaaa0005-0000-4000-8000-000000000005')$$,
  'discovered_jobs: User A can INSERT own discovered job'
);
SELECT is(
  (SELECT count(*)::int FROM public.discovered_jobs WHERE id = 'aaaa0009-0000-4000-8000-000000000009'),
  1,
  'discovered_jobs: User A can SELECT own discovered job'
);
SELECT throws_ok(
  $$UPDATE public.discovered_jobs SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0009-0000-4000-8000-000000000009'$$,
  '42501',
  NULL,
  'discovered_jobs: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.discovered_jobs WHERE id = 'aaaa0009-0000-4000-8000-000000000009'),
  0,
  'discovered_jobs: User B cannot SELECT User A discovered job'
);
SELECT throws_ok(
  $$INSERT INTO public.discovered_jobs (user_id, source_key, source_label, company_name, job_title)
    VALUES ('11111111-1111-4111-8111-111111111111', 'manual', 'Manual', 'Spoofed', 'Role')$$,
  '42501',
  NULL,
  'discovered_jobs: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.discovered_jobs SET job_title = 'Hacked' WHERE id = 'aaaa0009-0000-4000-8000-000000000009' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'discovered_jobs: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.discovered_jobs WHERE id = 'aaaa0009-0000-4000-8000-000000000009' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'discovered_jobs: User B DELETE affects 0 rows'
);
SELECT throws_ok(
  $$INSERT INTO public.discovered_jobs (user_id, source_key, source_label, company_name, job_title, imported_application_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'manual', 'Manual', 'Cross', 'Role', 'aaaa0005-0000-4000-8000-000000000005')$$,
  '23503',
  NULL,
  'discovered_jobs: User B cannot reference User A imported_application_id (composite FK)'
);
SELECT throws_ok(
  $$INSERT INTO public.discovered_jobs (user_id, source_key, source_label, company_name, job_title, duplicate_of_job_id)
    VALUES ('22222222-2222-4222-8222-222222222222', 'manual', 'Manual', 'Cross', 'Role', 'aaaa0009-0000-4000-8000-000000000009')$$,
  '23503',
  NULL,
  'discovered_jobs: User B cannot reference User A duplicate_of_job_id (composite FK)'
);

-- ============================================================================
-- 12. public.career_growth_goals (SELECT, INSERT, UPDATE, DELETE)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO public.career_growth_goals (id, user_id, target_role, objective)
    VALUES ('aaaa0010-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'Staff Engineer', 'Grow architecture depth')$$,
  'career_growth_goals: User A can INSERT own growth goal'
);
SELECT is(
  (SELECT count(*)::int FROM public.career_growth_goals WHERE id = 'aaaa0010-0000-4000-8000-000000000010'),
  1,
  'career_growth_goals: User A can SELECT own growth goal'
);
SELECT throws_ok(
  $$UPDATE public.career_growth_goals SET user_id = '22222222-2222-4222-8222-222222222222' WHERE id = 'aaaa0010-0000-4000-8000-000000000010'$$,
  '42501',
  NULL,
  'career_growth_goals: User A cannot transfer ownership to User B'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.career_growth_goals WHERE id = 'aaaa0010-0000-4000-8000-000000000010'),
  0,
  'career_growth_goals: User B cannot SELECT User A growth goal'
);
SELECT throws_ok(
  $$INSERT INTO public.career_growth_goals (user_id, target_role, objective)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Spoofed', 'Spoofed')$$,
  '42501',
  NULL,
  'career_growth_goals: User B cannot INSERT with User A user_id'
);
SELECT is(
  (WITH u AS (UPDATE public.career_growth_goals SET target_role = 'Hacked' WHERE id = 'aaaa0010-0000-4000-8000-000000000010' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'career_growth_goals: User B UPDATE affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM public.career_growth_goals WHERE id = 'aaaa0010-0000-4000-8000-000000000010' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'career_growth_goals: User B DELETE affects 0 rows'
);

-- ============================================================================
-- 13. storage.objects (4 policies for private resumes bucket)
-- ============================================================================
SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT lives_ok(
  $$INSERT INTO storage.objects (bucket_id, name, owner, metadata)
    VALUES ('resumes', '11111111-1111-4111-8111-111111111111/pgtap-a.pdf', '11111111-1111-4111-8111-111111111111', '{"mimetype":"application/pdf","size":1024}'::jsonb)$$,
  'storage.objects: User A can INSERT into own resumes folder'
);
SELECT is(
  (SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf'),
  1,
  'storage.objects: User A can SELECT own resume object'
);
SELECT is(
  (WITH u AS (UPDATE storage.objects SET metadata = '{"mimetype":"application/pdf","size":2048}'::jsonb WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf' RETURNING id) SELECT count(*)::int FROM u),
  1,
  'storage.objects: User A can UPDATE own resume object'
);

SELECT pg_temp.act_as('22222222-2222-4222-8222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf'),
  0,
  'storage.objects: User B cannot SELECT/list User A resume object'
);
SELECT throws_ok(
  $$INSERT INTO storage.objects (bucket_id, name, owner, metadata)
    VALUES ('resumes', '11111111-1111-4111-8111-111111111111/evil.pdf', '22222222-2222-4222-8222-222222222222', '{"mimetype":"application/pdf","size":1024}'::jsonb)$$,
  '42501',
  NULL,
  'storage.objects: User B cannot INSERT into User A resumes folder'
);
SELECT is(
  (WITH u AS (UPDATE storage.objects SET name = '22222222-2222-4222-8222-222222222222/stolen.pdf' WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf' RETURNING id) SELECT count(*)::int FROM u),
  0,
  'storage.objects: User B UPDATE/move on User A resume object affects 0 rows'
);
SELECT is(
  (WITH d AS (DELETE FROM storage.objects WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf' RETURNING id) SELECT count(*)::int FROM d),
  0,
  'storage.objects: User B DELETE on User A resume object affects 0 rows'
);

SELECT pg_temp.act_as('11111111-1111-4111-8111-111111111111');
SELECT is(
  (WITH d AS (DELETE FROM storage.objects WHERE bucket_id = 'resumes' AND name = '11111111-1111-4111-8111-111111111111/pgtap-a.pdf' RETURNING id) SELECT count(*)::int FROM d),
  1,
  'storage.objects: User A can DELETE own resume object'
);

SELECT * FROM finish();

ROLLBACK;
