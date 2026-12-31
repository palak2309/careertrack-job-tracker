import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import { validateGrowthGoalInput } from '@/utils/careerIntelligenceEngine'
import type {
  AiIntelligenceStatus,
  CareerGrowthGoal,
  CareerGrowthMilestone,
  CareerGrowthStatus,
} from '@/types/careerIntelligence'

interface DbGrowthGoalRow {
  id: string
  user_id: string
  target_role: string
  objective: string
  target_skills: string[] | null
  weekly_learning_goal: string | null
  application_target_per_week: number
  target_date: string | null
  status: CareerGrowthStatus
  milestones: unknown
  progress_notes: string | null
  created_at: string
  updated_at: string
}

export interface GrowthGoalInput {
  targetRole: string
  objective: string
  targetSkills: string[]
  weeklyLearningGoal?: string
  applicationTargetPerWeek: number
  targetDate?: string
  status: CareerGrowthStatus
  milestones: CareerGrowthMilestone[]
  progressNotes?: string
}

export interface GrowthGoalsListResult {
  goals: CareerGrowthGoal[]
  migrationPending: boolean
}

const GOAL_SELECT =
  'id, user_id, target_role, objective, target_skills, weekly_learning_goal, application_target_per_week, target_date, status, milestones, progress_notes, created_at, updated_at'

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined
  return (configured?.trim() || 'http://localhost:5000').replace(/\/$/, '')
}

function isMissingGoalsTable(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  const msg = (err.message ?? '').toLowerCase()
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    (msg.includes('career_growth_goals') && msg.includes('schema cache'))
  )
}

function parseMilestones(raw: unknown): CareerGrowthMilestone[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      title: String(item.title ?? ''),
      completed: Boolean(item.completed),
      completedAt: typeof item.completedAt === 'string' ? item.completedAt : undefined,
    }))
    .filter((m) => m.id && m.title)
}

function fromDbGoalRow(row: DbGrowthGoalRow): CareerGrowthGoal {
  return {
    id: row.id,
    userId: row.user_id,
    targetRole: row.target_role,
    objective: row.objective,
    targetSkills: Array.isArray(row.target_skills) ? row.target_skills : [],
    weeklyLearningGoal: row.weekly_learning_goal ?? undefined,
    applicationTargetPerWeek: Number(row.application_target_per_week ?? 0),
    targetDate: row.target_date ?? undefined,
    status: row.status,
    milestones: parseMilestones(row.milestones),
    progressNotes: row.progress_notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const careerIntelligenceService = {
  async getAiStatus(): Promise<AiIntelligenceStatus> {
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session?.access_token) {
      throw new Error('Active session required.')
    }
    const res = await fetch(`${getApiBaseUrl()}/api/career-intelligence/status`, {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    })
    if (!res.ok) {
      throw new Error(`Unable to check AI intelligence status (HTTP ${res.status}).`)
    }
    const json = (await res.json()) as AiIntelligenceStatus
    return {
      configured: Boolean(json.configured),
      providerName: json.providerName,
      modelName: json.modelName,
      supportedCapabilities: Array.isArray(json.supportedCapabilities)
        ? json.supportedCapabilities
        : [],
      message: json.message,
    }
  },

  async listGoals(userId: string): Promise<GrowthGoalsListResult> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { data, error } = await supabase
      .from('career_growth_goals')
      .select(GOAL_SELECT)
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false })

    if (error) {
      if (isMissingGoalsTable(error)) {
        return { goals: [], migrationPending: true }
      }
      throw new Error(`Failed to load growth goals: ${error.message}`)
    }

    return {
      goals: ((data ?? []) as DbGrowthGoalRow[]).map(fromDbGoalRow),
      migrationPending: false,
    }
  },

  async createGoal(userId: string, input: GrowthGoalInput): Promise<CareerGrowthGoal> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const validationError = validateGrowthGoalInput(input)
    if (validationError) {
      throw new Error(validationError)
    }
    const { data, error } = await supabase
      .from('career_growth_goals')
      .insert({
        user_id: verifiedUserId,
        target_role: input.targetRole.trim(),
        objective: input.objective.trim(),
        target_skills: input.targetSkills,
        weekly_learning_goal: input.weeklyLearningGoal?.trim() || null,
        application_target_per_week: Math.max(0, Math.floor(input.applicationTargetPerWeek)),
        target_date: input.targetDate?.trim() || null,
        status: input.status,
        milestones: input.milestones,
        progress_notes: input.progressNotes?.trim() || null,
      })
      .select(GOAL_SELECT)
      .single()

    if (error || !data) {
      if (isMissingGoalsTable(error)) {
        throw new Error(
          'Pending migration: apply supabase/migrations/20261228170117_career_growth_goals.sql to persist Growth Planner goals.'
        )
      }
      throw new Error(error?.message || 'Unable to create growth goal.')
    }

    return fromDbGoalRow(data as DbGrowthGoalRow)
  },

  async updateGoal(
    userId: string,
    goalId: string,
    input: GrowthGoalInput
  ): Promise<CareerGrowthGoal> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const validationError = validateGrowthGoalInput(input)
    if (validationError) {
      throw new Error(validationError)
    }
    const { data, error } = await supabase
      .from('career_growth_goals')
      .update({
        target_role: input.targetRole.trim(),
        objective: input.objective.trim(),
        target_skills: input.targetSkills,
        weekly_learning_goal: input.weeklyLearningGoal?.trim() || null,
        application_target_per_week: Math.max(0, Math.floor(input.applicationTargetPerWeek)),
        target_date: input.targetDate?.trim() || null,
        status: input.status,
        milestones: input.milestones,
        progress_notes: input.progressNotes?.trim() || null,
      })
      .eq('id', goalId)
      .eq('user_id', verifiedUserId)
      .select(GOAL_SELECT)
      .maybeSingle()

    if (error) {
      throw new Error(error.message || 'Unable to update growth goal.')
    }
    if (!data) {
      throw new Error('Growth goal not found or does not belong to your account.')
    }

    return fromDbGoalRow(data as DbGrowthGoalRow)
  },

  async deleteGoal(userId: string, goalId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId)
    const { error } = await supabase
      .from('career_growth_goals')
      .delete()
      .eq('id', goalId)
      .eq('user_id', verifiedUserId)

    if (error) {
      throw new Error(`Failed to delete growth goal: ${error.message}`)
    }
  },
}
