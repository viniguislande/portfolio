import { useState, useRef, useEffect, ElementType } from 'react'
import { motion } from 'framer-motion'

type UnderlineToBackgroundProps = {
  children: React.ReactNode
  className?: string
  hoverTextColor?: string
  baseTextColor?: string
  underlineThicknessEm?: number
  paddingXEm?: number
  /** Right padding (default: paddingXEm). Use 0 no header para alinhar texto à borda da coluna. */
  paddingRightEm?: number
  paddingYEm?: number
  as?: ElementType
} & Omit<
  React.HTMLAttributes<HTMLElement> &
    React.ButtonHTMLAttributes<HTMLButtonElement> &
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'children' | 'className'
>

/**
 * UnderlineToBackground Component
 * 
 * Replica o efeito "Underline To Background" do FancyComponents.
 * Um underline fino se expande verticalmente para virar um background completo,
 * enquanto o texto muda de cor para manter contraste.
 * 
 * Por que o underline e o background são o mesmo elemento:
 * - O mesmo elemento visual começa como underline fino (altura mínima)
 * - No hover, usa scaleY para crescer verticalmente até cobrir todo o texto
 * - Não há dois elementos separados - é uma transformação do mesmo elemento
 * 
 * Por que scaleY + transform-origin: bottom é a chave do efeito:
 * - scaleY escala verticalmente sem causar reflow
 * - transform-origin: 50% 100% (bottom) faz crescer de baixo para cima
 * - Sem isso, o underline cresceria do centro ou de cima, quebrando o efeito
 * 
 * Por que isso é performático:
 * - transform: scaleY é GPU-accelerated, não causa reflow ou repaint
 * - Animar height causaria reflow a cada frame, impactando performance
 * - will-change: transform otimiza ao avisar o browser antecipadamente
 */
function UnderlineToBackground({
  children,
  className = '',
  hoverTextColor = '#00803A',
  baseTextColor = '#000',
  underlineThicknessEm = 0.1,
  paddingXEm = 0.2,
  paddingRightEm,
  paddingYEm = 0.15,
  as: Component = 'span',
  style,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: UnderlineToBackgroundProps) {
  const [isHovered, setIsHovered] = useState(false)
  const textWrapperRef = useRef<HTMLSpanElement>(null)
  const underlineRef = useRef<HTMLDivElement>(null)
  const [scaleY, setScaleY] = useState(1)
  const rightPad = paddingRightEm ?? paddingXEm

  useEffect(() => {
    const updateScale = () => {
      if (textWrapperRef.current && underlineRef.current) {
        // Medir altura total do wrapper de texto (incluindo padding)
        const totalHeight = textWrapperRef.current.offsetHeight
        
        // Medir altura inicial do underline (em pixels)
        // O underline tem altura definida em em, então precisamos do font-size
        const fontSize = parseFloat(getComputedStyle(textWrapperRef.current).fontSize)
        const underlineHeightPx = fontSize * underlineThicknessEm
        
        if (underlineHeightPx > 0) {
          // Calcular scaleY necessário para cobrir toda a altura
          const targetScale = totalHeight / underlineHeightPx
          setScaleY(targetScale)
        }
      }
    }
    
    // Aguardar próximo frame para garantir que elementos estão renderizados
    requestAnimationFrame(() => {
      updateScale()
    })
    
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [underlineThicknessEm, paddingYEm])

  return (
    <Component
      {...rest}
      className={className}
      style={{
        position: 'relative',
        display: 'inline-block',
        ...(style as React.CSSProperties | undefined)
      }}
      onPointerEnter={(e: React.PointerEvent<HTMLElement>) => {
        setIsHovered(true)
        onPointerEnter?.(e)
      }}
      onPointerLeave={(e: React.PointerEvent<HTMLElement>) => {
        setIsHovered(false)
        onPointerLeave?.(e)
      }}
    >
      {/* Texto com padding - sempre acima do background */}
      <span
        ref={textWrapperRef}
        style={{
          position: 'relative',
          display: 'inline-block',
          color: isHovered ? hoverTextColor : baseTextColor,
          transition: 'color 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: 1, // Sempre acima do background
          paddingLeft: `${paddingXEm}em`,
          paddingRight: `${rightPad}em`,
          paddingTop: `${paddingYEm}em`,
          paddingBottom: `${paddingYEm}em`
        }}
      >
        {children}
      </span>
      
      {/* Underline/Background - cresce de baixo para cima */}
      <motion.div
        ref={underlineRef}
        style={{
          position: 'absolute',
          bottom: 0, // Alinhado à base do wrapper (que contém o texto com padding)
          left: `-${paddingXEm}em`, // Cobre padding horizontal à esquerda
          right: `-${rightPad}em`, // Cobre padding horizontal à direita
          height: `${underlineThicknessEm}em`, // Altura inicial do underline
          backgroundColor: baseTextColor,
          transformOrigin: '50% 100%', // Cresce de baixo para cima (bottom)
          willChange: 'transform', // Otimização de performance
          zIndex: 0 // Atrás do texto
        }}
        animate={{
          scaleY: isHovered ? scaleY : 1
        }}
        transition={{
          duration: isHovered ? 0.35 : 0.25, // Hover in: 0.35s, hover out: 0.25s
          ease: [0.22, 1, 0.36, 1] // Cubic-bezier suave (ease-out "premium")
        }}
      />
    </Component>
  )
}

export default UnderlineToBackground
