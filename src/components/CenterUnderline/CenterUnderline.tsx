import { useState, ElementType } from 'react'
import { motion } from 'framer-motion'

interface CenterUnderlineProps {
  children: React.ReactNode
  className?: string
  as?: ElementType
}

/**
 * CenterUnderline Component
 * 
 * Replica o efeito "Center Underline" do FancyComponents.
 * O underline aparece do centro no hover e desaparece para o centro no hover out.
 * 
 * Por que transform-origin: 50% 50% é o segredo:
 * - Permite que o scaleX cresça/encolha do centro (esquerda e direita simultaneamente)
 * - Sem isso, o scaleX começaria da borda esquerda, criando um efeito diferente
 * 
 * Por que animar transform: scaleX é melhor para performance:
 * - Transform é GPU-accelerated, não causa reflow ou repaint
 * - Apenas a camada de composição é atualizada, não o layout
 * - will-change: transform otimiza ainda mais ao avisar o browser antecipadamente
 * 
 * Por que pointer-events: none não deve ser usado aqui:
 * - O hover é detectado no wrapper (onPointerEnter/onPointerLeave)
 * - Se o underline tivesse pointer-events: none, não afetaria, mas não é necessário
 * - O underline está abaixo do texto (z-index implícito), então o hover funciona no wrapper
 */
function CenterUnderline({ children, className = '', as: Component = 'span' }: CenterUnderlineProps) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Component
      className={className}
      style={{
        position: 'relative',
        display: 'inline-block'
      }}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      {children}
      <motion.div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '0.125rem', // ~2px em rem
          backgroundColor: 'currentColor',
          transformOrigin: '50% 50%', // Centro - permite crescimento simétrico
          willChange: 'transform' // Otimização: avisa o browser que transform vai mudar
        }}
        animate={{
          scaleX: isHovered ? 1 : 0
        }}
        transition={{
          duration: isHovered ? 0.35 : 0.25, // Hover in: 0.35s, hover out: 0.25s
          ease: [0.22, 1, 0.36, 1] // Cubic-bezier suave (ease-out "premium")
        }}
      />
    </Component>
  )
}

export default CenterUnderline
