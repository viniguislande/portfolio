import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import type Lenis from 'lenis'

type LenisContextValue = {
  lenisRef: React.RefObject<Lenis | null>
  scrollRef: React.RefObject<number>
}

const LenisContext = createContext<LenisContextValue | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useLenis() {
  const ctx = useContext(LenisContext)
  if (ctx == null) {
    throw new Error('useLenis must be used within LenisProvider')
  }
  return ctx
}

export function LenisProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null)
  const scrollRef = useRef<number>(0)

  useEffect(() => {
    let active = true
    let unsubScroll: (() => void) | null = null

    ;(async () => {
      // Lenis touches `window` at module eval time; dynamic import keeps SSR/prerender safe.
      const mod = await import('lenis')
      if (!active) return
      const LenisCtor = mod.default

      const lenis = new LenisCtor({
        duration: 1.5,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        anchors: false
      })

      lenisRef.current = lenis as unknown as Lenis

      unsubScroll = (lenis as unknown as { on: (e: string, cb: () => void) => () => void }).on('scroll', () => {
        scrollRef.current = (lenis as unknown as { scroll: number }).scroll
      })
    })()

    return () => {
      active = false
      unsubScroll?.()
      ;(lenisRef.current as unknown as { destroy?: () => void })?.destroy?.()
      lenisRef.current = null
    }
  }, [])

  const value: LenisContextValue = { lenisRef, scrollRef }
  return (
    <LenisContext.Provider value={value}>
      {children}
    </LenisContext.Provider>
  )
}
