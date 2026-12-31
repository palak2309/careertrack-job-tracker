import { useEffect, useId, useRef, useState } from 'react'

interface FlowRibbonBackgroundProps {
  enabled?: boolean
  className?: string
}

const RIBBON_PATH =
  'M 720 -60 C 920 140 900 420 660 560 C 480 660 440 820 270 1060 L 340 1060 C 510 870 575 700 735 615 C 915 510 975 260 815 -60 Z'

const HIGHLIGHT_PATH =
  'M 760 40 C 860 230 840 430 690 540 C 560 630 520 760 380 960 L 420 960 C 560 780 620 660 740 585 C 880 500 900 300 790 40 Z'

export function FlowRibbonBackground({ enabled = true, className = '' }: FlowRibbonBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  )

  const id = useId().replace(/:/g, '')
  const gradId = `fr-grad-${id}`
  const flowGradId = `fr-flow-grad-${id}`
  const blurId = `fr-blur-${id}`
  const glowBlurId = `fr-glow-${id}`
  const grainId = `fr-grain-${id}`

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setInView(entry.isIntersecting)
        }
      },
      { rootMargin: '140px 0px', threshold: 0.01 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const isAnimating = enabled && inView
  const blurDeviation = isMobile ? 14 : 22
  const glowDeviation = isMobile ? 10 : 16

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${enabled ? '' : 'fr-static'} ${isAnimating ? '' : 'fr-paused'} ${className}`}
      style={{
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)',
      }}
    >
      <style>{`
        /* 1. FLOATING MOTION: weightless multi-axis drift, rise/fall, and gentle sway */
        @keyframes fr-float {
          0%   { transform: translate3d(-1.8%, 1.2%, 0) rotate(-1.8deg) scale(1); }
          25%  { transform: translate3d(1.6%, -2.0%, 0) rotate(1.1deg) scale(1.03); }
          50%  { transform: translate3d(2.4%, 0.8%, 0) rotate(2.1deg) scale(1.05); }
          75%  { transform: translate3d(-0.8%, 2.2%, 0) rotate(-0.9deg) scale(1.02); }
          100% { transform: translate3d(-1.8%, 1.2%, 0) rotate(-1.8deg) scale(1); }
        }

        /* Secondary organic counter-sway for layered depth */
        @keyframes fr-drift-a {
          0%   { transform: translate3d(-2.5%, 1.5%, 0) rotate(-2.5deg) scale(1); }
          50%  { transform: translate3d(2.5%, -1.8%, 0) rotate(2.2deg) scale(1.04); }
          100% { transform: translate3d(-2.5%, 1.5%, 0) rotate(-2.5deg) scale(1); }
        }

        @keyframes fr-drift-b {
          0%   { transform: translate3d(2%, -1.5%, 0) rotate(2deg) scale(1.01); opacity: 0.28; }
          50%  { transform: translate3d(-2.5%, 2%, 0) rotate(-2deg) scale(0.97); opacity: 0.48; }
          100% { transform: translate3d(2%, -1.5%, 0) rotate(2deg) scale(1.01); opacity: 0.28; }
        }

        /* 2. FLOWING MOTION: continuous luminous wave traveling along the ribbon curves */
        @keyframes fr-flow-curve {
          0%   { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -960; }
        }

        @keyframes fr-flow-counter {
          0%   { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: 840; }
        }

        .fr-float-root {
          animation: fr-float 18s ease-in-out infinite;
          will-change: transform;
        }
        .fr-layer-a {
          animation: fr-drift-a 14s ease-in-out infinite;
          will-change: transform;
        }
        .fr-layer-b {
          animation: fr-drift-b 16s ease-in-out infinite;
          will-change: transform, opacity;
        }
        .fr-flow-wave {
          animation: fr-flow-curve 9s linear infinite;
          will-change: stroke-dashoffset;
        }
        .fr-flow-wave-secondary {
          animation: fr-flow-counter 13s linear infinite;
          will-change: stroke-dashoffset;
        }

        .fr-paused .fr-float-root,
        .fr-paused .fr-layer-a,
        .fr-paused .fr-layer-b,
        .fr-paused .fr-flow-wave,
        .fr-paused .fr-flow-wave-secondary {
          animation-play-state: paused;
        }

        .fr-static .fr-float-root,
        .fr-static .fr-layer-a,
        .fr-static .fr-layer-b,
        .fr-static .fr-flow-wave,
        .fr-static .fr-flow-wave-secondary {
          animation: none;
          will-change: auto;
        }

        @media (prefers-reduced-motion: reduce) {
          .fr-float-root,
          .fr-layer-a,
          .fr-layer-b,
          .fr-flow-wave,
          .fr-flow-wave-secondary {
            animation: none;
            will-change: auto;
          }
        }
      `}</style>

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#371c63" stopOpacity="0.24" />
            <stop offset="42%" stopColor="#4c2a85" stopOpacity="0.72" />
            <stop offset="72%" stopColor="#8f72c7" stopOpacity="0.88" />
            <stop offset="90%" stopColor="#ddd0f5" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#140f22" stopOpacity="0.14" />
          </linearGradient>

          <linearGradient id={flowGradId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#8f72c7" stopOpacity="0.3" />
            <stop offset="48%" stopColor="#ddd0f5" stopOpacity="0.95" />
            <stop offset="82%" stopColor="#b83b64" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#4c2a85" stopOpacity="0.25" />
          </linearGradient>

          <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={blurDeviation} />
          </filter>

          <filter id={glowBlurId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={glowDeviation} />
          </filter>

          {!isMobile && (
            <filter id={grainId}>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          )}
        </defs>

        <g className="fr-float-root" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          {/* Base ribbon body */}
          <g className="fr-layer-a" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <path d={RIBBON_PATH} fill={`url(#${gradId})`} filter={`url(#${blurId})`} />
            {/* Flowing luminous wave traveling continuously along the main ribbon curve */}
            <path
              className="fr-flow-wave"
              d={RIBBON_PATH}
              fill="none"
              stroke={`url(#${flowGradId})`}
              strokeWidth="26"
              strokeLinecap="round"
              strokeDasharray="340 620"
              opacity="0.72"
              filter={`url(#${glowBlurId})`}
            />
          </g>

          {/* Secondary rosewood/lavender highlight ribbon */}
          <g className="fr-layer-b" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <path d={HIGHLIGHT_PATH} fill="#b83b64" opacity="0.28" filter={`url(#${blurId})`} />
            {/* Counter-flowing soft highlight traveling along the inner curve */}
            <path
              className="fr-flow-wave-secondary"
              d={HIGHLIGHT_PATH}
              fill="none"
              stroke="#ddd0f5"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="240 600"
              opacity="0.65"
              filter={`url(#${glowBlurId})`}
            />
          </g>
        </g>

        {!isMobile && (
          <rect width="1000" height="1000" filter={`url(#${grainId})`} opacity="0.05" />
        )}
      </svg>
    </div>
  )
}
