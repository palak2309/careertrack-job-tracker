import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

const missingVars: string[] = []
if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL')
if (!supabasePublishableKey) missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY')

if (missingVars.length > 0) {
  throw new Error(
    `Missing required Supabase environment variable(s): ${missingVars.join(', ')}. ` +
      'Add them to client/.env.local (see client/.env.example).'
  )
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl as string,
  supabasePublishableKey as string,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  }
)
