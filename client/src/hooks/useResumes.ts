import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import {
  resumesService,
  type ResumeUploadStage,
  type UpdateResumeMetadataInput,
  type UploadResumeInput,
} from '@/services/resumesService'

export const resumesQueryKeys = {
  all: ['resumes'] as const,
  list: (userId: string) => ['resumes', 'list', userId] as const,
}

export function useResumesList() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: resumesQueryKeys.list(userId),
    queryFn: () => resumesService.list(userId),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 60_000,
    retry: (count, error) => (isNonRecoverableQueryError(error) ? false : count < 2),
  })
}

export function useUploadResume() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      input,
      onStageChange,
    }: {
      input: UploadResumeInput
      onStageChange?: (stage: ResumeUploadStage) => void
    }) => {
      if (!user?.id) throw new Error('You must be signed in to upload a resume.')
      return resumesService.upload(user.id, input, onStageChange)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resumesQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}

export function useUpdateResumeMetadata() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateResumeMetadataInput }) => {
      if (!user?.id) throw new Error('You must be signed in to update a resume.')
      return resumesService.updateMetadata(user.id, id, input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resumesQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}

export function useSetDefaultResume() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => {
      if (!user?.id) throw new Error('You must be signed in to update your default resume.')
      return resumesService.setDefault(user.id, id)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resumesQueryKeys.all })
    },
  })
}

export function useDeleteResume() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => {
      if (!user?.id) throw new Error('You must be signed in to delete a resume.')
      return resumesService.remove(user.id, id)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resumesQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}
