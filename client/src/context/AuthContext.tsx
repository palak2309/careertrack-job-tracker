import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { AuthContext } from '@/context/authContextObject'
import { supabase } from '@/lib/supabase'
import { authService } from '@/services/authService'
import type { UserProfile } from '@/types'

const RECOVERY_STORAGE_KEY = 'careertrack.auth.recovery'

function readRecoveryFlag(): boolean {
  try {
    return window.sessionStorage.getItem(RECOVERY_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function writeRecoveryFlag(active: boolean): void {
  try {
    if (active) {
      window.sessionStorage.setItem(RECOVERY_STORAGE_KEY, 'true')
    } else {
      window.sessionStorage.removeItem(RECOVERY_STORAGE_KEY)
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProfileLoading, setIsProfileLoading] = useState(false)
  const [authEvent, setAuthEvent] = useState<AuthChangeEvent | null>(null)
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(readRecoveryFlag)

  const markRecoveryMode = useCallback(() => {
    writeRecoveryFlag(true)
    setIsRecoveryMode(true)
  }, [])

  const clearRecoveryMode = useCallback(() => {
    writeRecoveryFlag(false)
    setIsRecoveryMode(false)
  }, [])

  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return

      setAuthEvent(event)
      setSession(nextSession)
      setUser(nextSession?.user ?? null)

      if (event === 'PASSWORD_RECOVERY') {
        writeRecoveryFlag(true)
        setIsRecoveryMode(true)
      } else if (event === 'SIGNED_OUT') {
        writeRecoveryFlag(false)
        setIsRecoveryMode(false)
        setProfile(null)
        queryClient.clear()
      }

      setIsLoading(false)
    })

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return
        if (error) {
          setSession(null)
          setUser(null)
          setProfile(null)
        } else {
          setSession(data.session)
          setUser(data.session?.user ?? null)
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false)
        }
      })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [queryClient])

  const currentUserId = user?.id ?? null

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    if (!currentUserId) {
      setProfile(null)
      return null
    }

    setIsProfileLoading(true)
    try {
      const loaded = await authService.fetchOwnProfile(currentUserId)
      setProfile(loaded)
      return loaded
    } catch {
      return null
    } finally {
      setIsProfileLoading(false)
    }
  }, [currentUserId])

  // Load RLS-scoped profile outside `onAuthStateChange` to prevent auth lock deadlocks
  useEffect(() => {
    let active = true
    const currentUserId = user?.id
    const currentToken = session?.access_token

    if (!currentUserId || !currentToken) {
      return
    }

    void Promise.resolve().then(async () => {
      if (!active) return
      setIsProfileLoading(true)
      try {
        const loaded = await authService.fetchOwnProfile(currentUserId)
        if (active) {
          setProfile(loaded)
        }
      } catch {
        if (active) {
          setProfile(null)
        }
      } finally {
        if (active) {
          setIsProfileLoading(false)
        }
      }
    })

    return () => {
      active = false
    }
  }, [user?.id, session?.access_token])

  const signOut = useCallback(async () => {
    writeRecoveryFlag(false)
    setIsRecoveryMode(false)
    try {
      await supabase.auth.signOut()
    } finally {
      queryClient.clear()
      setSession(null)
      setUser(null)
      setProfile(null)
      setAuthEvent('SIGNED_OUT')
    }
  }, [queryClient])

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        isProfileLoading,
        authEvent,
        isRecoveryMode,
        clearRecoveryMode,
        markRecoveryMode,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
