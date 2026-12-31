import { useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, LogOut, ShieldCheck, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { authService, type BackendAuthMeResponse } from '@/services/authService'

export function SettingsPage() {
  const navigate = useNavigate()
  const { user, session, profile, isProfileLoading, refreshProfile, signOut } = useAuth()

  const [editedFullName, setEditedFullName] = useState<string | null>(null)
  const [editedTimezone, setEditedTimezone] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const fullName = editedFullName ?? profile?.full_name ?? ''
  const timezone = editedTimezone ?? profile?.timezone ?? 'Asia/Kolkata'

  const [backendStatus, setBackendStatus] = useState<
    | { state: 'idle' }
    | { state: 'loading' }
    | { state: 'verified'; data: BackendAuthMeResponse['data'] }
    | { state: 'error'; message: string }
  >({ state: 'idle' })

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!user?.id || isSaving) return

    const trimmedName = fullName.trim()
    const trimmedTimezone = timezone.trim() || 'Asia/Kolkata'

    if (trimmedName.length < 2) {
      setSaveFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' })
      return
    }

    setIsSaving(true)
    setSaveFeedback(null)

    try {
      await authService.updateOwnProfile(user.id, {
        full_name: trimmedName,
        timezone: trimmedTimezone,
      })
      await refreshProfile()
      setEditedFullName(null)
      setEditedTimezone(null)
      setSaveFeedback({ type: 'success', text: 'Profile updated in PostgreSQL via RLS.' })
    } catch (err) {
      setSaveFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update your profile.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleVerifyBackendSession = async () => {
    if (!session?.access_token) return
    setBackendStatus({ state: 'loading' })
    try {
      const verified = await authService.verifySessionWithBackend(session.access_token)
      setBackendStatus({ state: 'verified', data: verified })
    } catch (err) {
      setBackendStatus({
        state: 'error',
        message: err instanceof Error ? err.message : 'Backend verification request failed.',
      })
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="default" className="font-mono text-[11px]">
              Phase 3 · Account &amp; Session
            </Badge>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-foreground leading-[1.08]">
              Account &amp; Workspace Settings
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Manage your verified Supabase profile and inspect your active Express JWT authentication state.
            </p>
          </div>

          <Button type="button" variant="outline" onClick={handleSignOut} className="shrink-0">
            <LogOut className="h-4 w-4" strokeWidth={1.65} />
            Sign Out
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border/70 pb-4">
            <p className="font-mono text-[11px] text-muted-foreground">public.profiles</p>
            <CardTitle className="mt-1">Personal Profile</CardTitle>
            <CardDescription>
              Read and updated strictly for your authenticated user ID under Row Level Security.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5">
            {isProfileLoading && !profile ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading your profile record...</span>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {saveFeedback && (
                  <div
                    role="status"
                    className={`flex items-start gap-2.5 rounded-[var(--radius-control)] border p-3 text-xs ${
                      saveFeedback.type === 'error'
                        ? 'border-destructive/40 bg-destructive/10 text-destructive'
                        : 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 text-foreground'
                    }`}
                  >
                    {saveFeedback.type === 'error' ? (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--brand-teal)]" />
                    )}
                    <span>{saveFeedback.text}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="settings-email">Verified email</Label>
                  <Input
                    id="settings-email"
                    type="email"
                    value={profile?.email ?? user?.email ?? ''}
                    disabled
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-fullname">Full name</Label>
                  <Input
                    id="settings-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setEditedFullName(e.target.value)}
                    disabled={isSaving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-timezone">Timezone</Label>
                  <Input
                    id="settings-timezone"
                    type="text"
                    value={timezone}
                    onChange={(e) => setEditedTimezone(e.target.value)}
                    disabled={isSaving}
                    placeholder="Asia/Kolkata"
                  />
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Profile Changes
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border/70 pb-4">
            <p className="font-mono text-[11px] text-muted-foreground">Express JWT Verification</p>
            <CardTitle className="mt-1">Session Security</CardTitle>
            <CardDescription>
              Verify your Supabase access JWT with the Express API (`/api/auth/me`).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-5 space-y-4">
            <div className="space-y-2 rounded-[var(--radius-control)] border border-border bg-secondary/50 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">User ID</span>
                <span className="font-mono text-foreground truncate max-w-[200px]">
                  {user?.id ?? '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Email confirmed</span>
                <span className="font-medium text-foreground">
                  {user?.email_confirmed_at ? 'Confirmed' : 'Pending'}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleVerifyBackendSession}
              disabled={backendStatus.state === 'loading' || !session?.access_token}
            >
              {backendStatus.state === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.75} />
              )}
              Verify Session with Backend (/api/auth/me)
            </Button>

            {backendStatus.state === 'verified' && (
              <div className="rounded-[var(--radius-control)] border border-[var(--brand-teal)]/35 bg-[var(--brand-teal)]/10 p-3 text-xs space-y-1">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <UserCheck className="h-4 w-4 text-[var(--brand-teal)]" />
                  <span>JWT verified by Express backend</span>
                </div>
                <p className="text-muted-foreground">
                  Profile synced: {backendStatus.data.profile.full_name || backendStatus.data.user.email}
                </p>
              </div>
            )}

            {backendStatus.state === 'error' && (
              <div className="rounded-[var(--radius-control)] border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                {backendStatus.message}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
