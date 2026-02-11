/**
 * Tipografia base (4 tamanhos) baseada no Figma.
 *
 * Nota importante:
 * - Figma usa letter-spacing em %, mas CSS não aceita % para `letter-spacing`.
 * - Conversão usada: -1% => -0.01em, -4% => -0.04em
 */
export const type24 = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '1.5rem', // 24px
  lineHeight: '1.2em',
  letterSpacing: '-0.01em'
} as const

export const type48 = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '3rem', // 48px
  lineHeight: '1.18em',
  letterSpacing: '-0.04em'
} as const

export const type64 = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '4rem', // 64px
  lineHeight: '1.13em',
  letterSpacing: '-0.04em'
} as const

export const type88 = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '5.5rem', // 88px
  lineHeight: '0.85em',
  letterSpacing: '-0.04em'
} as const

// Mobile (Figma: 28px, line-height ~1.15, letter-spacing -2% => -0.02em)
export const type28 = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '1.75rem', // 28px
  lineHeight: '1.15em',
  letterSpacing: '-0.02em'
} as const

/**
 * Adaptações mobile (starting point 375px, rem).
 * Cheat code: 24→20, 48→28, 64→32, 88→48.
 * Line-height preservado por tamanho; letter-spacing menos negativo quando a fonte diminui.
 */
// Mobile: 24px → 20px (1.25rem). Line-height 1.2em; letter-spacing -1% → -0.5% (-0.005em)
export const type20_mobile = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '1.25rem', // 20px
  lineHeight: '1.2em',
  letterSpacing: '-0.005em'
} as const

// Mobile: mesmo tier 24→20 (alias para títulos pequenos)
export const type24_mobile = {
  ...type20_mobile
} as const

// Mobile: 48px → 28px (1.75rem). Line-height 1.18em (type48); letter-spacing -4% → -3.5% (-0.035em)
export const type48_mobile = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '1.75rem', // 28px
  lineHeight: '1.18em',
  letterSpacing: '-0.035em'
} as const

// Mobile: 64px → 32px (2rem). Line-height 1.13em (type64); letter-spacing -4% → -3.5% (-0.035em)
export const type32_mobile = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '2rem', // 32px
  lineHeight: '1.13em',
  letterSpacing: '-0.035em'
} as const

// Mobile: 88px → 48px (3rem). Line-height 0.85em (type88); letter-spacing -4% → -3.5% (-0.035em)
export const type88_mobile = {
  fontFamily: 'Overused Grotesk',
  fontWeight: 400,
  fontSize: '3rem', // 48px
  lineHeight: '0.85em',
  letterSpacing: '-0.035em'
} as const

