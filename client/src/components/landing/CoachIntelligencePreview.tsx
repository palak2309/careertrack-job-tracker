import { useState } from 'react'
import { CheckCircle2, Info, Layers, Sparkles, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

type IntelligenceMode = 'match' | 'gaps' | 'copilot'

const MODES: {
  id: IntelligenceMode
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}[] = [
  { id: 'match', label: 'Match Logic', icon: Target },
  { id: 'gaps', label: 'Skill Gaps', icon: Layers },
  { id: 'copilot', label: 'Copilot Evidence', icon: Sparkles },
]

const RUBRIC_WEIGHTS = [
  { dimension: 'Skills Alignment', weight: '40%' },
  { dimension: 'Role Title Fit', weight: '20%' },
  { dimension: 'Experience Level', weight: '15%' },
  { dimension: 'Location Match', weight: '10%' },
  { dimension: 'Work Mode', weight: '10%' },
  { dimension: 'Employment Type', weight: '5%' },
]

const GAP_CLASSES = [
  {
    name: 'Strong Match',
    tone: 'border-[#34d399]/30 bg-[#34d399]/10 text-[#6ee7b7]',
    detail: 'Confirmed in Career Profile skills and demanded by target listings.',
  },
  {
    name: 'Needs Verification',
    tone: 'border-[var(--brand-primary)]/30 bg-accent text-accent-foreground',
    detail: 'Found in project technologies; not yet listed as a confirmed skill.',
  },
  {
    name: 'Missing Required / Preferred',
    tone: 'border-[#f08ca8]/30 bg-[#f08ca8]/10 text-[#fda4af]',
    detail: 'Deduplicated across saved jobs and prioritized for Growth Planner.',
  },
]

export function CoachIntelligencePreview() {
  const [activeMode, setActiveMode] = useState<IntelligenceMode>('match')

  return (
    <div className="rounded-[var(--radius-panel)] border border-[#a98bff]/25 bg-[rgba(20,15,34,0.58)] p-5 sm:p-6 text-[#f3efe6] shadow-[0_28px_72px_-20px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:backdrop-blur-md">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[#a98bff]/30 bg-[#4c2a85]/40 text-[#d8ccff]">
            <Sparkles className="h-4 w-4" strokeWidth={1.65} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-[#f3efe6] truncate">
              Career Intelligence Engine
            </p>
            <p className="font-mono text-[11px] text-[#bdb6c9] truncate">
              Illustrative Intelligence Preview
            </p>
          </div>
        </div>
        <Badge className="border-[#34d399]/30 bg-[#34d399]/10 text-[#6ee7b7]">
          Deterministic Active
        </Badge>
      </div>

      {/* Tactile Mode Switcher */}
      <div
        className="mt-4 flex flex-wrap sm:grid sm:grid-cols-3 gap-1.5 rounded-[var(--radius-control)] border border-white/12 bg-[rgba(12,7,22,0.62)] p-1"
        role="tablist"
        aria-label="Intelligence preview modes"
      >
        {MODES.map((mode) => {
          const Icon = mode.icon
          const selected = activeMode === mode.id
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveMode(mode.id)}
              className={`flex flex-1 min-w-fit items-center justify-center gap-1.5 rounded-[6px] px-3 py-2 text-xs font-medium whitespace-nowrap transition-all duration-150 motion-reduce:transition-none cursor-pointer ${
                selected
                  ? 'bg-[#4c2a85] text-[#fdfbf7] shadow-[var(--shadow-xs)] border border-[#a98bff]/35'
                  : 'text-[#bdb6c9] hover:text-[#f3efe6] border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.65} />
              <span>{mode.label}</span>
            </button>
          )
        })}
      </div>

      {/* Mode Content Panel */}
      <div
        role="tabpanel"
        className="mt-4 rounded-[var(--radius-card)] border border-white/12 bg-[rgba(12,7,22,0.42)] p-4 space-y-3.5 min-h-[248px]"
      >
        {activeMode === 'match' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#f3efe6]">
                Weighted Evaluation Rubric
              </p>
              <span className="font-mono text-[10px] text-[#948ca3]">
                Missing fields excluded
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {RUBRIC_WEIGHTS.map((item) => (
                <div
                  key={item.dimension}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-white/12 bg-[rgba(20,15,34,0.45)] px-3 py-2 text-xs"
                >
                  <span className="text-[#bdb6c9] truncate">{item.dimension}</span>
                  <span className="font-mono font-semibold text-[#d8ccff] tabular-nums">
                    {item.weight}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-[#bdb6c9]">
              Incomplete job postings return <span className="font-mono text-[#f3efe6]">insufficient_data</span> instead of penalizing your score, and hard work-mode mismatches are flagged explicitly.
            </p>
          </>
        )}

        {activeMode === 'gaps' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#f3efe6]">
                Canonical Skill-Gap Classification
              </p>
              <span className="font-mono text-[10px] text-[#948ca3]">
                Alias-normalized
              </span>
            </div>
            <div className="space-y-2">
              {GAP_CLASSES.map((item) => (
                <div
                  key={item.name}
                  className="rounded-[var(--radius-control)] border border-white/12 bg-[rgba(20,15,34,0.45)] p-3 space-y-1"
                >
                  <span
                    className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${item.tone}`}
                  >
                    {item.name}
                  </span>
                  <p className="text-xs text-[#bdb6c9] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {activeMode === 'copilot' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#f3efe6]">
                Evidence-Grounded Copilot Context
              </p>
              <span className="font-mono text-[10px] text-[#fda4af]">
                Zero fabrication
              </span>
            </div>
            <ul className="space-y-2 text-xs text-[#d6d0e0]">
              <li className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/12 bg-[rgba(20,15,34,0.45)] p-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#6ee7b7]" />
                <span>
                  Assembles verified matched skills, relevant projects, and stored work experience
                  from your Connected Career Profile.
                </span>
              </li>
              <li className="flex items-start gap-2 rounded-[var(--radius-control)] border border-white/12 bg-[rgba(20,15,34,0.45)] p-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#a98bff]" />
                <span>
                  Explicitly lists missing required skills so you address gaps honestly without
                  invented claims or metrics.
                </span>
              </li>
            </ul>
            <p className="text-xs leading-relaxed text-[#bdb6c9]">
              Deterministic matching, skill-gap analysis, and Growth Planner milestones run
              immediately on your workspace data.
            </p>
          </>
        )}
      </div>

      {/* Honest Provider Status Disclosure */}
      <div className="mt-3.5 flex items-start gap-2.5 rounded-[var(--radius-control)] border border-white/12 bg-[rgba(12,7,22,0.45)] px-3.5 py-2.5 text-[11px] text-[#bdb6c9]">
        <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#a98bff]" strokeWidth={1.65} />
        <span>
          Live Gemini-powered coaching and drafting require external API credentials and are not
          connected yet.
        </span>
      </div>
    </div>
  )
}
