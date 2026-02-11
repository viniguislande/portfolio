import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useAnimationFrame, useReducedMotion } from 'framer-motion'
import './RadialLoader.css'
import { easeInOut, easeSilky } from '../../animations/easings'

export type RadialLoaderProps = {
  concepts?: string[]
  size?: number
  durationMs?: number
  fadeOutMs?: number
  lockScroll?: boolean
  background?: string
  textColor?: string
  fontSize?: number
  serviceFontSize?: number
  counterFontSize?: number
  /**
   * Prefer rem-based sizing (scales with your fluid root font-size).
   * If provided, overrides the px-based sizes above.
   */
  serviceFontSizeRem?: number
  counterFontSizeRem?: number
  letterSpacingEm?: number
  fontWeight?: number
  radiusStart?: number
  radiusStep?: number
  enterStaggerMs?: number
  enterFadeMs?: number
  outroStaggerMs?: number
  ringFadeMs?: number
  className?: string
  style?: React.CSSProperties
  onDone?: () => void
}

const DEFAULT_CONCEPTS = [
  'Custom Websites',
  'Vibecoding',
  'Interaction Design',
  'Branding',
  'Webflow',
  'Framer',
  'Pitch Deck',
  'Email design',
  'AI Enhanced',
]

const CX = 500
const CY = 500
const TAU = Math.PI * 2

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function orbitPathD(r: number, loops = 3) {
  // Start at top (12h) like the reference paths.
  const startX = CX
  const startY = CY - r
  const bottomX = CX
  const bottomY = CY + r

  let d = `M ${startX} ${startY}`
  for (let i = 0; i < loops; i++) {
    d += ` A ${r} ${r} 0 1 1 ${bottomX} ${bottomY}`
    d += ` A ${r} ${r} 0 1 1 ${startX} ${startY}`
  }
  return d
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min)
}

type CubicBezier = readonly [number, number, number, number]

// CSS-like cubic-bezier easing: maps x=time -> y=progress (solves the curve).
function cubicBezierEasing([p1x, p1y, p2x, p2y]: CubicBezier) {
  // Adapted from common bezier-easing implementations (Newton-Raphson + bisection).
  const cx = 3 * p1x
  const bx = 3 * (p2x - p1x) - cx
  const ax = 1 - cx - bx

  const cy = 3 * p1y
  const by = 3 * (p2y - p1y) - cy
  const ay = 1 - cy - by

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx

  const solveTForX = (x: number) => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const x2 = sampleX(t) - x
      const d = sampleDX(t)
      if (Math.abs(x2) < 1e-7) return t
      if (Math.abs(d) < 1e-7) break
      t = t - x2 / d
    }
    // Fall back to bisection.
    let t0 = 0
    let t1 = 1
    t = x
    while (t0 < t1) {
      const x2 = sampleX(t)
      if (Math.abs(x2 - x) < 1e-7) return t
      if (x > x2) t0 = t
      else t1 = t
      t = (t1 - t0) * 0.5 + t0
      if (Math.abs(t1 - t0) < 1e-7) break
    }
    return t
  }

  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    return sampleY(solveTForX(x))
  }
}

export default function RadialLoader({
  concepts = DEFAULT_CONCEPTS,
  size = 1400,
  durationMs = 5200,
  fadeOutMs = 550,
  lockScroll = true,
  background = 'var(--color-background)',
  textColor = '#000',
  // Kept for back-compat. Prefer serviceFontSizeRem/counterFontSizeRem.
  fontSize = 36,
  serviceFontSize,
  counterFontSize,
  // Prefer rem-based sizing (lets CSS/media queries control defaults).
  serviceFontSizeRem,
  counterFontSizeRem,
  letterSpacingEm = 0.08,
  fontWeight = 500,
  // More compact circle + tighter spacing (still safe for 9 rings).
  radiusStart = 380,
  radiusStep = 20,
  enterStaggerMs = 125,
  enterFadeMs = 750,
  outroStaggerMs = 100,
  ringFadeMs = 750,
  className,
  style,
  onDone,
}: RadialLoaderProps) {
  const reduceMotion = useReducedMotion()
  const easeSilkyFn = useMemo(() => cubicBezierEasing(easeSilky), [])
  const easeInOutFn = useMemo(() => cubicBezierEasing(easeInOut), [])
  const effectiveServiceFontSize = serviceFontSize ?? fontSize
  const effectiveCounterFontSize = counterFontSize ?? Math.round(effectiveServiceFontSize * 2.1)

  const [isMobileNarrow, setIsMobileNarrow] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mql = window.matchMedia('(max-width: 480px)')
    const onChange = () => setIsMobileNarrow(mql.matches)
    onChange()
    if (typeof mql.addEventListener === 'function') mql.addEventListener('change', onChange)
    else mql.addListener(onChange)
    return () => {
      if (typeof mql.removeEventListener === 'function') mql.removeEventListener('change', onChange)
      else mql.removeListener(onChange)
    }
  }, [])

  const safeConcepts = useMemo(
    () => (concepts && concepts.length ? concepts : DEFAULT_CONCEPTS),
    [concepts]
  )

  const rawId = React.useId()
  const baseId = useMemo(() => `radialLoader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`, [rawId])

  const textRefs = useRef<Array<SVGTextElement | null>>([])
  const textPathRefs = useRef<Array<SVGTextPathElement | null>>([])
  const ringsGroupRef = useRef<SVGGElement | null>(null)
  const startMsRef = useRef<number | null>(null)
  const minTextLengthRef = useRef<number[]>([])

  // Global rotation (reference-style): animate towards random targets in segments.
  const rotSegStartMsRef = useRef<number | null>(null)
  const rotSegDurationMsRef = useRef(2000)
  const rotFromDegRef = useRef(0)
  const rotToDegRef = useRef(0)

  const [counter, setCounter] = useState(0)
  const lastCounterRef = useRef(-1)

  const [isEntered, setIsEntered] = useState(false)
  const [isOutro, setIsOutro] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const doneRef = useRef(false)
  const doneTimeoutRef = useRef<number | null>(null)

  const scrollRestoreRef = useRef<null | { htmlOverflow: string; bodyOverflow: string }>(null)
  const didRestoreScrollRef = useRef(false)

  const outroTimeoutRef = useRef<number | null>(null)

  const effectiveRadiusStep = useMemo(() => {
    const base =
      typeof radiusStep === 'number'
        ? radiusStep
        : // Spacing derived from font-size to avoid overlap, but keep it tight.
          clamp(Math.ceil(effectiveServiceFontSize * 0.75), 26, 40)

    // Mobile needs more spacing to avoid ring overlap when service font size is increased.
    // We keep it at 30px so 9 rings fit exactly: 380 - 8*30 = 140 (the min radius clamp).
    if (isMobileNarrow) return 30
    return base
  }, [radiusStep, effectiveServiceFontSize, isMobileNarrow])

  const rings = useMemo(() => {
    const loops = 3
    const targetTextLengthsOuterToInner = [4000, 3500, 3250, 3000, 2500, 2000, 1700, 1500, 1250]
    const startTextLengthsOuterToInner = [300, 290, 280, 270, 260, 240, 230, 220, 210]
    const startOffsetsOuterToInner = [30, 31, 33, 32, 30, 31, 33, 32, 32]
    const phaseJitters = safeConcepts.map(() => (Math.random() - 0.5) * 0.16)
    const mod1 = (n: number) => ((n % 1) + 1) % 1

    return safeConcepts.map((label, i) => {
      const r = clamp(radiusStart - i * effectiveRadiusStep, 140, radiusStart)
      const circumference = TAU * r
      const maxR = radiusStart
      const r01 = clamp(r / maxR, 0, 1)

      // Similar to reference: deterministic lengths by ring index (outer -> inner).
      const startTextLength = startTextLengthsOuterToInner[i] ?? clamp(240 + r01 * 140, 200, 340)
      const targetTextLength = targetTextLengthsOuterToInner[i] ?? clamp(1500 + r01 * 2500, 1200, 4200)

      // Path length across loops (we repeat the circle `loops` times).
      const pathLength = circumference * loops
      // Reference-style: offsets are given as % of the FULL repeated path.
      // This naturally lands near ~11h because 30% of 3 loops ≈ 90% of the first loop.
      const startOffsetPct = startOffsetsOuterToInner[i] ?? 31

      // Ensure some rings start in the "closing" half-cycle on entry.
      const basePhase = i % 2 === 0 ? 0 : 0.5
      const phaseOffset01 = mod1(basePhase + (phaseJitters[i] ?? 0))

      // Similar to reference: durations vary slightly with orbit radius.
      // Proportional slowdown after increasing text size (0.875rem -> 1.25rem):
      // 4500–7500ms * (1.25 / 0.875) ≈ 6500–11000ms
      const yoyoDurationMs = mix(6500, 11000, r01)
      const yoyoDelayMs = (safeConcepts.length - 1 - i) * 100

      // Reference has no per-ring drift; movement is driven by yoyo + overall loader rotation.
      const driftPctPerSec = 0
      return {
        id: `${baseId}-ring-${i}`,
        d: orbitPathD(r, loops),
        label,
        circumference,
        pathLength,
        startTextLength,
        targetTextLength,
        startOffsetPct,
        phaseOffset01,
        yoyoDurationMs,
        yoyoDelayMs,
        driftPctPerSec,
      }
    })
  }, [safeConcepts, baseId, radiusStart, effectiveRadiusStep])

  useEffect(() => {
    textPathRefs.current = textPathRefs.current.slice(0, rings.length)
    textRefs.current = textRefs.current.slice(0, rings.length)
    minTextLengthRef.current = minTextLengthRef.current.slice(0, rings.length)
  }, [rings.length])

  // Measure the natural text length (without forced textLength) to avoid overlap/compression.
  useEffect(() => {
    let cancelled = false

    const measure = () => {
      if (cancelled) return
      const minArr = new Array(rings.length).fill(0)

      for (let i = 0; i < rings.length; i++) {
        const tp = textPathRefs.current[i]
        if (!tp) continue
        try {
          const prevTextLength = tp.getAttribute('textLength')
          const prevLengthAdjust = tp.getAttribute('lengthAdjust')
          const prevStartOffset = tp.getAttribute('startOffset')

          tp.removeAttribute('textLength')
          tp.removeAttribute('lengthAdjust')
          tp.setAttribute('startOffset', '0%')

          const natural = typeof tp.getComputedTextLength === 'function' ? tp.getComputedTextLength() : 0
          // Small margin so we never squeeze into overlap.
          minArr[i] = natural > 0 ? natural * 1.06 : 0

          if (prevTextLength != null) tp.setAttribute('textLength', prevTextLength)
          else tp.removeAttribute('textLength')
          if (prevLengthAdjust != null) tp.setAttribute('lengthAdjust', prevLengthAdjust)
          else tp.removeAttribute('lengthAdjust')
          if (prevStartOffset != null) tp.setAttribute('startOffset', prevStartOffset)
          else tp.removeAttribute('startOffset')
        } catch {
          // If measurement fails, keep 0 (no clamp).
        }
      }

      minTextLengthRef.current = minArr
    }

    const fontsReady = document.fonts?.ready
    if (fontsReady) {
      fontsReady
        .then(() => requestAnimationFrame(measure))
        .catch(() => requestAnimationFrame(measure))
    } else {
      requestAnimationFrame(measure)
    }

    return () => {
      cancelled = true
    }
  }, [rings])

  useEffect(() => {
    return () => {
      if (doneTimeoutRef.current != null) window.clearTimeout(doneTimeoutRef.current)
      if (outroTimeoutRef.current != null) window.clearTimeout(outroTimeoutRef.current)
      if (!didRestoreScrollRef.current && scrollRestoreRef.current) {
        const html = document.documentElement
        const body = document.body
        html.style.overflow = scrollRestoreRef.current.htmlOverflow
        body.style.overflow = scrollRestoreRef.current.bodyOverflow
        didRestoreScrollRef.current = true
      }
    }
  }, [])

  const restoreScroll = () => {
    if (didRestoreScrollRef.current) return
    const prev = scrollRestoreRef.current
    if (!prev) return
    const html = document.documentElement
    const body = document.body
    html.style.overflow = prev.htmlOverflow
    body.style.overflow = prev.bodyOverflow
    didRestoreScrollRef.current = true
  }

  useEffect(() => {
    if (!lockScroll) return
    const html = document.documentElement
    const body = document.body

    scrollRestoreRef.current = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
    }
    didRestoreScrollRef.current = false

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'

    return () => restoreScroll()
  }, [lockScroll])

  useEffect(() => {
    if (!reduceMotion) return
    if (doneRef.current) return

    doneRef.current = true
    setCounter(100)
    setIsExiting(true)
    doneTimeoutRef.current = window.setTimeout(() => {
      restoreScroll()
      onDone?.()
    }, fadeOutMs)
  }, [reduceMotion, fadeOutMs, onDone])

  const rootClassName = useMemo(
    () =>
      [
        'radialLoader',
        isEntered ? 'is-entered' : '',
        isOutro ? 'is-outro' : '',
        isExiting ? 'is-exiting' : '',
        className,
      ]
        .filter(Boolean)
        .join(' '),
    [className, isEntered, isOutro, isExiting]
  )

  type CssVars = React.CSSProperties & Record<`--${string}`, string | number>
  const cssVars = useMemo(() => {
    const vars: CssVars = {
      '--radialLoader-sizePx': size,
      '--radialLoader-fadeMs': `${fadeOutMs}ms`,
      '--radialLoader-bg': background,
      '--radialLoader-textColor': textColor,
      // Back-compat: keep existing var name, but it now maps to service size.
      '--radialLoader-fontSizePx': effectiveServiceFontSize,
      '--radialLoader-serviceFontSizePx': effectiveServiceFontSize,
      '--radialLoader-counterFontSizePx': effectiveCounterFontSize,
      '--radialLoader-letterSpacingEm': letterSpacingEm,
      '--radialLoader-fontWeight': fontWeight,
      '--radialLoader-enterFadeMs': `${enterFadeMs}ms`,
      '--radialLoader-ringFadeMs': `${ringFadeMs}ms`,
    }

    if (typeof serviceFontSizeRem === 'number') {
      vars['--radialLoader-serviceFontSizeRem'] = `${serviceFontSizeRem}rem`
    }
    if (typeof counterFontSizeRem === 'number') {
      vars['--radialLoader-counterFontSizeRem'] = `${counterFontSizeRem}rem`
    }

    return vars
  }, [
    size,
    fadeOutMs,
    background,
    textColor,
    effectiveServiceFontSize,
    effectiveCounterFontSize,
    serviceFontSizeRem,
    counterFontSizeRem,
    letterSpacingEm,
    fontWeight,
    enterFadeMs,
    ringFadeMs,
  ])

  useEffect(() => {
    if (reduceMotion) return
    const t = window.setTimeout(() => setIsEntered(true), 30)
    return () => window.clearTimeout(t)
  }, [reduceMotion])

  useAnimationFrame((tMs) => {
    if (reduceMotion) return

    if (startMsRef.current == null) {
      startMsRef.current = tMs
    }

    const elapsed = tMs - (startMsRef.current ?? tMs)

    // Global rotation pulses (orgânico) – independent of counter progress.
    const startNewRotSegment = (nowMs: number) => {
      rotFromDegRef.current = rotToDegRef.current
      const dir = Math.random() < 0.5 ? -1 : 1
      const stepDeg = randRange(20, 30) // reference is ~25deg per segment
      rotToDegRef.current = rotFromDegRef.current + stepDeg * dir
      rotSegStartMsRef.current = nowMs
      rotSegDurationMsRef.current = randRange(1800, 2400) // reference ~2s
    }

    if (ringsGroupRef.current) {
      if (rotSegStartMsRef.current == null) startNewRotSegment(tMs)
      // If segment ended, immediately pick a new target (no pause).
      const segStart = rotSegStartMsRef.current ?? tMs
      const segDur = Math.max(1, rotSegDurationMsRef.current)
      let segT = (tMs - segStart) / segDur
      if (segT >= 1) {
        startNewRotSegment(tMs)
        segT = 0
      }
      const rot = mix(rotFromDegRef.current, rotToDegRef.current, easeInOutFn(clamp(segT, 0, 1)))
      ringsGroupRef.current.setAttribute('transform', `rotate(${rot} 500 500)`)
    }

    const p = clamp(elapsed / durationMs, 0, 1)
    const nextCounter = Math.floor(p * 100)
    if (nextCounter !== lastCounterRef.current) {
      lastCounterRef.current = nextCounter
      setCounter(nextCounter)
    }

    if (p >= 1 && !doneRef.current) {
      doneRef.current = true
      setCounter(100)
      setIsOutro(true)

      // (1) Fade rings/counter out with stagger, (2) then fade wrapper.
      const outroTotalMs = (rings.length - 1) * outroStaggerMs + ringFadeMs
      outroTimeoutRef.current = window.setTimeout(() => setIsExiting(true), outroTotalMs)
      doneTimeoutRef.current = window.setTimeout(() => {
        restoreScroll()
        onDone?.()
      }, outroTotalMs + fadeOutMs)
      return
    }

    for (let i = 0; i < rings.length; i++) {
      const el = textPathRefs.current[i]
      if (!el) continue
      const ring = rings[i]

      // Yoyo phase (power2.inOut-like) with per-ring delay.
      const localMs = Math.max(0, elapsed - ring.yoyoDelayMs)
      const u = ((localMs / ring.yoyoDurationMs) + ring.phaseOffset01) % 1
      const pingPong = u < 0.5 ? u * 2 : 1 - (u - 0.5) * 2
      const w = easeSilkyFn(pingPong)

      const textLength = mix(ring.startTextLength, ring.targetTextLength, w)

      // Clamp to natural text length to avoid spacing squeeze/overlap.
      const minTextLen = minTextLengthRef.current[i] ?? 0
      const safeTextLengthRaw = minTextLen > 0 ? Math.max(textLength, minTextLen) : textLength
      const safeTextLength = safeTextLengthRaw

      // Offset adjustment to keep growth roughly centered (reference behavior).
      const textLengthIncrease = safeTextLength - ring.startTextLength
      const offsetAdjustmentPct = (textLengthIncrease / 2 / ring.pathLength) * 100
      const yoyoOffsetPct = ring.startOffsetPct - offsetAdjustmentPct

      const driftPct = ((elapsed / 1000) * ring.driftPctPerSec) % 100
      const startOffsetPct = yoyoOffsetPct + driftPct

      el.setAttribute('textLength', `${safeTextLength}`)
      el.setAttribute('lengthAdjust', 'spacing')
      el.setAttribute('startOffset', `${startOffsetPct}%`)
    }
  })

  return (
    <div className={rootClassName} style={{ ...cssVars, ...style }}>
      <svg className="radialLoader__svg" viewBox="0 0 1000 1000" role="img" aria-label="Loading">
        <defs>
          {rings.map((ring) => (
            <path key={ring.id} id={ring.id} d={ring.d} />
          ))}
        </defs>

        <g
          className="radialLoader__rings"
          ref={(node) => {
            ringsGroupRef.current = node
          }}
        >
          {rings.map((ring, i) => (
            <text
              key={ring.id}
              ref={(node) => {
                textRefs.current[i] = node
              }}
              className="radialLoader__text"
              style={
                {
                  // Enter: last ring first (reference reverses)
                  '--enterDelayMs': `${(rings.length - 1 - i) * enterStaggerMs}ms`,
                  '--outroDelayMs': `${i * outroStaggerMs}ms`,
                } as React.CSSProperties
              }
            >
              <textPath
                ref={(node) => {
                  textPathRefs.current[i] = node
                }}
                href={`#${ring.id}`}
                startOffset="0"
                textAnchor="start"
              >
                {ring.label}
              </textPath>
            </text>
          ))}
        </g>
      </svg>

      <div className="radialLoader__counterWrap" aria-hidden="true">
        <div className="radialLoader__counter">{counter}%</div>
      </div>
    </div>
  )
}
