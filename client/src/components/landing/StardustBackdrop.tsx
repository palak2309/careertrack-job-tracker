import { useEffect, useRef } from 'react'

interface StardustBackdropProps {
  text?: string
  reducedMotion: boolean
  compact: boolean
  pointerRef: React.RefObject<{ x: number; y: number; inside: boolean }>
}

interface TextParticle {
  x: number
  y: number
  homeX: number
  homeY: number
  vx: number
  vy: number
  radius: number
  baseAlpha: number
  depth: number
  phase: number
  swirlBias: number
  hasHalo: boolean
  rgb: string
}

interface AmbientMote {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  baseAlpha: number
  phase: number
  speed: number
  rgb: string
  isBokeh: boolean
}

const AMBIENT_COLORS = ['243, 239, 255', '167, 139, 250', '244, 114, 182']

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Smoothly interpolates RGB stops: Gold -> Rose-Pink -> Lavender across normalized t in [0, 1]. */
function getStardustGradientRgb(t: number): string {
  const clamped = Math.max(0, Math.min(1, t))
  let r: number
  let g: number
  let b: number

  if (clamped < 0.5) {
    const k = clamped / 0.5
    // Luminous Gold (246, 204, 120) -> Soft Rose-Pink (244, 114, 182)
    r = Math.round(246 + (244 - 246) * k)
    g = Math.round(204 + (114 - 204) * k)
    b = Math.round(120 + (182 - 120) * k)
  } else {
    const k = (clamped - 0.5) / 0.5
    // Soft Rose-Pink (244, 114, 182) -> Cosmic Lavender (169, 139, 255)
    r = Math.round(244 + (169 - 244) * k)
    g = Math.round(114 + (139 - 114) * k)
    b = Math.round(182 + (255 - 182) * k)
  }

  return `${r}, ${g}, ${b}`
}

/**
 * Cosmic CAREER TRACK particle-text backdrop:
 * - Deep black-plum & midnight-violet nebula washes + subtle orbital arcs
 * - Dense fine particles sampled from offscreen "CAREER TRACK" glyphs with gold-rose-lavender gradient
 * - Seamless sweeping swirl waves that scatter and reform particles without resetting
 * - Center attenuation behind foreground CTA copy for crisp readability
 * - Static particle-text render under `prefers-reduced-motion`; offscreen & hidden-tab paused
 */
export function StardustBackdrop({
  text = 'CAREER TRACK',
  reducedMotion,
  compact,
  pointerRef,
}: StardustBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let disposed = false
    let isVisible = true
    let width = 0
    let height = 0
    let textParticles: TextParticle[] = []
    let ambientMotes: AmbientMote[] = []
    let backgroundCache: HTMLCanvasElement | null = null

    const renderStaticBackdropLayer = () => {
      if (width === 0 || height === 0) return
      const bg = document.createElement('canvas')
      bg.width = canvas.width
      bg.height = canvas.height
      const bCtx = bg.getContext('2d')
      if (!bCtx) return

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // 1. Deep black-plum and midnight-violet base
      const baseGrad = bCtx.createLinearGradient(0, 0, width, height)
      baseGrad.addColorStop(0, '#0b0614')
      baseGrad.addColorStop(0.5, '#170d2b')
      baseGrad.addColorStop(1, '#080510')
      bCtx.fillStyle = baseGrad
      bCtx.fillRect(0, 0, width, height)

      // 2. Layered purple & warm plum nebula washes
      const leftNebula = bCtx.createRadialGradient(
        width * 0.2,
        height * 0.34,
        10,
        width * 0.2,
        height * 0.34,
        Math.max(width, height) * 0.48
      )
      leftNebula.addColorStop(0, 'rgba(124, 58, 237, 0.22)')
      leftNebula.addColorStop(0.52, 'rgba(109, 40, 217, 0.09)')
      leftNebula.addColorStop(1, 'rgba(11, 6, 20, 0)')
      bCtx.fillStyle = leftNebula
      bCtx.fillRect(0, 0, width, height)

      const lowerRose = bCtx.createRadialGradient(
        width * 0.52,
        height * 0.88,
        8,
        width * 0.52,
        height * 0.88,
        Math.max(width, height) * 0.44
      )
      lowerRose.addColorStop(0, 'rgba(219, 102, 174, 0.16)')
      lowerRose.addColorStop(0.55, 'rgba(147, 51, 234, 0.07)')
      lowerRose.addColorStop(1, 'rgba(11, 6, 20, 0)')
      bCtx.fillStyle = lowerRose
      bCtx.fillRect(0, 0, width, height)

      const rightIris = bCtx.createRadialGradient(
        width * 0.84,
        height * 0.24,
        10,
        width * 0.84,
        height * 0.24,
        Math.max(width, height) * 0.42
      )
      rightIris.addColorStop(0, 'rgba(167, 139, 250, 0.16)')
      rightIris.addColorStop(0.55, 'rgba(91, 33, 182, 0.06)')
      rightIris.addColorStop(1, 'rgba(11, 6, 20, 0)')
      bCtx.fillStyle = rightIris
      bCtx.fillRect(0, 0, width, height)

      // 3. Faint curved orbital trails
      const rLeft = Math.min(width, height) * 0.65
      const leftArcGrad = bCtx.createLinearGradient(0, 0, width * 0.4, height)
      leftArcGrad.addColorStop(0, 'rgba(167, 139, 250, 0)')
      leftArcGrad.addColorStop(0.5, 'rgba(167, 139, 250, 0.13)')
      leftArcGrad.addColorStop(1, 'rgba(244, 114, 182, 0)')
      bCtx.strokeStyle = leftArcGrad
      bCtx.lineWidth = 1.1
      bCtx.beginPath()
      bCtx.arc(width * 0.14, height * 0.54, rLeft, -0.75, 0.72)
      bCtx.stroke()

      const rRight = Math.min(width, height) * 0.7
      const rightArcGrad = bCtx.createLinearGradient(width * 0.55, height, width, 0)
      rightArcGrad.addColorStop(0, 'rgba(167, 139, 250, 0)')
      rightArcGrad.addColorStop(0.45, 'rgba(244, 114, 182, 0.13)')
      rightArcGrad.addColorStop(1, 'rgba(243, 239, 230, 0)')
      bCtx.strokeStyle = rightArcGrad
      bCtx.lineWidth = 1.15
      bCtx.beginPath()
      bCtx.arc(width * 0.88, height * 0.46, rRight, Math.PI * 0.65, Math.PI * 1.35)
      bCtx.stroke()

      backgroundCache = bg
    }

    const buildScene = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      renderStaticBackdropLayer()

      // Sample dense particle positions from "CAREER TRACK" on an offscreen canvas
      const offscreen = document.createElement('canvas')
      offscreen.width = Math.max(1, Math.floor(width))
      offscreen.height = Math.max(1, Math.floor(height))
      const offCtx = offscreen.getContext('2d')
      if (!offCtx) return

      const useTwoLines = width < 560 && text.includes(' ')
      const lines = useTwoLines ? text.split(' ') : [text]
      const longestLine = lines.reduce((a, b) => (a.length >= b.length ? a : b), '')

      let fontSize = compact ? Math.min(68, width * 0.16) : Math.min(156, width * 0.125)
      offCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Instrument Sans", sans-serif`
      const measured = offCtx.measureText(longestLine).width
      const maxAllowedWidth = width * (compact ? 0.9 : 0.9)
      if (measured > maxAllowedWidth && measured > 0) {
        fontSize = fontSize * (maxAllowedWidth / measured)
      }

      offCtx.clearRect(0, 0, offscreen.width, offscreen.height)
      offCtx.fillStyle = '#ffffff'
      offCtx.textAlign = 'center'
      offCtx.textBaseline = 'middle'
      offCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Instrument Sans", sans-serif`

      if (lines.length === 2) {
        const lineGap = fontSize * 1.12
        offCtx.fillText(lines[0], offscreen.width / 2, offscreen.height / 2 - lineGap * 0.5)
        offCtx.fillText(lines[1], offscreen.width / 2, offscreen.height / 2 + lineGap * 0.5)
      } else {
        offCtx.fillText(text, offscreen.width / 2, offscreen.height / 2)
      }

      const pixels = offCtx.getImageData(0, 0, offscreen.width, offscreen.height).data
      const rand = seededRandom(compact ? 3107 : 8821)

      // Dense fine sampling step (~1100 compact mobile / ~2800 desktop particles across all letters)
      const step = 3
      const sampled: TextParticle[] = []

      const textLeft = (width - maxAllowedWidth) / 2
      const textSpan = Math.max(1, maxAllowedWidth)

      for (let py = 0; py < offscreen.height; py += step) {
        for (let px = 0; px < offscreen.width; px += step) {
          const alphaByte = pixels[(py * offscreen.width + px) * 4 + 3]
          if (alphaByte > 110) {
            const jitterX = (rand() - 0.5) * (step * 0.65)
            const jitterY = (rand() - 0.5) * (step * 0.65)
            const homeX = px + jitterX
            const homeY = py + jitterY
            const normX = (homeX - textLeft) / textSpan

            // Attenuate alpha gently inside the central copy band so CTA text stays crisp
            const dxCenter = Math.abs(homeX - width * 0.5) / Math.max(1, width * 0.3)
            const dyCenter = Math.abs(homeY - height * 0.5) / Math.max(1, height * 0.32)
            const centerDist = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter)
            const centerMask = centerDist < 1 ? 0.44 + 0.56 * centerDist : 1

            const depth = 0.5 + rand() * 0.5
            const isGlowSpec = rand() > 0.84

            sampled.push({
              x: homeX,
              y: homeY,
              homeX,
              homeY,
              vx: 0,
              vy: 0,
              radius: isGlowSpec ? 1.1 + rand() * 0.6 : 0.6 + rand() * 0.55,
              baseAlpha: (0.28 + depth * 0.36) * centerMask,
              depth,
              phase: rand() * Math.PI * 2,
              swirlBias: (rand() - 0.5) * 2,
              hasHalo: isGlowSpec,
              rgb: getStardustGradientRgb(normX),
            })
          }
        }
      }

      const maxParticles = compact ? 1100 : 2800
      if (sampled.length > maxParticles) {
        // Uniform stride thinning preserves crisp full letter shapes without cutting off later letters
        const stride = sampled.length / maxParticles
        const thinned: TextParticle[] = []
        for (let idx = 0; idx < maxParticles; idx += 1) {
          thinned.push(sampled[Math.floor(idx * stride)])
        }
        textParticles = thinned
      } else {
        textParticles = sampled
      }

      // Ambient background cosmic dust + soft bokeh depth orbs
      const ambientCount = compact ? 42 : 84
      ambientMotes = Array.from({ length: ambientCount }, (_, idx) => {
        const isBokeh = idx % 7 === 0
        return {
          x: rand() * width,
          y: rand() * height,
          vx: (rand() - 0.5) * 0.1,
          vy: -0.05 - rand() * 0.1,
          radius: isBokeh ? 3.2 + rand() * 2.8 : 0.6 + rand() * 0.8,
          baseAlpha: isBokeh ? 0.08 + rand() * 0.1 : 0.18 + rand() * 0.32,
          phase: rand() * Math.PI * 2,
          speed: 0.0008 + rand() * 0.001,
          rgb: AMBIENT_COLORS[idx % AMBIENT_COLORS.length],
          isBokeh,
        }
      })
    }

    const renderFrame = (time: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height)

      if (backgroundCache) {
        ctx.drawImage(backgroundCache, 0, 0, width, height)
      }

      // 1. Ambient background cosmic dust & soft bokeh orbs
      for (let i = 0; i < ambientMotes.length; i += 1) {
        const m = ambientMotes[i]
        if (animate) {
          m.x += m.vx
          m.y += m.vy
          if (m.y < -8) m.y = height + 8
          if (m.x < -8) m.x = width + 8
          if (m.x > width + 8) m.x = -8
        }

        const twinkle = animate ? 0.72 + 0.28 * Math.sin(time * m.speed + m.phase) : 1
        const alpha = m.baseAlpha * twinkle

        if (m.isBokeh) {
          ctx.fillStyle = `rgba(${m.rgb}, ${(alpha * 0.45).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(m.x, m.y, m.radius * 1.9, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.fillStyle = `rgba(${m.rgb}, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      // 2. Flowing seamless wave cursor that periodically sweeps across "CAREER TRACK",
      // scattering particles into glowing swirling wisps before smoothly reforming.
      const pointer = pointerRef.current
      const waveSpan = width + 680
      const waveCenterX = ((time * 0.145) % waveSpan) - 340
      const waveSigma = compact ? 110 : 155
      const waveSigmaSq = 2 * waveSigma * waveSigma

      for (let i = 0; i < textParticles.length; i += 1) {
        const p = textParticles[i]

        if (animate) {
          // Gentle continuous ambient float around target letter coordinates
          const driftX = Math.sin(time * 0.0011 + p.phase) * 1.35 * p.depth
          const driftY = Math.cos(time * 0.0009 + p.phase * 1.3) * 1.35 * p.depth

          const targetX = p.homeX + driftX
          const targetY = p.homeY + driftY

          // Spring pull back toward reformed letterform
          let ax = (targetX - p.x) * 0.045
          let ay = (targetY - p.y) * 0.045

          // Sweeping flowing wave force (enters & exits smoothly offscreen for seamless loop)
          const dxWave = p.homeX - waveCenterX
          if (Math.abs(dxWave) < waveSigma * 2.5) {
            const waveStrength = Math.exp(-(dxWave * dxWave) / waveSigmaSq)
            const swirlPhase = p.phase + time * 0.003 + p.swirlBias
            ax += (Math.cos(swirlPhase) * 0.72 + 0.35) * waveStrength * p.depth
            ay += (Math.sin(swirlPhase) * 0.95 - 0.25) * waveStrength * p.depth
          }

          // Gentle interactive pointer swirl on desktop hover
          if (pointer && pointer.inside) {
            const dxPtr = p.x - pointer.x
            const dyPtr = p.y - pointer.y
            const ptrRadius = 115
            const distSq = dxPtr * dxPtr + dyPtr * dyPtr
            if (distSq > 1 && distSq < ptrRadius * ptrRadius) {
              const dist = Math.sqrt(distSq)
              const push = (1 - dist / ptrRadius) * 1.5
              // Tangential swirl + gentle outward dispersal
              ax += ((dxPtr / dist) * 0.75 - (dyPtr / dist) * 0.65) * push
              ay += ((dyPtr / dist) * 0.75 + (dxPtr / dist) * 0.65) * push
            }
          }

          p.vx = (p.vx + ax) * 0.88
          p.vy = (p.vy + ay) * 0.88
          p.x += p.vx
          p.y += p.vy
        }

        const speedBoost = animate ? Math.min(0.28, (Math.abs(p.vx) + Math.abs(p.vy)) * 0.05) : 0
        const twinkle = animate ? 0.78 + 0.22 * Math.sin(time * 0.0018 + p.phase) : 1
        const alpha = Math.min(0.92, p.baseAlpha * twinkle + speedBoost)

        if (p.hasHalo) {
          ctx.fillStyle = `rgba(${p.rgb}, ${(alpha * 0.2).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    buildScene()

    let fontsDisposed = false
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!fontsDisposed && !disposed) {
          buildScene()
          if (reducedMotion) renderFrame(0, false)
        }
      })
    }

    if (reducedMotion) {
      renderFrame(0, false)
      const handleStaticResize = () => {
        buildScene()
        renderFrame(0, false)
      }
      window.addEventListener('resize', handleStaticResize)
      return () => {
        fontsDisposed = true
        disposed = true
        window.removeEventListener('resize', handleStaticResize)
      }
    }

    const tick = (time: number) => {
      if (disposed) return
      if (isVisible && !document.hidden) {
        renderFrame(time, true)
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((e) => e.isIntersecting)
            },
            { threshold: 0.01 }
          )
        : null
    if (observer) observer.observe(canvas)

    const handleResize = () => buildScene()
    window.addEventListener('resize', handleResize)

    return () => {
      fontsDisposed = true
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      if (observer) observer.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [compact, pointerRef, reducedMotion, text])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  )
}
