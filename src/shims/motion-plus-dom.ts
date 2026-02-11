export type SplitTextOptions = {
  wordClass?: string
  lineClass?: string
}

type SplitResult = {
  words: HTMLElement[]
  lines: HTMLElement[]
}

function clear(el: HTMLElement) {
  while (el.firstChild) el.removeChild(el.firstChild)
}

function toWordSpans(text: string, wordClass?: string) {
  const frag = document.createDocumentFragment()
  const words: HTMLElement[] = []

  // Preserve spaces as text nodes so wrapping doesn't break spacing.
  const parts = text.split(/(\s+)/)
  for (const part of parts) {
    if (!part) continue
    if (/^\s+$/.test(part)) {
      frag.appendChild(document.createTextNode(part))
      continue
    }
    const span = document.createElement('span')
    if (wordClass) span.className = wordClass
    span.textContent = part
    words.push(span)
    frag.appendChild(span)
  }

  return { frag, words }
}

function buildLinesFromWords(words: HTMLElement[], lineClass?: string) {
  const lines: HTMLElement[] = []
  let currentTop: number | null = null
  let currentLine: HTMLElement | null = null

  for (const w of words) {
    const top = w.offsetTop
    if (currentTop == null || Math.abs(top - currentTop) > 1) {
      currentTop = top
      currentLine = document.createElement('span')
      if (lineClass) currentLine.className = lineClass
      currentLine.style.display = 'block'
      currentLine.style.whiteSpace = 'normal'
      lines.push(currentLine)
    }
    currentLine!.appendChild(w)
    // Put back a single space between words (visual; keeps line wrapping reasonable)
    currentLine!.appendChild(document.createTextNode(' '))
  }

  return lines
}

export function splitText(el: HTMLElement, opts: SplitTextOptions = {}): SplitResult {
  const original = el.textContent ?? ''

  // Basic fallback: split into words, then infer lines by offsetTop.
  clear(el)
  const { frag, words } = toWordSpans(original, opts.wordClass)
  el.appendChild(frag)

  // If caller asked for lines, wrap inferred lines; else still return empty lines array.
  let lines: HTMLElement[] = []
  if (opts.lineClass) {
    lines = buildLinesFromWords(words, opts.lineClass)
    clear(el)
    for (const line of lines) el.appendChild(line)
  }

  return { words, lines }
}

