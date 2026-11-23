import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ProjectGallery from '../components/ProjectGallery/ProjectGallery'
import CenterUnderline from '../components/CenterUnderline/CenterUnderline'
import ScrambleText from '../components/ScrambleText/ScrambleText'
import UnderlineToBackground from '../components/UnderlineToBackground/UnderlineToBackground'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import { useLenis } from '../contexts/LenisContext'
import { useTransition } from '../transitions/TransitionProvider'
import TransitionLink from '../transitions/TransitionLink'
import { type20_mobile, type24 } from '../styles/typography'
import { projects } from '../data/projects'
import { useIsMobile } from '../hooks/useIsMobile'
import { motion, useReducedMotion } from 'framer-motion'
import { PROJECT_INTRO, PROJECT_INTRO_REDUCED } from '../animations/projectIntro'
import { easeOutCss } from '../animations/easings'

type ImageItem = {
  id: string
  src: string
  alt?: string
}

/**
 * Glob: .webp only, one level of subfolders under assets/.
 * Thumbnail: excluded when filename (case-insensitive) contains "thumbnail".
 * Videos (.mp4) out of scope.
 */
const galleryGlob = import.meta.glob('../../assets/*/*.webp', {
  eager: true
}) as Record<string, { default: string }>

function getImagesForSlug(slug: string | undefined, projectName?: string): ImageItem[] {
  if (!slug) return []
  const segment = `/${slug}/`
  const entries = Object.entries(galleryGlob)
    .filter(([path]) => path.includes(segment))
    .filter(([path]) => {
      const filename = path.split('/').pop() ?? ''
      return !filename.toLowerCase().includes('thumbnail')
    })
  entries.sort(([a], [b]) => a.localeCompare(b))
  return entries.map(([path], index) => {
    const filename = path.split('/').pop() ?? ''
    const id = filename.replace(/\.[^.]+$/, '') || `img-${index}`
    const base = (projectName ?? slug).replace(/[_-]+/g, ' ').trim()
    const n = String(index + 1).padStart(2, '0')
    return {
      id,
      src: galleryGlob[path].default,
      alt: `${base} — image ${n}`
    }
  })
}

export default function Project() {
  const { slug } = useParams<{ slug: string }>()
  const { lenisRef } = useLenis()
  const { isTransitioning } = useTransition()
  const isMobile = useIsMobile()
  const reduceMotion = useReducedMotion()
  const t = reduceMotion ? PROJECT_INTRO_REDUCED : PROJECT_INTRO
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [galleryTransitioning, setGalleryTransitioning] = useState(false)
  const [introReady, setIntroReady] = useState(false)
  const project = useMemo(
    () => projects.find((p) => p.slug === slug),
    [slug]
  )
  const images = useMemo(() => getImagesForSlug(slug, project?.name), [slug, project?.name])
  const headerTextStyle = isMobile ? type20_mobile : type24
  const preloadCount = isMobile ? t.preload.mobileCount : t.preload.desktopCount

  const projectHeaderRef = useRef<HTMLElement>(null)

  // Garantir que página de projeto sempre abre no topo (SPA + reload).
  useEffect(() => {
    if (isTransitioning) return
    if (typeof history.scrollRestoration === 'string') {
      history.scrollRestoration = 'manual'
    }
    requestAnimationFrame(() => {
      const lenis = lenisRef.current
      if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true })
      else window.scrollTo(0, 0)
    })
  }, [slug, lenisRef, isTransitioning])

  const handleAnchorClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault()
      requestAnimationFrame(() => {
        const target = document.getElementById(id)
        if (!target) return
        lenisRef.current?.scrollTo(target, {
          offset: -8,
          immediate: false,
          duration: 1.2
        })
      })
    },
    [lenisRef]
  )

  useEffect(() => {
    const sync = () => {
      if (projectHeaderRef.current) {
        const locked =
          document.body.style.position === 'fixed' || document.body.style.overflow === 'hidden'
        if (locked) {
          return
        }
        const w = document.documentElement.clientWidth
        projectHeaderRef.current.style.width = `${w}px`
      }
    }
    sync()
    window.addEventListener('resize', sync)
    const ro = new ResizeObserver(sync)
    if (document.documentElement) ro.observe(document.documentElement)
    return () => {
      window.removeEventListener('resize', sync)
      ro.disconnect()
    }
  }, [])

  // Preload first-screen images BEFORE revealing the project page to avoid layout "jumps".
  useEffect(() => {
    let cancelled = false
    setIntroReady(false)

    // No images => nothing to preload.
    if (images.length === 0) {
      setIntroReady(true)
      return () => {
        cancelled = true
      }
    }

    const targets = images.slice(0, Math.max(0, preloadCount))
    if (targets.length === 0) {
      setIntroReady(true)
      return () => {
        cancelled = true
      }
    }

    const loadOne = (src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image()
        img.decoding = 'async'
        img.loading = 'eager'
        img.src = src

        const done = () => resolve()
        const fail = () => resolve()

        img.onload = () => {
          // decode() helps ensure the image is ready to paint (when supported).
          const decode = (img as HTMLImageElement & { decode?: () => Promise<void> }).decode
          if (typeof decode === 'function') {
            decode.call(img).then(done).catch(done)
          } else {
            done()
          }
        }
        img.onerror = fail
      })

    Promise.all(targets.map((i) => loadOne(i.src))).then(() => {
      if (cancelled) return
      // Extra frame for layout settle after decoded images are in cache.
      requestAnimationFrame(() => {
        if (cancelled) return
        setIntroReady(true)
      })
    })

    return () => {
      cancelled = true
    }
  }, [images, preloadCount])

  if (!project) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Projeto não encontrado.</p>
        <TransitionLink to="/">Voltar ao início</TransitionLink>
      </div>
    )
  }

  // Covered blank while first-screen images preload (prevents intro jumping).
  if (!introReady) {
    return (
      <div
        style={{
          height: '100dvh',
          width: '100%',
          background: 'var(--color-background)'
        }}
        aria-hidden
      />
    )
  }

  return (
    <div className="project-page-wrapper" style={{ paddingBottom: '2rem' }}>
      <motion.header
        ref={projectHeaderRef}
        className="fixed top-0 left-0 bg-background"
        initial={{ opacity: 0, y: t.header.yFromPx }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: t.header.duration,
          ease: t.header.ease,
          delay: t.startDelay + t.header.delay
        }}
        style={{ zIndex: 10061, left: 0, right: 'auto' }}
      >
        <nav className="grid-12 project-header-nav py-2">
          <div className="col-3 flex items-center project-header-index">
            <CenterUnderline>
              <TransitionLink
                to="/"
                style={{
                  ...headerTextStyle,
                  color: '#000000',
                  textDecoration: 'none'
                }}
              >
                ← Index
              </TransitionLink>
            </CenterUnderline>
          </div>
          {project.url && (
            <div className="project-header-live">
              <CenterUnderline>
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    ...headerTextStyle,
                    color: '#000000',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  See live website ↗
                </a>
              </CenterUnderline>
            </div>
          )}
          <div
            className="col-4 col-start-7 project-header-title flex items-center justify-center"
            style={{ gridColumn: '7 / 11' }}
          >
            <span style={{ ...headerTextStyle, color: '#000000', display: 'block' }}>
              <ScrambleText
                text={`${project.name}, ${view === 'grid' ? 'Grid View' : 'List View'}`}
              />
            </span>
          </div>
          <div className="col-2 col-start-11 project-header-cta flex items-center justify-start">
            <UnderlineToBackground paddingRightEm={0}>
              <a
                href="#contact"
                onClick={(e) => handleAnchorClick(e, 'contact')}
                style={{
                  ...headerTextStyle,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap'
                }}
              >
                Let&apos;s talk
              </a>
            </UnderlineToBackground>
          </div>
        </nav>
      </motion.header>
      {images.length === 0 && (
        <p style={{ marginBottom: '1rem' }}>Nenhuma imagem neste projeto.</p>
      )}
      <ProjectGallery
        images={images}
        onViewChange={setView}
        onTransitioningChange={setGalleryTransitioning}
        introActive
        eagerCount={preloadCount}
      />

      {/* Fade out/in das seções abaixo durante a transição da galeria */}
      <div
        style={{
          opacity: galleryTransitioning ? 0 : 1,
          transition: `opacity 220ms ${easeOutCss}`,
          pointerEvents: galleryTransitioning ? 'none' : 'auto'
        }}
      >
        <section id="contact" style={{ paddingTop: '11.25rem' }}>
          <Contact />
        </section>
        <Footer />
      </div>
    </div>
  )
}
