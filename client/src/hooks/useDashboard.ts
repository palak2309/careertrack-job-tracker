import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import {
  dashboardService,
  type CreateQuickApplicationInput,
} from '@/services/dashboardService'

export function getDashboardQueryKey(userId?: string | null) {
  return ['dashboard', 'summary', userId ?? 'anonymous'] as const
}

function isNonRecoverableAuthError(error: unknown): boolean {
  const msg =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  return (
    msg.includes('jwt') ||
    msg.includes('permission denied') ||
    msg.includes('row-level security') ||
    msg.includes('authentication is required')
  )
}

export function useDashboardSummary() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null
  const hasSession = Boolean(userId && session?.access_token)

  return useQuery({
    queryKey: getDashboardQueryKey(userId),
    queryFn: () => dashboardService.getSummary(userId as string),
    enabled: hasSession,
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (isNonRecoverableAuthError(error)) return false
      return failureCount < 2
    },
  })
}

export function useCreateQuickApplication() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: CreateQuickApplicationInput) => {
      if (!userId) {
        return Promise.reject(new Error('You must be signed in to add an application.'))
      }
      return dashboardService.createQuickApplication(userId, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: ['applications', 'list', userId ?? 'anonymous'],
      })
    },
  })
}
