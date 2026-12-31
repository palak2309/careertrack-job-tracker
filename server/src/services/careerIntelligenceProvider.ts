import { GoogleGenAI, Type, type Schema } from '@google/genai'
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

const CAREER_AI_SYSTEM_INSTRUCTION = `You are CareerTrack's evidence-grounded Career Intelligence assistant.
Rules:
1. Base every suggestion, bullet, cover letter paragraph, or prep point strictly on the verified profile, resume, skill-gap, and job context provided in the user payload.
2. NEVER invent employers, degrees, metrics, years of experience, or skills not present in the context.
3. Explicitly list the exact evidence strings used for each suggestion in "evidenceUsed".
4. If information is missing or a required skill is absent, note it honestly in "caveats" rather than fabricating qualifications.
5. Return valid JSON matching the provided response schema only.`

const CAREER_AI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    capability: {
      type: Type.STRING,
      enum: [...CAREER_INTELLIGENCE_CAPABILITIES],
    },
    summary: { type: Type.STRING },
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          evidenceUsed: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'content', 'evidenceUsed'],
      },
    },
    caveats: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['capability', 'summary', 'suggestions', 'caveats'],
}

function isTransientProviderError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const msg = err.message.toLowerCase()
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('rate limit') ||
    msg.includes('resource exhausted') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  )
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | null = null
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new AppError('AI provider request timed out.', 504))
        }, timeoutMs)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export interface GeminiGenerateClient {
  models: {
    generateContent: (params: {
      model: string
      contents: string
      config: Record<string, unknown>
    }) => Promise<{ text?: string | null }>
  }
}

export class GeminiCareerIntelligenceProvider implements CareerIntelligenceAiProvider {
  readonly providerName = 'Google Gemini API'
  readonly modelName: string
  private readonly apiKey: string
  private readonly timeoutMs: number
  private readonly clientFactory: (apiKey: string) => GeminiGenerateClient

  constructor(options?: {
    apiKey?: string
    modelName?: string
    timeoutMs?: number
    clientFactory?: (apiKey: string) => GeminiGenerateClient
  }) {
    this.apiKey = (options?.apiKey ?? env.GEMINI_API_KEY).trim()
    this.modelName = (options?.modelName ?? env.GEMINI_MODEL).trim() || 'gemini-helium'
    this.timeoutMs = options?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS
    this.clientFactory = options?.clientFactory ?? ((apiKey) => new GoogleGenAI({ apiKey }))
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  async generate(input: CareerIntelligenceRequest): Promise<CareerIntelligenceResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        'External AI provider is not configured yet. Configure GEMINI_API_KEY to enable live AI coaching and drafting.',
        503
      )
    }

    const ai = this.clientFactory(this.apiKey)
    const userPrompt = [
      `Requested capability: ${input.capability}`,
      input.userNotes ? `User notes / focus:\n${input.userNotes}` : null,
      `Grounded workspace context:\n${input.contextPayload}`,
    ]
      .filter(Boolean)
      .join('\n\n')

    const maxAttempts = 2
    let lastError: unknown = null

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: this.modelName,
            contents: userPrompt,
            config: {
              systemInstruction: CAREER_AI_SYSTEM_INSTRUCTION,
              temperature: 0.2,
              maxOutputTokens: 4096,
              responseMimeType: 'application/json',
              responseSchema: CAREER_AI_RESPONSE_SCHEMA,
            },
          }),
          this.timeoutMs
        )

        const rawText = response.text?.trim()
        if (!rawText) {
          throw new AppError('AI provider returned an empty response.', 502)
        }

        let parsedJson: unknown
        try {
          parsedJson = JSON.parse(rawText)
        } catch {
          throw new AppError('AI provider returned invalid JSON output.', 502)
        }

        const validated = careerIntelligenceResponseSchema.safeParse({
          ...(typeof parsedJson === 'object' && parsedJson !== null ? parsedJson : {}),
          capability: input.capability,
        })

        if (!validated.success) {
          throw new AppError('AI provider output failed structured schema validation.', 502)
        }

        return validated.data
      } catch (err) {
        lastError = err
        if (err instanceof AppError && err.statusCode === 504) {
          throw err
        }
        if (attempt < maxAttempts && isTransientProviderError(err)) {
          await new Promise((r) => setTimeout(r, attempt * 600))
          continue
        }
        if (err instanceof AppError) throw err
        throw new AppError(
          'Unable to complete AI career intelligence generation with the configured provider.',
          502
        )
      }
    }

    throw lastError instanceof Error
      ? new AppError(lastError.message, 502)
      : new AppError('AI career intelligence generation failed.', 502)
  }
}

const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_CALLS = 5
const userCalls = new Map<string, number[]>()

export function checkCareerAiRateLimit(userId: string, now = Date.now()): void {
  const cutoff = now - RATE_WINDOW_MS
  const calls = (userCalls.get(userId) ?? []).filter((t) => t > cutoff)
  if (calls.length >= RATE_MAX_CALLS) {
    const oldest = calls[0]
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000))
    throw new AppError(
      `Career AI rate limit reached (max ${RATE_MAX_CALLS} requests per 10 minutes). Try again in ${retryAfterSeconds}s.`,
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
