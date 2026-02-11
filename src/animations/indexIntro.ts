/**
 * Index intro timeline (Hero + subtle menu/header).
 *
 * Goal:
 * - Pure entry animations (replay on every visit to "/")
 * - ZERO layout change at the end of the timeline (only transforms/opacity/clip-path)
 * - Easy timing iteration: tweak values here, not in components.
 *
 * Notes (emilkowal-animations inspired):
 * - Prefer custom cubic-bezier curves over built-ins
 * - Prefer transform/opacity/clip-path (avoid layout props)
 * - Provide reduced-motion fallbacks
 */
import { easeCinematic, easeOut } from './easings'

export const EASE = {
  /**
   * Strong ease-out, energetic but controlled.
   * Good default for reveals and text entrance.
   */
  out: easeOut,
  /**
   * More "cinematic" curve (matches the existing page transition feel).
   */
  cinematic: easeCinematic
} as const

export const INDEX_INTRO = {
  /**
   * Global offset before anything starts.
   * Use this to align with route "enter" fade if you want.
   */
  startDelay: 0.06,

  /**
   * (1) Image unmask (curtain)
   * - Image stays still
   * - A "curtain" overlay moves down to reveal
   * - Optional clip-path reveal for crisp edges / no layout shift
   */
  image: {
    // T1: curtain drop (overlay translateY)
    curtainDelay: 0.0,
    // Slower than before to emphasize the "curtain" feel.
    curtainDuration: 1.25,
    curtainEase: EASE.cinematic,
    curtainOvershoot: 1.04, // >1 makes sure it clears the bottom edge

    // T1b: optional container clip-path (layout-free)
    clipDelay: 0.02,
    // Keep clip-path slightly faster than the curtain so the curtain still "leads".
    clipDuration: 0.95,
    clipEase: EASE.out
  },

  /**
   * (2) Main title: "Digital Designer"
   * Use small translateY + opacity (no layout shift).
   */
  title: {
    delay: 0.22,
    duration: 0.55,
    ease: EASE.out,
    yFromPx: 14
  },

  /**
   * (3) Paragraph
   */
  paragraph: {
    delay: 0.32,
    duration: 0.48,
    ease: EASE.out,
    yFromPx: 10
  },

  /**
   * (4) Support texts: "Enhanced by AI" + "Index"
   * Staggered and subtle.
   */
  support: {
    delay: 0.42,
    duration: 0.32,
    ease: EASE.out,
    yFromPx: 8,
    staggerStep: 0.07
  },

  /**
   * (5) Menu/header (subtle)
   */
  header: {
    delay: 0.18,
    duration: 0.26,
    ease: EASE.out,
    yFromPx: -6
  }
} as const

/**
 * Reduced motion keeps intent without large movement.
 * (Don't remove everything — keep gentle fades.)
 */
export const INDEX_INTRO_REDUCED = {
  ...INDEX_INTRO,
  startDelay: 0,
  image: {
    ...INDEX_INTRO.image,
    curtainDuration: 0.25,
    clipDuration: 0.2
  },
  title: { ...INDEX_INTRO.title, duration: 0.22, yFromPx: 0 },
  paragraph: { ...INDEX_INTRO.paragraph, duration: 0.22, yFromPx: 0 },
  support: { ...INDEX_INTRO.support, duration: 0.18, yFromPx: 0, staggerStep: 0.04 },
  header: { ...INDEX_INTRO.header, duration: 0.18, yFromPx: 0 }
} as const

