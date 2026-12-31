import crypto from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { env } from '../config/env.js'

const LINKEDIN_DISCOVERY_URL = 'https://www.linkedin.com/oauth/.well-known/openid-configuration'
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000
const PREVIEW_TTL_MS = 5 * 60 * 1000
const DISCOVERY_CACHE_TTL_MS = 60 * 60 * 1000

interface LinkedInDiscoveryMetadata {
  issuer: string
  authorization_endpoint: string
  token_endpoint: string
  userinfo_endpoint: string
  jwks_uri: string
}

interface PendingOAuthState {
  userId: string
  nonce: string
  expiresAt: number
}

export interface LinkedInImportPreview {
  source: 'LinkedIn OpenID Connect'
  importedAt: string
  scopesGranted: string[]
  claims: {
    sub: string
    name: string | null
    givenName: string | null
    familyName: string | null
    email: string | null
    emailVerified: boolean | null
    pictureUrl: string | null
    locale: string | null
  }
  unavailableFields: string[]
}

interface PendingImportPreview {
  userId: string
  preview: LinkedInImportPreview
  expiresAt: number
}

const pendingStates = new Map<string, PendingOAuthState>()
const pendingPreviews = new Map<string, PendingImportPreview>()

let cachedDiscovery: { data: LinkedInDiscoveryMetadata; fetchedAt: number } | null = null
let cachedJwksUri: string | null = null
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null

function pruneExpired(): void {
  const now = Date.now()
  for (const [key, value] of pendingStates.entries()) {
    if (value.expiresAt <= now) pendingStates.delete(key)
  }
  for (const [key, value] of pendingPreviews.entries()) {
    if (value.expiresAt <= now) pendingPreviews.delete(key)
  }
}

export function isLinkedInOAuthConfigured(): boolean {
  return Boolean(
    env.LINKEDIN_CLIENT_ID.trim() &&
      env.LINKEDIN_CLIENT_SECRET.trim() &&
      env.LINKEDIN_REDIRECT_URI.trim()
  )
}

export function getLinkedInConfigSummary() {
  const configured = isLinkedInOAuthConfigured()
  return {
    configured,
    scopes: ['openid', 'profile', 'email'],
    redirectUri: configured ? env.LINKEDIN_REDIRECT_URI : null,
    missingEnvVars: [
      !env.LINKEDIN_CLIENT_ID.trim() ? 'LINKEDIN_CLIENT_ID' : null,
      !env.LINKEDIN_CLIENT_SECRET.trim() ? 'LINKEDIN_CLIENT_SECRET' : null,
      !env.LINKEDIN_REDIRECT_URI.trim() ? 'LINKEDIN_REDIRECT_URI' : null,
    ].filter((v): v is string => Boolean(v)),
  }
}

async function getDiscoveryMetadata(): Promise<LinkedInDiscoveryMetadata> {
  if (cachedDiscovery && Date.now() - cachedDiscovery.fetchedAt < DISCOVERY_CACHE_TTL_MS) {
    return cachedDiscovery.data
  }

  const response = await fetch(LINKEDIN_DISCOVERY_URL, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Unable to fetch LinkedIn OIDC discovery metadata (HTTP ${response.status}).`)
  }

  const json = (await response.json()) as Partial<LinkedInDiscoveryMetadata>
  if (
    !json.issuer ||
    !json.authorization_endpoint ||
    !json.token_endpoint ||
    !json.userinfo_endpoint ||
    !json.jwks_uri
  ) {
    throw new Error('LinkedIn OIDC discovery metadata is incomplete.')
  }

  const metadata: LinkedInDiscoveryMetadata = {
    issuer: json.issuer,
    authorization_endpoint: json.authorization_endpoint,
    token_endpoint: json.token_endpoint,
    userinfo_endpoint: json.userinfo_endpoint,
    jwks_uri: json.jwks_uri,
  }
  cachedDiscovery = { data: metadata, fetchedAt: Date.now() }
  return metadata
}

function getJwks(jwksUri: string) {
  if (cachedJwks && cachedJwksUri === jwksUri) {
    return cachedJwks
  }
  cachedJwksUri = jwksUri
  cachedJwks = createRemoteJWKSet(new URL(jwksUri))
  return cachedJwks
}

export async function createLinkedInAuthorizationUrl(userId: string): Promise<string> {
  if (!isLinkedInOAuthConfigured()) {
    throw new Error('LinkedIn OpenID Connect credentials are not configured on the server.')
  }

  pruneExpired()
  const discovery = await getDiscoveryMetadata()

  const state = crypto.randomBytes(32).toString('base64url')
  const nonce = crypto.randomBytes(32).toString('base64url')

  pendingStates.set(state, {
    userId,
    nonce,
    expiresAt: Date.now() + OAUTH_STATE_TTL_MS,
  })

  const url = new URL(discovery.authorization_endpoint)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', env.LINKEDIN_CLIENT_ID.trim())
  url.searchParams.set('redirect_uri', env.LINKEDIN_REDIRECT_URI.trim())
  url.searchParams.set('state', state)
  url.searchParams.set('scope', 'openid profile email')
  url.searchParams.set('nonce', nonce)

  return url.toString()
}

export function consumeStateForTest(state: string): PendingOAuthState | null {
  pruneExpired()
  const entry = pendingStates.get(state)
  if (!entry) return null
  pendingStates.delete(state)
  if (entry.expiresAt <= Date.now()) return null
  return entry
}

export async function handleLinkedInCallback(params: {
  code?: string
  state?: string
}): Promise<string> {
  if (!isLinkedInOAuthConfigured()) {
    throw new Error('LinkedIn OpenID Connect credentials are not configured.')
  }

  pruneExpired()

  if (!params.state || !params.code) {
    throw new Error('Missing authorization code or state parameter.')
  }

  const pending = pendingStates.get(params.state)
  // Always delete state immediately (single-use CSRF / replay protection)
  pendingStates.delete(params.state)

  if (!pending || pending.expiresAt <= Date.now()) {
    throw new Error('Invalid or expired OAuth state parameter.')
  }

  const discovery = await getDiscoveryMetadata()

  // Exchange authorization code for tokens (server-side only, never logged)
  const tokenBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: env.LINKEDIN_REDIRECT_URI.trim(),
    client_id: env.LINKEDIN_CLIENT_ID.trim(),
    client_secret: env.LINKEDIN_CLIENT_SECRET.trim(),
  })

  const tokenResponse = await fetch(discovery.token_endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: tokenBody.toString(),
  })

  if (!tokenResponse.ok) {
    throw new Error(`LinkedIn token exchange failed (HTTP ${tokenResponse.status}).`)
  }

  const tokenJson = (await tokenResponse.json()) as {
    access_token?: string
    id_token?: string
    scope?: string
  }

  if (!tokenJson.access_token || !tokenJson.id_token) {
    throw new Error('LinkedIn token response did not include an OIDC ID token and access token.')
  }

  // Validate ID token signature, issuer, audience, expiry, and nonce via JWKS
  const jwks = getJwks(discovery.jwks_uri)
  const { payload } = await jwtVerify(tokenJson.id_token, jwks, {
    issuer: discovery.issuer,
    audience: env.LINKEDIN_CLIENT_ID.trim(),
  })

  if (typeof payload.nonce !== 'string' || payload.nonce !== pending.nonce) {
    throw new Error('OIDC ID token nonce validation failed.')
  }

  // Fetch permitted claims from official userinfo endpoint using in-memory access token
  const userinfoResponse = await fetch(discovery.userinfo_endpoint, {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/json',
    },
  })

  if (!userinfoResponse.ok) {
    throw new Error(`LinkedIn userinfo request failed (HTTP ${userinfoResponse.status}).`)
  }

  const userinfo = (await userinfoResponse.json()) as {
    sub?: string
    name?: string
    given_name?: string
    family_name?: string
    email?: string
    email_verified?: boolean
    picture?: string
    locale?: string | { country?: string; language?: string }
  }

  const sub = userinfo.sub || (typeof payload.sub === 'string' ? payload.sub : '')
  if (!sub) {
    throw new Error('LinkedIn userinfo did not return a subject identifier.')
  }

  const localeStr =
    typeof userinfo.locale === 'string'
      ? userinfo.locale
      : userinfo.locale && typeof userinfo.locale === 'object'
        ? [userinfo.locale.language, userinfo.locale.country].filter(Boolean).join('-') || null
        : null

  const preview: LinkedInImportPreview = {
    source: 'LinkedIn OpenID Connect',
    importedAt: new Date().toISOString(),
    scopesGranted: (tokenJson.scope || 'openid profile email').split(/\s+/).filter(Boolean),
    claims: {
      sub,
      name: userinfo.name ?? (typeof payload.name === 'string' ? payload.name : null),
      givenName:
        userinfo.given_name ??
        (typeof payload.given_name === 'string' ? payload.given_name : null),
      familyName:
        userinfo.family_name ??
        (typeof payload.family_name === 'string' ? payload.family_name : null),
      email: userinfo.email ?? (typeof payload.email === 'string' ? payload.email : null),
      emailVerified:
        typeof userinfo.email_verified === 'boolean'
          ? userinfo.email_verified
          : typeof payload.email_verified === 'boolean'
            ? payload.email_verified
            : null,
      pictureUrl:
        userinfo.picture ?? (typeof payload.picture === 'string' ? payload.picture : null),
      locale: localeStr,
    },
    unavailableFields: [
      'headline',
      'linkedin_url',
      'work_experience',
      'education',
      'skills',
      'certifications',
    ],
  }

  const previewCode = crypto.randomBytes(24).toString('base64url')
  pendingPreviews.set(previewCode, {
    userId: pending.userId,
    preview,
    expiresAt: Date.now() + PREVIEW_TTL_MS,
  })

  return previewCode
}

export function consumeLinkedInImportPreview(
  previewCode: string,
  userId: string
): LinkedInImportPreview | null {
  pruneExpired()
  const entry = pendingPreviews.get(previewCode)
  if (!entry) return null
  if (entry.userId !== userId) return null
  pendingPreviews.delete(previewCode)
  if (entry.expiresAt <= Date.now()) return null
  return entry.preview
}
