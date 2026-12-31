import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { getDashboardQueryKey } from '@/hooks/useDashboard'
import { interviewsService, type InterviewFormInput } from '@/services/interviewsService'

export function getInterviewsListKey(userId?: string | null) {
  return ['interviews', 'list', userId ?? 'anonymous'] as const
}

export function getInterviewDetailKey(userId?: string | null, interviewId?: string | null) {
  return ['interviews', 'detail', userId ?? 'anonymous', interviewId ?? ''] as const
}

export function useInterviewsList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getInterviewsListKey(userId),
    queryFn: () => interviewsService.list(userId as string),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useInterviewDetail(interviewId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getInterviewDetailKey(userId, interviewId),
    queryFn: () => interviewsService.getDetail(userId as string, interviewId as string),
    enabled: Boolean(userId && session?.access_token && interviewId),
    staleTime: 20_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateInterview() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: InterviewFormInput) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return interviewsService.create(userId, input)
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: getInterviewsListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: ['applications', 'detail', userId ?? 'anonymous', created.applicationId],
      })
    },
  })
}

export function useUpdateInterview() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; input: InterviewFormInput }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return interviewsService.update(userId, params.id, params.input)
    },
    onSuccess: (updated, vars) => {
      void queryClient.invalidateQueries({ queryKey: getInterviewsListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getInterviewDetailKey(userId, vars.id) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: ['applications', 'detail', userId ?? 'anonymous', updated.applicationId],
      })
    },
  })
}

export function useDeleteInterview() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (interviewId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return interviewsService.remove(userId, interviewId)
    },
    onSuccess: (_data, interviewId) => {
      void queryClient.invalidateQueries({ queryKey: getInterviewsListKey(userId) })
      void queryClient.removeQueries({ queryKey: getInterviewDetailKey(userId, interviewId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'detail', userId ?? 'anonymous'] })
    },
  })
}
