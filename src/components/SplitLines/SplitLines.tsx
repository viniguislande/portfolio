import { animate, motion, type AnimationPlaybackControls, type Easing, useReducedMotion } from 'framer-motion'
import { splitText } from 'motion-plus'
import * as React from 'react'

type Props = {
  /** Full text to render and split into lines. */
  text: string
  /** Style applied to the visible paragraph wrapper (should match the measuring style). */
  style?: React.CSSProperties
  /** Additional className on the wrapper. */
  className?: string

  /**
   * Animation config:
   * - delay: delay before first line starts
   * - duration: per-line duration
   * - ease: easing curve
   * - yFromPx: starting translateY (px) per line
   * - staggerStep: delay between lines
   */
  delay?: number
  duration?: number
  ease?: Easing | Easing[]
  yFromPx?: number
  staggerStep?: number

  /**
   * When reduced motion is requested:
   * - if true (default), render as a single motion paragraph (no splitting)
   * - if false, still split but with yFromPx forced to 0 (fade-only lines)
   */
  reducedMotionAsSingleBlock?: boolean
}

/**
 * SplitLines
 * - Mount-only: splits text into DOM lines once.
 * - Uses Motion+ `splitText(...).lines` (motion-plus-dom) for line detection.
 * - Waits for `document.fonts.ready` when available to avoid incorrect line breaks.
 *
 * Important:
 * - `splitText` mutates the DOM (replaces text with spans). We run it in
 *   `useLayoutEffect` + cleanup to avoid fighting React/StrictMode.
 */
export default function SplitLines({
  text,
  style,
  className,
  delay = 0,
  duration = 0.4,
  ease,
  yFromPx = 10,
  staggerStep = 0.06,
  reducedMotionAsSingleBlock = true
}: Props) {
  const reduceMotion = useReducedMotion()
  const shouldSplit = !(reduceMotion && reducedMotionAsSingleBlock)
  const pRef = React.useRef<HTMLParagraphElement | null>(null)
  const controlsRef = React.useRef<AnimationPlaybackControls[]>([])

  React.useLayoutEffect(() => {
    if (!shouldSplit) return
    const p = pRef.current
    if (!p) return
    const trimmed = text.trim()
    if (!trimmed) return

    let cancelled = false
    const pEl = p
    const baseDelay = delay
    const y = reduceMotion ? 0 : yFromPx

    // Stop any previous animations (StrictMode / prop changes).
    for (const c of controlsRef.current) c.stop?.()
    controlsRef.current = []

    // Ensure DOM is in a known state before splitting.
    pEl.textContent = text
    pEl.setAttribute('aria-label', text)
    pEl.style.opacity = '0'

    const run = () => {
      if (cancelled) return
      const split = splitText(pEl, { lineClass: 'split-line' })
      const lines = split.lines

      // Prepare each line: enforce line breaks + add an inner wrapper for masked translateY.
      for (const line of lines) {
        line.style.display = 'block'
        line.style.overflow = 'hidden'

        const inner = document.createElement('span')
        inner.style.display = 'inline-block'
        inner.style.willChange = 'transform, opacity'

        // Move all children into inner wrapper.
        while (line.firstChild) inner.appendChild(line.firstChild)
        line.appendChild(inner)

        // Initial state (immediate) before animation starts.
        inner.style.transform = `translateY(${y}px)`
        inner.style.opacity = '0'
      }

      // Reveal container (lines will animate in).
      pEl.style.opacity = '1'

      // Animate lines with stagger (delay incremental).
      lines.forEach((line, i) => {
        const inner = line.firstElementChild as HTMLElement | null
        if (!inner) return

        const controls = animate(
          inner,
          { opacity: [0, 1], y: [y, 0] },
          {
            duration,
            ease,
            delay: baseDelay + i * staggerStep
          }
        )
        controlsRef.current.push(controls)
      })
    }

    // If fonts API is available, wait for it for more stable breaks.
    const fontsReady = document.fonts?.ready
    if (fontsReady) {
      fontsReady.then(() => requestAnimationFrame(run)).catch(() => requestAnimationFrame(run))
    } else {
      requestAnimationFrame(run)
    }

    return () => {
      cancelled = true
      for (const c of controlsRef.current) c.stop?.()
      controlsRef.current = []
      // Restore original text to avoid leaving split DOM behind.
      pEl.textContent = text
      pEl.setAttribute('aria-label', text)
      pEl.style.opacity = ''
    }
  }, [delay, duration, ease, reduceMotion, shouldSplit, staggerStep, text, yFromPx])

  // Reduced motion: optionally avoid splitting entirely.
  if (!shouldSplit) {
    return (
      <motion.p
        className={className}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: Math.min(duration, 0.22), ease, delay }}
        style={{ ...style, willChange: 'opacity' }}
      >
        {text}
      </motion.p>
    )
  }

  return (
    <p ref={pRef} className={className} style={style}>
      {text}
    </p>
  )
}

