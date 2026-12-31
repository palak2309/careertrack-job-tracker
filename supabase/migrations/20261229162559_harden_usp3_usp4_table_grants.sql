-- CareerTrack: Harden table privileges on USP 3 and USP 4 tables
-- Revoke unnecessary REFERENCES, TRIGGER, and TRUNCATE privileges from authenticated
-- while preserving SELECT, INSERT, UPDATE, and DELETE.

REVOKE REFERENCES, TRIGGER, TRUNCATE ON TABLE public.discovered_jobs FROM authenticated;
REVOKE REFERENCES, TRIGGER, TRUNCATE ON TABLE public.career_growth_goals FROM authenticated;
