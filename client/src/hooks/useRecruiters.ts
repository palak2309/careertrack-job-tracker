import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { getCompanyDetailKey } from '@/hooks/useCompanies'
import { recruitersService, type RecruiterFormInput } from '@/services/recruitersService'

export function getRecruitersListKey(userId?: string | null) {
  return ['recruiters', 'list', userId ?? 'anonymous'] as const
}

export function getRecruiterDetailKey(userId?: string | null, contactId?: string | null) {
  return ['recruiters', 'detail', userId ?? 'anonymous', contactId ?? ''] as const
}

export function useRecruitersList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getRecruitersListKey(userId),
    queryFn: () => recruitersService.list(userId as string),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useRecruiterDetail(contactId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getRecruiterDetailKey(userId, contactId),
    queryFn: () => recruitersService.getDetail(userId as string, contactId as string),
    enabled: Boolean(userId && session?.access_token && contactId),
    staleTime: 20_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateRecruiter() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: RecruiterFormInput) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return recruitersService.create(userId, input)
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: getRecruitersListKey(userId) })
      if (created.companyId) {
        void queryClient.invalidateQueries({
          queryKey: getCompanyDetailKey(userId, created.companyId),
        })
      }
    },
  })
}

export function useUpdateRecruiter() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; input: RecruiterFormInput }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return recruitersService.update(userId, params.id, params.input)
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: getRecruitersListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getRecruiterDetailKey(userId, vars.id) })
      void queryClient.invalidateQueries({ queryKey: ['companies', 'detail', userId ?? 'anonymous'] })
    },
  })
}

export function useLinkApplicationToRecruiter() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { contactId: string | null; applicationId: string; ownerContactId: string }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return recruitersService.linkApplication(userId, params.contactId, params.applicationId)
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: getRecruitersListKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: getRecruiterDetailKey(userId, vars.ownerContactId),
      })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'list', userId ?? 'anonymous'] })
    },
  })
}

export function useDeleteRecruiter() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (contactId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return recruitersService.remove(userId, contactId)
    },
    onSuccess: (_data, contactId) => {
      void queryClient.invalidateQueries({ queryKey: getRecruitersListKey(userId) })
      void queryClient.removeQueries({ queryKey: getRecruiterDetailKey(userId, contactId) })
      void queryClient.invalidateQueries({ queryKey: ['companies', 'detail', userId ?? 'anonymous'] })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'list', userId ?? 'anonymous'] })
    },
  })
}
