import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { RouteLoadingFallback } from '@/components/ui/PageFallback'
import { useAuth } from '@/hooks/useAuth'

function getSafeRedirectPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof (state as { from?: unknown }).from === 'object' &&
    (state as { from?: unknown }).from !== null
  ) {
    const from = (state as { from: { pathname?: string; search?: string; hash?: string } }).from
    const pathname = typeof from.pathname === 'string' ? from.pathname : ''
    if (pathname.startsWith('/') && !pathname.startsWith('//')) {
      return `${pathname}${from.search ?? ''}${from.hash ?? ''}`
    }
  }
  return '/dashboard'
}

/**
 * Protects private workspace routes. Waits until auth initialization completes
 * before rendering children or redirecting unauthenticated visitors to `/login`.
 */
export function ProtectedRoute() {
  const { user, session, isLoading, isRecoveryMode } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <RouteLoadingFallback />
  }

  if (!session || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (isRecoveryMode) {
    return <Navigate to="/reset-password" replace />
  }

  return <Outlet />
}

/**
 * Prevents already-authenticated users from visiting `/login`, `/signup`,
 * or `/forgot-password`, redirecting them cleanly to their intended destination.
 */
export function PublicOnlyRoute() {
  const { user, session, isLoading, isRecoveryMode } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <RouteLoadingFallback />
  }

  if (session && user && !isRecoveryMode) {
    const destination = getSafeRedirectPath(location.state)
    return <Navigate to={destination} replace />
  }

  return <Outlet />
}
