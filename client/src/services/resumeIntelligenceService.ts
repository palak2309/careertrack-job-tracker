import { supabase } from '@/lib/supabase'
import type { AiProviderStatus, AnalyzeResumeResponse } from '@/types/resumeIntelligence'

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined
  return (configured?.trim() || 'http://localhost:5000').replace(/\/$/, '')
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) {
    throw new Error('Active session required. Please sign in again.')
  }
  return data.session.access_token
}

export const resumeIntelligenceService = {
  async getStatus(): Promise<AiProviderStatus> {
    const token = await getAccessToken()
    const res = await fetch(`${getApiBaseUrl()}/api/resume-intelligence/status`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    if (!res.ok) {
      throw new Error(`Unable to inspect AI provider status (HTTP ${res.status}).`)
    }
    const json = (await res.json()) as AiProviderStatus & { success: boolean }
    return {
      configured: Boolean(json.configured),
      providerName: json.providerName,
      modelName: json.modelName,
      privacySummary: json.privacySummary,
      missingEnvVars: Array.isArray(json.missingEnvVars) ? json.missingEnvVars : [],
    }
  },

  async analyzeResume(params: {
    resumeId: string
    consentGranted: boolean
  }): Promise<AnalyzeResumeResponse> {
    const token = await getAccessToken()
    const res = await fetch(`${getApiBaseUrl()}/api/resume-intelligence/analyze`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        resumeId: params.resumeId,
        consentGranted: params.consentGranted,
      }),
    })

    const json = (await res.json().catch(() => ({}))) as Partial<AnalyzeResumeResponse> & {
      message?: string
      error?: string
    }

    if (!res.ok || !json.result) {
      throw new Error(
        json.message ||
          json.error ||
          `Unable to analyze resume (HTTP ${res.status}).`
      )
    }

    return json as AnalyzeResumeResponse
  },
}
