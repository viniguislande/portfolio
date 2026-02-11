import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEventHandler
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import TransitionLink from '../../transitions/TransitionLink'
import { useTransition } from '../../transitions/TransitionProvider'
import { useLenis } from '../../contexts/LenisContext'
import { projects } from '../../data/projects'
import { type24, type20_mobile } from '../../styles/typography'
import ScrambleText from '../ScrambleText/ScrambleText'
import { easeOut, easeOutSnappy } from '../../animations/easings'

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

type Band = { topPageY: number; bottomPageY: number; index: number }
type ProjectItem = (typeof projects)[number]

function Projects() {
  const [isMobile, setIsMobile] = useState(false)
  const { startTransition, isTransitioning } = useTransition()
  const reduceMotion = useReducedMotion()
  const [canPortal, setCanPortal] = useState(false)

  const [thumbX, setThumbX] = useState<{ left: number; width: number } | null>(null)
  const [thumbHeight, setThumbHeight] = useState<number | null>(null)
  const [thumbTop, setThumbTop] = useState<number>(32)
  const [displayedProjectIndex, setDisplayedProjectIndex] = useState<number | null>(null)

  const [isThumbLocked, setIsThumbLocked] = useState(false)
  const [lockedThumb, setLockedThumb] = useState<ProjectItem | null>(null)
  const unlockTimeoutIdRef = useRef<number | null>(null)

  useEffect(() => {
    setCanPortal(true)
  }, [])

  const rowText = isMobile ? type20_mobile : type24
  const headerStyle = isMobile ? type20_mobile : type24

  const sectionRef = useRef<HTMLElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const projectRowRefs = useRef<(HTMLDivElement | null)[]>([])

  // ✅ Dois slots: desktop (dentro da lista) e mobile (fora, só medição)
  const thumbSlotDesktopRef = useRef<HTMLDivElement>(null)
  const thumbSlotMobileRef = useRef<HTMLDivElement>(null)

  const bandsRef = useRef<Band[]>([])

  const pointerMoveRafIdRef = useRef<number | null>(null)
  const latestPointerClientYRef = useRef<number | null>(null)
  const latestPointerClientXRef = useRef<number | null>(null)

  const scrollRafRef = useRef<number | null>(null)
  const targetIndexRef = useRef<number | null>(null)
  const displayIndexFloatRef = useRef<number>(0)
  const wasTargetNullRef = useRef<boolean>(true)

  const { lenisRef, scrollRef } = useLenis()

  const activeProject = useMemo(
    () => (displayedProjectIndex !== null ? projects[displayedProjectIndex] : null),
    [displayedProjectIndex]
  )

  const thumbProject = isThumbLocked && lockedThumb ? lockedThumb : activeProject

  const lockThumbFor = (project: ProjectItem) => {
    setLockedThumb(project)
    setIsThumbLocked(true)

    // Fallback: if anything goes wrong, release the lock.
    if (unlockTimeoutIdRef.current != null) {
      window.clearTimeout(unlockTimeoutIdRef.current)
    }
    unlockTimeoutIdRef.current = window.setTimeout(() => {
      unlockTimeoutIdRef.current = null
      setIsThumbLocked(false)
      setLockedThumb(null)
    }, 2000)
  }

  useEffect(() => {
    // If we didn't navigate (or transition finished), release the lock.
    if (isTransitioning) return
    if (unlockTimeoutIdRef.current != null) {
      window.clearTimeout(unlockTimeoutIdRef.current)
      unlockTimeoutIdRef.current = null
    }
    if (isThumbLocked || lockedThumb) {
      setIsThumbLocked(false)
      setLockedThumb(null)
    }
  }, [isTransitioning, isThumbLocked, lockedThumb])

  useEffect(() => {
    return () => {
      if (unlockTimeoutIdRef.current != null) {
        window.clearTimeout(unlockTimeoutIdRef.current)
        unlockTimeoutIdRef.current = null
      }
    }
  }, [])

  // ---------- helpers ----------
  const getScrollY = useCallback(() => {
    const native = window.scrollY ?? 0
    const lenis = lenisRef.current
    if (!lenis) return native

    const lenisScroll = scrollRef.current ?? 0
    // If Lenis isn't ready / out of sync, prefer native scrollY (fixes mobile init).
    return Math.abs(native - lenisScroll) > 2 ? native : lenisScroll
  }, [lenisRef, scrollRef])

  const indexFromPageY = (pageY: number) => {
    const bands = bandsRef.current
    if (!bands.length) return null
    if (pageY < bands[0].topPageY || pageY > bands[bands.length - 1].bottomPageY) return null

    let lo = 0
    let hi = bands.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      const b = bands[mid]
      if (pageY < b.topPageY) hi = mid - 1
      else if (pageY > b.bottomPageY) lo = mid + 1
      else return b.index
    }
    return null
  }

  const isCursorInsideSection = () => {
    const x = latestPointerClientXRef.current
    const y = latestPointerClientYRef.current
    const sectionEl = sectionRef.current
    if (x == null || y == null || !sectionEl) return false
    const r = sectionEl.getBoundingClientRect()
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
  }

  const computeTargetFromCursor = () => {
    const y = latestPointerClientYRef.current
    if (y == null) return

    const inside = isCursorInsideSection()
    const next = inside ? indexFromPageY(y + getScrollY()) : null

    if (targetIndexRef.current !== next) {
      targetIndexRef.current = next
    }
  }

  // Mobile detect
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // ✅ captura global do cursor no desktop
  useEffect(() => {
    if (isMobile) return
    const onPointerMove = (e: PointerEvent) => {
      latestPointerClientXRef.current = e.clientX
      latestPointerClientYRef.current = e.clientY
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [isMobile])

  // ✅ mede o slot correto por breakpoint
  const measureThumbSlot = () => {
    const slot = (
      isMobile ? thumbSlotMobileRef.current : thumbSlotDesktopRef.current
    )?.getBoundingClientRect()
    if (!slot) return
    setThumbX({ left: slot.left, width: slot.width })
  }

  useLayoutEffect(() => {
    measureThumbSlot()
    const onResize = () => measureThumbSlot()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile])

  // ✅ Mobile init robustness: re-measure slot when it gets a real width (e.g. after images/fonts/layout settle)
  useEffect(() => {
    const el = (isMobile ? thumbSlotMobileRef.current : thumbSlotDesktopRef.current) ?? null
    if (!el) return

    let rafId = 0
    const ro = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => measureThumbSlot())
    })
    ro.observe(el)

    // One extra measure on next frame (covers first mount)
    rafId = requestAnimationFrame(() => measureThumbSlot())

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile])

  // Fixed container height (max of all thumbs at slot width)
  useEffect(() => {
    if (!thumbX?.width) return
    let cancelled = false
    let loaded = 0
    const heights: number[] = []

    projects.forEach((project) => {
      const img = new Image()
      img.src = project.thumbnailPath
      img.onload = () => {
        if (cancelled) return
        const aspectRatio = img.width / img.height || 1
        heights.push(thumbX.width / aspectRatio)
        loaded++
        if (loaded === projects.length && heights.length) setThumbHeight(Math.max(...heights))
      }
      img.onerror = () => {
        loaded++
        if (loaded === projects.length && heights.length) setThumbHeight(Math.max(...heights))
      }
    })

    return () => {
      cancelled = true
    }
  }, [thumbX?.width])

  // Fixed Y top (viewport centered)
  useEffect(() => {
    if (thumbHeight == null) return
    const computeTop = () => {
      const vh = window.innerHeight
      const paddingTop = 32
      const paddingBottom = 16
      const ideal = (vh - thumbHeight) / 2
      setThumbTop(clamp(ideal, paddingTop, vh - thumbHeight - paddingBottom))
    }
    computeTop()
    window.addEventListener('resize', computeTop)
    return () => window.removeEventListener('resize', computeTop)
  }, [thumbHeight])

  // Build bands in PAGE coordinates
  useLayoutEffect(() => {
    const container = listContainerRef.current
    if (!container) return

    const buildBands = () => {
      const rows = projectRowRefs.current.filter(Boolean) as HTMLDivElement[]
      if (!rows.length) {
        bandsRef.current = []
        return
      }

      const scrollY = getScrollY()
      const rects = rows.map((r) => r.getBoundingClientRect())
      const pageRects = rects.map((rect) => ({
        top: rect.top + scrollY,
        bottom: rect.bottom + scrollY
      }))

      const bands: Band[] = pageRects.map((rect, i) => {
        const prev = pageRects[i - 1]
        const next = pageRects[i + 1]
        const topPageY = prev ? (prev.bottom + rect.top) / 2 : rect.top
        const bottomPageY = next ? (rect.bottom + next.top) / 2 : rect.bottom
        return { topPageY, bottomPageY, index: i }
      })

      bandsRef.current = bands

      // ✅ Mobile: initialize active index as soon as bands exist
      if (isMobile) {
        const pageY = getScrollY() + window.innerHeight / 2
        const nextIndex = indexFromPageY(pageY)
        setDisplayedProjectIndex((prev) => (prev === nextIndex ? prev : nextIndex))
      }
    }

    buildBands()
    // Run once more after first paint; helps when refs/layout settle slightly later on mobile.
    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => buildBands())
    })

    const ro = new ResizeObserver(() => requestAnimationFrame(() => buildBands()))
    ro.observe(container)
    projectRowRefs.current.forEach((row) => row && ro.observe(row))

    const onResize = () => buildBands()
    window.addEventListener('resize', onResize)

    // ✅ corrigido: sem parêntese extra
    const fontRebuild = () => requestAnimationFrame(() => buildBands())
    window.addEventListener('load', fontRebuild)

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('load', fontRebuild)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile])

  // Desktop pointer move
  const handlePointerMoveSection: PointerEventHandler<HTMLElement> = (e) => {
    if (isMobile) return
    latestPointerClientXRef.current = e.clientX
    latestPointerClientYRef.current = e.clientY

    if (pointerMoveRafIdRef.current != null) return
    pointerMoveRafIdRef.current = window.requestAnimationFrame(() => {
      pointerMoveRafIdRef.current = null
      computeTargetFromCursor()
    })
  }

  // Desktop: Lenis scroll poke
  useEffect(() => {
    if (isMobile) return
    const lenis = lenisRef.current
    if (!lenis) return

    const onScroll = () => {
      if (scrollRafRef.current != null) return
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null
        computeTargetFromCursor()
      })
    }

    const unsub = lenis.on('scroll', onScroll)
    return () => {
      if (typeof unsub === 'function') unsub()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, lenisRef])

  // ✅ Desktop: RAF tracking contínuo enquanto fizer sentido (Locomotive vibe)
  useEffect(() => {
    if (isMobile) return

    let rafId: number | null = null
    let wasInside = false

    const tick = () => {
      const inside = isCursorInsideSection()

      if (inside) {
        computeTargetFromCursor()
      } else if (wasInside) {
        if (targetIndexRef.current !== null) targetIndexRef.current = null
      }

      wasInside = inside
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile])

  const handleMouseLeaveSection = () => {
    if (!isMobile) targetIndexRef.current = null
  }

  // Desktop: lerp displayed index toward target
  useEffect(() => {
    if (isMobile) return
    const LERP_FACTOR = 0.18
    let rafId: number | null = null

    const tick = () => {
      const target = targetIndexRef.current

      if (target === null) {
        wasTargetNullRef.current = true
        displayIndexFloatRef.current = 0
        setDisplayedProjectIndex((prev) => (prev === null ? prev : null))
      } else {
        if (wasTargetNullRef.current) {
          wasTargetNullRef.current = false
          displayIndexFloatRef.current = target
          setDisplayedProjectIndex(target)
        } else {
          const current = displayIndexFloatRef.current
          const next = current + (target - current) * LERP_FACTOR
          displayIndexFloatRef.current = next
          const rounded = Math.round(next)
          setDisplayedProjectIndex((prev) => (prev === rounded ? prev : rounded))
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId)
    }
  }, [isMobile])

  // Mobile: center-of-viewport -> band lookup (do NOT depend on Lenis being ready)
  useEffect(() => {
    if (!isMobile) return

    let rafId: number | null = null
    const recompute = () => {
      const pageY = getScrollY() + window.innerHeight / 2
      const nextIndex = indexFromPageY(pageY)
      setDisplayedProjectIndex((prev) => (prev === nextIndex ? prev : nextIndex))
    }

    const onScroll = () => {
      if (rafId != null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        recompute()
      })
    }

    recompute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId != null) cancelAnimationFrame(rafId)
    }
  }, [getScrollY, isMobile])

  return (
    <section
      ref={sectionRef}
      className="relative"
      style={{ paddingBottom: '2rem' }}
      onMouseLeave={handleMouseLeaveSection}
      onPointerEnter={(e) => {
        // Fix: entering without moving should still activate hover target.
        if (isMobile) return
        latestPointerClientXRef.current = e.clientX
        latestPointerClientYRef.current = e.clientY
        requestAnimationFrame(() => computeTargetFromCursor())
      }}
      onPointerMove={handlePointerMoveSection}
    >
      {/* Overlay da thumbnail (portaled para fora do wrapper transformado) */}
      {canPortal &&
        thumbX &&
        thumbHeight != null &&
        thumbProject &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: `${thumbX.width}px`,
              height: `${thumbHeight}px`,
              transform: `translate3d(${thumbX.left}px, ${thumbTop}px, 0)`,
              pointerEvents: 'none',
              // Keep below the cinematic slide (zIndex 110000), but above normal content.
              zIndex: 10050,
              overflow: 'hidden',
              willChange: 'transform',
              backgroundColor: 'transparent'
            }}
          >
            {isThumbLocked ? (
              <motion.img
                key={`locked-${thumbProject.slug}`}
                data-thumb-state="locked"
                src={thumbProject.thumbnailPath}
                alt={thumbProject.name}
                initial={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                animate={
                  reduceMotion
                    ? { opacity: [1, 0] }
                    : {
                        opacity: [1, 0.75, 0],
                        scale: [1, 0.97, 0.97],
                        filter: ['blur(0px)', 'blur(10px)', 'blur(10px)']
                      }
                }
                transition={
                  reduceMotion
                    ? { duration: 0.18, ease: easeOut }
                    : {
                        duration: 0.3,
                        // Emil-style ease-out (custom curve)
                        ease: easeOutSnappy,
                        times: [0, 0.7, 1]
                      }
                }
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  willChange: reduceMotion ? 'opacity' : 'transform, opacity, filter'
                }}
              />
            ) : (
              <AnimatePresence initial={false} mode="sync">
                <motion.img
                  key={thumbProject.slug}
                  src={thumbProject.thumbnailPath}
                  alt={thumbProject.name}
                  initial={{ opacity: 0, scale: 1.01, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.99, filter: 'blur(6px)' }}
                  transition={{
                    duration: 0.2,
                    ease: easeOutSnappy
                  }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    objectFit: 'contain',
                    objectPosition: 'center'
                  }}
                />
              </AnimatePresence>
            )}
          </div>,
          document.body
        )}

      <div className="grid-12 relative">
        <div className="hidden md:contents">
          <div className="col-3" style={{ paddingBottom: '0rem' }}>
            <h2 style={{ ...headerStyle, color: '#000000', margin: 0 }}>Projects</h2>
          </div>

          <div className="col-3 col-start-4" style={{ paddingBottom: '0rem' }}>
            <h2 style={{ ...headerStyle, color: '#000000', margin: 0 }}>Category</h2>
          </div>

          <div className="col-2 col-start-11" style={{ paddingBottom: '0rem' }}>
            <h2 style={{ ...headerStyle, color: '#000000', margin: 0 }}>Year</h2>
          </div>
        </div>

        <div className="col-12" style={{ marginTop: '0.5rem' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile
                ? 'repeat(6, minmax(0, 1fr))'
                : 'repeat(12, minmax(0, 1fr))',
              gap: '1.25rem',
              alignItems: 'flex-start',
              position: 'relative'
            }}
          >
            {/* Slot de medição MOBILE fora da lista */}
            {isMobile && (
              <div
                style={{
                  gridColumn: '3 / 6',
                  height: 1,
                  pointerEvents: 'none'
                }}
              >
                <div ref={thumbSlotMobileRef} style={{ height: 1 }} />
              </div>
            )}

            <div ref={listContainerRef} style={{ gridColumn: isMobile ? '1 / -1' : '1 / 13' }}>
              {projects.map((project, index) => {
                const isActive = displayedProjectIndex === index
                const categoryCta =
                  project.category === 'Full project' ? 'See Full project' : 'See Website'
                const categoryText = isActive ? categoryCta : project.category
                const yearText = isActive ? '(→)' : String(project.year)
                const to = `/project/${project.slug}`

                return (
                  <div
                    key={project.slug}
                    ref={(el) => {
                      projectRowRefs.current[index] = el
                    }}
                    style={{
                      marginBottom: '0.75rem',
                      backgroundColor: isActive ? '#000000' : 'transparent',
                      color: isActive ? '#00803A' : '#000000',
                      transition:
                        'background-color 0.15s cubic-bezier(0.2, 0.8, 0.2, 1), color 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)',
                      cursor: 'pointer',
                      display: 'grid',
                      gridTemplateColumns: isMobile
                        ? 'repeat(6, minmax(0, 1fr))'
                        : 'repeat(12, minmax(0, 1fr))',
                      gap: '1.25rem',
                      alignItems: 'center',
                      boxSizing: 'border-box'
                    }}
                    role="link"
                    tabIndex={0}
                    onClick={(e) => {
                      if (isMobile) return
                      if (isTransitioning) return
                      const t = e.target as HTMLElement | null
                      if (t?.closest?.('a')) return

                      lockThumbFor(project)
                      startTransition(to)
                    }}
                    onKeyDown={(e) => {
                      if (isTransitioning) return
                      if (e.key !== 'Enter' && e.key !== ' ') return
                      e.preventDefault()

                      if (!isMobile) lockThumbFor(project)
                      startTransition(to)
                    }}
                  >
                    {/* TITLE */}
                    <TransitionLink
                      to={to}
                      onClick={() => {
                        if (isMobile) return
                        if (isTransitioning) return
                        lockThumbFor(project)
                      }}
                      style={{
                        textDecoration: 'none',
                        color: 'inherit',
                        gridColumn: '1 / 4',
                        display: 'flex',
                        alignItems: 'center',
                        minWidth: 0
                      }}
                    >
                      <span
                        style={{
                          ...rowText,
                          display: 'block',
                          minWidth: 0,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {project.name}
                      </span>
                    </TransitionLink>

                    {/* CATEGORY (desktop only) */}
                    <TransitionLink
                      to={to}
                      onClick={() => {
                        if (isMobile) return
                        if (isTransitioning) return
                        lockThumbFor(project)
                      }}
                      style={{
                        textDecoration: 'none',
                        color: 'inherit',
                        gridColumn: '4 / 7',
                        display: isMobile ? 'none' : 'flex',
                        alignItems: 'center',
                        minWidth: 0
                      }}
                    >
                      <ScrambleText
                        text={categoryText}
                        scrambleSpeed={50}
                        maxIterations={8}
                        useOriginalCharsOnly={true}
                        style={{
                          ...rowText,
                          display: 'block',
                          minWidth: 0,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      />
                    </TransitionLink>

                    {/* THUMB SLOT (desktop only) */}
                    {!isMobile && (
                      <div style={{ gridColumn: '7 / 10' }}>
                        {index === 0 && <div ref={thumbSlotDesktopRef} style={{ height: 1 }} />}
                      </div>
                    )}

                    {/* YEAR / ARROW */}
                    <TransitionLink
                      to={to}
                      onClick={() => {
                        if (isMobile) return
                        if (isTransitioning) return
                        lockThumbFor(project)
                      }}
                      style={{
                        textDecoration: 'none',
                        color: 'inherit',
                        gridColumn: isMobile ? '6 / 7' : '11 / 13',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isMobile ? 'flex-end' : 'flex-start',
                        minWidth: 0
                      }}
                    >
                      <ScrambleText
                        text={yearText}
                        scrambleSpeed={50}
                        maxIterations={8}
                        useOriginalCharsOnly={true}
                        style={{
                          ...rowText,
                          fontVariantNumeric: 'tabular-nums',
                          minWidth: '4ch',
                          whiteSpace: 'nowrap'
                        }}
                      />
                    </TransitionLink>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="md:hidden col-12" style={{ marginTop: '1rem' }} />
      </div>
    </section>
  )
}

export default Projects
