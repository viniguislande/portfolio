/**
 * Project page intro timeline (header + gallery grid).
 *
 * Goal:
 * - Avoid layout shift/jumps during intro (preload first-screen images before render)
 * - Keep the same "language" as Index (ease-out + subtle translate)
 * - Easy tuning via a single config file
 */

import { easeCinematic, easeOut, easeOutCss } from './easings'

export const EASE = {
  /** Strong ease-out, responsive but smooth. */
  out: easeOut,
  /** Cinematic curve (matches route transition curve). */
  cinematic: easeCinematic
} as const

// Same curve as `EASE.out`, but as CSS string for transition/WAAPI usage.
export const EASE_OUT_CSS = easeOutCss

export const PROJECT_INTRO = {
  /** Global offset before the intro starts. */
  startDelay: 0.06,

  /** Preload only the first-screen images to avoid jumps. */
  preload: {
    desktopCount: 6,
    mobileCount: 2
  },

  /** Header entrance (similar to Index). */
  header: {
    delay: 0.12,
    duration: 0.26,
    ease: EASE.out,
    yFromPx: -6
  },

  /** Gallery grid entrance (staggered). */
  galleryGrid: {
    /** Base delay (ms) before the first tile starts animating. */
    baseDelayMs: 120,
    /** Per-tile additional delay (ms). (We still cap using the gallery's max.) */
    // stepMs is applied in ProjectGallery, using its own constants (based on your existing stagger).
    /** Duration (ms) for each tile entrance. */
    durationMs: 420,
    /** Initial translateY for entrance. */
    yFromPx: 10,
    /** CSS easing curve (transform/opacity). */
    easeCss: EASE_OUT_CSS
  }
} as const

export const PROJECT_INTRO_REDUCED = {
  ...PROJECT_INTRO,
  startDelay: 0,
  header: { ...PROJECT_INTRO.header, delay: 0, duration: 0.18, yFromPx: 0 },
  galleryGrid: { ...PROJECT_INTRO.galleryGrid, baseDelayMs: 0, durationMs: 180, yFromPx: 0 }
} as const

