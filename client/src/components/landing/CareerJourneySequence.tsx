import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  Award,
  Briefcase,
  Compass,
  FileText,
  Layers3,
  MessageSquareMore,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

gsap.registerPlugin(ScrollTrigger)

const TOTAL_FRAMES = 75
const KEYFRAME_INDICES = [0, 15, 30, 45, 60, 74]

function getFrameUrl(index: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, index))
  return `/frames/journey/frame-${String(clamped + 1).padStart(3, '0')}.webp`
}

interface JourneyScene {
  id: string
  number: string
  label: string
  headline: string
  description: string
  primaryFeature: string
  secondaryFeature: string
  metricBadge: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  keyframeIndex: number
}

const JOURNEY_SCENES: JourneyScene[] = [
  {
    id: 'discover',
    number: '01',
    label: 'DISCOVER',
    headline: 'Spot high-fit internships and roles before deadlines pass.',
    description:
      'Start with clarity. Curate relevant opportunities, filter by work mode, and organize target companies in one calm workspace.',
    primaryFeature: 'Internship Discovery',
    secondaryFeature: 'Company Directory',
    metricBadge: 'Curated Job Pipeline',
    icon: Compass,
    keyframeIndex: 0,
  },
  {
    id: 'build',
    number: '02',
    label: 'BUILD',
    headline: 'Turn target role requirements into a structured learning plan.',
    description:
      'Map technical and soft skills against real job expectations so every study hour strengthens your candidacy.',
    primaryFeature: 'Skill Roadmaps',
    secondaryFeature: 'Learning Milestones',
    metricBadge: 'Core Stack Alignment',
    icon: Layers3,
    keyframeIndex: 21,
  },
  {
    id: 'apply',
    number: '03',
    label: 'APPLY',
    headline: 'Pair versioned resumes with a visual application pipeline.',
    description:
      'Attach the right PDF resume version to each role, move cards from Saved to Interview, and never miss a follow-up.',
    primaryFeature: 'Resume Management',
    secondaryFeature: 'Job Application Tracking',
    metricBadge: 'Versioned Resume Vault',
    icon: FileText,
    keyframeIndex: 37,
  },
  {
    id: 'prepare',
    number: '04',
    label: 'PREPARE',
    headline: 'Walk into every round backed by AI coaching and structured notes.',
    description:
      'Rehearse behavioral and technical prompts, organize interviewer feedback, and surface skill gaps ahead of interviews.',
    primaryFeature: 'AI Career Coach',
    secondaryFeature: 'Interview Preparation',
    metricBadge: 'Mock & Prep Ready',
    icon: MessageSquareMore,
    keyframeIndex: 55,
  },
  {
    id: 'achieve',
    number: '05',
    label: 'ACHIEVE',
    headline: 'Measure momentum and convert preparation into offers.',
    description:
      'Track conversion trends from first application to final offer—turning disciplined execution into career milestones.',
    primaryFeature: 'Offer Milestones',
    secondaryFeature: 'Progress Analytics',
    metricBadge: 'Offer Received',
    icon: Award,
    keyframeIndex: 74,
  },
]

interface CareerJourneySequenceProps {
  prefersReducedMotion: boolean
  isDesktop: boolean
}

export function CareerJourneySequence({
  prefersReducedMotion,
  isDesktop,
}: CareerJourneySequenceProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const framesRef = useRef<(HTMLImageElement | null)[]>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  )
  const loadingRef = useRef<Set<number>>(new Set())
  const failedIndicesRef = useRef<Set<number>>(new Set())
  const preloadStartedRef = useRef(false)

  const targetProgressRef = useRef(0)
  const smoothedFrameRef = useRef(0)
  const lastDrawnFrameRef = useRef(-1)
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null)

  const [activeSceneIndex, setActiveSceneIndex] = useState(0)
  const [sceneProgress, setSceneProgress] = useState(0)
  const [loadedCount, setLoadedCount] = useState(0)
  const [canvasUnavailable, setCanvasUnavailable] = useState(false)

  const drawFrameOnCanvas = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setCanvasUnavailable(true)
      return
    }

    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetW = Math.round(rect.width * dpr)
    const targetH = Math.round(rect.height * dpr)

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    // Pick exact frame or nearest already-decoded frame so canvas never flashes blank
    let img = framesRef.current[frameIndex]
    if (!img || !img.complete || img.naturalWidth === 0) {
      img = null
      for (let offset = 1; offset < TOTAL_FRAMES; offset += 1) {
        const right = frameIndex + offset
        const left = frameIndex - offset
        const rightImg = right < TOTAL_FRAMES ? framesRef.current[right] : null
        if (rightImg && rightImg.complete && rightImg.naturalWidth > 0) {
          img = rightImg
          break
        }
        const leftImg = left >= 0 ? framesRef.current[left] : null
        if (leftImg && leftImg.complete && leftImg.naturalWidth > 0) {
          img = leftImg
          break
        }
      }
    }

    if (!img) return

    ctx.clearRect(0, 0, targetW, targetH)
    // Cover-fit scaling preserving 16:9 image proportions cleanly
    const imgRatio = img.naturalWidth / img.naturalHeight
    const canvasRatio = targetW / targetH
    let drawW: number
    let drawH: number
    let offsetX = 0
    let offsetY = 0

    if (canvasRatio > imgRatio) {
      drawW = targetW
      drawH = targetW / imgRatio
      offsetY = (targetH - drawH) / 2
    } else {
      drawH = targetH
      drawW = targetH * imgRatio
      offsetX = (targetW - drawW) / 2
    }

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
    lastDrawnFrameRef.current = frameIndex
  }, [])

  const loadSingleFrame = useCallback(
    (index: number): Promise<void> => {
      if (
        index < 0 ||
        index >= TOTAL_FRAMES ||
        framesRef.current[index] ||
        loadingRef.current.has(index) ||
        failedIndicesRef.current.has(index)
      ) {
        return Promise.resolve()
      }

      loadingRef.current.add(index)

      return new Promise((resolve) => {
        const img = new Image()
        img.decoding = 'async'
        img.src = getFrameUrl(index)

        img.onload = () => {
          loadingRef.current.delete(index)
          framesRef.current[index] = img
          setLoadedCount((c) => c + 1)

          const currentTargetFrame = Math.round(targetProgressRef.current * (TOTAL_FRAMES - 1))
          if (
            lastDrawnFrameRef.current === -1 ||
            Math.abs(index - currentTargetFrame) <= 2
          ) {
            drawFrameOnCanvas(currentTargetFrame)
          }
          resolve()
        }

        img.onerror = () => {
          loadingRef.current.delete(index)
          failedIndicesRef.current.add(index)
          if (failedIndicesRef.current.size >= Math.ceil(TOTAL_FRAMES * 0.5)) {
            setCanvasUnavailable(true)
          }
          resolve()
        }
      })
    },
    [drawFrameOnCanvas]
  )

  const startProgressivePreload = useCallback(() => {
    if (preloadStartedRef.current) return
    preloadStartedRef.current = true

    const runQueue = async () => {
      // 1. Load scene anchor keyframes + opening frames first
      const prioritySet = new Set<number>([
        ...KEYFRAME_INDICES,
        ...Array.from({ length: 12 }, (_, i) => i),
      ])
      await Promise.all(Array.from(prioritySet).map((idx) => loadSingleFrame(idx)))

      // 2. Progressively load remaining frames in small batches near current playhead
      const remaining = Array.from({ length: TOTAL_FRAMES }, (_, i) => i).filter(
        (i) => !prioritySet.has(i)
      )

      const batchSize = 4
      while (remaining.length > 0) {
        const playhead = Math.round(targetProgressRef.current * (TOTAL_FRAMES - 1))
        remaining.sort((a, b) => Math.abs(a - playhead) - Math.abs(b - playhead))
        const batch = remaining.splice(0, batchSize)
        await Promise.all(batch.map((idx) => loadSingleFrame(idx)))
      }
    }

    void runQueue()
  }, [loadSingleFrame])

  // Lazy trigger preloading only when user scrolls near the cinematic section
  useEffect(() => {
    if (prefersReducedMotion) {
      // In reduced-motion mode, only load the 5 anchor keyframes lazily
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            JOURNEY_SCENES.forEach((s) => void loadSingleFrame(s.keyframeIndex))
            observer.disconnect()
          }
        },
        { rootMargin: '400px 0px' }
      )
      if (sectionRef.current) observer.observe(sectionRef.current)
      return () => observer.disconnect()
    }

    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      startProgressivePreload()
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startProgressivePreload()
          observer.disconnect()
        }
      },
      { rootMargin: '700px 0px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [loadSingleFrame, prefersReducedMotion, startProgressivePreload])

  // GSAP ScrollTrigger + RequestAnimationFrame Canvas Scrubbing
  useEffect(() => {
    if (prefersReducedMotion || canvasUnavailable) {
      scrollTriggerRef.current = null
      return
    }

    const triggerEl = triggerRef.current
    if (!triggerEl) return

    let rafId = 0
    let active = true

    const tick = () => {
      if (!active) return
      const targetFrame = targetProgressRef.current * (TOTAL_FRAMES - 1)
      const diff = targetFrame - smoothedFrameRef.current

      if (Math.abs(diff) > 0.02) {
        smoothedFrameRef.current += diff * 0.24
      } else {
        smoothedFrameRef.current = targetFrame
      }

      const nextIdx = Math.max(
        0,
        Math.min(TOTAL_FRAMES - 1, Math.round(smoothedFrameRef.current))
      )
      if (nextIdx !== lastDrawnFrameRef.current) {
        drawFrameOnCanvas(nextIdx)
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: triggerEl,
        start: 'top top',
        end: isDesktop ? '+=280%' : '+=190%',
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        scrub: 0.35,
        onUpdate: (self) => {
          targetProgressRef.current = self.progress
          setSceneProgress(self.progress)
          const idx = Math.min(
            JOURNEY_SCENES.length - 1,
            Math.floor(self.progress * JOURNEY_SCENES.length)
          )
          setActiveSceneIndex((prev) => (prev === idx ? prev : idx))
        },
      })
      scrollTriggerRef.current = st
    }, sectionRef)

    const handleResize = () => {
      const currentIdx = Math.max(
        0,
        Math.min(TOTAL_FRAMES - 1, Math.round(smoothedFrameRef.current))
      )
      drawFrameOnCanvas(currentIdx)
      ScrollTrigger.refresh()
    }

    window.addEventListener('resize', handleResize)

    let fontsCancelled = false
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!fontsCancelled) {
          ScrollTrigger.refresh()
        }
      })
    }

    return () => {
      active = false
      fontsCancelled = true
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', handleResize)
      scrollTriggerRef.current = null
      ctx.revert()
    }
  }, [canvasUnavailable, drawFrameOnCanvas, isDesktop, prefersReducedMotion])

  const handleSelectScene = (sceneIdx: number) => {
    setActiveSceneIndex(sceneIdx)

    if (prefersReducedMotion || canvasUnavailable) {
      return
    }

    const st = scrollTriggerRef.current
    if (st) {
      const targetProgress =
        sceneIdx === JOURNEY_SCENES.length - 1
          ? 0.99
          : (sceneIdx + 0.35) / JOURNEY_SCENES.length
      const targetScroll = st.start + (st.end - st.start) * targetProgress
      window.scrollTo({ top: targetScroll, behavior: 'smooth' })
    }
  }

  const activeScene = JOURNEY_SCENES[activeSceneIndex]
  const ActiveIcon = activeScene.icon
  const preloadPercent = Math.round((loadedCount / TOTAL_FRAMES) * 100)

  // Reduced-motion or Canvas-fallback accessible view
  if (prefersReducedMotion || canvasUnavailable) {
    const keyframeUrl = getFrameUrl(activeScene.keyframeIndex)

    return (
      <section
        ref={sectionRef}
        aria-label="CareerTrack 5-stage career journey"
        className="border-b border-border bg-[#0c0716] text-[#f3efe6] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <Badge className="border-white/15 bg-white/5 text-[#d8ccff]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.65} />
                The CareerTrack Journey
              </Badge>
              <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-[#f3efe6]">
                Five stages from first discovery to final offer
              </h2>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Career journey scenes">
              {JOURNEY_SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSceneIndex}
                  onClick={() => handleSelectScene(idx)}
                  className={`rounded-md px-3.5 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                    idx === activeSceneIndex
                      ? 'bg-[#4c2a85] text-[#fdfbf7]'
                      : 'border border-white/15 bg-white/5 text-[#bdb6c9] hover:text-[#f3efe6]'
                  }`}
                >
                  {scene.number} · {scene.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[var(--radius-panel)] border border-white/15 bg-[#161124] p-5 sm:p-7 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
            <div className="lg:col-span-7 overflow-hidden rounded-[var(--radius-card)] border border-white/10 bg-[#0c0716] aspect-video flex items-center justify-center">
              {!canvasUnavailable ? (
                <img
                  src={keyframeUrl}
                  alt={`${activeScene.label}: ${activeScene.headline}`}
                  className="h-full w-full object-cover"
                  onError={() => setCanvasUnavailable(true)}
                />
              ) : (
                <div className="p-8 text-center space-y-3 text-[#f3efe6]">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] border border-white/15 bg-white/5 text-[#d8ccff]">
                    <ActiveIcon className="h-6 w-6" strokeWidth={1.65} />
                  </div>
                  <p className="font-mono text-xs text-[#f08ca8]">
                    Scene {activeScene.number} · {activeScene.label}
                  </p>
                  <p className="font-display text-xl font-semibold">{activeScene.headline}</p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs font-medium text-[#d8ccff]">
                <ActiveIcon className="h-3.5 w-3.5" strokeWidth={1.65} />
                Scene {activeScene.number} · {activeScene.label}
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#f3efe6]">
                {activeScene.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[#bdb6c9]">
                {activeScene.description}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge className="border-white/15 bg-white/5 text-[#d8ccff]">{activeScene.primaryFeature}</Badge>
                <Badge className="border-[#f08ca8]/30 bg-[#f08ca8]/10 text-[#f8c8d6]">{activeScene.secondaryFeature}</Badge>
              </div>
              <div className="pt-2">
                <Button asChild size="sm" className="bg-[#f3efe6] text-[#140e22] hover:bg-white">
                  <Link to="/dashboard">
                    Open Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // Interactive Scroll-Driven Apple-Style Pinned Canvas Experience
  const subPhaseParallax = ((sceneProgress * JOURNEY_SCENES.length) % 1 - 0.5) * 14

  return (
    <section
      ref={sectionRef}
      aria-label="Interactive CareerTrack scroll journey"
      className="relative border-b border-border bg-[#0c0716] text-[#f3efe6]"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_50%_at_50%_20%,rgba(76,42,133,0.28),transparent_70%)]"
        aria-hidden="true"
      />
      <div
        ref={triggerRef}
        className="relative min-h-screen pt-16 flex flex-col justify-center"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8 flex flex-col gap-4 sm:gap-5">
          {/* Top Story Header + Chapter Indicator */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <Badge className="border-white/15 bg-white/5 text-[#f08ca8]">
                  <TrendingUp className="h-3 w-3" strokeWidth={1.65} />
                  Scroll Story · {activeScene.number} / 05
                </Badge>
                {preloadPercent > 0 && preloadPercent < 100 && (
                  <span className="text-[11px] font-mono tabular-nums text-[#948ca3]">
                    Buffering sequence {preloadPercent}%
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-2xl sm:text-4xl font-normal tracking-tight text-[#f3efe6]">
                From first discovery to your next offer
              </h2>
            </div>

            {/* Interactive 5-Scene Chapter Selector */}
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Journey scenes">
              {JOURNEY_SCENES.map((scene, idx) => {
                const isActive = idx === activeSceneIndex
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectScene(idx)}
                    className={`rounded-md px-3 py-1.5 font-mono text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#4c2a85] text-[#fdfbf7] shadow-[var(--shadow-xs)]'
                        : 'border border-white/15 bg-white/5 text-[#bdb6c9] hover:border-white/30 hover:text-[#f3efe6]'
                    }`}
                  >
                    <span className="mr-1 opacity-75">{scene.number}</span>
                    {scene.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Cinematic Canvas Stage + Integrated Floating CareerTrack Narrative */}
          <div className="relative rounded-[var(--radius-panel)] border border-white/15 bg-[#120d1f] p-2 sm:p-3 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)]">
            <div className="relative w-full overflow-hidden rounded-[var(--radius-card)] aspect-[16/10] sm:aspect-[16/9] max-h-[62vh] bg-[#111015]">
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                aria-label={`Animated career journey frame: ${activeScene.label} - ${activeScene.headline}`}
              />

              {/* Subtle top vignette for integrated badge legibility */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#111015]/75 to-transparent"
                aria-hidden="true"
              />

              {/* Top-left Integrated CareerTrack Feature Chips */}
              <div
                className="pointer-events-none absolute left-3 top-3 sm:left-5 sm:top-5 flex flex-wrap items-center gap-2 transition-transform duration-150"
                style={
                  isDesktop
                    ? { transform: `translate3d(0, ${subPhaseParallax * -0.35}px, 0)` }
                    : undefined
                }
              >
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#18161e]/85 px-2.5 py-1 text-[11px] font-medium text-[#f3efe6] backdrop-blur-md">
                  <Briefcase className="h-3 w-3 text-[#d8ccff]" strokeWidth={1.65} />
                  {activeScene.primaryFeature}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#18161e]/85 px-2.5 py-1 text-[11px] font-medium text-[#f3efe6] backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-[#f08ca8]" strokeWidth={1.65} />
                  {activeScene.secondaryFeature}
                </span>
              </div>

              {/* Top-right Scene Status Pill */}
              <div className="pointer-events-none absolute right-3 top-3 sm:right-5 sm:top-5 hidden sm:flex items-center gap-2 rounded-md border border-white/15 bg-[#18161e]/85 px-2.5 py-1 font-mono text-[11px] font-medium text-[#f3efe6] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
                {activeScene.metricBadge}
              </div>

              {/* Bottom Scene Narrative Bar (Desktop overlaid cleanly; compact on mobile) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#111015]/95 via-[#111015]/80 to-transparent p-3.5 sm:p-6"
              >
                <div
                  className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 transition-transform duration-150"
                  style={
                    isDesktop
                      ? { transform: `translate3d(0, ${subPhaseParallax * 0.25}px, 0)` }
                      : undefined
                  }
                >
                  <div className="max-w-2xl space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-medium text-[#f08ca8]">
                      <ActiveIcon className="h-3.5 w-3.5" strokeWidth={1.65} />
                      <span>
                        Scene {activeScene.number} · {activeScene.label}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-xl font-semibold text-[#f3efe6] leading-snug">
                      {activeScene.headline}
                    </h3>
                    <p className="hidden sm:block text-xs sm:text-sm text-[#bdb6c9] leading-relaxed">
                      {activeScene.description}
                    </p>
                  </div>

                  <div className="pointer-events-auto shrink-0 hidden md:block">
                    <Button
                      asChild
                      size="sm"
                      className="bg-[#f3efe6] text-[#111015] hover:bg-[#f3efe6]/90"
                    >
                      <Link to="/dashboard">
                        Launch Workspace
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Frame Scrubbing Progress Track */}
            <div className="mt-2.5 flex items-center gap-3 px-2 pb-1">
              <span className="font-mono text-[10px] font-medium text-[#948ca3]">
                Scroll to explore
              </span>
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full origin-left rounded-full bg-[#a98bff]"
                  style={{ transform: `scaleX(${Math.max(0.03, sceneProgress)})` }}
                />
              </div>
              <span className="font-mono text-[10px] tabular-nums text-[#bdb6c9]">
                {String(Math.round(sceneProgress * (TOTAL_FRAMES - 1)) + 1).padStart(2, '0')} /{' '}
                {TOTAL_FRAMES}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
