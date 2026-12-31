import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { getDashboardQueryKey } from '@/hooks/useDashboard'
import { remindersService, type ReminderFormInput } from '@/services/remindersService'
import type { ReminderStatusValue } from '@/types'

export function getRemindersListKey(userId?: string | null) {
  return ['reminders', 'list', userId ?? 'anonymous'] as const
}

export function useRemindersList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getRemindersListKey(userId),
    queryFn: () => remindersService.list(userId as string),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateReminder() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: ReminderFormInput) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return remindersService.create(userId, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getRemindersListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'detail', userId ?? 'anonymous'] })
    },
  })
}

export function useUpdateReminder() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; input: ReminderFormInput }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return remindersService.update(userId, params.id, params.input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getRemindersListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'detail', userId ?? 'anonymous'] })
    },
  })
}

export function useSetReminderStatus() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; status: ReminderStatusValue }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return remindersService.setStatus(userId, params.id, params.status)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getRemindersListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'detail', userId ?? 'anonymous'] })
    },
  })
}

export function useDeleteReminder() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (reminderId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return remindersService.remove(userId, reminderId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getRemindersListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'detail', userId ?? 'anonymous'] })
    },
  })
}
