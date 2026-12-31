import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env.js'

export const supabase: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
)

export function createUserSupabaseClient(authorizationOrToken: string): SupabaseClient {
  const token = authorizationOrToken.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    throw new Error('A valid Bearer access token is required to create a user-scoped Supabase client.')
  }

  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  })
}
