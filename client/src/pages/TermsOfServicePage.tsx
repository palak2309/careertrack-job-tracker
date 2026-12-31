import { useEffect } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/ui/BrandMark'
import { Button } from '@/components/ui/button'

interface TermsSection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
}

const SECTIONS: TermsSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance & Operator Information',
    paragraphs: [
      'By accessing or using CareerTrack, you agree to these Terms of Service. Note: These terms are provided as a product baseline and have not yet undergone formal legal review.',
      'Service Operator: [Operator or Legal Entity Name — Confirm before launch]. Governing Law: [Jurisdiction / Governing Law — Confirm before launch]. Contact: [Support or Legal Email — Confirm before launch].',
    ],
  },
  {
    id: 'accounts',
    title: '2. Account Responsibilities',
    paragraphs: [
      'You are responsible for maintaining the confidentiality of your login credentials and for all activity occurring under your account. You must provide accurate registration information and notify the operator promptly of any unauthorized access.',
    ],
  },
  {
    id: 'acceptable-use',
    title: '3. Acceptable Use',
    paragraphs: ['You agree not to misuse CareerTrack. Specifically, you must not:'],
    bullets: [
      'Attempt to bypass Row-Level Security (RLS), authentication checks, rate limits, or access another user’s workspace or Storage objects.',
      'Upload malicious files, executable payloads disguised as PDF/DOCX resumes, or unlawful content.',
      'Use automated scraping against third-party job boards or abuse external AI endpoints.',
    ],
  },
  {
    id: 'user-content',
    title: '4. User-Provided Information & Uploaded Resumes',
    paragraphs: [
      'You retain ownership of the resumes, profile details, notes, and job records you upload or enter into CareerTrack. You grant CareerTrack only the limited technical rights necessary to store, display, and process that content on your behalf (including consented AI analysis).',
    ],
  },
  {
    id: 'ai-limitations',
    title: '5. AI-Generated Recommendations & No Employment Guarantee',
    paragraphs: [
      'CareerTrack provides deterministic match scoring, skill-gap classification, and optional AI-assisted resume extraction, coaching, and drafting tools. AI outputs may contain inaccuracies or omissions and must be reviewed by you before use.',
      'CareerTrack does not guarantee job placement, employer responses, interview invitations, or hiring outcomes.',
    ],
  },
  {
    id: 'third-party',
    title: '6. Third-Party Services & External Job Listings',
    paragraphs: [
      'CareerTrack integrates with third-party infrastructure and optional external services (such as Supabase, Google Gemini API, LinkedIn OIDC, and permitted public job feeds). CareerTrack is not responsible for the availability, accuracy, or terms of third-party websites or external job postings.',
    ],
  },
  {
    id: 'availability-ip',
    title: '7. Service Availability, Intellectual Property & Liability',
    paragraphs: [
      'CareerTrack is provided on an "as is" and "as available" basis without warranties of uninterrupted uptime. All CareerTrack software, interface design, and branding remain the property of [Operator or Legal Entity Name — Confirm before launch].',
      'To the maximum extent permitted by applicable law, CareerTrack and its operator shall not be liable for indirect, incidental, or consequential damages arising from your use of the platform, subject to any non-waivable statutory rights.',
    ],
  },
  {
    id: 'termination-contact',
    title: '8. Termination & Contact',
    paragraphs: [
      'The operator may suspend or terminate accounts that violate these terms or pose security risks. For questions regarding these Terms of Service, contact [Support or Legal Email — Confirm before launch].',
    ],
  },
]

export function TermsOfServicePage() {
  useEffect(() => {
    document.title = 'Terms of Service — CareerTrack'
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
              <FileText className="h-3.5 w-3.5" />
              Service Terms
            </div>
            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-[#f5f5f7]">
              Terms of Service
            </h1>
            <p className="mt-3 text-sm text-[#bdb6c9] leading-relaxed">
              Last updated: [Effective Date — Confirm before launch]. Please review the marked
              placeholders for operator entity, jurisdiction, and contact details before public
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
            <Link to="/privacy" className="hover:text-[#f3efe6] transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
