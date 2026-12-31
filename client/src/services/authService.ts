import { supabase } from '@/lib/supabase'
import { ApiError } from '@/services/apiClient'
import type { UserProfile } from '@/types'

const AUTH_API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:5000'

export interface BackendAuthMeResponse {
  success: true
  data: {
    user: {
      id: string
      email: string | null
      emailConfirmedAt: string | null
    }
    profile: UserProfile
  }
}

export function mapAuthErrorMessage(error: unknown, fallback = 'Authentication request failed.'): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : ''

  const normalized = message.toLowerCase()
  if (!normalized) return fallback

  if (normalized.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.'
  }
  if (normalized.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox or request a new verification link below.'
  }
  if (normalized.includes('user already registered') || normalized.includes('already exists')) {
    return 'An account with this email address already exists. Try signing in or resetting your password.'
  }
  if (normalized.includes('password should be at least') || normalized.includes('weak password')) {
    return 'Please choose a stronger password meeting all security requirements.'
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests') || normalized.includes('429')) {
    return 'Too many requests right now. Please wait a moment before trying again.'
  }
  if (normalized.includes('expired') || normalized.includes('otp_expired')) {
    return 'This verification or recovery link has expired or was already used. Request a fresh link to continue.'
  }
  if (normalized.includes('same password') || normalized.includes('different from the old password')) {
    return 'Your new password must be different from your current password.'
  }
  if (normalized.includes('auth session missing')) {
    return 'No active authentication session found. Please sign in or request a new link.'
  }
  if (normalized.includes('failed to fetch') || normalized.includes('network')) {
    return 'Unable to reach the authentication service. Check your connection and try again.'
  }

  return message
}

export const authService = {
  getEmailRedirectUrl(path = '/auth/callback'): string {
    return `${window.location.origin}${path}`
  },

  async fetchOwnProfile(userId: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, timezone, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    return data
  },

  async updateOwnProfile(
    userId: string,
    updates: { full_name?: string | null; timezone?: string }
  ): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('id, email, full_name, avatar_url, timezone, created_at, updated_at')
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return data
  },

  async verifySessionWithBackend(accessToken: string): Promise<BackendAuthMeResponse['data']> {
    const response = await fetch(`${AUTH_API_BASE}/api/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      credentials: 'include',
    })

    if (!response.ok) {
      let message = `Backend session verification failed (${response.status})`
      try {
        const body = (await response.json()) as { error?: { message?: string } }
        if (body?.error?.message) {
          message = body.error.message
        }
      } catch {
        // ignore JSON parse failure
      }
      throw new ApiError(message, response.status)
    }

    const payload = (await response.json()) as BackendAuthMeResponse
    return payload.data
  },
}
