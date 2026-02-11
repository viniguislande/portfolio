import heroImage from '../../../assets/hero_main.webp'
import { type24, type88, type20_mobile, type88_mobile } from '../../styles/typography'
import { motion, useReducedMotion } from 'framer-motion'
import { INDEX_INTRO, INDEX_INTRO_REDUCED } from '../../animations/indexIntro'
import SplitLines from '../SplitLines/SplitLines'
import type { CSSProperties } from 'react'
import { useLoaderGate } from '../LoaderGate'

const heroVars = {
  '--hero-top-row': '10.25rem', // desktop top row (164px base)
  '--mobile-text-gap': '3.5rem' // 56px
} as CSSProperties

function Hero() {
  const reduceMotion = useReducedMotion()
  const t = reduceMotion ? INDEX_INTRO_REDUCED : INDEX_INTRO
  const { loaderDone } = useLoaderGate()
  const introOn = loaderDone
  const paragraphText =
    "I design custom websites for companies that don't accept generic solutions. Strategy first, Craft-driven execution. Built to scale, enhanced by AI where it actually matters."

  return (
    <section
      id="index"
      className="relative"
      style={{
        height: '100dvh',
        minHeight: '100dvh',
        overflow: 'hidden',
        paddingBottom: '1.5rem',
        ...heroVars
      }}
    >
      {/* =========================
          DESKTOP
         ========================= */}
      <div
        className="hidden md:grid grid-12 h-full"
        style={{
          gridTemplateRows: 'var(--hero-top-row) 1fr auto',
          alignItems: 'start'
        }}
      >
        {/* IMAGEM DESKTOP */}
        <div
          className="relative z-0 md:z-[10002]"
          style={{
            gridColumn: '4 / 6',
            gridRow: '1 / 3',
            height: '100%'
          }}
        >
          <motion.div
            initial={{
              clipPath: reduceMotion ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)'
            }}
            animate={{
              clipPath: introOn ? 'inset(0 0 0% 0)' : reduceMotion ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)'
            }}
            transition={{
              duration: t.image.clipDuration,
              ease: t.image.clipEase,
              delay: t.startDelay + t.image.clipDelay
            }}
            style={{
              position: 'relative',
              height: '100%',
              willChange: reduceMotion ? 'opacity' : 'clip-path'
            }}
          >
            <img
              src={heroImage}
              alt="Vinicius Guislande"
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                objectFit: 'contain',
                objectPosition: 'top center'
              }}
            />

            {/* Curtain: overlay moves down, image stays still. */}
            <motion.div
              aria-hidden
              initial={{ y: 0 }}
              animate={{ y: introOn ? `${t.image.curtainOvershoot * 100}%` : 0 }}
              transition={{
                duration: t.image.curtainDuration,
                ease: t.image.curtainEase,
                delay: t.startDelay + t.image.curtainDelay
              }}
              style={{
                position: 'absolute',
                inset: 0,
                background: 'var(--color-background)',
                transform: 'translateZ(0)',
                willChange: 'transform',
                pointerEvents: 'none'
              }}
            />
          </motion.div>
        </div>

        {/* INDEX */}
        <div style={{ gridColumn: '1 / 2', gridRow: '2 / 3' }}>
          <motion.span
            initial={{ opacity: 0, y: t.support.yFromPx }}
            animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.support.yFromPx }}
            transition={{
              duration: t.support.duration,
              ease: t.support.ease,
              delay: t.startDelay + t.support.delay + 0 * t.support.staggerStep
            }}
            style={{ ...type24, color: '#000000', display: 'inline-block', willChange: 'transform, opacity' }}
          >
            Index
          </motion.span>
        </div>

        {/* PARÁGRAFO */}
        <div style={{ gridColumn: '7 / 11', gridRow: '2 / 3' }}>
          <SplitLines
            text={paragraphText}
            delay={introOn ? t.startDelay + t.paragraph.delay : 999}
            duration={t.paragraph.duration}
            ease={t.paragraph.ease}
            yFromPx={t.paragraph.yFromPx}
            staggerStep={0.08}
            style={{ ...type24, color: '#000000', margin: 0 }}
          />
        </div>

        {/* ROW 3 */}
        <div style={{ gridColumn: '1 / 3', gridRow: '3 / 4', alignSelf: 'end' }}>
          <motion.p
            initial={{ opacity: 0, y: t.support.yFromPx }}
            animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.support.yFromPx }}
            transition={{
              duration: t.support.duration,
              ease: t.support.ease,
              delay: t.startDelay + t.support.delay + 1 * t.support.staggerStep
            }}
            style={{ ...type24, color: '#000000', margin: 0, whiteSpace: 'nowrap', willChange: 'transform, opacity' }}
          >
            Enhanced by AI
          </motion.p>
        </div>

        <div style={{ gridColumn: '7 / 13', gridRow: '3 / 4', alignSelf: 'end' }}>
          <motion.h1
            initial={{ opacity: 0, y: t.title.yFromPx }}
            animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.title.yFromPx }}
            transition={{
              duration: t.title.duration,
              ease: t.title.ease,
              delay: t.startDelay + t.title.delay
            }}
            style={{ ...type88, color: '#000000', margin: 0, willChange: 'transform, opacity' }}
          >
            Digital Designer
          </motion.h1>
        </div>
      </div>

{/* =========================
    MOBILE (grid-12 vira 6 col)
   ========================= */}
<div
  className="md:hidden grid-12 h-full"
  style={{
    // + 2 linhas hug pra não sobrepor bottom
    gridTemplateRows: 'auto 1fr auto auto',
    alignItems: 'start',
    // reserva espaço pro header fixed (ajuste fino aqui)
    paddingTop: '3.5rem'
  }}
>
  {/* Foto: cols 4-6 (4 / 7), topo, altura auto */}
  <div
    className="relative"
    style={{
      gridColumn: '4 / 7',
      gridRow: '1 / 2',
      alignSelf: 'start'
    }}
  >
    <motion.div
      initial={{
        clipPath: reduceMotion ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)'
      }}
      animate={{
        clipPath: introOn ? 'inset(0 0 0% 0)' : reduceMotion ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)'
      }}
      transition={{
        duration: t.image.clipDuration,
        ease: t.image.clipEase,
        delay: t.startDelay + t.image.clipDelay
      }}
      style={{
        position: 'relative',
        willChange: reduceMotion ? 'opacity' : 'clip-path'
      }}
    >
      <img
        src={heroImage}
        alt="Vinicius Guislande"
        style={{
          width: '100%',
          height: 'auto',
          display: 'block'
        }}
      />
      <motion.div
        aria-hidden
        initial={{ y: 0 }}
        animate={{ y: introOn ? `${t.image.curtainOvershoot * 100}%` : 0 }}
        transition={{
          duration: t.image.curtainDuration,
          ease: t.image.curtainEase,
          delay: t.startDelay + t.image.curtainDelay
        }}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'var(--color-background)',
          transform: 'translateZ(0)',
          willChange: 'transform',
          pointerEvents: 'none'
        }}
      />
    </motion.div>
  </div>

  {/* Index: esquerda, row 1 */}
  <div
    style={{
      gridColumn: '1 / 3',
      gridRow: '1 / 2',
      alignSelf: 'center'
    }}
  >
    <motion.span
      initial={{ opacity: 0, y: t.support.yFromPx }}
      animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.support.yFromPx }}
      transition={{
        duration: t.support.duration,
        ease: t.support.ease,
        delay: t.startDelay + t.support.delay + 0 * t.support.staggerStep
      }}
      style={{
        ...type20_mobile,
        color: '#000000',
        display: 'inline-block',
        willChange: 'transform, opacity'
      }}
    >
      Index
    </motion.span>
  </div>

  {/* Texto: full width, começa 56px abaixo da imagem */}
  <div
    style={{
      gridColumn: '1 / 7',
      gridRow: '2 / 3',
      marginTop: '3.5rem' // 56px
    }}
  >
    <SplitLines
      text={paragraphText}
      delay={introOn ? t.startDelay + t.paragraph.delay : 999}
      duration={t.paragraph.duration}
      ease={t.paragraph.ease}
      yFromPx={t.paragraph.yFromPx}
      staggerStep={0.08}
      style={{ ...type20_mobile, color: '#000000', margin: 0 }}
    />
  </div>

  {/* Row 3: Enhanced (full width) */}
  <div
    style={{
      gridColumn: '1 / 7',
      gridRow: '3 / 4',
      alignSelf: 'end'
    }}
  >
    <motion.p
      initial={{ opacity: 0, y: t.support.yFromPx }}
      animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.support.yFromPx }}
      transition={{
        duration: t.support.duration,
        ease: t.support.ease,
        delay: t.startDelay + t.support.delay + 1 * t.support.staggerStep
      }}
      style={{
        ...type20_mobile,
        color: '#000000',
        margin: 0,
        whiteSpace: 'nowrap',
        willChange: 'transform, opacity'
      }}
    >
      Enhanced by AI
    </motion.p>
  </div>

  {/* Row 4: Title (full width) */}
  <div
    style={{
      gridColumn: '1 / 7',
      gridRow: '4 / 5',
      alignSelf: 'end',
      marginTop: '-0.5rem'
    }}
  >
    <motion.h1
      initial={{ opacity: 0, y: t.title.yFromPx }}
      animate={introOn ? { opacity: 1, y: 0 } : { opacity: 0, y: t.title.yFromPx }}
      transition={{
        duration: t.title.duration,
        ease: t.title.ease,
        delay: t.startDelay + t.title.delay
      }}
      style={{ ...type88_mobile, color: '#000000', margin: 0, willChange: 'transform, opacity' }}
    >
      Digital Designer
    </motion.h1>
  </div>
</div>
    </section>
  )
}

export default Hero
