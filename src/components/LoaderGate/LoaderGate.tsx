import React, { useCallback, useEffect, useMemo, useState } from 'react'
import RadialLoader from '../RadialLoader'
import LoaderGateContext from './LoaderGateContext'

declare global {
  interface Window {
    __LOADER_GATE_SEEN__?: Record<string, true>
  }
}

export type LoaderGateProps = {
  children: React.ReactNode
  durationMs?: number
  lockScroll?: boolean
  /**
   * Key used to remember the loader during the current boot.
   * Default: 'radialLoader_seen'
   */
  sessionKey?: string
  /**
   * Optional override for the orbit labels.
   */
  concepts?: string[]
}

const HOME_SERVICES = [
  'Custom Websites',
  'Vibecoding',
  'Interaction Design',
  'Branding',
  'Webflow',
  'Framer',
  'Pitch Deck',
  'Email design',
  'AI Enhanced',
] as const

export default function LoaderGate({
  children,
  durationMs = 5200,
  lockScroll = true,
  sessionKey = 'radialLoader_seen',
  concepts = [...HOME_SERVICES],
}: LoaderGateProps) {
  const [done, setDone] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.__LOADER_GATE_SEEN__?.[sessionKey] === true
  })

  // Mark as seen immediately (boot-only) so route remounts won't retrigger.
  useEffect(() => {
    if (done) return
    if (typeof window === 'undefined') return
    window.__LOADER_GATE_SEEN__ = window.__LOADER_GATE_SEEN__ ?? {}
    window.__LOADER_GATE_SEEN__![sessionKey] = true
  }, [done, sessionKey])

  const hiddenChildrenStyle = useMemo<React.CSSProperties>(
    () => ({ visibility: 'hidden', pointerEvents: 'none' }),
    []
  )

  const handleDone = useCallback(() => {
    setDone(true)
  }, [])

  return (
    <LoaderGateContext.Provider value={{ loaderDone: done }}>
      <div style={done ? undefined : hiddenChildrenStyle} aria-hidden={!done}>
        {children}
      </div>

      {!done ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999999,
          }}
        >
          <RadialLoader concepts={concepts} durationMs={durationMs} lockScroll={lockScroll} onDone={handleDone} />
        </div>
      ) : null}
    </LoaderGateContext.Provider>
  )
}

