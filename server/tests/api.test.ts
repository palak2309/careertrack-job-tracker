import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'

process.env.SUPABASE_URL ??= 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'
process.env.CLIENT_URL = 'http://localhost:5173'

const { createApp } = await import('../src/app.js')
const { supabase } = await import('../src/config/supabase.js')

const app = createApp()

function withMockedGetUser(
  impl: (jwt?: string) => Promise<{
    data: {
      user: {
        id: string
        email?: string
        role?: string
        email_confirmed_at?: string
      } | null
    }
    error: { message: string } | null
  }>,
  fn: () => Promise<void>
) {
  const original = supabase.auth.getUser.bind(supabase.auth)
  ;(supabase.auth as { getUser: typeof impl }).getUser = impl
  return fn().finally(() => {
    ;(supabase.auth as { getUser: typeof original }).getUser = original
  })
}

test('GET /api/health returns 200 with Helmet security headers and 404 on unknown routes', async () => {
  const healthRes = await request(app).get('/api/health')
  assert.equal(healthRes.status, 200)
  assert.equal(healthRes.headers['x-content-type-options'], 'nosniff')

  const notFoundRes = await request(app).get('/api/does-not-exist')
  assert.equal(notFoundRes.status, 404)
  assert.equal(notFoundRes.body.success, false)
})

test('Protected endpoints reject missing, malformed, and invalid Bearer tokens with 401', async () => {
  const protectedGets = [
    '/api/auth/me',
    '/api/jobs/sources',
    '/api/career-intelligence/status',
    '/api/resume-intelligence/status',
    '/api/auth/linkedin/status',
  ]

  for (const path of protectedGets) {
    const missing = await request(app).get(path)
    assert.equal(missing.status, 401, `${path} should return 401 without Authorization`)

    const badScheme = await request(app).get(path).set('Authorization', 'Basic abc123')
    assert.equal(badScheme.status, 401, `${path} should return 401 for non-Bearer scheme`)
  }

  await withMockedGetUser(
    async () => ({
      data: { user: null },
      error: { message: 'JWT expired' },
    }),
    async () => {
      const expired = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer expired-token')
      assert.equal(expired.status, 401)
      assert.match(expired.body.error.message, /expired/i)
    }
  )
})

test('Role guard rejects non-authenticated role with 403', async () => {
  await withMockedGetUser(
    async () => ({
      data: {
        user: {
          id: 'anon-id',
          email: 'anon@example.com',
          role: 'anon',
        },
      },
      error: null,
    }),
    async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer anon-jwt')
      assert.equal(res.status, 403)
    }
  )
})

test('Authenticated user accesses /api/auth/me, /api/jobs/sources, and status endpoints', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.includes('/rest/v1/profiles')) {
      return new Response(
        JSON.stringify({
          id: '11111111-1111-4111-8111-111111111111',
          email: 'qa@careertrack.example',
          full_name: 'QA User',
          timezone: 'Asia/Kolkata',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }
    return originalFetch(input, init)
  }) as typeof fetch

  try {
    await withMockedGetUser(
      async () => ({
        data: {
          user: {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'qa@careertrack.example',
            role: 'authenticated',
            email_confirmed_at: '2026-12-30T00:00:00Z',
          },
        },
        error: null,
      }),
      async () => {
        const me = await request(app).get('/api/auth/me').set('Authorization', 'Bearer valid-jwt')
        assert.equal(me.status, 200)
        assert.equal(me.body.data.user.id, '11111111-1111-4111-8111-111111111111')

        const sources = await request(app)
          .get('/api/jobs/sources')
          .set('Authorization', 'Bearer valid-jwt')
        assert.equal(sources.status, 200)
        assert.equal(Array.isArray(sources.body.sources), true)

        const careerStatus = await request(app)
          .get('/api/career-intelligence/status')
          .set('Authorization', 'Bearer valid-jwt')
        assert.equal(careerStatus.status, 200)
        assert.equal(careerStatus.body.success, true)

        const resumeStatus = await request(app)
          .get('/api/resume-intelligence/status')
          .set('Authorization', 'Bearer valid-jwt')
        assert.equal(resumeStatus.status, 200)
        assert.equal(resumeStatus.body.success, true)

        const linkedinStatus = await request(app)
          .get('/api/auth/linkedin/status')
          .set('Authorization', 'Bearer valid-jwt')
        assert.equal(linkedinStatus.status, 200)
        assert.equal(linkedinStatus.body.success, true)
      }
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Input validation and unknown source handling return 400/404/503 appropriately', async () => {
  await withMockedGetUser(
    async () => ({
      data: {
        user: {
          id: '22222222-2222-4222-8222-222222222222',
          email: 'qa2@careertrack.example',
          role: 'authenticated',
        },
      },
      error: null,
    }),
    async () => {
      const badResumeBody = await request(app)
        .post('/api/resume-intelligence/analyze')
        .set('Authorization', 'Bearer valid-jwt')
        .send({ resumeId: 'not-a-uuid', consentGranted: true })
      assert.equal(badResumeBody.status, 400)

      const badCareerBody = await request(app)
        .post('/api/career-intelligence/generate')
        .set('Authorization', 'Bearer valid-jwt')
        .send({ capability: 'invalid_cap', contextPayload: '' })
      assert.equal(badCareerBody.status, 400)

      const unknownSource = await request(app)
        .post('/api/jobs/sources/nonexistent/search')
        .set('Authorization', 'Bearer valid-jwt')
        .send({ keywords: 'react' })
      assert.equal(unknownSource.status, 404)

      const badPageSize = await request(app)
        .post('/api/jobs/sources/public_api/search')
        .set('Authorization', 'Bearer valid-jwt')
        .send({ pageSize: 999 })
      assert.equal(badPageSize.status, 400)

      const unconfiguredCareerAi = await request(app)
        .post('/api/career-intelligence/generate')
        .set('Authorization', 'Bearer valid-jwt')
        .send({ capability: 'career_coaching', contextPayload: 'Skills: TypeScript' })
      assert.equal(unconfiguredCareerAi.status, 503)
    }
  )
})
