import { useState, useEffect, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import CenterUnderline from '../CenterUnderline/CenterUnderline'
import UnderlineToBackground from '../UnderlineToBackground/UnderlineToBackground'
import ScrambleText from '../ScrambleText/ScrambleText'
import { projects } from '../../data/projects'
import { type24, type20_mobile, type88_mobile } from '../../styles/typography'
import { useIsMobile } from '../../hooks/useIsMobile'
import { useLenis } from '../../contexts/LenisContext'
import { INDEX_INTRO, INDEX_INTRO_REDUCED } from '../../animations/indexIntro'
import { useReducedMotion } from 'framer-motion'

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [menuTopLeftText, setMenuTopLeftText] = useState('Vinicius Guislande')
  const [menuTopRightText, setMenuTopRightText] = useState('Menu')
  const isMobile = useIsMobile()
  const { lenisRef } = useLenis()
  const reduceMotion = useReducedMotion()
  const t = reduceMotion ? INDEX_INTRO_REDUCED : INDEX_INTRO
  const titleStyle = isMobile ? type20_mobile : type24
  const projectsCount = projects.length
  const year = new Date().getFullYear()

  const handleLinkClick = useCallback(() => {
    setIsMenuOpen(false)
  }, [])

  // Anchor click usando Lenis (sem quebrar o header)
  const handleAnchorClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      // sempre previne o salto nativo do browser
      e.preventDefault()

      setIsMenuOpen(false)

      // espera 1 frame pro menu começar a fechar antes de scrollar
      requestAnimationFrame(() => {
        const target = document.getElementById(id)
        if (!target) return

        // Lenis scrollTo (suave e consistente)
        // offset: altura do header (ajuste fino se precisar)
        lenisRef.current?.scrollTo(target, {
          offset: -8, // pequeno respiro
          immediate: false,
          duration: 1.2
        })
      })
    },
    [lenisRef]
  )

  // When menu opens, trigger scramble from header labels to "Menu" / "Close"
  useEffect(() => {
    if (isMenuOpen) {
      setMenuTopLeftText('Menu')
      setMenuTopRightText('Close')
    } else {
      setMenuTopLeftText('Vinicius Guislande')
      setMenuTopRightText('Menu')
    }
  }, [isMenuOpen])

  // Lock scroll when menu is open (mobile only): body overflow + Lenis stop/start
  useEffect(() => {
    if (!isMobile) return

    if (isMenuOpen) {
      const lenis = lenisRef.current
      const prevOverflow = document.body.style.overflow
      const prevTouchAction = document.body.style.touchAction

      // trava o body, mas o menu (um fixed scroller) continua scrollando
      document.body.style.overflow = 'hidden'
      document.body.style.touchAction = 'none'
      lenis?.stop()

      return () => {
        document.body.style.overflow = prevOverflow
        document.body.style.touchAction = prevTouchAction
        lenis?.start()
      }
    }
  }, [isMenuOpen, isMobile, lenisRef])

  // Sincroniza largura do header com o document (evita desalinhamento quando há scrollbar)
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const sync = () => {
      if (headerRef.current) {
        headerRef.current.style.width = `${document.documentElement.clientWidth}px`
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

  return (
    <>
      <motion.header
        ref={headerRef}
        className="fixed top-0 left-0 bg-background"
        initial={{ opacity: 0, y: t.header.yFromPx }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: t.header.duration,
          ease: t.header.ease,
          delay: t.startDelay + t.header.delay
        }}
        style={{
          zIndex: 10001,
          left: 0,
          right: 'auto',
          ...(isMobile && isMenuOpen ? { backgroundColor: 'transparent' } : {}),
          ...(isMobile
            ? {
                borderBottom: `1px solid ${isMenuOpen ? '#FFFFFF' : 'transparent'}`,
                transition: 'border-color 0.2s ease'
              }
            : {})
        }}
      >
        <nav className="grid-12 py-2">
          {/* Desktop Navigation */}
          <div className="hidden md:contents">
            {/* Nome/Logo - Coluna 1-3 */}
            <a
              href="#index"
              onClick={(e) => handleAnchorClick(e, 'index')}
              className="col-3 flex items-center"
              style={{
                ...titleStyle,
                color: '#000000',
                textDecoration: 'none'
              }}
            >
              Vinicius Guislande
            </a>

            {/* Links de navegação - Coluna 7-10 */}
            <div className="col-4 col-start-7 flex items-center" style={{ gridColumn: '7 / 11' }}>
              <span style={{ ...titleStyle, color: '#000000' }}>
                <CenterUnderline>
                  <a
                    href="#index"
                    onClick={(e) => handleAnchorClick(e, 'index')}
                    style={{ color: '#000000', textDecoration: 'none' }}
                  >
                    Index
                  </a>
                </CenterUnderline>
                ,{' '}
                <CenterUnderline>
                  <a
                    href="#work"
                    onClick={(e) => handleAnchorClick(e, 'work')}
                    style={{ color: '#000000', textDecoration: 'none' }}
                  >
                    Work [{projectsCount}]
                  </a>
                </CenterUnderline>
                ,{' '}
                <CenterUnderline>
                  <a
                    href="#about"
                    onClick={(e) => handleAnchorClick(e, 'about')}
                    style={{ color: '#000000', textDecoration: 'none' }}
                  >
                    About
                  </a>
                </CenterUnderline>
                ,{' '}
                <CenterUnderline>
                  <a
                    href="#manifesto"
                    onClick={(e) => handleAnchorClick(e, 'manifesto')}
                    style={{ color: '#000000', textDecoration: 'none' }}
                  >
                    Manifesto
                  </a>
                </CenterUnderline>
              </span>
            </div>

            {/* Let's talk - Coluna 11-12 (início alinhado à coluna 11) */}
            <div className="col-2 col-start-11 flex items-center justify-start">
              <UnderlineToBackground paddingRightEm={0}>
                <a
                  href="#contact"
                  onClick={(e) => handleAnchorClick(e, 'contact')}
                  style={{
                    ...titleStyle,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Let&apos;s talk
                </a>
              </UnderlineToBackground>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden col-12 flex justify-between items-center">
            {isMenuOpen ? (
              <>
                <span
                  style={{
                    ...type20_mobile,
                    color: '#FFFFFF',
                    transition: 'color 0.3s ease',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <ScrambleText text={menuTopLeftText} />
                </span>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  style={{
                    ...type20_mobile,
                    color: '#FFFFFF',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'color 0.3s ease',
                    whiteSpace: 'nowrap'
                  }}
                  aria-label="Close menu"
                >
                  <ScrambleText text={menuTopRightText} />
                </button>
              </>
            ) : (
              <>
                <a
                  href="#index"
                  onClick={(e) => handleAnchorClick(e, 'index')}
                  style={{
                    ...type20_mobile,
                    color: '#000000',
                    textDecoration: 'none',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Vinicius Guislande
                </a>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(true)}
                  style={{
                    ...type20_mobile,
                    color: '#000000',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                  aria-label="Open menu"
                >
                  Menu
                </button>
              </>
            )}
          </div>
        </nav>
      </motion.header>

      {/* Menu Mobile Fullscreen */}
      <AnimatePresence>
        {isMenuOpen && (
          <div
            className="fixed inset-0"
            style={{ zIndex: 10000 }}
            onClick={handleLinkClick}
            aria-hidden={!isMenuOpen}
          >
            {/* IMPORTANTE:
               Este container É o scroller e NÃO usa transform.
               A animação é via clip-path (parece slide, mas não quebra scroll no iOS).
            */}
            <motion.div
              className="fixed inset-0 bg-black"
              onClick={(e) => e.stopPropagation()}
              initial={{ clipPath: 'inset(0 0 0 100%)' }}
              animate={{ clipPath: 'inset(0 0 0 0%)' }}
              exit={{ clipPath: 'inset(0 0 0 100%)' }}
              transition={{ type: 'tween', duration: 0.35, ease: [0.87, 0, 0.13, 1] }}
              style={{
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                height: '100dvh',
                padding: '0 1rem 1.5rem'
              }}
            >
              {/* Nav links */}
              <motion.div
                style={{
                  paddingTop: '4rem',
                  marginTop: '4.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.5rem'
                }}
                variants={{
                  animate: { transition: { staggerChildren: 0.04, delayChildren: 0.08 } }
                }}
                initial="initial"
                animate="animate"
              >
                {[
                  { id: 'index', label: 'Index' },
                  { id: 'work', label: `Work [${projectsCount}]` },
                  { id: 'about', label: 'About' },
                  { id: 'manifesto', label: 'Manifesto' },
                  { id: 'contact', label: "Let's talk", underline: true }
                ].map((item) => (
                  <motion.a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleAnchorClick(e, item.id)}
                    variants={{
                      initial: { opacity: 0, y: 6 },
                      animate: {
                        opacity: 1,
                        y: 0,
                        transition: { opacity: { duration: 0.25 }, y: { duration: 0.2 } }
                      }
                    }}
                    style={{
                      ...type88_mobile,
                      color: '#FFFFFF',
                      textDecoration: 'none',
                      display: 'block',
                      width: '100%',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.underline ? (
                      <span style={{ textDecoration: 'underline' }}>{item.label}</span>
                    ) : (
                      item.label
                    )}
                  </motion.a>
                ))}
              </motion.div>

              {/* Footer */}
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  opacity: { duration: 0.25 },
                  y: { duration: 0.2 },
                  delay: 0.08 + 5 * 0.04
                }}
                style={{
                  ...type20_mobile,
                  color: '#FFFFFF',
                  margin: '2.5rem 0 0'
                }}
              >
                ®Vinicius Guislande, {year}
              </motion.p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default Header
