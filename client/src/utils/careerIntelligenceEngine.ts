import type { InterviewRound, JobApplication, Reminder } from '@/types'
import {
  DEFAULT_MATCH_WEIGHTS,
  type CareerGrowthMilestone,
  type CareerGrowthStatus,
  type CompatibilityState,
  type CopilotEvidenceDraft,
  type CopilotTaskType,
  type DeterministicCoachInsight,
  type JobMatchAssessment,
  type JobMatchSubScores,
  type MatchRubricWeights,
  type SkillGapItem,
  type SkillGapSummary,
} from '@/types/careerIntelligence'
import type { CareerProfileRecord } from '@/types/careerProfile'
import type { DiscoveredJob } from '@/types/jobs'
import { calculateProfileCompleteness } from '@/utils/careerProfileAdapters'

const SKILL_ALIASES: Record<string, string> = {
  js: 'javascript',
  'javascript (es6+)': 'javascript',
  ts: 'typescript',
  reactjs: 'react',
  'react.js': 'react',
  nextjs: 'next.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  postgres: 'postgresql',
  psql: 'postgresql',
  py: 'python',
  cpp: 'c++',
  k8s: 'kubernetes',
  'amazon web services': 'aws',
  'google cloud platform': 'gcp',
  tailwind: 'tailwind css',
  tailwindcss: 'tailwind css',
}

export function normalizeSkillKey(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ')
  return SKILL_ALIASES[cleaned] ?? cleaned
}

function collectCandidateSkillEvidence(profile: CareerProfileRecord) {
  const confirmed = new Map<string, { label: string; sources: Set<string> }>()
  const unconfirmed = new Map<string, { label: string; sources: Set<string> }>()

  const addSkill = (
    target: Map<string, { label: string; sources: Set<string> }>,
    rawName: string,
    source: string
  ) => {
    const key = normalizeSkillKey(rawName)
    if (!key) return
    const existing = target.get(key)
    if (existing) {
      existing.sources.add(source)
    } else {
      target.set(key, { label: rawName.trim(), sources: new Set([source]) })
    }
  }

  for (const s of profile.skills) {
    if (s.category === 'Interest') continue
    addSkill(confirmed, s.name, `Profile (${s.category})`)
  }

  for (const proj of profile.projects) {
    for (const tech of proj.technologies) {
      const key = normalizeSkillKey(tech)
      if (!key) continue
      if (confirmed.has(key)) {
        confirmed.get(key)!.sources.add(`Project: ${proj.name}`)
      } else {
        addSkill(unconfirmed, tech, `Project: ${proj.name}`)
      }
    }
  }

  return { confirmed, unconfirmed }
}

function parseExperienceYearsRequirement(raw?: string | null): number | null {
  if (!raw) return null
  const m = raw.match(/(\d+(?:\.\d+)?)\s*(?:\+|to|-|yrs|years)?/i)
  if (!m) {
    const lower = raw.toLowerCase()
    if (lower.includes('intern') || lower.includes('entry') || lower.includes('fresher')) return 0
    return null
  }
  const val = Number(m[1])
  return Number.isFinite(val) ? val : null
}

function scoreCompatibility(state: CompatibilityState): number | null {
  if (state === 'compatible') return 1
  if (state === 'partial') return 0.5
  if (state === 'incompatible') return 0
  return null
}

export function evaluateJobMatch(
  job: DiscoveredJob,
  profile: CareerProfileRecord,
  weights: MatchRubricWeights = DEFAULT_MATCH_WEIGHTS
): JobMatchAssessment {
  const incompleteJobFields: string[] = []
  if (job.requiredSkills.length === 0) incompleteJobFields.push('Required skills')
  if (!job.description?.trim()) incompleteJobFields.push('Role description')
  if (!job.experienceLevel?.trim()) incompleteJobFields.push('Experience level')
  if (!job.location?.trim()) incompleteJobFields.push('Location')
  if (!job.salaryDisplay?.trim() && job.salaryMin == null) incompleteJobFields.push('Compensation')

  const { confirmed, unconfirmed } = collectCandidateSkillEvidence(profile)
  const candidateAllSkillKeys = new Set([...confirmed.keys(), ...unconfirmed.keys()])

  const hasProfileSignal =
    candidateAllSkillKeys.size > 0 ||
    profile.targetRoles.length > 0 ||
    profile.projects.length > 0 ||
    profile.workExperience.length > 0

  const hasJobSignal =
    job.requiredSkills.length > 0 ||
    job.preferredSkills.length > 0 ||
    (job.description?.trim().length ?? 0) >= 30

  if (!hasProfileSignal || !hasJobSignal) {
    return {
      job,
      status: 'insufficient_data',
      overallScore: null,
      subScores: {
        skillsPct: null,
        rolePct: null,
        experience: 'not_specified',
        location: 'not_specified',
        workMode: 'not_specified',
        employmentType: 'not_specified',
        compensation: 'not_specified',
      },
      matchedSkills: [],
      missingRequiredSkills: job.requiredSkills,
      missingPreferredSkills: job.preferredSkills,
      additionalPreferredMatches: [],
      hardIncompatibilities: [],
      softPreferenceGaps: [],
      incompleteJobFields,
      reasons: [
        !hasProfileSignal
          ? 'Add skills, target roles, projects, or experience to your Career Profile to compute explainable matches.'
          : 'This job listing lacks required skills and a detailed description.',
      ],
      disclaimer:
        'CareerTrack match scores are deterministic profile-to-listing heuristics and do not predict hiring outcomes.',
    }
  }

  // Deduplicate job required & preferred skills
  const reqMap = new Map<string, string>()
  for (const s of job.requiredSkills) {
    const k = normalizeSkillKey(s)
    if (k && !reqMap.has(k)) reqMap.set(k, s.trim())
  }
  const prefMap = new Map<string, string>()
  for (const s of job.preferredSkills) {
    const k = normalizeSkillKey(s)
    if (k && !reqMap.has(k) && !prefMap.has(k)) prefMap.set(k, s.trim())
  }

  const matchedSkills: string[] = []
  const missingRequiredSkills: string[] = []
  for (const [key, label] of reqMap.entries()) {
    if (candidateAllSkillKeys.has(key)) {
      matchedSkills.push(label)
    } else {
      missingRequiredSkills.push(label)
    }
  }

  const additionalPreferredMatches: string[] = []
  const missingPreferredSkills: string[] = []
  for (const [key, label] of prefMap.entries()) {
    if (candidateAllSkillKeys.has(key)) {
      additionalPreferredMatches.push(label)
    } else {
      missingPreferredSkills.push(label)
    }
  }

  const skillsPct =
    reqMap.size > 0
      ? Math.round((matchedSkills.length / reqMap.size) * 100)
      : prefMap.size > 0
        ? Math.round((additionalPreferredMatches.length / prefMap.size) * 100)
        : null

  // Role relevance
  const titleLower = job.jobTitle.toLowerCase()
  let rolePct: number | null = null
  if (profile.targetRoles.length > 0) {
    const exactOrPartial = profile.targetRoles.some((r) => {
      const rt = r.trim().toLowerCase()
      return rt && (titleLower.includes(rt) || rt.includes(titleLower))
    })
    if (exactOrPartial) {
      rolePct = 100
    } else {
      const roleWords = new Set(
        profile.targetRoles
          .flatMap((r) => r.toLowerCase().split(/\s+/))
          .filter((w) => w.length > 2)
      )
      const titleWords = titleLower.split(/\s+/).filter((w) => w.length > 2)
      const overlap = titleWords.filter((w) => roleWords.has(w)).length
      rolePct = titleWords.length > 0 ? Math.min(80, Math.round((overlap / titleWords.length) * 100)) : 0
    }
  }

  // Experience compatibility (does not penalize missing job requirement or missing profile experience when entry-level)
  const reqYears = parseExperienceYearsRequirement(job.experienceLevel)
  let experience: CompatibilityState = 'not_specified'
  if (reqYears !== null) {
    if (profile.yearsOfExperience >= reqYears) experience = 'compatible'
    else if (profile.yearsOfExperience >= reqYears - 1) experience = 'partial'
    else experience = 'incompatible'
  }

  // Work mode compatibility
  const hardIncompatibilities: string[] = []
  const softPreferenceGaps: string[] = []
  let workMode: CompatibilityState = 'not_specified'
  if (profile.preferredWorkModes.length > 0) {
    const normalizedJobMode = job.workMode === 'Onsite' ? 'On-site' : job.workMode
    if (profile.preferredWorkModes.includes(normalizedJobMode)) {
      workMode = 'compatible'
    } else if (normalizedJobMode === 'Hybrid') {
      workMode = 'partial'
      softPreferenceGaps.push(`Work mode is Hybrid (prefers ${profile.preferredWorkModes.join(', ')}).`)
    } else {
      workMode = 'incompatible'
      hardIncompatibilities.push(
        `Work mode mismatch: listing is ${normalizedJobMode}, profile prefers ${profile.preferredWorkModes.join(', ')}.`
      )
    }
  }

  // Location compatibility
  let location: CompatibilityState = 'not_specified'
  if (job.workMode === 'Remote') {
    location = 'compatible'
  } else if (profile.targetLocations.length > 0 && job.location?.trim()) {
    const jobLoc = job.location.toLowerCase()
    const locMatch = profile.targetLocations.some(
      (l) => jobLoc.includes(l.toLowerCase()) || l.toLowerCase().includes(jobLoc)
    )
    location = locMatch ? 'compatible' : 'incompatible'
    if (!locMatch) {
      hardIncompatibilities.push(
        `Location mismatch: ${job.location} is outside preferred locations (${profile.targetLocations.join(', ')}).`
      )
    }
  }

  // Employment type compatibility (infer Internship vs Full-time preference from targetRoles if present)
  let employmentType: CompatibilityState = 'compatible'
  const wantsInternOnly =
    profile.targetRoles.length > 0 &&
    profile.targetRoles.every((r) => r.toLowerCase().includes('intern'))
  if (wantsInternOnly && job.employmentType !== 'Internship') {
    employmentType = 'incompatible'
    softPreferenceGaps.push(`Target roles focus on internships, whereas listing is ${job.employmentType}.`)
  }

  const compensation: JobMatchSubScores['compensation'] =
    job.salaryMin != null || job.salaryMax != null ? 'comparable' : 'not_specified'

  // Weighted average over ONLY dimensions with available data (never penalize missing info!)
  const weightedParts: Array<{ weight: number; fraction: number }> = []
  if (skillsPct !== null) weightedParts.push({ weight: weights.skills, fraction: skillsPct / 100 })
  if (rolePct !== null) weightedParts.push({ weight: weights.role, fraction: rolePct / 100 })
  const expFrac = scoreCompatibility(experience)
  if (expFrac !== null) weightedParts.push({ weight: weights.experience, fraction: expFrac })
  const locFrac = scoreCompatibility(location)
  if (locFrac !== null) weightedParts.push({ weight: weights.location, fraction: locFrac })
  const wmFrac = scoreCompatibility(workMode)
  if (wmFrac !== null) weightedParts.push({ weight: weights.workMode, fraction: wmFrac })
  const empFrac = scoreCompatibility(employmentType)
  if (empFrac !== null) weightedParts.push({ weight: weights.employmentType, fraction: empFrac })

  const totalWeight = weightedParts.reduce((s, p) => s + p.weight, 0)
  const overallScore =
    totalWeight > 0
      ? Math.round(
          (weightedParts.reduce((s, p) => s + p.weight * p.fraction, 0) / totalWeight) * 100
        )
      : null

  const reasons: string[] = []
  if (skillsPct !== null) {
    reasons.push(
      `Skills: matched ${matchedSkills.length}/${reqMap.size || prefMap.size} listed skills (${skillsPct}%).`
    )
  }
  if (rolePct !== null) {
    reasons.push(`Role alignment: ${rolePct}% match against target roles.`)
  }
  if (experience !== 'not_specified') {
    reasons.push(`Experience (${job.experienceLevel}): ${experience}.`)
  }
  if (hardIncompatibilities.length > 0) {
    reasons.push(...hardIncompatibilities)
  }

  return {
    job,
    status: overallScore === null ? 'insufficient_data' : 'scored',
    overallScore,
    subScores: {
      skillsPct,
      rolePct,
      experience,
      location,
      workMode,
      employmentType,
      compensation,
    },
    matchedSkills,
    missingRequiredSkills,
    missingPreferredSkills,
    additionalPreferredMatches,
    hardIncompatibilities,
    softPreferenceGaps,
    incompleteJobFields,
    reasons,
    disclaimer:
      'CareerTrack match scores are deterministic profile-to-listing heuristics and do not predict hiring outcomes.',
  }
}

export function computeSkillGapAnalysis(
  profile: CareerProfileRecord,
  jobs: DiscoveredJob[]
): SkillGapSummary {
  const { confirmed, unconfirmed } = collectCandidateSkillEvidence(profile)

  const jobSkillDemand = new Map<
    string,
    {
      label: string
      requiredByJobs: Array<{ id: string; title: string; company: string }>
      preferredByJobs: Array<{ id: string; title: string; company: string }>
    }
  >()

  const ensureDemand = (raw: string) => {
    const key = normalizeSkillKey(raw)
    if (!key) return null
    if (!jobSkillDemand.has(key)) {
      jobSkillDemand.set(key, {
        label: raw.trim(),
        requiredByJobs: [],
        preferredByJobs: [],
      })
    }
    return { key, entry: jobSkillDemand.get(key)! }
  }

  for (const job of jobs) {
    const seenReq = new Set<string>()
    for (const s of job.requiredSkills) {
      const res = ensureDemand(s)
      if (!res || seenReq.has(res.key)) continue
      seenReq.add(res.key)
      res.entry.requiredByJobs.push({ id: job.id, title: job.jobTitle, company: job.companyName })
    }
    const seenPref = new Set<string>()
    for (const s of job.preferredSkills) {
      const res = ensureDemand(s)
      if (!res || seenReq.has(res.key) || seenPref.has(res.key)) continue
      seenPref.add(res.key)
      res.entry.preferredByJobs.push({ id: job.id, title: job.jobTitle, company: job.companyName })
    }
  }

  const items: SkillGapItem[] = []
  const handledKeys = new Set<string>()

  for (const [key, demand] of jobSkillDemand.entries()) {
    handledKeys.add(key)
    const conf = confirmed.get(key)
    const unconf = unconfirmed.get(key)
    const isRequired = demand.requiredByJobs.length > 0

    if (conf) {
      items.push({
        skill: conf.label,
        normalizedKey: key,
        classification: 'strong_match',
        candidateEvidenceSources: Array.from(conf.sources),
        requiredByJobs: demand.requiredByJobs,
        preferredByJobs: demand.preferredByJobs,
        learningPriority: 'Low',
        rationale: `Confirmed in your Career Profile and requested by ${demand.requiredByJobs.length + demand.preferredByJobs.length} opportunity/opportunities.`,
      })
    } else if (unconf) {
      items.push({
        skill: unconf.label,
        normalizedKey: key,
        classification: 'needs_verification',
        candidateEvidenceSources: Array.from(unconf.sources),
        requiredByJobs: demand.requiredByJobs,
        preferredByJobs: demand.preferredByJobs,
        learningPriority: isRequired ? 'High' : 'Medium',
        rationale: `Found in project technologies (${Array.from(unconf.sources).join(', ')}), but not yet confirmed in your Career Profile Skills list.`,
      })
    } else if (isRequired) {
      items.push({
        skill: demand.label,
        normalizedKey: key,
        classification: 'missing_required',
        candidateEvidenceSources: [],
        requiredByJobs: demand.requiredByJobs,
        preferredByJobs: demand.preferredByJobs,
        learningPriority: demand.requiredByJobs.length >= 2 ? 'High' : 'Medium',
        rationale: `Listed as a required skill in ${demand.requiredByJobs.length} opportunity/opportunities and absent from your profile.`,
      })
    } else {
      items.push({
        skill: demand.label,
        normalizedKey: key,
        classification: 'missing_preferred',
        candidateEvidenceSources: [],
        requiredByJobs: [],
        preferredByJobs: demand.preferredByJobs,
        learningPriority: 'Low',
        rationale: `Listed as a preferred (nice-to-have) skill across ${demand.preferredByJobs.length} opportunity/opportunities.`,
      })
    }
  }

  for (const [key, conf] of confirmed.entries()) {
    if (handledKeys.has(key)) continue
    items.push({
      skill: conf.label,
      normalizedKey: key,
      classification: 'additional_relevant',
      candidateEvidenceSources: Array.from(conf.sources),
      requiredByJobs: [],
      preferredByJobs: [],
      learningPriority: 'Low',
      rationale: 'Confirmed in your Career Profile; not listed in the currently filtered jobs.',
    })
  }

  const counts = {
    strongMatch: items.filter((i) => i.classification === 'strong_match').length,
    additionalRelevant: items.filter((i) => i.classification === 'additional_relevant').length,
    missingRequired: items.filter((i) => i.classification === 'missing_required').length,
    missingPreferred: items.filter((i) => i.classification === 'missing_preferred').length,
    needsVerification: items.filter((i) => i.classification === 'needs_verification').length,
  }

  const requiredUniqueCount = counts.strongMatch + counts.missingRequired + counts.needsVerification
  const coveragePct =
    jobSkillDemand.size > 0 && requiredUniqueCount > 0
      ? Math.round((counts.strongMatch / requiredUniqueCount) * 100)
      : null

  return { items, counts, coveragePct }
}

export function generateDeterministicCoachInsights(params: {
  profile: CareerProfileRecord
  applications: JobApplication[]
  interviews: InterviewRound[]
  reminders: Reminder[]
  jobs: DiscoveredJob[]
  skillGap: SkillGapSummary
}): DeterministicCoachInsight[] {
  const { profile, applications, interviews, reminders, jobs, skillGap } = params
  const insights: DeterministicCoachInsight[] = []
  const completeness = calculateProfileCompleteness(profile)

  if (completeness.score < 70) {
    const missing = completeness.sections
      .filter((s) => !s.completed)
      .slice(0, 2)
      .map((s) => s.label)
      .join(', ')
    insights.push({
      id: 'profile-readiness',
      category: 'readiness',
      severity: 'action',
      title: `Career Profile is ${completeness.score}% complete`,
      detail: `Strengthening ${missing || 'remaining sections'} improves deterministic job matching accuracy and prepares context for AI coaching.`,
      evidence: `${completeness.completedCount}/${completeness.totalSections} sections populated`,
    })
  } else {
    insights.push({
      id: 'profile-ready',
      category: 'readiness',
      severity: 'positive',
      title: `Strong Career Profile foundation (${completeness.score}%)`,
      detail: 'Your profile has rich structured evidence across skills, projects, and preferences.',
      evidence: `${profile.skills.length} skills · ${profile.projects.length} projects`,
    })
  }

  if (skillGap.counts.missingRequired > 0) {
    const topMissing = skillGap.items
      .filter((i) => i.classification === 'missing_required')
      .slice(0, 3)
      .map((i) => i.skill)
      .join(', ')
    insights.push({
      id: 'skill-gap-top',
      category: 'skills',
      severity: 'action',
      title: `${skillGap.counts.missingRequired} required skill gap(s) identified`,
      detail: `Focus learning or project validation on: ${topMissing}.`,
      evidence: `Derived from ${jobs.length} discovered job(s)`,
    })
  }

  if (jobs.length === 0) {
    insights.push({
      id: 'no-discovered-jobs',
      category: 'opportunities',
      severity: 'info',
      title: 'No discovered jobs loaded for matching yet',
      detail: 'Import opportunities in Job Discovery (/jobs) to unlock ranked job match scores and multi-job skill gap tracking.',
      evidence: '0 rows in Job Discovery',
    })
  }

  const submittedCount = applications.filter((a) => a.status !== 'Saved').length
  if (submittedCount === 0) {
    insights.push({
      id: 'pipeline-start',
      category: 'pipeline',
      severity: 'info',
      title: 'Application pipeline has no submitted roles yet',
      detail: 'Convert saved opportunities or log submitted applications to start tracking conversion velocity.',
      evidence: `${applications.length} total tracked`,
    })
  } else {
    const pendingRemCount = reminders.filter((r) => r.status === 'Pending').length
    insights.push({
      id: 'pipeline-active',
      category: 'pipeline',
      severity: pendingRemCount > 0 ? 'action' : 'positive',
      title: `${submittedCount} submitted application(s) in pipeline`,
      detail:
        pendingRemCount > 0
          ? `You have ${pendingRemCount} pending follow-up reminder(s) and ${interviews.length} logged interview round(s).`
          : `Keep momentum steady with ${interviews.length} logged interview round(s).`,
      evidence: `${submittedCount} submitted · ${interviews.length} interviews`,
    })
  }

  return insights
}

export function buildCopilotEvidenceDraft(params: {
  job: DiscoveredJob
  profile: CareerProfileRecord
  taskType: CopilotTaskType
  userResearchNotes: string
}): CopilotEvidenceDraft {
  const { job, profile, taskType, userResearchNotes } = params
  const match = evaluateJobMatch(job, profile)
  const reqKeys = new Set(job.requiredSkills.map(normalizeSkillKey))

  const relevantProjects = profile.projects
    .filter(
      (p) =>
        p.technologies.some((t) => reqKeys.has(normalizeSkillKey(t))) ||
        profile.projects.length <= 3
    )
    .slice(0, 3)
    .map((p) => ({
      name: p.name,
      description: p.description,
      technologies: p.technologies,
    }))

  const relevantExperience = profile.workExperience.slice(0, 3).map((e) => ({
    company: e.company,
    jobTitle: e.jobTitle,
    evidence: [e.responsibilities, e.achievements].filter(Boolean).join(' · ') || e.employmentType,
  }))

  const promptTemplatePreview = [
    `[TASK: ${taskType}]`,
    `Target Role: ${job.jobTitle} at ${job.companyName} (${job.workMode}, ${job.employmentType})`,
    `Verified Candidate Skills Matched: ${match.matchedSkills.join(', ') || 'None matched'}`,
    `Missing Required Skills (DO NOT FABRICATE): ${match.missingRequiredSkills.join(', ') || 'None'}`,
    `Grounded Projects: ${relevantProjects.map((p) => p.name).join(', ') || 'None recorded'}`,
    `Candidate Research Notes: ${userResearchNotes.trim() || 'None provided'}`,
  ].join('\n')

  return {
    jobId: job.id,
    jobTitle: job.jobTitle,
    companyName: job.companyName,
    taskType,
    groundedFacts: {
      matchedSkills: match.matchedSkills,
      relevantProjects,
      relevantExperience,
      missingRequiredSkills: match.missingRequiredSkills,
    },
    promptTemplatePreview,
    userResearchNotes,
  }
}

export function calculateGoalProgress(milestones: CareerGrowthMilestone[]): number {
  if (milestones.length === 0) return 0
  const done = milestones.filter((m) => m.completed).length
  return Math.round((done / milestones.length) * 100)
}

const VALID_GROWTH_STATUSES: ReadonlySet<CareerGrowthStatus> = new Set([
  'Not Started',
  'In Progress',
  'Completed',
  'Paused',
])

export function validateGrowthGoalInput(input: {
  targetRole: string
  objective: string
  applicationTargetPerWeek: number
  targetDate?: string
  status: CareerGrowthStatus
}): string | null {
  const role = input.targetRole.trim()
  const obj = input.objective.trim()
  if (!role) return 'Target role is required.'
  if (role.length > 160) return 'Target role must be 160 characters or fewer.'
  if (!obj) return 'Career objective is required.'
  if (obj.length > 1000) return 'Career objective must be 1,000 characters or fewer.'
  if (!Number.isFinite(input.applicationTargetPerWeek) || input.applicationTargetPerWeek < 0) {
    return 'Weekly application target must be 0 or greater.'
  }
  if (input.applicationTargetPerWeek > 100) {
    return 'Weekly application target must be 100 or fewer.'
  }
  if (input.targetDate?.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(input.targetDate.trim())) {
    return 'Target date must be in YYYY-MM-DD format.'
  }
  if (!VALID_GROWTH_STATUSES.has(input.status)) {
    return 'Please select a valid goal status.'
  }
  return null
}
