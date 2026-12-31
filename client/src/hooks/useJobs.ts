import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { useAuth } from '@/hooks/useAuth'
import { jobsService } from '@/services/jobsService'
import type { ApplicationStatus } from '@/types'
import type { DiscoveredJob, ManualJobImportInput, ManualJobUpdateInput } from '@/types/jobs'

export const jobsQueryKeys = {
  all: ['discovered-jobs'] as const,
  list: (userId: string) => ['discovered-jobs', 'list', userId] as const,
  detail: (userId: string, jobId: string) => ['discovered-jobs', 'detail', userId, jobId] as const,
  sources: (userId: string) => ['discovered-jobs', 'sources', userId] as const,
}

export function useDiscoveredJobsList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: jobsQueryKeys.list(userId),
    queryFn: () => jobsService.list(userId),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 30_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useDiscoveredJobDetail(jobId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: jobsQueryKeys.detail(userId, jobId ?? ''),
    queryFn: () => jobsService.getById(userId, jobId as string),
    enabled: Boolean(userId && session?.access_token && jobId),
    staleTime: 30_000,
  })
}

export function useJobSourceStatuses() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: jobsQueryKeys.sources(userId),
    queryFn: () => jobsService.getSourceStatuses(),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export function useCreateManualJob() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: ManualJobImportInput) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.createManualImport(user.id, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
    },
  })
}

export function useUpdateDiscoveredJob() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ jobId, input }: { jobId: string; input: ManualJobUpdateInput }) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.updateManualJob(user.id, jobId, input)
    },
    onSuccess: (updated) => {
      if (user?.id) {
        queryClient.setQueryData(jobsQueryKeys.detail(user.id, updated.id), updated)
      }
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['career-intelligence'] })
    },
  })
}

export function useToggleSaveJob() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ jobId, isSaved }: { jobId: string; isSaved: boolean }) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.setSaved(user.id, jobId, isSaved)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
    },
  })
}

export function useMarkJobViewed() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (jobId: string) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.markViewed(user.id, jobId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
    },
  })
}

export function useDeleteDiscoveredJob() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (jobId: string) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.remove(user.id, jobId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
    },
  })
}

export function useImportJobToApplication() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ job, status }: { job: DiscoveredJob; status: ApplicationStatus }) => {
      if (!user?.id) throw new Error('You must be signed in.')
      return jobsService.importToApplication(user.id, job, status)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobsQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
