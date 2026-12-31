import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { useAuth } from '@/hooks/useAuth'
import { careerProfileService } from '@/services/careerProfileService'
import type { CareerProfileRecord } from '@/types/careerProfile'

export const careerProfileQueryKeys = {
  all: ['career-profile'] as const,
  detail: (userId: string) => ['career-profile', 'detail', userId] as const,
  linkedinStatus: (userId: string) => ['career-profile', 'linkedin-status', userId] as const,
}

export function useCareerProfile() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: careerProfileQueryKeys.detail(userId),
    queryFn: () => careerProfileService.get(userId),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 60_000,
    retry: (count, error) => (isNonRecoverableQueryError(error) ? false : count < 2),
  })
}

export function useSaveCareerProfile() {
  const { user, refreshProfile } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id ?? ''

  return useMutation({
    mutationFn: (profile: CareerProfileRecord) => {
      if (!userId) throw new Error('You must be signed in to save your career profile.')
      return careerProfileService.save(userId, profile)
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(careerProfileQueryKeys.detail(userId), saved)
      void refreshProfile()
    },
  })
}

export function useLinkedInOAuthStatus() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: careerProfileQueryKeys.linkedinStatus(userId),
    queryFn: () => careerProfileService.getLinkedInStatus(),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 5 * 60_000,
    retry: false,
  })
}
