import { motion } from 'framer-motion'
import { useEffect, useRef, type ReactNode } from 'react'

import { easeCinematic } from '../animations/easings'

const slide = {
  initial: { y: '100vh' },
  enter: { y: '100vh' },
  exit: {
    y: 0,
    transition: {
      duration: 1,
      ease: easeCinematic
    }
  }
} as const

const perspective = {
  initial: { scale: 1, y: 0, opacity: 1 },
  enter: { scale: 1, y: 0, opacity: 1 },
  exit: {
    scale: 0.9,
    y: -150,
    opacity: 0.5,
    transition: {
      duration: 1.2,
      ease: easeCinematic
    }
  }
} as const

const opacity = {
  initial: { opacity: 0 },
  enter: {
    opacity: 1,
    transition: {
      duration: 0.5
    }
  },
  exit: { opacity: 1 }
} as const

export type InnerProps = {
  children: ReactNode
  /** When true, run the exit animations (slide cover + perspective). */
  isExiting: boolean
  /** When true, run the enter fade-in for the new page. */
  isEntering: boolean
  /** Called once when the slide fully covers (y: 0) on exit. */
  onCovered?: () => void
  /** Called once when the enter opacity animation completes. */
  onEnterDone?: () => void
  /** Slide/page surface color (defaults to background token). */
  surfaceColor?: string
}

export default function Inner({
  children,
  isExiting,
  isEntering,
  onCovered,
  onEnterDone,
  surfaceColor
}: InnerProps) {
  const coveredFiredRef = useRef(false)
  const enterDoneFiredRef = useRef(false)

  useEffect(() => {
    if (!isExiting) coveredFiredRef.current = false
  }, [isExiting])

  useEffect(() => {
    if (!isEntering) enterDoneFiredRef.current = false
  }, [isEntering])

  const surface = surfaceColor ?? 'var(--color-background)'

  return (
    <div className="inner" style={{ backgroundColor: '#000000' }}>
      {/* Slide cover: only animates on EXIT (no reveal leaving). */}
      <motion.div
        className="slide"
        variants={slide}
        initial="initial"
        animate={isExiting ? 'exit' : 'enter'}
        exit="exit"
        onAnimationComplete={() => {
          if (!isExiting) return
          if (coveredFiredRef.current) return
          coveredFiredRef.current = true
          onCovered?.()
        }}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: surface,
          zIndex: 110000,
          pointerEvents: 'none',
          willChange: 'transform'
        }}
        aria-hidden
      />

      {/* Page: perspective exit only. */}
      <motion.div
        className="page"
        variants={perspective}
        initial="initial"
        animate={isExiting ? 'exit' : 'enter'}
        exit="exit"
        style={{
          backgroundColor: surface,
          transformOrigin: '50% 50%'
        }}
      >
        {/* Enter opacity for the new page (no movement). */}
        <motion.div
          variants={opacity}
          initial={isEntering ? 'initial' : false}
          animate="enter"
          exit="exit"
          onAnimationComplete={() => {
            if (!isEntering) return
            if (enterDoneFiredRef.current) return
            enterDoneFiredRef.current = true
            onEnterDone?.()
          }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  )
}

