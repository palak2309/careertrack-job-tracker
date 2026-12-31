import { Suspense, lazy, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers3,
  Menu,
  Moon,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useMotionPreferences } from '@/hooks/useMotionPreferences'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { BentoProductShowcase } from '@/components/landing/BentoProductShowcase'
import { CareerJourneySequence } from '@/components/landing/CareerJourneySequence'
import { CoachIntelligencePreview } from '@/components/landing/CoachIntelligencePreview'
import { HeroCommandPreview } from '@/components/landing/HeroCommandPreview'
import { FlowRibbonBackground } from '@/components/landing/FlowRibbonBackground'

const StardustBackdrop = lazy(() =>
  import('@/components/landing/StardustBackdrop').then((m) => ({
    default: m.StardustBackdrop,
  }))
)

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'AI Career Coach', href: '#ai-coach' },
]

const STEPS = [
  {
    step: '01',
    title: 'Build your connected career profile.',
    description:
      'Upload PDF or DOCX resumes to your private vault and organize your skills, projects, education, and target role preferences.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Discover, deduplicate, and track opportunities.',
    description:
      'Save roles in Unified Job Discovery, import them into Applications without duplicates, and link companies, recruiters, and interview rounds.',
    icon: Layers3,
  },
  {
    step: '03',
    title: 'Measure gaps and execute your growth plan.',
    description:
      'Inspect deterministic match breakdowns, review conversion analytics, and complete structured milestones in Career Growth Planner.',
    icon: TrendingUp,
  },
]

const COACH_HIGHLIGHTS = [
  {
    title: 'Deterministic match & rubric breakdown',
    detail: 'Evaluate role fit across skills, title, experience, location, work mode, and employment type without penalizing missing fields.',
  },
  {
    title: 'Actionable skill-gap & Growth Planner milestones',
    detail: 'Classify Strong, Needs Verification, and Missing skills across saved jobs and convert gaps into tracked milestones.',
  },
  {
    title: 'Evidence-grounded Copilot preparation',
    detail: 'Assemble structured prompt context strictly from your stored projects and experience; live Gemini generation activates once external keys are connected.',
  },
]

const GLOW_BORDER = 'border-white/10'
const PANEL = `rounded-2xl border ${GLOW_BORDER} bg-white/[0.03] backdrop-blur-sm`
const PILL_PRIMARY = 'rounded-full bg-white px-6 text-[#0c0716] hover:bg-white/90 shadow-[0_0_30px_-6px_rgba(169,139,255,0.4)]'
const PILL_GHOST = 'rounded-full border border-white/15 bg-transparent px-6 text-[#e8e8ee] hover:bg-white/10 hover:text-[#e8e8ee]'
const EYEBROW = 'font-mono text-[11px] uppercase tracking-[0.22em] text-[#a98bff]'

interface RevealProps {
  children: ReactNode
  prefersReducedMotion: boolean
  delayMs?: number
  variant?: 'slide' | 'scale'
  className?: string
}

function Reveal({
  children,
  prefersReducedMotion,
  delayMs = 0,
  variant = 'slide',
  className = '',
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(
    () => prefersReducedMotion || typeof IntersectionObserver === 'undefined'
  )

  useEffect(() => {
    if (prefersReducedMotion || isVisible) return

    const node = ref.current
    if (!node) return

    const checkViewport = () => {
      const rect = node.getBoundingClientRect()
      if (rect.top <= window.innerHeight * 0.96) {
        setIsVisible(true)
        return true
      }
      return false
    }

    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setIsVisible(true)
            observer?.disconnect()
          }
        },
        {
          threshold: 0.01,
          rootMargin: '40px 0px 40px 0px',
        }
      )
      observer.observe(node)
    }

    const onScrollOrResize = () => {
      if (checkViewport()) {
        window.removeEventListener('scroll', onScrollOrResize)
        window.removeEventListener('resize', onScrollOrResize)
        observer?.disconnect()
      }
    }

    const rafId = window.requestAnimationFrame(onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
      observer?.disconnect()
    }
  }, [isVisible, prefersReducedMotion])

  const baseClass = variant === 'scale' ? 'ct-reveal-scale' : 'ct-reveal'

  return (
    <div
      ref={ref}
      data-visible={prefersReducedMotion || isVisible ? 'true' : 'false'}
      style={prefersReducedMotion || !delayMs ? undefined : { transitionDelay: `${delayMs}ms` }}
      className={`${baseClass} ${className}`}
    >
      {children}
    </div>
  )
}

export function LandingPage() {
  const { theme, toggleTheme } = useTheme()
  const { user, session } = useAuth()
  const isAuthenticated = Boolean(user && session)
  const getStartedPath = isAuthenticated ? '/dashboard' : '/signup'
  const { prefersReducedMotion, isDesktop, supportsFinePointer } = useMotionPreferences()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [scrollProgress, setScrollProgress] = useState(0)
  const ctaPointerRef = useRef({ x: 0, y: 0, inside: false })

  const handleCtaPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDesktop || !supportsFinePointer || prefersReducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    ctaPointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      inside: true,
    }
  }

  const handleCtaPointerLeave = () => {
    ctaPointerRef.current.inside = false
  }

  useEffect(() => {
    let rafId = 0

    const updateScrollMetrics = () => {
      rafId = 0
      const currentY = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, currentY / docHeight)) : 0
      setScrollY(currentY)
      setScrollProgress(progress)
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollMetrics)
      }
    }

    updateScrollMetrics()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const isScrolled = scrollY > 12
  const enableParallax = isDesktop && !prefersReducedMotion
  const clampedHeroScroll = enableParallax ? Math.min(scrollY, 720) : 0

  return (
    <div className="min-h-screen bg-[#0c0716] text-[#e8e8ee] flex flex-col font-sans antialiased selection:bg-[#a98bff]/30">
      {/* Navigation */}
      <header
        className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
          isScrolled
            ? 'border-white/10 bg-[#0c0716]/85 backdrop-blur-xl'
            : 'border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <span className="text-[15px] font-semibold tracking-tight text-[#f5f5f7]">
              CareerTrack
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Landing navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-[#9a9aa6] transition-colors hover:text-[#f5f5f7]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-full text-[#9a9aa6] hover:bg-white/10 hover:text-[#f5f5f7]"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              )}
            </Button>
            {isAuthenticated ? (
              <Button asChild size="sm" className={`h-9 ${PILL_PRIMARY}`}>
                <Link to="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-full px-4 text-[#e8e8ee] hover:bg-white/10 hover:text-[#f5f5f7]"
                >
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm" className={`h-9 px-5 ${PILL_PRIMARY}`}>
                  <Link to="/signup">
                    Get Started
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-full text-[#9a9aa6] hover:bg-white/10 hover:text-[#f5f5f7]"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              )}
            </Button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e8e8ee] transition-colors hover:bg-white/10"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.65} />
              )}
            </button>
          </div>
        </div>

        {/* Scroll progress */}
        <div className="h-px w-full overflow-hidden bg-transparent" aria-hidden="true">
          <div
            className="h-full origin-left bg-gradient-to-r from-[#8f72c7] via-[#a98bff] to-[#f08ca8] transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#0c0716]/95 px-4 py-4 backdrop-blur-xl md:hidden">
            <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm text-[#9a9aa6] transition-colors hover:bg-white/5 hover:text-[#f5f5f7]"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                {isAuthenticated ? (
                  <Button asChild className={`w-full ${PILL_PRIMARY}`}>
                    <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                      Open Dashboard
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild variant="outline" className={`w-full ${PILL_GHOST}`}>
                      <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                        Sign In
                      </Link>
                    </Button>
                    <Button asChild className={`w-full ${PILL_PRIMARY}`}>
                      <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                        Get Started
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <FlowRibbonBackground enabled={!prefersReducedMotion} />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[120%] bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(143,114,199,0.22),transparent_70%),radial-gradient(ellipse_40%_30%_at_75%_40%,rgba(184,59,100,0.12),transparent_70%)]"
            aria-hidden="true"
          />
          {/* Faint grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:96px_96px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]"
            style={
              enableParallax
                ? { transform: `translate3d(0, ${clampedHeroScroll * 0.08}px, 0)` }
                : undefined
            }
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-24 lg:px-8 lg:pt-32">
            <div className="mx-auto max-w-4xl space-y-7 text-center">
              <div
                className="ct-hero-reveal inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs text-[#e9defa] backdrop-blur"
                style={prefersReducedMotion ? undefined : { animationDelay: '0ms' }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#a98bff] shadow-[0_0_8px_#a98bff]" aria-hidden="true" />
                <span>One workspace. Every application. Every opportunity.</span>
              </div>

              <h1
                className="ct-hero-reveal text-5xl font-semibold leading-[1.02] tracking-[-0.03em] text-[#f5f5f7] sm:text-7xl lg:text-[5.5rem]"
                style={prefersReducedMotion ? undefined : { animationDelay: '80ms' }}
              >
                Your Career Journey,{' '}
                <span className="block bg-gradient-to-b from-[#f5f5f7] via-[#e9defa] to-[#a98bff] bg-clip-text text-transparent sm:inline">
                  All in One Place.
                </span>
              </h1>

              <p
                className="ct-hero-reveal mx-auto max-w-2xl text-base leading-relaxed text-[#9a9aa6] sm:text-lg"
                style={prefersReducedMotion ? undefined : { animationDelay: '150ms' }}
              >
                Discover opportunities, manage applications, build a stronger resume and prepare for
                your next career move — all from one platform.
              </p>

              <div
                className="ct-hero-reveal flex flex-wrap items-center justify-center gap-3 pt-2"
                style={prefersReducedMotion ? undefined : { animationDelay: '220ms' }}
              >
                <Button asChild size="lg" className={`h-12 ${PILL_PRIMARY}`}>
                  <Link to={getStartedPath}>
                    {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className={`h-12 ${PILL_GHOST}`}>
                  <a href="#features">Explore Capabilities</a>
                </Button>
              </div>

              <div
                className="ct-hero-reveal flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs text-[#9a9aa6]"
                style={prefersReducedMotion ? undefined : { animationDelay: '280ms' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#a98bff]" strokeWidth={1.75} />
                  Pipeline &amp; interview tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#a98bff]" strokeWidth={1.75} />
                  Versioned resume library
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#a98bff]" strokeWidth={1.75} />
                  Deterministic match &amp; prep tools
                </span>
              </div>
            </div>

            <div
              className="ct-hero-reveal mt-16 sm:mt-20"
              style={prefersReducedMotion ? undefined : { animationDelay: '240ms' }}
            >
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-2 shadow-[0_40px_120px_-30px_rgba(143,114,199,0.28)]">
                <HeroCommandPreview
                  scrollSettle={Math.min(1, clampedHeroScroll / 260)}
                  enableMotion={enableParallax}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Scroll-driven journey */}
        <CareerJourneySequence
          prefersReducedMotion={prefersReducedMotion}
          isDesktop={isDesktop}
        />

        {/* Product architecture */}
        <section id="features" className="relative overflow-hidden scroll-mt-20 border-t border-white/10 py-20 sm:py-28">
          <FlowRibbonBackground
            enabled={!prefersReducedMotion}
            className="opacity-70 -scale-x-100"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal
              prefersReducedMotion={prefersReducedMotion}
              className="grid grid-cols-1 items-end gap-6 border-b border-white/10 pb-12 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-7">
                <p className={EYEBROW}>01 · Product Architecture</p>
                <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#f5f5f7] sm:text-6xl">
                  Four connected pillars inside one editorial workspace
                </h2>
              </div>
              <p className="text-base leading-relaxed text-[#9a9aa6] lg:col-span-5">
                Explore how Job Discovery, your Connected Career Profile, Private Resume Vault, and
                Career Intelligence operate together on one verified data model.
              </p>
            </Reveal>

            <Reveal prefersReducedMotion={prefersReducedMotion} delayMs={80} className="mt-12">
              <BentoProductShowcase />
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative overflow-hidden scroll-mt-20 border-t border-white/10 py-20 sm:py-28">
          <FlowRibbonBackground
            enabled={!prefersReducedMotion}
            className="opacity-45"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal
              prefersReducedMotion={prefersReducedMotion}
              className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-7">
                <Badge
                  variant="outline"
                  className="rounded-full border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#a98bff]"
                >
                  02 · How It Works
                </Badge>
                <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#f5f5f7] sm:text-6xl">
                  Three connected steps from profile to offer
                </h2>
              </div>
              <p className="text-base leading-relaxed text-[#9a9aa6] lg:col-span-5">
                A structured, repeatable loop connecting your resume vault, job discovery,
                application CRM, and skill-gap growth milestones.
              </p>
            </Reveal>

            <div className="relative mt-16">
              {/* Desktop connecting line */}
              <Reveal
                prefersReducedMotion={prefersReducedMotion}
                className="pointer-events-none mb-6 hidden px-10 lg:block"
              >
                <div className="relative flex items-center justify-between">
                  <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
                  <div className="ct-workflow-line absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-[#8f72c7] via-[#a98bff] to-[#f08ca8]/40" />
                  {STEPS.map((s) => (
                    <span
                      key={s.step}
                      className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#140f22] font-mono text-[11px] font-semibold text-[#e8e8ee]"
                    >
                      {s.step}
                    </span>
                  ))}
                </div>
              </Reveal>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {STEPS.map((item, index) => {
                  const Icon = item.icon
                  return (
                    <Reveal
                      key={item.step}
                      prefersReducedMotion={prefersReducedMotion}
                      delayMs={index * 90}
                      className="flex h-full"
                    >
                      <Card className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#a98bff]/20 bg-[rgba(20,15,34,0.52)] text-[#e8e8ee] shadow-none backdrop-blur-sm sm:backdrop-blur-md transition-[transform,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-[#a98bff]/35 hover:bg-[rgba(20,15,34,0.62)] motion-reduce:hover:translate-y-0">
                        <CardHeader className="space-y-0 p-7 pb-5">
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#a98bff]">
                              <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={1.6} />
                            </span>
                            <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#9a9aa6]">
                              STEP {item.step}
                            </span>
                          </div>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col gap-3 px-7 pb-7 pt-0">
                          <h3 className="text-xl font-semibold leading-snug tracking-tight text-[#f5f5f7]">
                            {item.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#9a9aa6]">
                            {item.description}
                          </p>
                        </CardContent>
                      </Card>
                    </Reveal>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* AI Career Coach */}
        <section id="ai-coach" className="relative overflow-hidden scroll-mt-20 border-t border-white/10 py-20 sm:py-28">
          <FlowRibbonBackground
            enabled={!prefersReducedMotion}
            className="opacity-65"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <Reveal prefersReducedMotion={prefersReducedMotion} className="space-y-6 lg:col-span-6">
                <Badge
                  variant="outline"
                  className="rounded-full border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#a98bff]"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.65} />
                  03 · Career Intelligence
                </Badge>
                <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#f5f5f7] sm:text-5xl">
                  Turn job descriptions into an evidence-grounded prep plan
                </h2>
                <p className="text-base leading-relaxed text-[#9a9aa6]">
                  CareerTrack&apos;s Career Intelligence Centre connects your profile, resume
                  vault, and discovered jobs—delivering deterministic matching, skill-gap
                  classification, and Growth Planner milestones without fabricated claims.
                </p>

                <ul className="space-y-4 pt-2">
                  {COACH_HIGHLIGHTS.map((item) => (
                    <li key={item.title} className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#a98bff]/30 bg-[#a98bff]/10 text-[#a98bff]">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#f5f5f7]">{item.title}</p>
                        <p className="mt-1 text-sm text-[#9a9aa6]">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="pt-3">
                  <Button asChild size="lg" className={`h-12 ${PILL_PRIMARY}`}>
                    <Link to={isAuthenticated ? '/career-intelligence' : '/signup'}>
                      {isAuthenticated ? 'Open Career Intelligence' : 'Explore Career Intelligence'}
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                  </Button>
                </div>
              </Reveal>

              <Reveal prefersReducedMotion={prefersReducedMotion} delayMs={100} className="lg:col-span-6">
                <div className={`${PANEL} p-3`}>
                  <CoachIntelligencePreview />
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-white/10 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal prefersReducedMotion={prefersReducedMotion} variant="scale">
              <div
                onPointerMove={handleCtaPointerMove}
                onPointerLeave={handleCtaPointerLeave}
                className="relative overflow-hidden rounded-3xl border border-[#a98bff]/25 bg-[rgba(12,7,22,0.58)] px-6 py-16 text-center shadow-[0_40px_120px_-40px_rgba(143,114,199,0.32)] backdrop-blur-sm sm:backdrop-blur-md sm:px-14 sm:py-24"
              >
                <FlowRibbonBackground
                  enabled={!prefersReducedMotion}
                  className="opacity-45 -scale-x-100"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_100%,rgba(143,114,199,0.22),transparent_70%)]"
                  aria-hidden="true"
                />
                <Suspense fallback={null}>
                  <StardustBackdrop
                    text="CAREER TRACK"
                    reducedMotion={prefersReducedMotion}
                    compact={!isDesktop}
                    pointerRef={ctaPointerRef}
                  />
                </Suspense>
                <div className="relative z-10 mx-auto max-w-2xl space-y-6">
                  <p className={EYEBROW}>04 · Begin Your Workspace</p>
                  <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#f5f5f7] sm:text-6xl">
                    Take control of your career journey.
                  </h2>
                  <p className="text-base leading-relaxed text-[#9a9aa6] sm:text-lg">
                    Open your CareerTrack command center to organize applications, track interview
                    rounds, manage resumes, and execute your growth plan.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Button asChild size="lg" className={`h-12 ${PILL_PRIMARY}`}>
                      <Link to={getStartedPath}>
                        {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <BrandMark size="sm" />
                <span className="text-[15px] font-semibold tracking-tight text-[#f5f5f7]">
                  CareerTrack
                </span>
              </Link>
              <p className="text-sm text-[#6b6b78]">
                One workspace. Every application. Every opportunity.
              </p>
            </div>

            <nav
              className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#9a9aa6]"
              aria-label="Footer navigation"
            >
              <a href="#features" className="transition-colors hover:text-[#f5f5f7]">
                Features
              </a>
              <a href="#how-it-works" className="transition-colors hover:text-[#f5f5f7]">
                How It Works
              </a>
              <a href="#ai-coach" className="transition-colors hover:text-[#f5f5f7]">
                AI Career Coach
              </a>
              <Link to="/dashboard" className="transition-colors hover:text-[#f5f5f7]">
                Dashboard
              </Link>
              <Link to={getStartedPath} className="transition-colors hover:text-[#f5f5f7]">
                {isAuthenticated ? 'Workspace' : 'Get Started'}
              </Link>
            </nav>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#6b6b78] sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; {new Date().getFullYear()} CareerTrack. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy" className="transition-colors hover:text-[#f5f5f7]">
                Privacy Policy
              </Link>
              <Link to="/terms" className="transition-colors hover:text-[#f5f5f7]">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}