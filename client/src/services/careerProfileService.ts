import { supabase } from '@/lib/supabase'
import { requireVerifiedUserId } from '@/services/sessionGuard'
import type {
  CareerProfileRecord,
  LinkedInImportPreview,
  LinkedInOAuthStatus,
} from '@/types/careerProfile'
import {
  fromDbCareerProfileRow,
  toDbCareerProfilePayload,
  type DbCareerProfileRow,
} from '@/utils/careerProfileAdapters'

const CAREER_PROFILE_SELECT =
  'id, user_id, headline, summary, current_location, target_roles, target_locations, preferred_work_modes, years_of_experience, linkedin_url, github_url, portfolio_url, skills, education, work_experience, projects, certifications, source_resume_id, ai_extracted_at, ai_extraction_version, created_at, updated_at, source_resume:resumes(id, title, version, file_name, created_at)'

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

export const careerProfileService = {
  async get(userId: string): Promise<CareerProfileRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const [careerRes, userProfileRes] = await Promise.all([
      supabase
        .from('career_profiles')
        .select(CAREER_PROFILE_SELECT)
        .eq('user_id', verifiedUserId)
        .maybeSingle(),
      supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', verifiedUserId)
        .maybeSingle(),
    ])

    if (careerRes.error) {
      throw new Error(`Failed to load career profile: ${careerRes.error.message}`)
    }
    if (userProfileRes.error) {
      throw new Error(`Failed to load account profile: ${userProfileRes.error.message}`)
    }

    return fromDbCareerProfileRow(
      (careerRes.data as DbCareerProfileRow | null) ?? null,
      verifiedUserId,
      {
        fullName: userProfileRes.data?.full_name ?? '',
        avatarUrl: userProfileRes.data?.avatar_url ?? null,
      }
    )
  },

  async save(userId: string, profile: CareerProfileRecord): Promise<CareerProfileRecord> {
    const verifiedUserId = await requireVerifiedUserId(userId)

    const profileUpdates: { full_name?: string | null; avatar_url?: string | null } = {
      full_name: profile.fullName.trim() || null,
      avatar_url: profile.avatarUrl?.trim() || null,
    }

    const { error: userProfileErr } = await supabase
      .from('profiles')
      .update(profileUpdates)
      .eq('id', verifiedUserId)

    if (userProfileErr) {
      throw new Error(`Failed to update personal name/photo: ${userProfileErr.message}`)
    }

    const payload = toDbCareerProfilePayload(profile)

    const { data, error } = await supabase
      .from('career_profiles')
      .upsert(
        {
          ...payload,
          user_id: verifiedUserId,
        },
        { onConflict: 'user_id' }
      )
      .select(CAREER_PROFILE_SELECT)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Unable to save career profile.')
    }

    return fromDbCareerProfileRow(data as DbCareerProfileRow, verifiedUserId, {
      fullName: profileUpdates.full_name,
      avatarUrl: profileUpdates.avatar_url,
    })
  },

  async getLinkedInStatus(): Promise<LinkedInOAuthStatus> {
    const token = await getAccessToken()
    const res = await fetch(`${getApiBaseUrl()}/api/auth/linkedin/status`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    if (!res.ok) {
      throw new Error(`Unable to inspect LinkedIn OAuth configuration (HTTP ${res.status}).`)
    }
    const json = (await res.json()) as LinkedInOAuthStatus & { success: boolean }
    return {
      configured: Boolean(json.configured),
      scopes: Array.isArray(json.scopes) ? json.scopes : ['openid', 'profile', 'email'],
      redirectUri: json.redirectUri ?? null,
      missingEnvVars: Array.isArray(json.missingEnvVars) ? json.missingEnvVars : [],
    }
  },

  async startLinkedInOAuth(): Promise<string> {
    const token = await getAccessToken()
    const res = await fetch(`${getApiBaseUrl()}/api/auth/linkedin/start`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
    const json = (await res.json().catch(() => ({}))) as {
      authorizationUrl?: string
      message?: string
    }
    if (!res.ok || !json.authorizationUrl) {
      throw new Error(
        json.message || `Unable to start LinkedIn OAuth flow (HTTP ${res.status}).`
      )
    }
    return json.authorizationUrl
  },

  async getLinkedInImportPreview(previewCode: string): Promise<LinkedInImportPreview> {
    const token = await getAccessToken()
    const res = await fetch(
      `${getApiBaseUrl()}/api/auth/linkedin/preview/${encodeURIComponent(previewCode)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
    const json = (await res.json().catch(() => ({}))) as {
      preview?: LinkedInImportPreview
      message?: string
    }
    if (!res.ok || !json.preview) {
      throw new Error(json.message || 'LinkedIn import preview expired or could not be loaded.')
    }
    return json.preview
  },
}
