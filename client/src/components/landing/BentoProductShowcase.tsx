import { useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  FolderLock,
  Info,
  Layers3,
  Lock,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

type PipelineStage = 'Saved' | 'Applied' | 'Interview' | 'Offer'
type VaultTab = 'profile' | 'vault'
type GapClass = 'strong' | 'verify' | 'missing'

const PIPELINE_STAGE_DATA: Record<
  PipelineStage,
  {
    summary: string
    crmAction: string
    auditEntry: string
    badgeClass: string
  }
> = {
  Saved: {
    summary: 'Imported from Unified Job Discovery with duplicate URL & role checks.',
    crmAction: 'Ready to attach a tailored PDF/DOCX resume before submitting.',
    auditEntry: 'discovered_jobs → Saved',
    badgeClass: 'border-border bg-secondary text-foreground',
  },
  Applied: {
    summary: 'Submission logged with company, recruiter contact, and resume version.',
    crmAction: 'Initial status transition recorded automatically in status history.',
    auditEntry: 'Saved → Applied (auto-logged)',
    badgeClass: 'border-[var(--brand-primary)]/30 bg-accent text-accent-foreground',
  },
  Interview: {
    summary: 'Screening, technical, and HR rounds tracked with meeting links & prep notes.',
    crmAction: 'Follow-up reminders surface on Dashboard and Calendar views.',
    auditEntry: 'Applied → Interview · Round linked',
    badgeClass: 'border-[var(--brand-rose)]/30 bg-[var(--brand-rose-soft)] text-[var(--brand-rose)]',
  },
  Offer: {
    summary: 'Final offer stage recorded for conversion and response-time analytics.',
    crmAction: 'Feeds Offer Conversion metrics from distinct application IDs.',
    auditEntry: 'Interview → Offer',
    badgeClass: 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]',
  },
}

const PROFILE_SECTIONS = [
  { name: 'Skills Matrix', detail: 'Technical, frameworks, databases, cloud & soft skills' },
  { name: 'Projects & Experience', detail: 'Grounded highlights used by Match & Copilot' },
  { name: 'Education & Certifications', detail: 'Structured credentials in JSONB profile' },
  { name: 'Target Preferences', detail: 'Roles, locations, work modes & experience years' },
]

const RUBRIC_WEIGHTS = [
  { label: 'Skills', weight: '40%' },
  { label: 'Role Fit', weight: '20%' },
  { label: 'Experience', weight: '15%' },
  { label: 'Location', weight: '10%' },
  { label: 'Work Mode', weight: '10%' },
  { label: 'Employment', weight: '5%' },
]

const GAP_DETAILS: Record<
  GapClass,
  { title: string; badge: string; badgeTone: string; description: string }
> = {
  strong: {
    title: 'Strong Match',
    badge: 'Confirmed in Profile',
    badgeTone: 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]',
    description:
      'Skill is explicitly listed in your Connected Career Profile and matched against required or preferred skills (with alias normalization such as TS → TypeScript).',
  },
  verify: {
    title: 'Needs Verification',
    badge: 'Project Evidence Only',
    badgeTone: 'border-[var(--brand-primary)]/30 bg-accent text-accent-foreground',
    description:
      'Technology appears in your project entries but is not yet confirmed in your Skills Matrix—prompting you to verify and add it with one click.',
  },
  missing: {
    title: 'Missing Required / Preferred',
    badge: 'Growth Planner Input',
    badgeTone: 'border-[var(--brand-rose)]/30 bg-[var(--brand-rose-soft)] text-[var(--brand-rose)]',
    description:
      'Deduplicated across saved listings so you can turn recurring gaps into tracked Career Growth Planner milestones.',
  },
}

const ILLUSTRATIVE_FUNNEL = [
  { stage: 'Submitted', width: 'w-full', ratio: '100% baseline', tone: 'bg-primary' },
  { stage: 'Employer Response', width: 'w-[58%]', ratio: 'Illustrative step', tone: 'bg-[var(--brand-lavender)]' },
  { stage: 'Interview Stage', width: 'w-[34%]', ratio: 'Illustrative step', tone: 'bg-[var(--brand-rose)]' },
  { stage: 'Offer Outcome', width: 'w-[16%]', ratio: 'Illustrative step', tone: 'bg-[var(--brand-teal)]' },
]

export function BentoProductShowcase() {
  const [selectedStage, setSelectedStage] = useState<PipelineStage>('Interview')
  const [demoImported, setDemoImported] = useState(false)
  const [vaultTab, setVaultTab] = useState<VaultTab>('profile')
  const [gapClass, setGapClass] = useState<GapClass>('strong')

  const stageInfo = PIPELINE_STAGE_DATA[selectedStage]
  const gapInfo = GAP_DETAILS[gapClass]

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* PANEL 1 — Dominant Left Tile: Unified Job Discovery + Application CRM */}
      <article className="lg:col-span-7 flex flex-col justify-between rounded-[var(--radius-panel)] border border-[rgba(255,255,255,0.45)] bg-[rgba(247,244,238,0.76)] p-5 sm:p-7 shadow-[var(--shadow-sm)] backdrop-blur-sm sm:backdrop-blur-md">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
              <Compass className="h-3.5 w-3.5" strokeWidth={1.65} />
              01 · USP 3 + Application CRM
            </span>
            <Badge variant="outline">Illustrative Preview</Badge>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
              Unified Job Discovery into a single pipeline
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Curate opportunities, catch duplicate URLs or roles before saving, and convert any
              listing into a tracked application with linked status history.
            </p>
          </div>

          {/* Interactive Discovery -> Import Preview */}
          <div className="rounded-[var(--radius-card)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.48)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  Sample Discovered Listing · Manual Import
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Canonical URL &amp; skill normalization · Duplicate check active
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoImported((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                  demoImported
                    ? 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                    : 'border-border bg-card text-foreground hover:border-primary/40'
                }`}
              >
                {demoImported ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Imported · Linked
                  </>
                ) : (
                  <>
                    Import to Applications
                    <ArrowRight className="h-3 w-3" />
                  </>
                )}
              </button>
            </div>

            {/* Interactive Pipeline Stage Switcher */}
            <div className="pt-2 border-t border-border/70 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-muted-foreground">
                  Interactive Pipeline Stage
                </span>
                <span className="font-mono text-primary">{stageInfo.auditEntry}</span>
              </div>

              <div
                className="flex flex-wrap gap-1.5"
                role="tablist"
                aria-label="Pipeline stage demonstration"
              >
                {(['Saved', 'Applied', 'Interview', 'Offer'] as PipelineStage[]).map((stage) => {
                  const active = selectedStage === stage
                  return (
                    <button
                      key={stage}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedStage(stage)}
                      className={`rounded-[var(--radius-control)] border px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none cursor-pointer ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-[var(--shadow-xs)]'
                          : 'border-border bg-card text-[var(--text-secondary)] hover:text-foreground'
                      }`}
                    >
                      {stage}
                    </button>
                  )
                })}
              </div>

              <div className="rounded-[var(--radius-control)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.58)] p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Stage: {selectedStage}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${stageInfo.badgeClass}`}
                  >
                    {selectedStage}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {stageInfo.summary}
                </p>
                <p className="text-[11px] text-muted-foreground">{stageInfo.crmAction}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-primary" />
            Manual job import &amp; edit active; external job feeds postponed
          </span>
          <span className="font-mono text-foreground">Composite Owner FKs</span>
        </div>
      </article>

      {/* PANEL 2 — Tall Companion Tile: Connected Career Profile + Private Resume Vault */}
      <article className="lg:col-span-5 flex flex-col justify-between rounded-[var(--radius-panel)] border border-[#a98bff]/25 bg-[rgba(20,15,34,0.58)] p-5 sm:p-7 text-[#f3efe6] shadow-[var(--shadow-md)] backdrop-blur-sm sm:backdrop-blur-md">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#d8ccff]">
              <UserCheck className="h-3.5 w-3.5" strokeWidth={1.65} />
              02 · USP 1 + USP 2
            </span>
            <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#bdb6c9]">
              Illustrative Preview
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-[#f3efe6]">
              Connected Profile &amp; Private Resume Vault
            </h3>
            <p className="text-sm leading-relaxed text-[#bdb6c9]">
              One canonical profile powers job matching and prep, paired with private per-user
              resume storage.
            </p>
          </div>

          {/* Interactive Switcher: Profile vs Private Vault */}
          <div
            className="grid grid-cols-2 gap-1.5 rounded-[var(--radius-control)] border border-white/15 bg-[rgba(12,7,22,0.62)] p-1"
            role="tablist"
            aria-label="Profile and Resume Vault views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={vaultTab === 'profile'}
              onClick={() => setVaultTab('profile')}
              className={`rounded-[6px] px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none cursor-pointer ${
                vaultTab === 'profile'
                  ? 'bg-[#4c2a85] text-[#fdfbf7]'
                  : 'text-[#bdb6c9] hover:text-[#f3efe6]'
              }`}
            >
              Career Profile
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={vaultTab === 'vault'}
              onClick={() => setVaultTab('vault')}
              className={`rounded-[6px] px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none cursor-pointer ${
                vaultTab === 'vault'
                  ? 'bg-[#4c2a85] text-[#fdfbf7]'
                  : 'text-[#bdb6c9] hover:text-[#f3efe6]'
              }`}
            >
              Resume Vault
            </button>
          </div>

          {vaultTab === 'profile' ? (
            <div className="space-y-2">
              {PROFILE_SECTIONS.map((sec) => (
                <div
                  key={sec.name}
                  className="rounded-[var(--radius-control)] border border-white/12 bg-[rgba(12,7,22,0.42)] px-3.5 py-2.5"
                >
                  <p className="text-xs font-semibold text-[#f3efe6]">{sec.name}</p>
                  <p className="text-[11px] text-[#948ca3]">{sec.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-[var(--radius-control)] border border-white/12 bg-[rgba(12,7,22,0.42)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f3efe6]">
                    <FolderLock className="h-3.5 w-3.5 text-[#a7f3d0]" />
                    Private Storage Bucket
                  </span>
                  <span className="font-mono text-[10px] text-[#a7f3d0]">public: false</span>
                </div>
                <p className="text-[11px] text-[#bdb6c9] leading-relaxed">
                  Accepts PDF &amp; DOCX up to 10 MB under{' '}
                  <span className="font-mono text-[#f3efe6]">user_id/filename</span> with Storage
                  RLS and short-lived signed URLs (120s–300s).
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-white/12 bg-[rgba(12,7,22,0.42)] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3efe6]">
                  <FileText className="h-3.5 w-3.5 text-[#d8ccff]" />
                  <span>Document Text Extraction</span>
                </div>
                <p className="text-[11px] text-[#948ca3] leading-relaxed">
                  Extracts PDF/DOCX text server-side with signature checks; AI review merges
                  confirmed edits into your profile once Gemini keys are enabled.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-[11px] text-[#948ca3]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#a98bff]" />
            No real user files displayed here
          </span>
          <span className="font-mono text-[#d8ccff]">PDF · DOCX</span>
        </div>
      </article>

      {/* PANEL 3 — Wide Bottom Tile: Career Intelligence + Conversion Analytics */}
      <article className="lg:col-span-12 rounded-[var(--radius-panel)] border border-[rgba(255,255,255,0.45)] bg-[rgba(247,244,238,0.76)] p-5 sm:p-7 shadow-[var(--shadow-sm)] backdrop-blur-sm sm:backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.65} />
              03 · USP 4 + Conversion Analytics
            </span>
            <h3 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
              Deterministic Career Intelligence &amp; Honest Funnel Analytics
            </h3>
          </div>
          <Badge variant="outline">Illustrative Preview</Badge>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: USP 4 Rubric, Skill Gaps & Growth Planner */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {RUBRIC_WEIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="rounded-[var(--radius-control)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.52)] px-2.5 py-2 text-center"
                >
                  <p className="font-mono text-xs font-semibold text-primary">{item.weight}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground truncate">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-[var(--radius-card)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.52)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  Skill-Gap Classification &amp; Growth Planner
                </span>
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Skill gap class preview">
                  {(
                    [
                      { id: 'strong', label: 'Strong' },
                      { id: 'verify', label: 'Verify' },
                      { id: 'missing', label: 'Missing' },
                    ] as { id: GapClass; label: string }[]
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      role="tab"
                      aria-selected={gapClass === pill.id}
                      onClick={() => setGapClass(pill.id)}
                      className={`rounded border px-2.5 py-1 font-mono text-[10px] transition-colors motion-reduce:transition-none cursor-pointer ${
                        gapClass === pill.id
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-secondary/60 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-[var(--radius-control)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.58)] p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{gapInfo.title}</span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${gapInfo.badgeTone}`}
                  >
                    {gapInfo.badge}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {gapInfo.description}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.52)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
              <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
              <span>
                Deterministic matching, skill-gap classification, and Growth Planner milestones run
                on your data today; live Gemini generation is not connected yet.
              </span>
            </div>
          </div>

          {/* Right: Illustrative Conversion Funnel */}
          <div className="lg:col-span-5 rounded-[var(--radius-card)] border border-[rgba(24,20,30,0.12)] bg-[rgba(253,251,247,0.52)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BarChart3 className="h-3.5 w-3.5 text-primary" />
                Illustrative Sample Funnel
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                Not live user data
              </span>
            </div>

            <div className="space-y-3">
              {ILLUSTRATIVE_FUNNEL.map((row) => (
                <div key={row.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-foreground">{row.stage}</span>
                    <span className="font-mono text-muted-foreground">{row.ratio}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div className={`h-full rounded-full ${row.tone} ${row.width}`} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
              <Layers3 className="h-3.5 w-3.5 text-[var(--brand-teal)] shrink-0" />
              <span>
                Real Analytics computes rates from distinct <span className="font-mono">application_id</span>s and status history.
              </span>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
