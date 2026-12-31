import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { resumeIntelligenceService } from '@/services/resumeIntelligenceService'
import type { AnalyzeResumeResponse } from '@/types/resumeIntelligence'

export const resumeIntelligenceKeys = {
  all: ['resume-intelligence'] as const,
  status: (userId: string) => ['resume-intelligence', 'status', userId] as const,
  history: (userId: string, resumeId: string) =>
    ['resume-intelligence', 'history', userId, resumeId] as const,
}

export function useAiProviderStatus() {
  const { user, session } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: resumeIntelligenceKeys.status(userId),
    queryFn: () => resumeIntelligenceService.getStatus(),
    enabled: Boolean(userId && session?.access_token),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export function useSessionAnalysisHistory(resumeId: string) {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  return useQuery<AnalyzeResumeResponse[]>({
    queryKey: resumeIntelligenceKeys.history(userId, resumeId),
    queryFn: () => [],
    enabled: false,
    initialData: [],
  })
}

export function useAnalyzeResume() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id ?? ''

  return useMutation({
    mutationFn: (params: { resumeId: string; consentGranted: boolean }) =>
      resumeIntelligenceService.analyzeResume(params),
    onSuccess: (data) => {
      if (!userId) return
      const key = resumeIntelligenceKeys.history(userId, data.resumeId)
      queryClient.setQueryData<AnalyzeResumeResponse[]>(key, (prev = []) => [
        data,
        ...prev.slice(0, 4),
      ])
    },
  })
}
