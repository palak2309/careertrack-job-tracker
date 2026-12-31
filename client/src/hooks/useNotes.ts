import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { isNonRecoverableQueryError } from '@/hooks/queryHelpers'
import { notesService, type NoteFormInput } from '@/services/notesService'
import type { NoteParentType } from '@/types'

export function getNotesParentKey(
  userId?: string | null,
  parentType?: NoteParentType,
  parentId?: string
) {
  return ['notes', 'parent', userId ?? 'anonymous', parentType ?? '', parentId ?? ''] as const
}

export function useNotesByParent(parentType: NoteParentType, parentId?: string) {
  const { user, session } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: getNotesParentKey(userId, parentType, parentId),
    queryFn: () => notesService.listByParent(userId as string, parentType, parentId as string),
    enabled: Boolean(userId && session?.access_token && parentId),
    staleTime: 20_000,
    retry: (count, err) => (isNonRecoverableQueryError(err) ? false : count < 2),
  })
}

export function useCreateNote(parentType: NoteParentType, parentId?: string) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (input: Omit<NoteFormInput, 'parentType' | 'parentId'>) => {
      if (!userId || !parentId) return Promise.reject(new Error('Parent record required.'))
      return notesService.create(userId, { ...input, parentType, parentId })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: getNotesParentKey(userId, parentType, parentId),
      })
      if (parentType === 'company') {
        void queryClient.invalidateQueries({
          queryKey: ['companies', 'detail', userId ?? 'anonymous', parentId],
        })
      } else if (parentType === 'contact') {
        void queryClient.invalidateQueries({
          queryKey: ['recruiters', 'detail', userId ?? 'anonymous', parentId],
        })
      } else if (parentType === 'interview') {
        void queryClient.invalidateQueries({
          queryKey: ['interviews', 'detail', userId ?? 'anonymous', parentId],
        })
      }
    },
  })
}

export function useUpdateNote(parentType: NoteParentType, parentId?: string) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (params: { id: string; title: string; content: string; isPinned?: boolean }) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return notesService.update(userId, params.id, params)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: getNotesParentKey(userId, parentType, parentId),
      })
    },
  })
}

export function useDeleteNote(parentType: NoteParentType, parentId?: string) {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useMutation({
    mutationFn: (noteId: string) => {
      if (!userId) return Promise.reject(new Error('You must be signed in.'))
      return notesService.remove(userId, noteId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: getNotesParentKey(userId, parentType, parentId),
      })
    },
  })
}
