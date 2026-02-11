import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { StaticRouter } from 'react-router-dom/server'
import { useEffect, useRef } from 'react'
import { LenisProvider } from './contexts/LenisContext'
import Home from './pages/Home'
import Project from './pages/Project'
import { TransitionProvider, useTransition } from './transitions/TransitionProvider'
import TransitionOverlay from './transitions/TransitionOverlay'
import Inner from './transitions/Inner'
import { AnimatePresence } from 'framer-motion'
import LoaderGate from './components/LoaderGate/LoaderGate'

function ScrollManager() {
  const location = useLocation()
  const { isTransitioning } = useTransition()
  const prevRef = useRef<string | null>(null)

  useEffect(() => {
    const prev = prevRef.current
    const next = `${location.pathname}${location.search}${location.hash}`
    prevRef.current = next

    ;(() => {
      if (typeof history.scrollRestoration === 'string') {
        history.scrollRestoration = 'manual'
      }

      if (isTransitioning) return
      if (prev && prev === next) return
    })()
  }, [location.pathname, location.search, location.hash, isTransitioning])

  return null
}

function AppShell() {
  const location = useLocation()
  const { phase, notifyCovered, notifyEnterDone } = useTransition()

  const isExiting = phase === 'exiting' || phase === 'covered'
  const isEntering = phase === 'entering'
  const routeKey = `${location.pathname}${location.search}`

  return (
    <>
      <ScrollManager />

      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={routeKey}>
          <Route
            path="/"
            element={
              <Inner
                isExiting={isExiting}
                isEntering={isEntering}
                onCovered={notifyCovered}
                onEnterDone={notifyEnterDone}
              >
                <LoaderGate durationMs={5200} lockScroll>
                  <Home />
                </LoaderGate>
              </Inner>
            }
          />

          <Route
            path="/project/:slug"
            element={
              <Inner
                isExiting={isExiting}
                isEntering={isEntering}
                onCovered={notifyCovered}
                onEnterDone={notifyEnterDone}
              >
                <Project />
              </Inner>
            }
          />
        </Routes>
      </AnimatePresence>

      <TransitionOverlay />
    </>
  )
}

type AppProps = {
  /** SSR/prerender only: the URL being rendered. */
  url?: string
}

function App({ url }: AppProps) {
  return (
    <LenisProvider>
      {typeof window !== 'undefined' ? (
        <BrowserRouter>
          <TransitionProvider>
            <AppShell />
          </TransitionProvider>
        </BrowserRouter>
      ) : (
        <StaticRouter location={url ?? '/'}>
          <TransitionProvider>
            <AppShell />
          </TransitionProvider>
        </StaticRouter>
      )}
    </LenisProvider>
  )
}

export default App
