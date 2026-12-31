import { supabase } from '@/lib/supabase'

/**
 * Verifies the active Supabase Auth session matches the expected user ID
 * before executing user-owned database mutations.
 */
export async function requireVerifiedUserId(expectedUserId: string): Promise<string> {
  if (!expectedUserId) {
    throw new Error('Authentication is required.')
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user || data.user.id !== expectedUserId) {
    throw new Error('Your session could not be verified. Please sign in again.')
  }

  return data.user.id
}
