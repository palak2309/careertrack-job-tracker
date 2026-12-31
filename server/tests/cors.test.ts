import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test from 'node:test'

process.env.SUPABASE_URL ??= 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'
process.env.CLIENT_URL = 'http://localhost:5173, https://app.careertrack.example/'

const { createApp } = await import('../src/app.js')
const { env } = await import('../src/config/env.js')

test('CORS allows configured comma-separated origins, rejects unknown origins, and preserves auth', async () => {
  assert.deepEqual(env.ALLOWED_ORIGINS, [
    'http://localhost:5173',
    'https://app.careertrack.example',
  ])

  const app = createApp()
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })

  try {
    const { port } = server.address() as AddressInfo
    const baseUrl = `http://127.0.0.1:${port}`

    // 1. Allowed primary origin
    const allowed1 = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    })
    assert.equal(allowed1.status, 200)
    assert.equal(allowed1.headers.get('access-control-allow-origin'), 'http://localhost:5173')

    // 2. Allowed secondary origin
    const allowed2 = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://app.careertrack.example' },
    })
    assert.equal(allowed2.status, 200)
    assert.equal(
      allowed2.headers.get('access-control-allow-origin'),
      'https://app.careertrack.example'
    )

    // 3. Disallowed origin must not receive Access-Control-Allow-Origin
    const rejected = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' },
    })
    assert.equal(rejected.headers.get('access-control-allow-origin'), null)

    // 4. Existing authentication middleware remains enforced
    const unauthMe = await fetch(`${baseUrl}/api/auth/me`)
    assert.equal(unauthMe.status, 401)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()))
    })
  }
})
