import { createContext } from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import type { UserProfile } from '@/types'

export interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isProfileLoading: boolean
  authEvent: AuthChangeEvent | null
  isRecoveryMode: boolean
  clearRecoveryMode: () => void
  markRecoveryMode: () => void
  refreshProfile: () => Promise<UserProfile | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
