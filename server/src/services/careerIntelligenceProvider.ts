import { z } from 'zod'
import { env } from '../config/env.js'
import { AppError } from '../middleware/errorHandler.js'

export const CAREER_INTELLIGENCE_CAPABILITIES = [
  'career_coaching',
  'cover_letter',
  'resume_tailoring',
  'interview_prep',
  'career_recommendations',
] as const

export type CareerIntelligenceCapability = (typeof CAREER_INTELLIGENCE_CAPABILITIES)[number]

export const MAX_CAREER_AI_CONTEXT_CHARS = 24000

export const careerIntelligenceRequestSchema = z.object({
  capability: z.enum(CAREER_INTELLIGENCE_CAPABILITIES),
  contextPayload: z.string().trim().min(1, 'Context payload is required.').max(MAX_CAREER_AI_CONTEXT_CHARS),
  userNotes: z.string().trim().max(4000).optional(),
})

export const careerIntelligenceResponseSchema = z.object({
  capability: z.enum(CAREER_INTELLIGENCE_CAPABILITIES),
  summary: z.string(),
  suggestions: z.array(
    z.object({
      title: z.string(),
      content: z.string(),
      evidenceUsed: z.array(z.string()),
    })
  ),
  caveats: z.array(z.string()),
})

export type CareerIntelligenceRequest = z.infer<typeof careerIntelligenceRequestSchema>
export type CareerIntelligenceResponse = z.infer<typeof careerIntelligenceResponseSchema>

export interface CareerIntelligenceAiProvider {
  readonly providerName: string
  readonly modelName: string
  isConfigured(): boolean
  generate(input: CareerIntelligenceRequest): Promise<CareerIntelligenceResponse>
}

export class GeminiCareerIntelligenceProvider implements CareerIntelligenceAiProvider {
  readonly providerName = 'Google Gemini API'
  readonly modelName: string
  private readonly apiKey: string

  constructor(options?: { apiKey?: string; modelName?: string }) {
    this.apiKey = (options?.apiKey ?? env.GEMINI_API_KEY).trim()
    this.modelName = (options?.modelName ?? env.GEMINI_MODEL).trim() || 'gemini-helium'
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  async generate(_input: CareerIntelligenceRequest): Promise<CareerIntelligenceResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        'External AI provider is not configured yet. Live AI coaching and drafting will be enabled during the final integration stage.',
        503
      )
    }

    // Final integration stage will invoke @google/genai generateContent with responseSchema.
    throw new AppError(
      'Live AI generation is disabled until final integration verification.',
      503
    )
  }
}

const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_CALLS = 5
const userCalls = new Map<string, number[]>()

export function checkCareerAiRateLimit(userId: string, now = Date.now()): void {
  const cutoff = now - RATE_WINDOW_MS
  const calls = (userCalls.get(userId) ?? []).filter((t) => t > cutoff)
  if (calls.length >= RATE_MAX_CALLS) {
    throw new AppError(
      `Career AI rate limit reached (max ${RATE_MAX_CALLS} requests per 10 minutes).`,
      429
    )
  }
  calls.push(now)
  userCalls.set(userId, calls)
}

export function getCareerIntelligenceProviderStatus(
  provider: CareerIntelligenceAiProvider = new GeminiCareerIntelligenceProvider()
) {
  const configured = provider.isConfigured()
  return {
    configured,
    providerName: provider.providerName,
    modelName: provider.modelName,
    supportedCapabilities: [...CAREER_INTELLIGENCE_CAPABILITIES],
    message: configured
      ? 'AI provider configured.'
      : 'External AI provider is not connected yet. Deterministic matching, skill-gap analysis, and Career Growth Planner remain fully operational.',
  }
}
