export type CubicBezier = readonly [number, number, number, number]

/**
 * Central easing tokens for the project.
 *
 * Based on internal guidelines in `.agents/skills/emilkowal-animations`:
 * - Prefer custom cubic-bezier curves over built-in keywords.
 * - Default UI enter/exit should feel like a strong ease-out.
 * - On-screen movement / FLIP-style transitions can use an ease-in-out curve.
 */

// Strong, energetic ease-out. Default for reveals/enter/exit.
export const easeOut: CubicBezier = [0.22, 1, 0.36, 1]
export const easeOutCss = 'cubic-bezier(0.22, 1, 0.36, 1)' as const

// Cinematic curve used by the route transition (existing feel).
export const easeCinematic: CubicBezier = [0.76, 0, 0.24, 1]
export const easeCinematicCss = 'cubic-bezier(0.76, 0, 0.24, 1)' as const

// Strong ease-in-out for on-screen movement (e.g. FLIP grid↔list transitions).
export const easeInOut: CubicBezier = [0.87, 0, 0.13, 1]
export const easeInOutCss = 'cubic-bezier(0.87, 0, 0.13, 1)' as const

// Snappier ease-out used in Projects thumbnail crossfades (keep current feel).
export const easeOutSnappy: CubicBezier = [0.16, 1, 0.3, 1]
export const easeOutSnappyCss = 'cubic-bezier(0.16, 1, 0.3, 1)' as const

// Extra-smooth curve for continuous / looping motion (silky, low-jerk).
export const easeSilky: CubicBezier = [0.74, 0, 0.21, 0.99]
export const easeSilkyCss = 'cubic-bezier(0.74, 0, 0.21, 0.99)' as const

