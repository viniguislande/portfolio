import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useLenis } from '../contexts/LenisContext'

type TransitionKind = 'cinematic' | 'soft'
type TransitionPhase = 'idle' | 'exiting' | 'covered' | 'entering'

// Simple kill-switch for fast rollback during integration.
const __TRANSITIONS_ENABLED__ = true

type TransitionContextValue = {
  isTransitioning: boolean
  phase: TransitionPhase
  kind: TransitionKind
  /** Cinematic transitions only. */
  pendingTo: string | null
  /** Key where the transition started (debug/scroll). */
  originLocationKey: string | null
  /** Key after navigation completes (debug/scroll). */
  targetLocationKey: string | null
  startTransition: (to: string) => void
  /** Called by Inner when the slide fully covers (y: 0). */
  notifyCovered: () => void
  /** Called by Inner when the enter opacity finishes. */
  notifyEnterDone: () => void
  /** Soft fade for POP/back-forward (optional). */
  softPhase: 'idle' | 'fading'
}

const TransitionContext = createContext<TransitionContextValue | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useTransition() {
  const ctx = useContext(TransitionContext)
  if (ctx == null) {
    throw new Error('useTransition must be used within TransitionProvider')
  }
  return ctx
}

function safeResolveTo(to: string) {
  // Resolve relative paths against current URL (browser only).
  try {
    return new URL(to, window.location.href)
  } catch {
    return null
  }
}

function locationToFullPath(loc: { pathname: string; search: string; hash: string }) {
  return `${loc.pathname}${loc.search}${loc.hash}`
}

function StaticTransitionProvider({ children }: { children: ReactNode }) {
  const value = useMemo<TransitionContextValue>(
    () => ({
      isTransitioning: false,
      phase: 'idle',
      kind: 'cinematic',
      pendingTo: null,
      originLocationKey: null,
      targetLocationKey: null,
      startTransition: () => {},
      notifyCovered: () => {},
      notifyEnterDone: () => {},
      softPhase: 'idle',
    }),
    []
  )

  return <TransitionContext.Provider value={value}>{children}</TransitionContext.Provider>
}

function BrowserTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const { lenisRef } = useLenis()

  const [kind, setKind] = useState<TransitionKind>('cinematic')
  const [phase, setPhase] = useState<TransitionPhase>('idle')
  const [softPhase, setSoftPhase] = useState<'idle' | 'fading'>('idle')
  const [pendingTo, setPendingTo] = useState<string | null>(null)
  const [originLocationKey, setOriginLocationKey] = useState<string | null>(null)
  const [targetLocationKey, setTargetLocationKey] = useState<string | null>(null)

  const isTransitioning = phase !== 'idle'

  // Hard lock to ignore multi-clicks during a transition.
  const lockRef = useRef(false)

  // Used to ignore soft transitions when the navigation is ours (triggered at covered).
  const cinematicNavigateInFlightRef = useRef(false)

  // Scroll restore for POP (key -> scrollY).
  const scrollPositionsRef = useRef<Map<string, number>>(new Map())
  const prevLocationKeyRef = useRef<string | null>(null)
  const prevPathSearchRef = useRef<string | null>(null)
  const prevHashRef = useRef<string | null>(null)
  const hasMountedRef = useRef(false)

  const scrollToTopImmediate = useCallback(() => {
    const lenis = lenisRef.current
    if (lenis?.scrollTo) {
      lenis.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
  }, [lenisRef])

  const scrollToHashIfPresent = useCallback(
    (to: string) => {
      const url = safeResolveTo(to)
      const hash = url?.hash ?? ''
      if (!hash || hash === '#') return
      const id = hash.slice(1)
      if (!id) return
      const el = document.getElementById(id)
      if (!el) return

      const lenis = lenisRef.current
      if (lenis?.scrollTo) {
        lenis.scrollTo(el, { offset: -8, immediate: true })
      } else {
        el.scrollIntoView({ block: 'start' })
      }
    },
    [lenisRef]
  )

  const startTransition = useCallback(
    (to: string) => {
      if (!__TRANSITIONS_ENABLED__) {
        navigate(to)
        return
      }
      if (lockRef.current) return

      const currentFull = locationToFullPath(location)
      const resolved = safeResolveTo(to)
      const targetFull = resolved ? `${resolved.pathname}${resolved.search}${resolved.hash}` : to

      // Same route (including hash/search) => do nothing.
      if (targetFull === currentFull) return

      // Same route (pathname+search), hash-only change => no cinematic transition.
      if (resolved) {
        const currentPathSearch = `${location.pathname}${location.search}`
        const targetPathSearch = `${resolved.pathname}${resolved.search}`
        const onlyHashChange = currentPathSearch === targetPathSearch && resolved.hash !== location.hash
        if (onlyHashChange) {
          navigate(to)
          scrollToHashIfPresent(to)
          return
        }
      }

      lockRef.current = true
      setKind('cinematic')
      setPhase('exiting')
      setPendingTo(to)
      setOriginLocationKey(location.key)
      setTargetLocationKey(null)
    },
    [location, navigate, scrollToHashIfPresent]
  )

  const notifyCovered = useCallback(() => {
    if (!__TRANSITIONS_ENABLED__) return
    if (!lockRef.current) return
    if (kind !== 'cinematic') return
    if (phase !== 'exiting') return
    if (!pendingTo) return

    setPhase('covered')
    cinematicNavigateInFlightRef.current = true

    // Swap the route while fully covered (URL changes only here).
    navigate(pendingTo)

    // Scroll strategy: while covered, scroll to top unless this is a hash navigation.
    const url = safeResolveTo(pendingTo)
    const hasHash = Boolean(url?.hash)
    if (!hasHash) {
      scrollToTopImmediate()
    }
  }, [kind, phase, pendingTo, navigate, scrollToTopImmediate])

  const notifyEnterDone = useCallback(() => {
    lockRef.current = false
    cinematicNavigateInFlightRef.current = false
    setPendingTo(null)
    setPhase('idle')
    setKind('cinematic')
  }, [])

  // Track location keys for POP restoration + soft reveal on non-provider navigations.
  useLayoutEffect(() => {
    if (!__TRANSITIONS_ENABLED__) return
    const prevKey = prevLocationKeyRef.current
    if (prevKey) {
      scrollPositionsRef.current.set(prevKey, window.scrollY ?? 0)
    }

    const nextKey = location.key
    prevLocationKeyRef.current = nextKey

    const nextPathSearch = `${location.pathname}${location.search}`
    const nextHash = location.hash
    const prevPathSearch = prevPathSearchRef.current
    const prevHash = prevHashRef.current
    prevPathSearchRef.current = nextPathSearch
    prevHashRef.current = nextHash

    // Avoid running on first mount.
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      return
    }

    // Hash-only changes are in-page navigation; skip overlay to avoid noisy fades.
    if (prevPathSearch && prevPathSearch === nextPathSearch && prevHash !== nextHash) {
      return
    }

    // If this navigation was triggered by our cinematic transition, capture target key and exit.
    if (cinematicNavigateInFlightRef.current) {
      setTargetLocationKey(nextKey)
      // hash scroll (if any) after render; keep it sync to avoid visible jump under reveal.
      if (pendingTo) {
        scrollToHashIfPresent(pendingTo)
      }
      // Allow the new page to enter (fade-in). AnimatePresence will still wait
      // for the old page exit to finish before mounting the new route.
      setPhase('entering')
      return
    }

    // POP: restore scroll if we have it.
    if (navigationType === 'POP') {
      const y = scrollPositionsRef.current.get(nextKey)
      if (typeof y === 'number') {
        const lenis = lenisRef.current
        if (lenis?.scrollTo) lenis.scrollTo(y, { immediate: true })
        else window.scrollTo(0, y)
      }
    }

    // POP: optional soft fade (never cinematic).
    if (navigationType === 'POP') {
      setSoftPhase('fading')
      window.setTimeout(() => setSoftPhase('idle'), 180)
    }
  }, [
    location.key,
    location.pathname,
    location.search,
    location.hash,
    navigationType,
    lenisRef,
    pendingTo,
    scrollToHashIfPresent
  ])

  const value = useMemo<TransitionContextValue>(
    () => ({
      isTransitioning,
      phase,
      kind,
      pendingTo,
      originLocationKey,
      targetLocationKey,
      startTransition,
      notifyCovered,
      notifyEnterDone,
      softPhase
    }),
    [
      isTransitioning,
      phase,
      kind,
      pendingTo,
      originLocationKey,
      targetLocationKey,
      startTransition,
      notifyCovered,
      notifyEnterDone,
      softPhase
    ]
  )

  return <TransitionContext.Provider value={value}>{children}</TransitionContext.Provider>
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  if (typeof window === 'undefined') {
    return <StaticTransitionProvider>{children}</StaticTransitionProvider>
  }
  return <BrowserTransitionProvider>{children}</BrowserTransitionProvider>
}
