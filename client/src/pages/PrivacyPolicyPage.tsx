import { useEffect } from 'react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/ui/BrandMark'
import { Button } from '@/components/ui/button'

interface PolicySection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
}

const SECTIONS: PolicySection[] = [
  {
    id: 'overview',
    title: '1. Overview & Operator Details',
    paragraphs: [
      'This Privacy Policy describes how CareerTrack handles information processed through the CareerTrack web application and Express API.',
      'Operator / Legal Entity: [Operator or Legal Entity Name — Confirm before launch]. Contact Email: [Privacy Contact Email — Confirm before launch]. Registered Address: [Mailing Address — Confirm before launch].',
    ],
  },
  {
    id: 'account-profile',
    title: '2. Account & Career Profile Information',
    paragraphs: [
      'When you create an account or update your workspace profile, CareerTrack stores your account and career profile data in Supabase PostgreSQL under your authenticated user ID:',
    ],
    bullets: [
      'Account identity and preferences stored in profiles (email address, full name, and timezone).',
      'Professional details you choose to enter or confirm in career_profiles (headline, summary, location, target roles, target locations, preferred work modes, years of experience, portfolio/LinkedIn/GitHub URLs, skills, education, work experience, projects, and certifications).',
    ],
  },
  {
    id: 'resumes',
    title: '3. Resume Uploads & Document Processing',
    paragraphs: [
      'Uploaded PDF and DOCX resumes (up to 10 MB) are stored in a private Supabase Storage bucket (resumes) scoped to your user-ID folder (user_id/filename). Access uses authenticated ownership checks and short-lived signed URLs.',
      'When you explicitly consent to AI Resume Intelligence analysis, the Express server extracts text from your PDF or DOCX file in memory (using unpdf or mammoth) and sends the extracted text to the configured AI provider without retaining raw resume text on the Express server.',
    ],
  },
  {
    id: 'applications-crm',
    title: '4. Job Applications, Discovery & Career Workspace Data',
    paragraphs: [
      'To power your career tracker, CareerTrack stores the records you create or import:',
    ],
    bullets: [
      'Job applications, status history, companies, recruiter/contact records, interview rounds, reminders, and notes.',
      'Discovered job listings you save or import manually (discovered_jobs) and personal milestones in the Growth Planner (career_growth_goals).',
    ],
  },
  {
    id: 'auth-sessions',
    title: '5. Authentication & Session Handling',
    paragraphs: [
      'Authentication is handled by Supabase Auth using email/password and verified session tokens (JWTs). When requests are sent to the Express backend, the server independently verifies the Bearer token with Supabase Auth and never trusts client-supplied user IDs.',
      'PostgreSQL Row-Level Security (RLS) policies and composite ownership foreign keys restrict access so authenticated users can only read, insert, update, or delete their own records.',
    ],
  },
  {
    id: 'ai-external',
    title: '6. AI Processing & External Integrations',
    paragraphs: [
      'When optional external credentials are configured by the operator:',
    ],
    bullets: [
      'Google Gemini API: Used server-side for structured Resume Intelligence extraction and Career Intelligence coaching/drafting when explicitly triggered by you. Your API keys are never exposed to the browser.',
      'LinkedIn OpenID Connect (OIDC): When initiated by you, requests only openid, profile, and email scopes for identity preview. CareerTrack does not scrape LinkedIn or other job boards.',
      'Permitted Public Job Feeds: When configured, queries only authorized public APIs or feeds without sending your private profile data.',
    ],
  },
  {
    id: 'retention-rights',
    title: '7. Data Retention, Deletion & Your Rights',
    paragraphs: [
      'You can view, edit, or delete your applications, companies, contacts, interviews, reminders, resumes, discovered jobs, and growth goals directly inside CareerTrack. Deleting a resume removes both its database record and its object in private Storage.',
      'Account-level deletion and formal retention schedules: [Data Retention Period & Account Deletion Procedure — Confirm before launch]. Depending on your jurisdiction, you may have rights to access, correct, export, or delete your personal data by contacting [Privacy Contact Email — Confirm before launch].',
    ],
  },
]

export function PrivacyPolicyPage() {
  useEffect(() => {
    document.title = 'Privacy Policy — CareerTrack'
  }, [])

  return (
    <div className="min-h-screen bg-[#0c0716] text-[#f3efe6] flex flex-col font-sans antialiased">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0c0716]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <span className="text-[15px] font-semibold tracking-tight text-[#f5f5f7]">
              CareerTrack
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full text-[#bdb6c9] hover:bg-white/10 hover:text-[#f3efe6]"
            >
              <Link to="/">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
          <section className="rounded-2xl border border-[#a98bff]/25 bg-[rgba(20,15,34,0.68)] p-6 sm:p-8 backdrop-blur-sm">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#a98bff]/30 bg-[#a98bff]/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#d8ccff]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Legal &amp; Data Practices
            </div>
            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-[#f5f5f7]">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm text-[#bdb6c9] leading-relaxed">
              Last updated: [Effective Date — Confirm before launch]. This document describes
              CareerTrack&apos;s implemented data handling practices and includes marked
              placeholders where operator-specific legal details must be confirmed before public
              launch.
            </p>
          </section>

          <div className="space-y-5">
            {SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="rounded-2xl border border-white/10 bg-[#140f22]/80 p-6 sm:p-7 space-y-3"
              >
                <h2 className="text-lg font-semibold text-[#f5f5f7]">{section.title}</h2>
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-sm leading-relaxed text-[#bdb6c9]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed text-[#d6d0e0]">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 text-xs text-[#948ca3] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} CareerTrack</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-[#f3efe6] transition-colors">
              Home
            </Link>
            <Link to="/terms" className="hover:text-[#f3efe6] transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
