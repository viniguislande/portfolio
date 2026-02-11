import React, { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import RadialLoader from '../RadialLoader/RadialLoader'

declare global {
  interface Window {
    __INDEX_ENTRY_SHOWN__?: boolean
  }
}

export type IndexEntryGateProps = {
  children: React.ReactNode
  /**
   * How long the loader stays visible (ms).
   * Default: 1600
   */
  durationMs?: number
  /**
   * If true, blocks page scroll while loader is visible.
   * Default: true
   */
  lockScroll?: boolean
  /**
   * If true, forces showing loader even if already shown this boot.
   * Default: false
   */
  force?: boolean
}

export default function IndexEntryGate({
  children,
  durationMs = 1600,
  lockScroll = true,
  force = false,
}: IndexEntryGateProps) {
  const reduceMotion = useReducedMotion()

  const shouldShow = useMemo(() => {
    if (typeof window === 'undefined') return false
    if (force) return true
    return window.__INDEX_ENTRY_SHOWN__ !== true
  }, [force])

  const [phase, setPhase] = useState<'loading' | 'done'>(() => (shouldShow ? 'loading' : 'done'))

  // Mark as shown immediately on mount so route remounts won't retrigger.
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (phase === 'loading') window.__INDEX_ENTRY_SHOWN__ = true
  }, [phase])

  // Optional scroll lock while loader is up.
  useEffect(() => {
    if (phase !== 'loading') return
    if (!lockScroll) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [phase, lockScroll])

  // Auto-finish loader.
  useEffect(() => {
    if (phase !== 'loading') return

    if (reduceMotion) {
      setPhase('done')
      return
    }

    const t = window.setTimeout(() => setPhase('done'), durationMs)
    return () => window.clearTimeout(t)
  }, [phase, durationMs, reduceMotion])

  return (
    <>
      {/* Mount Home ONLY after loader is done so Hero intro plays as true first entry */}
      {phase === 'done' ? children : null}

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'loading' ? (
          <motion.div
            key="index-loader"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999999,
            }}
          >
            <RadialLoader />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
