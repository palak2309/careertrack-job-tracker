import assert from 'node:assert/strict'
import test from 'node:test'

process.env.SUPABASE_URL ??= 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'

const {
  GeminiCareerIntelligenceProvider,
  checkCareerAiRateLimit,
  getCareerIntelligenceProviderStatus,
} = await import('../src/services/careerIntelligenceProvider.js')

test('GeminiCareerIntelligenceProvider returns 503 when GEMINI_API_KEY is missing', async () => {
  const provider = new GeminiCareerIntelligenceProvider({ apiKey: '' })
  assert.equal(provider.isConfigured(), false)

  const status = getCareerIntelligenceProviderStatus(provider)
  assert.equal(status.configured, false)

  await assert.rejects(
    () =>
      provider.generate({
        capability: 'career_coaching',
        contextPayload: 'Profile: TypeScript engineer',
      }),
    (err: { statusCode?: number; message?: string }) => {
      assert.equal(err.statusCode, 503)
      assert.match(err.message ?? '', /not configured/i)
      return true
    }
  )
})

test('GeminiCareerIntelligenceProvider validates structured JSON output with Zod', async () => {
  const provider = new GeminiCareerIntelligenceProvider({
    apiKey: 'mock-key',
    clientFactory: () => ({
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            capability: 'cover_letter',
            summary: 'Tailored cover letter outline grounded in profile.',
            suggestions: [
              {
                title: 'Highlight TypeScript API work',
                content: 'Reference your Express + PostgreSQL RLS experience.',
                evidenceUsed: ['Profile skill: TypeScript', 'Project: CareerTrack'],
              },
            ],
            caveats: ['Add measurable latency metrics only if verified.'],
          }),
        }),
      },
    }),
  })

  const result = await provider.generate({
    capability: 'cover_letter',
    contextPayload: 'Skills: TypeScript, Express, PostgreSQL',
  })

  assert.equal(result.capability, 'cover_letter')
  assert.equal(result.suggestions.length, 1)
  assert.deepEqual(result.suggestions[0]?.evidenceUsed, [
    'Profile skill: TypeScript',
    'Project: CareerTrack',
  ])
})

test('GeminiCareerIntelligenceProvider rejects invalid JSON or Zod schema mismatch with 502', async () => {
  const invalidJsonProvider = new GeminiCareerIntelligenceProvider({
    apiKey: 'mock-key',
    clientFactory: () => ({
      models: {
        generateContent: async () => ({ text: 'not-valid-json' }),
      },
    }),
  })

  await assert.rejects(
    () =>
      invalidJsonProvider.generate({
        capability: 'interview_prep',
        contextPayload: 'Role: Backend Engineer',
      }),
    (err: { statusCode?: number }) => err.statusCode === 502
  )

  const invalidSchemaProvider = new GeminiCareerIntelligenceProvider({
    apiKey: 'mock-key',
    clientFactory: () => ({
      models: {
        generateContent: async () => ({
          text: JSON.stringify({ summary: 123, suggestions: 'bad' }),
        }),
      },
    }),
  })

  await assert.rejects(
    () =>
      invalidSchemaProvider.generate({
        capability: 'interview_prep',
        contextPayload: 'Role: Backend Engineer',
      }),
    (err: { statusCode?: number }) => err.statusCode === 502
  )
})

test('GeminiCareerIntelligenceProvider retries transient error once and succeeds', async () => {
  let attempts = 0
  const provider = new GeminiCareerIntelligenceProvider({
    apiKey: 'mock-key',
    clientFactory: () => ({
      models: {
        generateContent: async () => {
          attempts += 1
          if (attempts === 1) {
            throw new Error('503 temporarily unavailable')
          }
          return {
            text: JSON.stringify({
              capability: 'career_recommendations',
              summary: 'Recovered on retry.',
              suggestions: [],
              caveats: [],
            }),
          }
        },
      },
    }),
  })

  const result = await provider.generate({
    capability: 'career_recommendations',
    contextPayload: 'Skills: React, TypeScript',
  })

  assert.equal(attempts, 2)
  assert.equal(result.summary, 'Recovered on retry.')
})

test('GeminiCareerIntelligenceProvider enforces timeout with 504', async () => {
  const provider = new GeminiCareerIntelligenceProvider({
    apiKey: 'mock-key',
    timeoutMs: 25,
    clientFactory: () => ({
      models: {
        generateContent: () => new Promise(() => {}),
      },
    }),
  })

  await assert.rejects(
    () =>
      provider.generate({
        capability: 'resume_tailoring',
        contextPayload: 'Target: Frontend Engineer',
      }),
    (err: { statusCode?: number }) => err.statusCode === 504
  )
})

test('checkCareerAiRateLimit enforces 5 requests per 10-minute window (429)', () => {
  const userId = `test-user-${Date.now()}`
  const baseNow = 1_700_000_000_000

  for (let i = 0; i < 5; i += 1) {
    checkCareerAiRateLimit(userId, baseNow + i * 1000)
  }

  assert.throws(
    () => checkCareerAiRateLimit(userId, baseNow + 6000),
    (err: { statusCode?: number }) => err.statusCode === 429
  )
})
