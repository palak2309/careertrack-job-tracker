import type { DiscoveredJob } from '@/types/jobs'

export interface MatchRubricWeights {
  skills: number
  role: number
  experience: number
  location: number
  workMode: number
  employmentType: number
}

export const DEFAULT_MATCH_WEIGHTS: MatchRubricWeights = {
  skills: 40,
  role: 20,
  experience: 15,
  location: 10,
  workMode: 10,
  employmentType: 5,
}

export type CompatibilityState = 'compatible' | 'partial' | 'incompatible' | 'not_specified'

export interface JobMatchSubScores {
  skillsPct: number | null
  rolePct: number | null
  experience: CompatibilityState
  location: CompatibilityState
  workMode: CompatibilityState
  employmentType: CompatibilityState
  compensation: 'comparable' | 'not_comparable' | 'not_specified'
}

export interface JobMatchAssessment {
  job: DiscoveredJob
  status: 'scored' | 'insufficient_data'
  overallScore: number | null
  subScores: JobMatchSubScores
  matchedSkills: string[]
  missingRequiredSkills: string[]
  missingPreferredSkills: string[]
  additionalPreferredMatches: string[]
  hardIncompatibilities: string[]
  softPreferenceGaps: string[]
  incompleteJobFields: string[]
  reasons: string[]
  disclaimer: string
}

export type SkillGapClassification =
  | 'strong_match'
  | 'additional_relevant'
  | 'missing_required'
  | 'missing_preferred'
  | 'needs_verification'

export interface SkillGapItem {
  skill: string
  normalizedKey: string
  classification: SkillGapClassification
  candidateEvidenceSources: string[]
  requiredByJobs: Array<{ id: string; title: string; company: string }>
  preferredByJobs: Array<{ id: string; title: string; company: string }>
  learningPriority: 'High' | 'Medium' | 'Low'
  rationale: string
}

export interface SkillGapSummary {
  items: SkillGapItem[]
  counts: {
    strongMatch: number
    additionalRelevant: number
    missingRequired: number
    missingPreferred: number
    needsVerification: number
  }
  coveragePct: number | null
}

export interface DeterministicCoachInsight {
  id: string
  category: 'readiness' | 'skills' | 'pipeline' | 'interviews' | 'opportunities'
  severity: 'info' | 'action' | 'positive'
  title: string
  detail: string
  evidence: string
}

export type CopilotTaskType =
  | 'resume_tailoring'
  | 'cover_letter'
  | 'talking_points'
  | 'project_relevance'
  | 'interview_prep'
  | 'technical_prep'
  | 'behavioral_prep'

export interface CopilotEvidenceDraft {
  jobId: string
  jobTitle: string
  companyName: string
  taskType: CopilotTaskType
  groundedFacts: {
    matchedSkills: string[]
    relevantProjects: Array<{ name: string; description: string; technologies: string[] }>
    relevantExperience: Array<{ company: string; jobTitle: string; evidence: string }>
    missingRequiredSkills: string[]
  }
  promptTemplatePreview: string
  userResearchNotes: string
}

export interface CareerGrowthMilestone {
  id: string
  title: string
  completed: boolean
  completedAt?: string
}

export type CareerGrowthStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Paused'

export interface CareerGrowthGoal {
  id: string
  userId: string
  targetRole: string
  objective: string
  targetSkills: string[]
  weeklyLearningGoal?: string
  applicationTargetPerWeek: number
  targetDate?: string
  status: CareerGrowthStatus
  milestones: CareerGrowthMilestone[]
  progressNotes?: string
  createdAt: string
  updatedAt: string
}

export interface AiIntelligenceStatus {
  configured: boolean
  providerName: string
  modelName: string
  supportedCapabilities: string[]
  message: string
}
