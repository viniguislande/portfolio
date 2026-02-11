import { AnimatePresence, motion } from 'framer-motion'
import { useTransition } from './TransitionProvider'
import { easeOut } from '../animations/easings'

type Props = {
  /** Optional: override overlay color (default: background token). */
  color?: string
}

export default function TransitionOverlay({ color }: Props) {
  const { softPhase } = useTransition()
  const shouldRender = softPhase === 'fading'

  return (
    <AnimatePresence initial={false}>
      {shouldRender && (
        <motion.div
          key="soft"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: easeOut }}
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100vh',
            background: color ?? 'var(--color-background)',
            zIndex: 110000,
            pointerEvents: 'none',
            willChange: 'opacity'
          }}
          aria-hidden
        />
      )}
    </AnimatePresence>
  )
}

