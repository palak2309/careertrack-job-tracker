import { useState } from 'react'
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  FileText,
  Info,
  Layers3,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

type StageView = 'dashboard' | 'applications' | 'discovery' | 'intelligence' | 'companies' | 'resumes'

const STAGE_TABS: {
  id: StageView
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Briefcase },
  { id: 'discovery', label: 'Discovery', icon: Compass },
  { id: 'intelligence', label: 'Intelligence', icon: Sparkles },
]

const SIDEBAR_MODULES: { label: string; view: StageView; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { label: 'Dashboard', view: 'dashboard', icon: LayoutDashboard },
  { label: 'Job Discovery', view: 'discovery', icon: Compass },
  { label: 'Applications', view: 'applications', icon: Briefcase },
  { label: 'Companies & Contacts', view: 'companies', icon: Building2 },
  { label: 'Resume Vault', view: 'resumes', icon: FileText },
  { label: 'Career Intelligence', view: 'intelligence', icon: Sparkles },
  { label: 'Pipeline Analytics', view: 'dashboard', icon: BarChart3 },
]

const PIPELINE_STAGES = [
  { stage: 'Saved', note: 'Bookmarked or imported from Discovery', tone: 'border-white/15 bg-white/5 text-[#d8ccff]' },
  { stage: 'Applied', note: 'Resume version & contact linked', tone: 'border-[#a98bff]/35 bg-[#a98bff]/12 text-[#d8ccff]' },
  { stage: 'Interview', note: 'Rounds, prep notes & reminders synced', tone: 'border-[#f08ca8]/35 bg-[#f08ca8]/12 text-[#f8c8d6]' },
  { stage: 'Offer', note: 'Full status history recorded', tone: 'border-[#34d399]/35 bg-[#34d399]/12 text-[#a7f3d0]' },
]

interface HeroCommandPreviewProps {
  scrollSettle: number
  enableMotion: boolean
}

export function HeroCommandPreview({ scrollSettle, enableMotion }: HeroCommandPreviewProps) {
  const [activeView, setActiveView] = useState<StageView>('dashboard')

  // Restrained desktop scroll-settle: starts at scale(0.975), settles smoothly to scale(1)
  const scale = enableMotion ? 0.975 + scrollSettle * 0.025 : 1
  const translateY = enableMotion ? (1 - scrollSettle) * 10 : 0

  return (
    <div
      className="relative mx-auto w-full max-w-6xl"
      style={
        enableMotion
          ? {
              transform: `perspective(1200px) translate3d(0, ${translateY}px, 0) scale(${scale})`,
            }
          : undefined
      }
    >
      {/* Ambient top hairline glow */}
      <div
        className="pointer-events-none mx-auto h-px w-3/4 bg-gradient-to-r from-transparent via-[#a98bff]/55 to-transparent"
        aria-hidden="true"
      />

      <div className="rounded-[var(--radius-panel)] border border-[#a98bff]/25 bg-[rgba(20,15,34,0.56)] p-3.5 sm:p-5 lg:p-6 text-[#f3efe6] shadow-[0_34px_90px_-24px_rgba(0,0,0,0.85)] backdrop-blur-sm sm:backdrop-blur-md">
        {/* Top Stage Chrome */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded border border-[#a98bff]/30 bg-[#a98bff]/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#d8ccff]">
              Illustrative Preview
            </span>
            <span className="text-xs font-medium text-[#bdb6c9]">
              CareerTrack Command Stage
            </span>
          </div>

          {/* Four Interactive Workspace Views */}
          <div
            className="flex flex-wrap sm:inline-flex gap-1 rounded-[var(--radius-control)] border border-white/10 bg-[#0c0716]/85 p-1"
            role="tablist"
            aria-label="Hero command stage views"
          >
            {STAGE_TABS.map((tab) => {
              const Icon = tab.icon
              const selected = activeView === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveView(tab.id)}
                  className={`flex flex-1 sm:flex-initial min-w-fit items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 font-mono text-[11px] whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                    selected
                      ? 'bg-[#4c2a85] text-[#fdfbf7] shadow-[var(--shadow-xs)]'
                      : 'text-[#bdb6c9] hover:text-[#f3efe6]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.65} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Wide Layered Workspace Layout */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Workspace Rail (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col justify-between rounded-[var(--radius-card)] border border-white/12 bg-[rgba(12,7,22,0.44)] p-3.5">
            <div className="space-y-1">
              <p className="px-2 pb-2 font-mono text-[10px] uppercase tracking-wider text-[#948ca3]">
                Workspace Modules
              </p>
              {SIDEBAR_MODULES.map((mod) => {
                const Icon = mod.icon
                const isActive = mod.view === activeView
                return (
                  <button
                    key={mod.label}
                    type="button"
                    onClick={() => setActiveView(mod.view)}
                    className={`flex w-full items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 text-left text-xs transition-colors motion-reduce:transition-none cursor-pointer ${
                      isActive
                        ? 'bg-[#4c2a85]/45 text-[#f3efe6] border border-[#a98bff]/30'
                        : 'text-[#bdb6c9] hover:bg-white/5 hover:text-[#f3efe6] border border-transparent'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.65} />
                    <span className="truncate">{mod.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3 text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-[#a7f3d0]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Per-User RLS</span>
              </div>
              <p className="text-[#948ca3] leading-relaxed">
                Live user data loads from Supabase after sign-in.
              </p>
            </div>
          </aside>

          {/* Main Interactive View */}
          <div
            role="tabpanel"
            className="lg:col-span-9 rounded-[var(--radius-card)] border border-white/12 bg-[rgba(12,7,22,0.44)] p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[300px]"
          >
            {activeView === 'dashboard' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Command Center Overview
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      Real-time KPIs, interview schedule, and pipeline distribution from your account
                    </p>
                  </div>
                  <Badge className="border-white/15 bg-white/5 text-[#d8ccff]">
                    Database-Connected
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5">
                    <p className="text-[11px] text-[#948ca3]">Total Applications</p>
                    <p className="mt-1.5 font-display text-sm font-medium text-[#f3efe6]">
                      Live Supabase Count
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#a98bff]">
                      job_applications
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5">
                    <p className="text-[11px] text-[#948ca3]">Interviews Scheduled</p>
                    <p className="mt-1.5 font-display text-sm font-medium text-[#f3efe6]">
                      Linked Round Records
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#34d399]">
                      interviews
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5">
                    <p className="text-[11px] text-[#948ca3]">Pending Follow-ups</p>
                    <p className="mt-1.5 font-display text-sm font-medium text-[#f3efe6]">
                      Overdue &amp; Due Tasks
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#f08ca8]">
                      reminders
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-[#f3efe6]">
                      Conversion &amp; Funnel Analytics
                    </p>
                    <p className="text-xs text-[#948ca3] leading-relaxed">
                      Computes employer response, interview conversion, and offer rates strictly
                      from distinct application IDs and status history.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-[#f3efe6]">
                      Private Resume Vault
                    </p>
                    <p className="text-xs text-[#948ca3] leading-relaxed">
                      PDF and DOCX versions stored in per-user private folders with short-lived
                      signed preview and download links.
                    </p>
                  </div>
                </div>
              </>
            )}

            {activeView === 'applications' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Applications &amp; Kanban Pipeline
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      End-to-end CRM linking companies, recruiters, resumes, and status audit history
                    </p>
                  </div>
                  <Badge className="border-[#f08ca8]/30 bg-[#f08ca8]/10 text-[#f8c8d6]">
                    Table &amp; Kanban
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PIPELINE_STAGES.map((item) => (
                    <div
                      key={item.stage}
                      className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#f3efe6]">{item.stage}</p>
                        <p className="text-[11px] text-[#948ca3] truncate">{item.note}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${item.tone}`}
                      >
                        Stage
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-2.5 text-xs text-[#bdb6c9]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                  <span>
                    Database triggers automatically record every transition in{' '}
                    <span className="font-mono text-[#f3efe6]">application_status_history</span>.
                  </span>
                </div>
              </>
            )}

            {activeView === 'discovery' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Unified Job Discovery
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      Save postings, normalize URLs, prevent duplicates, and import to Applications
                    </p>
                  </div>
                  <Badge className="border-[#34d399]/30 bg-[#34d399]/10 text-[#a7f3d0]">
                    USP 3 · Active
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3 space-y-1">
                    <Target className="h-3.5 w-3.5 text-[#a98bff]" />
                    <p className="text-xs font-semibold text-[#f3efe6]">Duplicate Detection</p>
                    <p className="text-[11px] text-[#948ca3]">
                      Flags canonical URL and company/role matches before saving.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3 space-y-1">
                    <Layers3 className="h-3.5 w-3.5 text-[#f08ca8]" />
                    <p className="text-xs font-semibold text-[#f3efe6]">Structured Filters</p>
                    <p className="text-[11px] text-[#948ca3]">
                      Filter by work mode, employment type, salary, skills, and saved state.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3 space-y-1">
                    <Briefcase className="h-3.5 w-3.5 text-[#34d399]" />
                    <p className="text-xs font-semibold text-[#f3efe6]">1-Click Import</p>
                    <p className="text-[11px] text-[#948ca3]">
                      Converts listings into tracked applications with ownership-safe FK links.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-2.5 text-[11px] text-[#bdb6c9]">
                  <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#a98bff]" />
                  <span>
                    Manual listing import and editing are active now; external job-board and
                    LinkedIn OAuth feeds are postponed until credentials are configured.
                  </span>
                </div>
              </>
            )}

            {activeView === 'intelligence' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Personalised Career Intelligence
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      Deterministic match scoring, skill-gap classification, and Growth Planner
                    </p>
                  </div>
                  <Badge className="border-[#a98bff]/30 bg-[#a98bff]/15 text-[#d8ccff]">
                    USP 4 · Active
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">Weighted Match Rubric</p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Skills (40%), Role (20%), Experience (15%), Location (10%), Work Mode (10%),
                      Employment Type (5%)—missing fields never penalized.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">
                      Skill Gaps &amp; Growth Planner
                    </p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Classifies Strong, Missing Required/Preferred, and Needs Verification skills
                      into persisted milestones.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-2.5 text-[11px] text-[#bdb6c9]">
                  <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#f08ca8]" />
                  <span>
                    Deterministic matching and Growth Planner are active; live Gemini coaching and
                    drafting require external API credentials (not connected yet).
                  </span>
                </div>
              </>
            )}

            {activeView === 'companies' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Companies &amp; Recruiter Contacts
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      Target company directory, linked applications, and recruiter relationship notes
                    </p>
                  </div>
                  <Badge className="border-[#a98bff]/30 bg-[#a98bff]/15 text-[#d8ccff]">
                    CRM Linked
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">Company Directory</p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Tracks industry, location, website, and per-company application history in{' '}
                      <span className="font-mono text-[#d8ccff]">public.companies</span>.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">Recruiter &amp; Contact CRM</p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Links hiring contacts, email/phone, designation, and notes directly to
                      companies and applications.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-2.5 text-[11px] text-[#bdb6c9]">
                  <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#a7f3d0]" />
                  <span>
                    All company and contact records are isolated per authenticated user via
                    PostgreSQL RLS.
                  </span>
                </div>
              </>
            )}

            {activeView === 'resumes' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-[#f3efe6]">
                      Private Resume Vault
                    </p>
                    <p className="text-xs text-[#948ca3]">
                      Versioned PDF &amp; DOCX storage with short-lived signed URLs and AI parsing
                    </p>
                  </div>
                  <Badge className="border-[#34d399]/30 bg-[#34d399]/10 text-[#a7f3d0]">
                    Private Bucket
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">Per-User Folder Storage</p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Accepts PDF &amp; DOCX up to 10 MB under{' '}
                      <span className="font-mono text-[#d8ccff]">user_id/filename</span> with
                      Storage RLS.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-white/10 bg-[#181327] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#f3efe6]">Consented AI Extraction</p>
                    <p className="text-[11px] text-[#948ca3] leading-relaxed">
                      Extracts text in memory without retaining raw text on Express; review edits
                      before merging to your profile.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/10 bg-[#181327] px-3.5 py-2.5 text-[11px] text-[#bdb6c9]">
                  <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#a98bff]" />
                  <span>
                    Link specific resume versions directly to each job application in your pipeline.
                  </span>
                </div>
              </>
            )}

            {/* Stage Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-[#948ca3]">
              <span>Illustrative workspace overview · No simulated user metrics</span>
              <span className="font-mono text-[#d8ccff]">Supabase Auth + RLS</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
