import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import TransitionLink from '../../transitions/TransitionLink'
import CenterUnderline from '../CenterUnderline/CenterUnderline'
import { projects } from '../../data/projects'
import { type24, type88, type20_mobile, type88_mobile } from '../../styles/typography'
import { useIsMobile } from '../../hooks/useIsMobile'
import { useLenis } from '../../contexts/LenisContext'

function Footer() {
  const { pathname } = useLocation()
  const isProjectPage = pathname.startsWith('/project/')
  const projectsCount = projects.length
  const isMobile = useIsMobile()
  const { lenisRef } = useLenis()
  const titleStyle = isMobile ? type20_mobile : type24
  const linkStyle = {
    ...titleStyle,
    color: '#000000',
    textDecoration: 'none' as const
  }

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

  return (
    <footer className="bg-background">
      <div className="grid-12 footer-grid">
        {/* Row 1: titles — aligned across sections */}
        <p className="footer-title footer-title-availability" style={{ ...titleStyle, color: '#000000', margin: 0 }}>Availability</p>
        <p className="footer-title footer-title-navigation" style={{ ...titleStyle, color: '#000000', margin: 0 }}>Navigation</p>
        <p className="footer-title footer-title-social" style={{ ...titleStyle, color: '#000000', margin: 0 }}>Social</p>

        {/* Row 2: lines — aligned across sections */}
        <hr className="footer-line footer-line-availability" />
        <hr className="footer-line footer-line-navigation" />
        <hr className="footer-line footer-line-social" />

        {/* Row 3: content — paragraph aligned with Index/Linkedin (each left-aligned in its block) */}
        <div className="footer-content-availability">
          <p className="footer-availability-text" style={{ ...titleStyle, color: '#000000', margin: 0 }}>
            Currently available for freelance projects and part time opportunities.
          </p>
        </div>
        <nav className="footer-content-navigation footer-nav-links">
          {isProjectPage ? (
            <CenterUnderline>
              <TransitionLink to="/" style={linkStyle}>← Index</TransitionLink>
            </CenterUnderline>
          ) : (
            <>
              <CenterUnderline>
                <a href="#index" style={linkStyle} onClick={(e) => handleAnchorClick(e, 'index')}>
                  Index
                </a>
              </CenterUnderline>
              <CenterUnderline>
                <a href="#work" style={linkStyle} onClick={(e) => handleAnchorClick(e, 'work')}>
                  Work [{projectsCount}]
                </a>
              </CenterUnderline>
              <CenterUnderline>
                <a href="#about" style={linkStyle} onClick={(e) => handleAnchorClick(e, 'about')}>
                  About
                </a>
              </CenterUnderline>
              <CenterUnderline>
                <a href="#manifesto" style={linkStyle} onClick={(e) => handleAnchorClick(e, 'manifesto')}>
                  Manifesto
                </a>
              </CenterUnderline>
            </>
          )}
        </nav>
        <div className="footer-content-social footer-social-links">
          <CenterUnderline>
              <a href="https://www.linkedin.com/in/vinicius-guislande/" target="_blank" rel="noopener noreferrer" style={linkStyle}>Linkedin</a>
            </CenterUnderline>
            <CenterUnderline>
              <a href="https://dribbble.com/iniV" target="_blank" rel="noopener noreferrer" style={linkStyle}>Dribbble</a>
            </CenterUnderline>
            <CenterUnderline>
              <a href="/curriculum.pdf" target="_blank" rel="noopener noreferrer" style={linkStyle}>Resume</a>
            </CenterUnderline>
        </div>

        {/* Digital Designer — desktop cols 7–13, row 4, aligned with Hero */}
        <div className="footer-digital-designer">
          <p
            className="hidden md:block"
            style={{
              ...type88,
              color: '#000000',
              margin: 0
            }}
          >
            Digital Designer
          </p>
          <p
            className="md:hidden"
            style={{
              ...type88_mobile,
              color: '#000000',
              margin: 0
            }}
          >
            Digital Designer
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
