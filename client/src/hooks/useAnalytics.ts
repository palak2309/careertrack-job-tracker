import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { analyticsService } from '@/services/analyticsService'

export const analyticsQueryKeys = {
  all: ['analytics'] as const,
  dataset: (userId: string) => ['analytics', 'raw', userId] as const,
}

export function useCareerAnalyticsDataset() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: analyticsQueryKeys.dataset(userId),
    queryFn: () => analyticsService.getDataset(userId),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 60_000,
    retry: (count, error) => (isNonRecoverableQueryError(error) ? false : count < 2),
  })
}
