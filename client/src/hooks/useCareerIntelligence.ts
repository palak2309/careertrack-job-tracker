import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { useAuth } from '@/hooks/useAuth'
import {
  careerIntelligenceService,
  type GrowthGoalInput,
} from '@/services/careerIntelligenceService'

export const careerIntelligenceKeys = {
  all: ['career-intelligence'] as const,
  aiStatus: (userId: string) => ['career-intelligence', 'ai-status', userId] as const,
  goals: (userId: string) => ['career-intelligence', 'goals', userId] as const,
}

export function useCareerIntelligenceAiStatus() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: careerIntelligenceKeys.aiStatus(userId),
    queryFn: () => careerIntelligenceService.getAiStatus(),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export function useCareerGrowthGoals() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: careerIntelligenceKeys.goals(userId),
    queryFn: () => careerIntelligenceService.listGoals(userId),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateGrowthGoal() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: GrowthGoalInput) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return careerIntelligenceService.createGoal(user.id, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: careerIntelligenceKeys.all })
    },
  })
}

export function useUpdateGrowthGoal() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: GrowthGoalInput }) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return careerIntelligenceService.updateGoal(user.id, id, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: careerIntelligenceKeys.all })
    },
  })
}

export function useDeleteGrowthGoal() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return careerIntelligenceService.deleteGoal(user.id, id)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: careerIntelligenceKeys.all })
    },
  })
}
