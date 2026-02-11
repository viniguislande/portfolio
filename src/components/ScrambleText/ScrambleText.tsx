import { useEffect, useRef, useState, type CSSProperties } from 'react'

export type ScrambleTextProps = {
  text: string
  className?: string
  style?: CSSProperties
  scrambleSpeed?: number
  maxIterations?: number
  useOriginalCharsOnly?: boolean
  characters?: string
}

const DEFAULT_SCRAMBLE_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{};:,.<>?/\\|~'

function ScrambleText({
  text,
  className,
  style,
  scrambleSpeed = 50,
  maxIterations = 8,
  useOriginalCharsOnly = true,
  characters = DEFAULT_SCRAMBLE_CHARS
}: ScrambleTextProps) {
  const [renderText, setRenderText] = useState(text)
  const intervalRef = useRef<number | null>(null)
  const prevTextRef = useRef(text)

  useEffect(() => {
    if (text === prevTextRef.current) {
      setRenderText(text)
      return
    }

    const from = prevTextRef.current
    const to = text
    prevTextRef.current = text

    if (intervalRef.current != null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    const maxLen = Math.max(from.length, to.length)

    let pool = characters
    if (useOriginalCharsOnly) {
      const set = new Set<string>()
      for (const ch of `${from}${to}`) {
        if (ch !== ' ' && ch !== '\n' && ch !== '\t') set.add(ch)
      }
      pool = Array.from(set).join('') || characters
    }

    const randomChar = () => {
      const i = Math.floor(Math.random() * pool.length)
      return pool[i] ?? ' '
    }

    let iteration = 0
    setRenderText(from)

    intervalRef.current = window.setInterval(() => {
      iteration++
      const progress = Math.min(1, iteration / maxIterations)

      if (progress >= 1) {
        if (intervalRef.current != null) {
          window.clearInterval(intervalRef.current)
          intervalRef.current = null
        }
        setRenderText(to)
        return
      }

      const out: string[] = []
      for (let i = 0; i < maxLen; i++) {
        const target = to[i] ?? ' '
        const previous = from[i] ?? ' '

        if (target === ' ' && previous === ' ') {
          out.push(' ')
          continue
        }

        const reveal = Math.random() < progress
        out.push(reveal ? target : randomChar())
      }

      setRenderText(out.join(''))
    }, scrambleSpeed)

    return () => {
      if (intervalRef.current != null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [text, scrambleSpeed, maxIterations, useOriginalCharsOnly, characters])

  useEffect(() => {
    return () => {
      if (intervalRef.current != null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [])

  return (
    <span
      className={className}
      style={{ display: 'inline-block', whiteSpace: 'pre', ...style }}
      aria-label={text}
    >
      {renderText}
    </span>
  )
}

export default ScrambleText
