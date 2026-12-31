import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { companiesService, type CompanyFormInput } from '@/services/companiesService'

export function getCompaniesListKey(userId?: string | null) {
  return ['companies', 'list', userId ?? 'anonymous'] as const
}

export function getCompanyDetailKey(userId?: string | null, companyId?: string | null) {
  return ['companies', 'detail', userId ?? 'anonymous', companyId ?? ''] as const
}

export function useCompaniesList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getCompaniesListKey(userId),
    queryFn: () => companiesService.listWithStats(userId as string),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCompanyDetail(companyId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getCompanyDetailKey(userId, companyId),
    queryFn: () => companiesService.getDetail(userId as string, companyId as string),
    enabled: Boolean(userId && session?.access_token && companyId),
    staleTime: 20_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: CompanyFormInput) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return companiesService.create(userId, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: getCompaniesListKey(userId) })
    },
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; input: CompanyFormInput }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return companiesService.update(userId, params.id, params.input)
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: getCompaniesListKey(userId) })
      void queryClient.invalidateQueries({ queryKey: getCompanyDetailKey(userId, vars.id) })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'list', userId ?? 'anonymous'] })
    },
  })
}

export function useLinkApplicationToCompany() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { companyId: string | null; applicationId: string; ownerCompanyId: string }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return companiesService.linkApplication(userId, params.companyId, params.applicationId)
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: getCompaniesListKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: getCompanyDetailKey(userId, vars.ownerCompanyId),
      })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'list', userId ?? 'anonymous'] })
    },
  })
}

export function useDeleteCompany() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (companyId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return companiesService.remove(userId, companyId)
    },
    onSuccess: (_data, companyId) => {
      void queryClient.invalidateQueries({ queryKey: getCompaniesListKey(userId) })
      void queryClient.removeQueries({ queryKey: getCompanyDetailKey(userId, companyId) })
      void queryClient.invalidateQueries({ queryKey: ['recruiters', 'list', userId ?? 'anonymous'] })
      void queryClient.invalidateQueries({ queryKey: ['applications', 'list', userId ?? 'anonymous'] })
    },
  })
}
