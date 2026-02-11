"use client"

import { useEffect, useRef } from 'react'
import { animate, stagger } from 'motion'
import { splitText } from 'motion-plus-dom'
import './MotionSplitReveal.css'

export type MotionSplitRevealProps = {
  as?: keyof JSX.IntrinsicElements
  text: string
  className?: string
  delay?: number
}

export default function MotionSplitReveal({
  as: Tag = 'h1',
  text,
  className,
  delay = 0,
}: MotionSplitRevealProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    let cleanup: (() => void) | undefined
    let isCancelled = false

    document.fonts.ready.then(() => {
      if (isCancelled) return
      const root = rootRef.current
      if (!root) return

      const target = root.querySelector("[data-split='true']")
      if (!target) return

      root.style.visibility = 'visible'

      const el = target as HTMLElement
      const originalText = el.textContent ?? ''

      const res = splitText(el, { wordClass: 'split-word' })
      const words = res.words as HTMLElement[]

      const controls = animate(
        words,
        { opacity: [0, 1], y: [14, 0] },
        {
          duration: 0.85,
          ease: [0.22, 1, 0.36, 1],
          delay: stagger(0.06, { startDelay: delay }),
        }
      )

      cleanup = () => {
        controls.cancel()
        // motion-plus-dom doesn't provide a revert API, so restore text content.
        el.textContent = originalText
        el.removeAttribute('aria-label')
      }
    })

    return () => {
      isCancelled = true
      cleanup?.()
    }
  }, [delay])

  return (
    <div ref={rootRef} className={['motionSplitReveal', className].filter(Boolean).join(' ')}>
      <Tag data-split="true">{text}</Tag>
    </div>
  )
}
