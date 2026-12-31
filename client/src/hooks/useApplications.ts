import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { getDashboardQueryKey } from '@/hooks/useDashboard'
import {
  applicationsService,
  type ApplicationFormInput,
} from '@/services/applicationsService'
import type { ApplicationStatus } from '@/types'

export function getApplicationsListKey(userId?: string | null) {
  return ['applications', 'list', userId ?? 'anonymous'] as const
}

export function getApplicationDetailKey(userId?: string | null, applicationId?: string | null) {
  return ['applications', 'detail', userId ?? 'anonymous', applicationId ?? ''] as const
}

function isNonRecoverableError(error: unknown): boolean {
  const msg =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  return (
    msg.includes('jwt') ||
    msg.includes('permission denied') ||
    msg.includes('row-level security') ||
    msg.includes('authentication is required')
  )
}

export function useApplicationsList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getApplicationsListKey(userId),
    queryFn: () => applicationsService.list(userId as string),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableError(err) ? false : count < 2),
  })
}

export function useApplicationDetail(applicationId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getApplicationDetailKey(userId, applicationId),
    queryFn: () => applicationsService.getDetail(userId as string, applicationId as string),
    enabled: Boolean(userId && session?.access_token && applicationId),
    staleTime: 20_000,
    retry: (count, err) => (isNonRecoverableError(err) ? false : count < 2),
  })
}

export function useCreateApplication() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: ApplicationFormInput) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return applicationsService.create(userId, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getApplicationsListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['resumes'] })
    },
  })
}

export function useUpdateApplication() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: {
      id: string
      input: ApplicationFormInput
      previousStatus?: ApplicationStatus
    }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return applicationsService.update(userId, params.id, params.input, params.previousStatus)
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: getApplicationsListKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: getApplicationDetailKey(userId, variables.id),
      })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['resumes'] })
    },
  })
}

export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: {
      id: string
      fromStatus: ApplicationStatus
      toStatus: ApplicationStatus
    }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return applicationsService.updateStatus(
        userId,
        params.id,
        params.fromStatus,
        params.toStatus
      )
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: getApplicationsListKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: getApplicationDetailKey(userId, variables.id),
      })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['resumes'] })
    },
  })
}

export function useDeleteApplication() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (applicationId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return applicationsService.remove(userId, applicationId)
    },
    onSuccess: (_data, applicationId) => {
      void queryClient.invalidateQueries({ queryKey: getApplicationsListKey(userId) })
      void queryClient.removeQueries({
        queryKey: getApplicationDetailKey(userId, applicationId),
      })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['resumes'] })
    },
  })
}
