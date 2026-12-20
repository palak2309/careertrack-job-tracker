import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  dashboardService,
  type CreateQuickApplicationInput,
} from '@/services/dashboardService'

export const DASHBOARD_QUERY_KEY = ['dashboard', 'summary'] as const

export function useDashboardSummary() {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: () => dashboardService.getSummary(),
  })
}

export function useCreateQuickApplication() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateQuickApplicationInput) =>
      dashboardService.createQuickApplication(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY })
    },
  })
}
