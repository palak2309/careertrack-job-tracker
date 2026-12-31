import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FileSearch,
  FileText,
  Layers,
  Lightbulb,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { GrowthGoalEditDialog } from '@/components/career/GrowthGoalEditDialog'
import { ConfirmDeleteDialog } from '@/components/workspace/ConfirmDeleteDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCareerAnalyticsDataset } from '@/hooks/useAnalytics'
import {
  useCareerGrowthGoals,
  useCareerIntelligenceAiStatus,
  useCreateGrowthGoal,
  useDeleteGrowthGoal,
  useUpdateGrowthGoal,
} from '@/hooks/useCareerIntelligence'
import { useCareerProfile, useSaveCareerProfile } from '@/hooks/useCareerProfile'
import { useDiscoveredJobsList } from '@/hooks/useJobs'
import { useResumesList } from '@/hooks/useResumes'
import {
  DEFAULT_MATCH_WEIGHTS,
  type CareerGrowthGoal,
  type CareerGrowthStatus,
  type CopilotTaskType,
  type JobMatchAssessment,
  type SkillGapClassification,
} from '@/types/careerIntelligence'
import { calculateProfileCompleteness } from '@/utils/careerProfileAdapters'
import {
  buildCopilotEvidenceDraft,
  calculateGoalProgress,
  computeSkillGapAnalysis,
  evaluateJobMatch,
  generateDeterministicCoachInsights,
} from '@/utils/careerIntelligenceEngine'
import { cn } from '@/utils/cn'

type SectionTab = 'overview' | 'matches' | 'skills' | 'coach' | 'copilot' | 'planner'
type MatchSortKey = 'best_match' | 'skills_match' | 'recent' | 'deadline'

function makeMilestoneId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function CareerIntelligencePage() {
  const { data: profile, isLoading: profileLoading } = useCareerProfile()
  const saveProfileMutation = useSaveCareerProfile()
  const { data: resumes = [] } = useResumesList()
  const { data: jobsResult } = useDiscoveredJobsList()
  const { data: analyticsDataset } = useCareerAnalyticsDataset()
  const { data: aiStatus } = useCareerIntelligenceAiStatus()
  const { data: goalsResult } = useCareerGrowthGoals()

  const createGoalMutation = useCreateGrowthGoal()
  const updateGoalMutation = useUpdateGrowthGoal()
  const deleteGoalMutation = useDeleteGrowthGoal()

  const jobs = useMemo(() => jobsResult?.jobs ?? [], [jobsResult])
  const goals = useMemo(() => goalsResult?.goals ?? [], [goalsResult])

  const [activeTab, setActiveTab] = useState<SectionTab>('overview')
  const [matchSort, setMatchSort] = useState<MatchSortKey>('best_match')
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null)
  const [skillClassFilter, setSkillClassFilter] = useState<'all' | SkillGapClassification>('all')

  // Copilot state
  const [copilotJobId, setCopilotJobId] = useState('')
  const [copilotTask, setCopilotTask] = useState<CopilotTaskType>('resume_tailoring')
  const [copilotNotes, setCopilotNotes] = useState('')

  // Growth Planner form state
  const [goalRole, setGoalRole] = useState('')
  const [goalObjective, setGoalObjective] = useState('')
  const [goalSkillsInput, setGoalSkillsInput] = useState('')
  const [goalWeeklyLearning, setGoalWeeklyLearning] = useState('')
  const [goalAppTarget, setGoalAppTarget] = useState('3')
  const [goalTargetDate, setGoalTargetDate] = useState('')
  const [goalMilestonesInput, setGoalMilestonesInput] = useState('')
  const [editingGoal, setEditingGoal] = useState<CareerGrowthGoal | null>(null)
  const [deletingGoal, setDeletingGoal] = useState<CareerGrowthGoal | null>(null)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const completeness = useMemo(
    () => (profile ? calculateProfileCompleteness(profile) : null),
    [profile]
  )

  const matchAssessments: JobMatchAssessment[] = useMemo(() => {
    if (!profile) return []
    const evaluated = jobs.map((job) => evaluateJobMatch(job, profile, DEFAULT_MATCH_WEIGHTS))
    return [...evaluated].sort((a, b) => {
      if (matchSort === 'best_match') {
        const aScore = a.overallScore ?? -1
        const bScore = b.overallScore ?? -1
        if (aScore !== bScore) return bScore - aScore
      }
      if (matchSort === 'skills_match') {
        const aSkill = a.subScores.skillsPct ?? -1
        const bSkill = b.subScores.skillsPct ?? -1
        if (aSkill !== bSkill) return bSkill - aSkill
      }
      if (matchSort === 'deadline') {
        if (!a.job.applicationDeadline && !b.job.applicationDeadline) return 0
        if (!a.job.applicationDeadline) return 1
        if (!b.job.applicationDeadline) return -1
        return a.job.applicationDeadline.localeCompare(b.job.applicationDeadline)
      }
      return (b.job.postedAt || b.job.createdAt).localeCompare(a.job.postedAt || a.job.createdAt)
    })
  }, [jobs, profile, matchSort])

  const skillGap = useMemo(() => {
    if (!profile) return null
    return computeSkillGapAnalysis(profile, jobs)
  }, [profile, jobs])

  const filteredSkills = useMemo(() => {
    if (!skillGap) return []
    if (skillClassFilter === 'all') return skillGap.items
    return skillGap.items.filter((i) => i.classification === skillClassFilter)
  }, [skillGap, skillClassFilter])

  const coachInsights = useMemo(() => {
    if (!profile || !skillGap) return []
    return generateDeterministicCoachInsights({
      profile,
      applications: analyticsDataset?.applications ?? [],
      interviews: analyticsDataset?.interviews ?? [],
      reminders: analyticsDataset?.reminders ?? [],
      jobs,
      skillGap,
    })
  }, [profile, skillGap, analyticsDataset, jobs])

  const effectiveCopilotJob = useMemo(() => {
    if (copilotJobId) {
      const found = jobs.find((j) => j.id === copilotJobId)
      if (found) return found
    }
    return jobs[0] ?? null
  }, [copilotJobId, jobs])

  const copilotDraft = useMemo(() => {
    if (!effectiveCopilotJob || !profile) return null
    return buildCopilotEvidenceDraft({
      job: effectiveCopilotJob,
      profile,
      taskType: copilotTask,
      userResearchNotes: copilotNotes,
    })
  }, [effectiveCopilotJob, profile, copilotTask, copilotNotes])

  const handleConfirmUnverifiedSkill = async (skillName: string) => {
    if (!profile) return
    try {
      const updated = await saveProfileMutation.mutateAsync({
        ...profile,
        skills: [
          ...profile.skills,
          { id: makeMilestoneId(), name: skillName, category: 'Technical' },
        ],
      })
      setFeedback({
        type: 'success',
        text: `Confirmed "${skillName}" in your Career Profile (${updated.skills.length} total skills).`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to confirm skill.',
      })
    }
  }

  const handleSuggestGoalFromGaps = () => {
    if (!skillGap) return
    const missing = skillGap.items
      .filter((i) => i.classification === 'missing_required')
      .slice(0, 3)
      .map((i) => i.skill)
    setGoalRole(profile?.targetRoles[0] || 'Target Engineering Role')
    setGoalObjective(
      missing.length > 0
        ? `Close top required skill gaps (${missing.join(', ')}) and build portfolio evidence.`
        : 'Strengthen core technical portfolio and application cadence.'
    )
    setGoalSkillsInput(missing.join(', '))
    setGoalMilestonesInput(
      missing.length > 0
        ? missing.map((s) => `Complete hands-on project module using ${s}`).join('\n')
        : 'Complete 1 portfolio project\nSubmit 3 targeted applications'
    )
  }

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goalRole.trim() || !goalObjective.trim()) {
      setFeedback({
        type: 'error',
        text: 'Target role and career objective are required to create a goal.',
      })
      return
    }
    const milestones = goalMilestonesInput
      .split(/\r?\n/)
      .map((m) => m.trim())
      .filter(Boolean)
      .map((title) => ({ id: makeMilestoneId(), title, completed: false }))

    try {
      await createGoalMutation.mutateAsync({
        targetRole: goalRole.trim(),
        objective: goalObjective.trim(),
        targetSkills: goalSkillsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        weeklyLearningGoal: goalWeeklyLearning.trim() || undefined,
        applicationTargetPerWeek: Math.max(0, Number(goalAppTarget) || 0),
        targetDate: goalTargetDate.trim() || undefined,
        status: 'In Progress',
        milestones,
      })
      setGoalRole('')
      setGoalObjective('')
      setGoalSkillsInput('')
      setGoalWeeklyLearning('')
      setGoalTargetDate('')
      setGoalMilestonesInput('')
      setFeedback({ type: 'success', text: 'Created Career Growth Goal.' })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save goal.',
      })
    }
  }

  const handleToggleMilestone = async (goal: CareerGrowthGoal, milestoneId: string) => {
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId
        ? {
            ...m,
            completed: !m.completed,
            completedAt: !m.completed ? new Date().toISOString() : undefined,
          }
        : m
    )
    const pct = calculateGoalProgress(nextMilestones)
    const nextStatus: CareerGrowthStatus =
      nextMilestones.length > 0 && pct === 100 ? 'Completed' : goal.status

    try {
      await updateGoalMutation.mutateAsync({
        id: goal.id,
        input: {
          targetRole: goal.targetRole,
          objective: goal.objective,
          targetSkills: goal.targetSkills,
          weeklyLearningGoal: goal.weeklyLearningGoal,
          applicationTargetPerWeek: goal.applicationTargetPerWeek,
          targetDate: goal.targetDate,
          status: nextStatus,
          milestones: nextMilestones,
          progressNotes: goal.progressNotes,
        },
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update milestone.',
      })
    }
  }

  const topMatch = matchAssessments.find((m) => m.status === 'scored') ?? null

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            USP 4 · Unified Intelligence Layer
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
            Career Intelligence Centre
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Explainable job matching, skill-gap diagnostics, deterministic coaching, grounded
            application preparation, and structured career growth planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link to="/profile">
              <UserCheck className="h-3.5 w-3.5" />
              Career Profile
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link to="/jobs">
              <Compass className="h-3.5 w-3.5" />
              Job Discovery
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link to="/resume-intelligence">
              <FileSearch className="h-3.5 w-3.5" />
              Resume AI
            </Link>
          </Button>
        </div>
      </section>

      {/* Section Navigation */}
      <nav
        aria-label="Career Intelligence sections"
        className="flex flex-wrap gap-1.5 rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-[var(--shadow-xs)]"
      >
        {(
          [
            { id: 'overview', label: 'Personalised Overview', icon: Layers },
            { id: 'matches', label: `Job Match Explorer (${jobs.length})`, icon: Target },
            { id: 'skills', label: 'Skill Gap Analysis', icon: Sparkles },
            { id: 'coach', label: 'Career Coach', icon: Lightbulb },
            { id: 'copilot', label: 'Application Copilot', icon: FileText },
            { id: 'planner', label: `Growth Planner (${goals.length})`, icon: Briefcase },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                activeTab === tab.id
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          )
        })}
      </nav>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm',
            feedback.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] text-foreground'
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {profileLoading ? (
        <div className="h-48 rounded-[var(--radius-card)] border border-border bg-secondary/50 animate-pulse" />
      ) : (
        <>
          {/* 1. PERSONALISED OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
                  <p className="text-xs text-muted-foreground">Profile Completeness</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                    {completeness?.score ?? 0}%
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {resumes.length} resume(s) in vault
                  </p>
                </div>

                <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
                  <p className="text-xs text-muted-foreground">Top Job Match</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-teal)]">
                    {topMatch?.overallScore != null ? `${topMatch.overallScore}%` : '—'}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {topMatch ? `${topMatch.job.jobTitle} · ${topMatch.job.companyName}` : 'No scored jobs yet'}
                  </p>
                </div>

                <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
                  <p className="text-xs text-muted-foreground">Required Skill Coverage</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
                    {skillGap?.coveragePct != null ? `${skillGap.coveragePct}%` : '—'}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {skillGap?.counts.missingRequired ?? 0} missing required skill(s)
                  </p>
                </div>

                <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-[var(--shadow-xs)]">
                  <p className="text-xs text-muted-foreground">External AI Provider</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    {aiStatus?.configured ? aiStatus.modelName : 'Not Connected'}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Deterministic engines active
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Card className="lg:col-span-7">
                  <CardHeader className="border-b border-border/70 pb-4">
                    <CardTitle>Deterministic Career Readiness</CardTitle>
                    <CardDescription>
                      Calculated directly from your Career Profile, Applications, and Skill Gaps
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 sm:pt-4 space-y-3">
                    {coachInsights.map((ins) => (
                      <div
                        key={ins.id}
                        className="rounded-[var(--radius-control)] border border-border bg-background/70 p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-foreground">{ins.title}</p>
                          <p className="text-xs text-muted-foreground">{ins.detail}</p>
                        </div>
                        <span className="shrink-0 rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {ins.evidence}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                  <CardHeader className="border-b border-border/70 pb-4">
                    <CardTitle>Integration Readiness</CardTitle>
                    <CardDescription>Build-stage status across connected modules</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                    <div className="rounded border border-border bg-secondary/30 p-3 space-y-1">
                      <p className="font-semibold text-foreground">External AI Coaching &amp; Copilot</p>
                      <p className="text-muted-foreground">
                        {aiStatus?.message ||
                          'External AI provider not connected yet. Live generation activates in the final integration stage.'}
                      </p>
                    </div>
                    {jobsResult?.migrationPending && (
                      <div className="rounded border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-3 space-y-1">
                        <p className="font-semibold text-foreground">Pending discovered_jobs Migration</p>
                        <p className="text-muted-foreground">
                          Apply <span className="font-mono">20261228164553_unified_job_discovery.sql</span> to
                          unlock persistent job matching.
                        </p>
                      </div>
                    )}
                    {goalsResult?.migrationPending && (
                      <div className="rounded border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-3 space-y-1">
                        <p className="font-semibold text-foreground">Pending career_growth_goals Migration</p>
                        <p className="text-muted-foreground">
                          Apply <span className="font-mono">20261228170117_career_growth_goals.sql</span> to
                          persist Growth Planner goals.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* 2. JOB MATCH EXPLORER */}
          {activeTab === 'matches' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">
                  Rubric weights: Skills 40% · Role 20% · Experience 15% · Location 10% · Work Mode
                  10% · Employment 5% (missing fields are excluded, never penalized).
                </div>
                <Select
                  value={matchSort}
                  onValueChange={(v) => setMatchSort(v as MatchSortKey)}
                >
                  <SelectTrigger className="w-[190px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="best_match">Best Match</SelectItem>
                    <SelectItem value="skills_match">Highest Skills Match</SelectItem>
                    <SelectItem value="recent">Most Recent</SelectItem>
                    <SelectItem value="deadline">Earliest Deadline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {matchAssessments.length === 0 ? (
                <EmptyState
                  icon={Target}
                  title="No jobs to score yet"
                  description="Import or save job opportunities in Job Discovery to inspect explainable profile-to-job match breakdowns."
                  action={
                    <Button asChild size="sm">
                      <Link to="/jobs">
                        Go to Job Discovery
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3.5">
                  {matchAssessments.map((m) => {
                    const expanded = expandedJobId === m.job.id
                    return (
                      <Card key={m.job.id}>
                        <CardContent className="pt-5 sm:pt-5 space-y-3">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <Link
                                to={`/jobs/${m.job.id}`}
                                className="text-base font-semibold text-foreground hover:text-[var(--brand-primary)]"
                              >
                                {m.job.jobTitle}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {m.job.companyName} · {m.job.workMode} · {m.job.employmentType}
                                {m.job.location ? ` · ${m.job.location}` : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                                  {m.status === 'scored' && m.overallScore != null
                                    ? `${m.overallScore}%`
                                    : 'Insufficient Data'}
                                </p>
                                <p className="font-mono text-[10px] text-muted-foreground">
                                  Skills:{' '}
                                  {m.subScores.skillsPct != null ? `${m.subScores.skillsPct}%` : '—'}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setExpandedJobId(expanded ? null : m.job.id)
                                }
                              >
                                {expanded ? 'Hide Reasoning' : 'Inspect Reasoning'}
                              </Button>
                            </div>
                          </div>

                          {expanded && (
                            <div className="border-t border-border/70 pt-3.5 space-y-3 text-xs">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div className="rounded border border-border bg-secondary/30 p-3">
                                  <p className="font-semibold text-foreground">
                                    Matched Skills ({m.matchedSkills.length})
                                  </p>
                                  <p className="mt-1 text-muted-foreground">
                                    {m.matchedSkills.join(', ') || 'None'}
                                  </p>
                                </div>
                                <div className="rounded border border-border bg-secondary/30 p-3">
                                  <p className="font-semibold text-foreground">
                                    Missing Required ({m.missingRequiredSkills.length})
                                  </p>
                                  <p className="mt-1 text-muted-foreground">
                                    {m.missingRequiredSkills.join(', ') || 'None'}
                                  </p>
                                </div>
                                <div className="rounded border border-border bg-secondary/30 p-3">
                                  <p className="font-semibold text-foreground">
                                    Incomplete Job Fields
                                  </p>
                                  <p className="mt-1 text-muted-foreground">
                                    {m.incompleteJobFields.join(', ') || 'Complete'}
                                  </p>
                                </div>
                              </div>
                              <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                                {m.reasons.map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                              <p className="text-[11px] text-muted-foreground italic">
                                {m.disclaimer}
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. SKILL GAP ANALYSIS */}
          {activeTab === 'skills' && skillGap && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span>Strong: <strong>{skillGap.counts.strongMatch}</strong></span>
                  <span>·</span>
                  <span>Needs Verification: <strong>{skillGap.counts.needsVerification}</strong></span>
                  <span>·</span>
                  <span className="text-destructive">Missing Required: <strong>{skillGap.counts.missingRequired}</strong></span>
                  <span>·</span>
                  <span>Missing Preferred: <strong>{skillGap.counts.missingPreferred}</strong></span>
                </div>
                <Select
                  value={skillClassFilter}
                  onValueChange={(v) => setSkillClassFilter(v as 'all' | SkillGapClassification)}
                >
                  <SelectTrigger className="w-[210px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classifications</SelectItem>
                    <SelectItem value="missing_required">Missing Required</SelectItem>
                    <SelectItem value="needs_verification">Needs Verification</SelectItem>
                    <SelectItem value="strong_match">Strong Matches</SelectItem>
                    <SelectItem value="missing_preferred">Missing Preferred</SelectItem>
                    <SelectItem value="additional_relevant">Additional Relevant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {filteredSkills.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="No skill comparisons available"
                  description="Add skills to your Career Profile and import jobs with required skills to view gap classifications."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredSkills.map((item) => (
                    <div
                      key={`${item.classification}-${item.normalizedKey}`}
                      className="rounded-[var(--radius-card)] border border-border bg-card p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{item.skill}</p>
                          <p className="font-mono text-[10px] uppercase text-muted-foreground">
                            {item.classification.replace('_', ' ')} · Priority: {item.learningPriority}
                          </p>
                        </div>
                        {item.classification === 'needs_verification' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleConfirmUnverifiedSkill(item.skill)}
                            disabled={saveProfileMutation.isPending}
                          >
                            Confirm in Profile
                          </Button>
                        )}
                      </div>
                      <p className="text-muted-foreground">{item.rationale}</p>
                      {item.requiredByJobs.length > 0 && (
                        <p className="text-foreground">
                          Required by:{' '}
                          {item.requiredByJobs.map((j) => `${j.company} (${j.title})`).join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. CAREER COACH */}
          {activeTab === 'coach' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7">
                <CardHeader className="border-b border-border/70 pb-4">
                  <CardTitle>Data-Driven Coach Recommendations</CardTitle>
                  <CardDescription>
                    Deterministic guidance grounded strictly in your CareerTrack records
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 sm:pt-4 space-y-3">
                  {coachInsights.map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-[var(--radius-control)] border border-border bg-background/70 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{ins.title}</p>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {ins.evidence}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{ins.detail}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader className="border-b border-border/70 pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[var(--brand-primary)]" />
                    Live AI Career Coach
                  </CardTitle>
                  <CardDescription>Provider-independent AI coaching layer</CardDescription>
                </CardHeader>
                <CardContent className="pt-5 sm:pt-5 space-y-4 text-xs">
                  <div className="rounded-[var(--radius-control)] border border-[var(--brand-amber)]/40 bg-[var(--brand-amber-soft)] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <AlertTriangle className="h-4 w-4 text-[var(--brand-amber)] shrink-0" />
                      External AI Provider Unavailable
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      {aiStatus?.message ||
                        'Live AI Career Coach conversations will be enabled in the final integration stage once GEMINI_API_KEY is configured on the Express server.'}
                    </p>
                  </div>
                  <p className="text-muted-foreground">
                    Planned context inputs: Career Profile ({completeness?.score ?? 0}%), Resume
                    Library ({resumes.length}), Saved Jobs ({jobs.length}), Applications (
                    {analyticsDataset?.applications.length ?? 0}), and Interviews (
                    {analyticsDataset?.interviews.length ?? 0}).
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 5. APPLICATION COPILOT */}
          {activeTab === 'copilot' && (
            <Card>
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle>Application &amp; Interview Copilot</CardTitle>
                <CardDescription>
                  Build evidence-grounded preparation briefs from your Career Profile and selected
                  job (requires external AI connection for live text generation)
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 sm:pt-5 space-y-5">
                {jobs.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="No discovered jobs selected"
                    description="Import a job in Job Discovery first to prepare grounded resume tailoring, cover letters, and interview briefs."
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Target opportunity</Label>
                        <Select
                          value={effectiveCopilotJob?.id ?? ''}
                          onValueChange={setCopilotJobId}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {jobs.map((j) => (
                              <SelectItem key={j.id} value={j.id}>
                                {j.jobTitle} · {j.companyName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label>Preparation workflow</Label>
                        <Select
                          value={copilotTask}
                          onValueChange={(v) => setCopilotTask(v as CopilotTaskType)}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="resume_tailoring">Resume Tailoring</SelectItem>
                            <SelectItem value="cover_letter">Cover Letter Drafting</SelectItem>
                            <SelectItem value="talking_points">Application Talking Points</SelectItem>
                            <SelectItem value="project_relevance">Project Relevance</SelectItem>
                            <SelectItem value="interview_prep">Interview Preparation</SelectItem>
                            <SelectItem value="technical_prep">Technical Interview Prep</SelectItem>
                            <SelectItem value="behavioral_prep">Behavioral Interview Prep</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="copilot-notes">Company &amp; role research notes</Label>
                      <Textarea
                        id="copilot-notes"
                        value={copilotNotes}
                        onChange={(e) => setCopilotNotes(e.target.value)}
                        placeholder="Paste product notes, engineering blog takeaways, or team focus areas..."
                      />
                    </div>

                    {copilotDraft && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                        <div className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-4 space-y-2">
                          <p className="font-semibold text-foreground">
                            Grounded Profile Evidence (No Fabricated Claims)
                          </p>
                          <p className="text-muted-foreground">
                            <strong className="text-foreground">Matched Skills:</strong>{' '}
                            {copilotDraft.groundedFacts.matchedSkills.join(', ') || 'None'}
                          </p>
                          <p className="text-muted-foreground">
                            <strong className="text-foreground">Relevant Projects:</strong>{' '}
                            {copilotDraft.groundedFacts.relevantProjects
                              .map((p) => p.name)
                              .join(', ') || 'None recorded'}
                          </p>
                          <p className="text-muted-foreground">
                            <strong className="text-foreground">Missing Required Skills:</strong>{' '}
                            {copilotDraft.groundedFacts.missingRequiredSkills.join(', ') || 'None'}
                          </p>
                        </div>

                        <div className="rounded-[var(--radius-control)] border border-border bg-secondary/30 p-4 space-y-2">
                          <p className="font-semibold text-foreground">
                            Structured Prompt Context Preview
                          </p>
                          <pre className="whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">
                            {copilotDraft.promptTemplatePreview}
                          </pre>
                          <p className="text-[11px] text-[var(--brand-amber)] pt-1">
                            Live AI drafting is disabled until external provider credentials are
                            connected in the final stage.
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* 6. CAREER GROWTH PLANNER */}
          {activeTab === 'planner' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5">
                <CardHeader className="border-b border-border/70 pb-4 flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Create Growth Goal</CardTitle>
                    <CardDescription>Link skills, milestones, and weekly targets</CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSuggestGoalFromGaps}
                  >
                    Suggest from Gaps
                  </Button>
                </CardHeader>
                <CardContent className="pt-4 sm:pt-4">
                  <form onSubmit={handleCreateGoal} className="space-y-3.5" noValidate>
                    <div className="space-y-1">
                      <Label htmlFor="gp-role">Target role *</Label>
                      <Input
                        id="gp-role"
                        value={goalRole}
                        onChange={(e) => setGoalRole(e.target.value)}
                        placeholder="e.g. Backend Engineer"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gp-obj">Career objective *</Label>
                      <Textarea
                        id="gp-obj"
                        value={goalObjective}
                        onChange={(e) => setGoalObjective(e.target.value)}
                        placeholder="Measurable learning and readiness objective..."
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gp-skills">Target skills (comma-separated)</Label>
                      <Input
                        id="gp-skills"
                        value={goalSkillsInput}
                        onChange={(e) => setGoalSkillsInput(e.target.value)}
                        placeholder="PostgreSQL, Docker, System Design"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="gp-apps">Apps / week target</Label>
                        <Input
                          id="gp-apps"
                          type="number"
                          min={0}
                          value={goalAppTarget}
                          onChange={(e) => setGoalAppTarget(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="gp-date">Target date</Label>
                        <Input
                          id="gp-date"
                          type="date"
                          value={goalTargetDate}
                          onChange={(e) => setGoalTargetDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gp-weekly">Weekly learning goal</Label>
                      <Input
                        id="gp-weekly"
                        value={goalWeeklyLearning}
                        onChange={(e) => setGoalWeeklyLearning(e.target.value)}
                        placeholder="e.g. 6 hrs/week building API project"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gp-milestones">Milestones (one per line)</Label>
                      <Textarea
                        id="gp-milestones"
                        value={goalMilestonesInput}
                        onChange={(e) => setGoalMilestonesInput(e.target.value)}
                        placeholder={'Complete SQL indexing lab\nShip portfolio project'}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={createGoalMutation.isPending}
                    >
                      {createGoalMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      Save Growth Goal
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className="lg:col-span-7 space-y-4">
                {goals.length === 0 ? (
                  <EmptyState
                    icon={Briefcase}
                    title="No career growth goals yet"
                    description="Create a structured learning goal or click Suggest from Gaps to turn missing required skills into milestones."
                  />
                ) : (
                  goals.map((goal) => {
                    const pct = calculateGoalProgress(goal.milestones)
                    return (
                      <Card key={goal.id}>
                        <CardHeader className="border-b border-border/70 pb-3.5 flex flex-row items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <CardTitle className="text-base">{goal.targetRole}</CardTitle>
                              <span className="rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[10px] text-foreground">
                                {goal.status}
                              </span>
                              {goal.targetDate && (
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  Target: {goal.targetDate}
                                </span>
                              )}
                            </div>
                            <CardDescription>{goal.objective}</CardDescription>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-xs font-semibold text-[var(--brand-primary)]">
                              {pct}%
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Edit goal ${goal.targetRole}`}
                              onClick={() => setEditingGoal(goal)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Delete goal ${goal.targetRole}`}
                              className="text-destructive"
                              onClick={() => setDeletingGoal(goal)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4 sm:pt-4 space-y-3 text-xs">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full bg-[var(--brand-primary)] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {goal.targetSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {goal.targetSkills.map((s) => (
                                <span
                                  key={s}
                                  className="rounded border border-border bg-secondary/50 px-2 py-0.5 font-mono text-[10px]"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}

                          {goal.milestones.length > 0 && (
                            <ul className="space-y-1.5 pt-1">
                              {goal.milestones.map((m) => (
                                <li key={m.id}>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={m.completed}
                                      onChange={() => void handleToggleMilestone(goal, m.id)}
                                      className="h-4 w-4 accent-[var(--brand-primary)]"
                                    />
                                    <span
                                      className={cn(
                                        m.completed && 'line-through text-muted-foreground'
                                      )}
                                    >
                                      {m.title}
                                    </span>
                                  </label>
                                </li>
                              ))}
                            </ul>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </>
      )}

      <GrowthGoalEditDialog
        open={Boolean(editingGoal)}
        onOpenChange={(open) => {
          if (!open) setEditingGoal(null)
        }}
        goal={editingGoal}
        onSuccess={(updated) =>
          setFeedback({
            type: 'success',
            text: `Updated growth goal "${updated.targetRole}" (${updated.status}).`,
          })
        }
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(open) => {
          if (!open) setDeletingGoal(null)
        }}
        title="Delete Growth Goal"
        description={
          deletingGoal ? `Delete goal for "${deletingGoal.targetRole}"?` : ''
        }
        isPending={deleteGoalMutation.isPending}
        onConfirm={async () => {
          if (!deletingGoal) return
          await deleteGoalMutation.mutateAsync(deletingGoal.id)
          setFeedback({
            type: 'success',
            text: `Deleted growth goal "${deletingGoal.targetRole}".`,
          })
          setDeletingGoal(null)
        }}
      />
    </div>
  )
}
