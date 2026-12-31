import { useEffect, useState } from 'react'

export interface MotionPreferences {
  prefersReducedMotion: boolean
  isDesktop: boolean
  supportsFinePointer: boolean
}

/** Reactive media-query hook for reduced motion, desktop width, and fine pointer capability. */
export function useMotionPreferences(): MotionPreferences {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  )
  const [supportsFinePointer, setSupportsFinePointer] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : false
  )

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktopQuery = window.matchMedia('(min-width: 1024px)')
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')

    const handleMotion = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    const handleDesktop = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    const handlePointer = (e: MediaQueryListEvent) => setSupportsFinePointer(e.matches)

    motionQuery.addEventListener('change', handleMotion)
    desktopQuery.addEventListener('change', handleDesktop)
    pointerQuery.addEventListener('change', handlePointer)

    return () => {
      motionQuery.removeEventListener('change', handleMotion)
      desktopQuery.removeEventListener('change', handleDesktop)
      pointerQuery.removeEventListener('change', handlePointer)
    }
  }, [])

  return { prefersReducedMotion, isDesktop, supportsFinePointer }
}
