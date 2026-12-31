import assert from 'node:assert/strict'
import test from 'node:test'

process.env.SUPABASE_URL ??= 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key'

const { env } = await import('../src/config/env.js')
const { PublicFeedJobProvider, getJobSourceProvider } = await import(
  '../src/services/jobSources/jobSourceAdapters.js'
)

test('Unconfigured external job providers return 503 without scraping', async () => {
  for (const key of ['linkedin', 'wellfound', 'internshala'] as const) {
    const provider = getJobSourceProvider(key)
    assert.ok(provider)
    assert.equal(provider.getStatus().configured, false)

    await assert.rejects(
      () => provider.search({ keywords: 'engineer' }),
      (err: { statusCode?: number }) => err.statusCode === 503
    )
  }
})

test('PublicFeedJobProvider returns 503 when PUBLIC_JOB_FEED_URL is empty', async () => {
  const originalUrl = env.PUBLIC_JOB_FEED_URL
  env.PUBLIC_JOB_FEED_URL = ''

  try {
    const provider = new PublicFeedJobProvider()
    assert.equal(provider.isConfigured(), false)

    await assert.rejects(
      () => provider.search({}),
      (err: { statusCode?: number }) => err.statusCode === 503
    )
  } finally {
    env.PUBLIC_JOB_FEED_URL = originalUrl
  }
})

test('PublicFeedJobProvider normalizes JSON feed, deduplicates, drops malformed items, and paginates', async () => {
  const originalUrl = env.PUBLIC_JOB_FEED_URL
  const originalFetch = globalThis.fetch
  env.PUBLIC_JOB_FEED_URL = 'https://jobs.example.com/feed.json'

  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        jobs: [
          {
            id: '101',
            title: 'Senior TypeScript Engineer',
            company_name: 'Acme Labs',
            url: 'https://jobs.example.com/roles/101?utm_source=rss',
            location: 'Remote',
            workMode: 'Remote',
            tags: ['TypeScript', 'PostgreSQL'],
          },
          // Duplicate by canonical URL
          {
            id: '101-dup',
            title: 'Senior TypeScript Engineer',
            company_name: 'Acme Labs',
            url: 'https://jobs.example.com/roles/101',
          },
          // Malformed record missing title -> must be dropped
          {
            id: 'bad-record',
            company_name: 'Broken Corp',
            description: 'Missing title',
          },
          {
            id: '102',
            title: 'Frontend Platform Engineer',
            company_name: 'Northstar',
            url: 'https://jobs.example.com/roles/102',
            location: 'Bengaluru',
            workMode: 'Hybrid',
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )) as typeof fetch

  try {
    const provider = new PublicFeedJobProvider()
    const page1 = await provider.search({ page: 1, pageSize: 1 })
    assert.equal(page1.totalCount, 2)
    assert.equal(page1.jobs.length, 1)
    assert.equal(page1.hasMore, true)
    assert.equal(page1.jobs[0]?.jobTitle, 'Senior TypeScript Engineer')
    assert.equal(page1.jobs[0]?.canonicalUrl, 'https://jobs.example.com/roles/101')

    const page2 = await provider.search({ page: 2, pageSize: 1 })
    assert.equal(page2.jobs.length, 1)
    assert.equal(page2.hasMore, false)
    assert.equal(page2.jobs[0]?.jobTitle, 'Frontend Platform Engineer')
  } finally {
    env.PUBLIC_JOB_FEED_URL = originalUrl
    globalThis.fetch = originalFetch
  }
})

test('PublicFeedJobProvider parses RSS/Atom XML feeds and strips HTML', async () => {
  const originalUrl = env.PUBLIC_JOB_FEED_URL
  const originalFetch = globalThis.fetch
  env.PUBLIC_JOB_FEED_URL = 'https://jobs.example.com/feed.xml'

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <item>
          <guid>rss-1</guid>
          <title><![CDATA[Backend Node.js Developer]]></title>
          <company>Verdant Systems</company>
          <link>https://jobs.example.com/rss-1</link>
          <description><![CDATA[<p>Build <strong>Express</strong> APIs.</p>]]></description>
          <location>Remote</location>
        </item>
        <item>
          <guid>rss-bad</guid>
          <company>No Title Inc</company>
        </item>
      </channel>
    </rss>`

  globalThis.fetch = (async () =>
    new Response(xml, { status: 200, headers: { 'content-type': 'application/rss+xml' } })) as typeof fetch

  try {
    const provider = new PublicFeedJobProvider()
    const result = await provider.search({ keywords: 'node.js' })
    assert.equal(result.totalCount, 1)
    assert.equal(result.jobs[0]?.jobTitle, 'Backend Node.js Developer')
    assert.equal(result.jobs[0]?.companyName, 'Verdant Systems')
    assert.equal(result.jobs[0]?.description, 'Build Express APIs.')
  } finally {
    env.PUBLIC_JOB_FEED_URL = originalUrl
    globalThis.fetch = originalFetch
  }
})

test('PublicFeedJobProvider handles upstream HTTP errors and fetch timeouts cleanly', async () => {
  const originalUrl = env.PUBLIC_JOB_FEED_URL
  const originalFetch = globalThis.fetch
  env.PUBLIC_JOB_FEED_URL = 'https://jobs.example.com/feed.json'

  try {
    const provider = new PublicFeedJobProvider()

    globalThis.fetch = (async () => new Response('Service Down', { status: 503 })) as typeof fetch
    await assert.rejects(
      () => provider.search({}),
      (err: { statusCode?: number }) => err.statusCode === 502
    )

    globalThis.fetch = (async () => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError')
    }) as typeof fetch
    await assert.rejects(
      () => provider.search({}),
      (err: { statusCode?: number }) => err.statusCode === 502
    )
  } finally {
    env.PUBLIC_JOB_FEED_URL = originalUrl
    globalThis.fetch = originalFetch
  }
})
