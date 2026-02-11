import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type20_mobile, type24 } from '../../styles/typography'
import { useLenis } from '../../contexts/LenisContext'
import { useReducedMotion } from 'framer-motion'
import { PROJECT_INTRO, PROJECT_INTRO_REDUCED } from '../../animations/projectIntro'
import { easeInOutCss, easeOutCss } from '../../animations/easings'

export type ImageItem = {
  id: string
  src: string
  alt?: string
}

type Props = {
  images: ImageItem[]
  onViewChange?: (v: 'grid' | 'list') => void
  onTransitioningChange?: (isTransitioning: boolean) => void
  /** When true, run the initial grid intro animation (images + labels). */
  introActive?: boolean
  /** Make first N images eager (pairs with preloading in Project page). */
  eagerCount?: number
}

type Tile =
  | { type: 'image'; img: ImageItem; index: number }
  | { type: 'empty'; key: string }

const EASING = easeInOutCss
const DURATION = 900 // ms

type VisualState = 'grid' | 'opening' | 'list' | 'closing'

function hashString(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function formatSlot(n: number) {
  return `[${String(n).padStart(2, '0')}]`
}

function getLabelPaddingTop(): string {
  const fs = type24.fontSize
  if (fs.endsWith('px')) {
    const n = parseFloat(fs)
    return `${n * 1.2}px`
  }
  if (fs.endsWith('rem')) {
    const n = parseFloat(fs)
    return `${n * 16 * 1.2}px`
  }
  return '2rem'
}

const LABEL_PADDING_TOP = getLabelPaddingTop()
const LABEL_GAP = '0.75rem'
const TILE_TOP_PADDING = `calc(${LABEL_PADDING_TOP} + ${LABEL_GAP})`
const STAGGER_STEP_MS = 18
const STAGGER_MAX_MS = 220
const GRID_ROW_GAP = '2.5rem'

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Regras editoriais:
 * - Desktop: linhas de 6 slots (col span 2)
 * - Mobile: linhas de 2 slots (col span 3)
 * - Desktop: evitar "III" (mais de 2 imagens seguidas)
 * - Evitar repetir o mesmo padrão em linhas consecutivas
 * - Garantir “vazios” (E) em linhas enquanto houver bastante imagem
 */
const DESKTOP_PATTERNS: string[] = [
  'IIEIIE',
  'EIIEII',
  'IIEEII',
  'IEIIEI',
  'IIEIEI',
  'EIEIIE',
  'IEIEII',
  'IIEIEE',
  'EIIEIE',
  'IEIIEE',
  'EEIIEI',
  'EIEEII',
  'IIEEIE'
].filter((p) => !p.includes('III'))

const MOBILE_PATTERNS: string[] = ['II', 'IE', 'II', 'IE']

function pickPattern(
  patterns: string[],
  prev: string | null,
  maxImagesThisRow: number,
  rand: () => number,
  forceAtLeastOneEmpty: boolean
) {
  const candidates = patterns.filter((p) => {
    if (prev && p === prev) return false
    const imgCount = [...p].filter((c) => c === 'I').length
    if (imgCount > maxImagesThisRow) return false
    if (forceAtLeastOneEmpty && !p.includes('E')) return false
    return true
  })

  if (candidates.length === 0) {
    const fallback = patterns.filter((p) => {
      const imgCount = [...p].filter((c) => c === 'I').length
      if (imgCount > maxImagesThisRow) return false
      if (forceAtLeastOneEmpty && !p.includes('E')) return false
      return true
    })
    return fallback[Math.floor(rand() * fallback.length)] ?? patterns[0]
  }

  return candidates[Math.floor(rand() * candidates.length)]
}

function buildEditorialTiles(images: ImageItem[], isMobile: boolean): Tile[] {
  if (images.length === 0) return []

  const seed = hashString(images.map((i) => i.id).join('|'))
  const rand = mulberry32(seed)

  const rowSize = isMobile ? 2 : 6
  const patterns = isMobile ? MOBILE_PATTERNS : DESKTOP_PATTERNS

  const tiles: Tile[] = []
  let imgIndex = 0
  let row = 0
  let prevPattern: string | null = null

  while (imgIndex < images.length) {
    const remaining = images.length - imgIndex
    const maxImgsThisRow = Math.min(remaining, rowSize)

    const forceEmpty = !isMobile && remaining > rowSize
    const pattern = pickPattern(patterns, prevPattern, maxImgsThisRow, rand, forceEmpty)

    prevPattern = pattern
    row++

    for (let c = 0; c < pattern.length; c++) {
      const ch = pattern[c]
      if (ch === 'I' && imgIndex < images.length) {
        tiles.push({ type: 'image', img: images[imgIndex], index: imgIndex })
        imgIndex++
      } else {
        tiles.push({ type: 'empty', key: `empty-r${row}-c${c}-${imgIndex}` })
      }
    }
  }

  return tiles
}

export default function ProjectGallery({
  images,
  onViewChange,
  onTransitioningChange,
  introActive,
  eagerCount
}: Props) {
  const { lenisRef } = useLenis()
  const reduceMotion = useReducedMotion()
  const introConfig = reduceMotion ? PROJECT_INTRO_REDUCED : PROJECT_INTRO
  const gridRootRef = useRef<HTMLDivElement | null>(null)
  const listRootRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  const overlayRef = useRef<HTMLDivElement | null>(null)
  const animatingRef = useRef(false)

  const [visual, setVisual] = useState<VisualState>('grid')
  const [renderList, setRenderList] = useState(false)
  const [listSurfaceVisible, setListSurfaceVisible] = useState(false)
  const [clonesActive, setClonesActive] = useState(false)
  const [listOverlayMode, setListOverlayMode] = useState(false)
  const [stageHeightPx, setStageHeightPx] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const labelTextStyle = isMobile ? type20_mobile : type24

  // Intro: start hidden, then reveal with stagger once.
  const [introHidden, setIntroHidden] = useState(true)
  const introPlayedRef = useRef(false)

  // TEMPORARY debug: refs to read current state from rAF callbacks
  const visualRef = useRef(visual)
  const renderListRef = useRef(renderList)
  const listSurfaceVisibleRef = useRef(listSurfaceVisible)
  visualRef.current = visual
  renderListRef.current = renderList
  listSurfaceVisibleRef.current = listSurfaceVisible

  const hasImages = images.length > 0
  const ordered = useMemo(() => images, [images])

  // Ensure intro starts hidden when new image set mounts.
  useEffect(() => {
    if (!introActive) return
    if (introPlayedRef.current) return
    setIntroHidden(true)
  }, [images, introActive])

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)')
    const update = () => setIsMobile(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (introPlayedRef.current) return
    if (!introActive) return
    // We only want to run the intro in the initial GRID state (not during open/close).
    if (visual !== 'grid') return
    // If reduced motion, reveal immediately.
    if (reduceMotion) {
      introPlayedRef.current = true
      setIntroHidden(false)
      return
    }

    // Flip introHidden false after a couple frames to ensure the browser
    // has committed the initial hidden styles and CSS transitions trigger.
    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        introPlayedRef.current = true
        setIntroHidden(false)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [introActive, reduceMotion, visual])

  const tiles = useMemo(() => buildEditorialTiles(ordered, isMobile), [ordered, isMobile])

  const ensureOverlay = useCallback(() => {
    if (overlayRef.current) return overlayRef.current
    const overlay = document.createElement('div')
    overlay.style.position = 'fixed'
    overlay.style.inset = '0'
    overlay.style.zIndex = '10060'
    overlay.style.pointerEvents = 'none'
    overlay.style.background = 'transparent'
    overlay.style.contain = 'paint'
    overlay.style.isolation = 'isolate'
    document.body.appendChild(overlay)
    overlayRef.current = overlay
    return overlay
  }, [])

  const removeOverlay = useCallback(() => {
    overlayRef.current?.remove()
    overlayRef.current = null
  }, [])

  const measureRectsById = (root: HTMLElement, selector: string) => {
    const nodes = Array.from(root.querySelectorAll<HTMLImageElement>(selector))
    const map = new Map<string, { el: HTMLImageElement; rect: DOMRect }>()
    for (const el of nodes) {
      const id = el.getAttribute('data-flip-id')
      if (!id) continue
      map.set(id, { el, rect: el.getBoundingClientRect() })
    }
    return map
  }

  const makeClone = (imgEl: HTMLImageElement, fromRect: DOMRect) => {
    const clone = imgEl.cloneNode(true) as HTMLImageElement

    // ✅ clone não pode herdar visibility hidden
    clone.style.visibility = 'visible'
    clone.style.display = 'block'
    clone.style.opacity = '1'

    clone.style.position = 'fixed'
    clone.style.top = `${fromRect.top}px`
    clone.style.left = `${fromRect.left}px`
    clone.style.width = `${fromRect.width}px`
    clone.style.height = `${fromRect.height}px`
    clone.style.transformOrigin = 'top left'
    clone.style.margin = '0'
    clone.style.pointerEvents = 'none'
    clone.style.willChange = 'transform'
    clone.style.backfaceVisibility = 'hidden'
    clone.style.transform = 'translateZ(0)'

    return clone
  }

  const animateClones = async (pairs: Array<{ clone: HTMLElement; from: DOMRect; to: DOMRect }>) => {
    const animations = pairs.map(({ clone, from, to }) => {
      const dx = to.left - from.left
      const dy = to.top - from.top
      const sx = from.width ? to.width / from.width : 1
      const sy = from.height ? to.height / from.height : 1

      return clone.animate(
        [
          { transform: 'translate(0px, 0px) scale(1, 1)' },
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }
        ],
        { duration: DURATION, easing: EASING, fill: 'forwards' }
      )
    })

    await Promise.all(animations.map((a) => a.finished.catch(() => null)))
  }

  const open = useCallback(async () => {
    if (animatingRef.current) return
    if (!hasImages) return
    const gridRoot = gridRootRef.current
    if (!gridRoot) return

    animatingRef.current = true
    let notified = false
    onTransitioningChange?.(true)
    notified = true

    try {
      // Congela altura e põe LIST em overlay (mesmo referencial do GRID) para o FLIP
      // não calcular dy enorme (lista abaixo do grid) e evitar "pulos" verticais.
      const gridH = gridRoot.getBoundingClientRect().height
      const anchorTopBefore = stageRef.current?.getBoundingClientRect().top ?? null
      const scrollYBefore = window.scrollY
      flushSync(() => {
        setStageHeightPx(gridH)
        setListOverlayMode(true)
        setRenderList(true)
        setListSurfaceVisible(false)
      })

      const gridMap = measureRectsById(gridRoot, 'img[data-flip="grid"][data-flip-id]')

      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

      const listRoot = listRootRef.current
      if (!listRoot) return

      const listMap = measureRectsById(listRoot, 'img[data-flip="list"][data-flip-id]')

      const overlay = ensureOverlay()
      const pairs: Array<{ clone: HTMLElement; from: DOMRect; to: DOMRect }> = []

      for (const [id, from] of gridMap.entries()) {
        const to = listMap.get(id)
        if (!to) continue
        const clone = makeClone(from.el, from.rect)
        overlay.appendChild(clone)
        pairs.push({ clone, from: from.rect, to: to.rect })
      }

      if (pairs.length === 0) {
        removeOverlay()
        setListSurfaceVisible(true)
        setVisual('list')
        onViewChange?.('list')
        return
      }

      setClonesActive(true)
      setVisual('opening')
      onViewChange?.('list')

      await animateClones(pairs)

      // ✅ commit síncrono do destino antes de remover overlay
      flushSync(() => {
        setListSurfaceVisible(true)
        setVisual('list')
        setClonesActive(false)
      })
      onViewChange?.('list')

      // ✅ espera paint real (2 frames)
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

      // Mantém LIST em overlay (mesmo top do GRID) e só expande a altura do stage.
      // Importante: enquanto a LIST estiver absolute, o stage precisa manter height,
      // senão as seções abaixo (form/footer) sobem e sobrepõem a galeria.
      const listH = listRoot.getBoundingClientRect().height

      flushSync(() => {
        setStageHeightPx(listH)
      })
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

      // Evita scroll anchoring ao expandir milhares de px no stage.
      // Mantém o stage no mesmo lugar visual após a expansão.
      const anchorTopAfter = stageRef.current?.getBoundingClientRect().top ?? null
      if (anchorTopBefore != null && anchorTopAfter != null) {
        const delta = anchorTopAfter - anchorTopBefore
        if (Math.abs(delta) > 0.5) window.scrollBy(0, delta)
      } else if (window.scrollY !== scrollYBefore) {
        window.scrollTo(0, scrollYBefore)
      }

      // Não soltamos stageHeightPx aqui; ele será liberado no close(), quando voltarmos ao GRID.

      removeOverlay()
    } finally {
      if (notified) {
        onTransitioningChange?.(false)
      }
      animatingRef.current = false
    }
  }, [ensureOverlay, hasImages, onTransitioningChange, onViewChange, removeOverlay])

  const close = useCallback(async () => {
    if (animatingRef.current) return
    if (!hasImages) return

    const gridRoot = gridRootRef.current
    const listRoot = listRootRef.current
    if (!gridRoot || !listRoot) return

    animatingRef.current = true
    let notified = false
    onTransitioningChange?.(true)
    notified = true

    // Enquanto fechamos, já traz o topo do stage de volta para perto do viewport,
    // para evitar clamp brusco quando a altura do documento colapsar.
    const stageEl = stageRef.current
    let targetY: number | null = null
    let didPreScroll = false
    if (stageEl) {
      const stagePageTop = stageEl.getBoundingClientRect().top + window.scrollY
      targetY = Math.max(0, stagePageTop - 56)

      // Scroll suave (mais longo) para não ficar brusco.
      // Importante: fazemos isso ANTES de medir/toRects e animar clones,
      // para não mudar o referencial no meio do FLIP.
      lenisRef.current?.scrollTo(targetY, { immediate: false, duration: 1.2 })

      // aguarda scroll aproximar do target antes de iniciar o FLIP
      for (let i = 0; i < 180; i++) {
        if (Math.abs(window.scrollY - targetY) < 2) break
        await new Promise<void>((r) => requestAnimationFrame(() => r()))
      }
      didPreScroll = true
    }

    // Captura anchorTop *depois* do pre-scroll (senão a compensação inclui esse movimento).
    const anchorTopBefore = stageRef.current?.getBoundingClientRect().top ?? null

    try {
      // Durante o fechamento, coloca LIST em overlay e congela altura atual
      const listH = listRoot.getBoundingClientRect().height
      flushSync(() => {
        setStageHeightPx(listH)
        setListOverlayMode(true)
        setListSurfaceVisible(true)
      })
      gridRoot.style.visibility = 'hidden'

      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

      const gridMap = measureRectsById(gridRoot, 'img[data-flip="grid"][data-flip-id]')
      const listMap = measureRectsById(listRoot, 'img[data-flip="list"][data-flip-id]')

      const overlay = ensureOverlay()
      const pairs: Array<{ clone: HTMLElement; from: DOMRect; to: DOMRect }> = []

      for (const [id, from] of listMap.entries()) {
        const to = gridMap.get(id)
        if (!to) continue
        const clone = makeClone(from.el, from.rect)
        overlay.appendChild(clone)
        pairs.push({ clone, from: from.rect, to: to.rect })
      }

      setClonesActive(true)
      setVisual('closing')
      setListSurfaceVisible(false)
      onViewChange?.('grid')

      if (pairs.length === 0) {
        removeOverlay()
        setClonesActive(false)
        gridRoot.style.visibility = 'visible'
        setVisual('grid')
        setRenderList(false)
        onViewChange?.('grid')
        return
      }

      await animateClones(pairs)

      // ✅ commit síncrono do destino antes de destravar e tirar overlay
      flushSync(() => {
        setClonesActive(false)
        setVisual('grid')
      })
      onViewChange?.('grid')

      gridRoot.style.visibility = 'visible'

      removeOverlay()
      setRenderList(false)

      // Ajusta altura para o GRID antes de soltar overlay/height
      const gridH = gridRoot.getBoundingClientRect().height
      flushSync(() => {
        setStageHeightPx(gridH)
        setListOverlayMode(false)
      })
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
      setStageHeightPx(null)
      // Compensa pequenos shifts de scroll anchoring mantendo o stage no mesmo lugar visual.
      // Se já fizemos pre-scroll, não aplicamos essa compensação (evita “ir pro final”).
      const anchorTopAfter = stageRef.current?.getBoundingClientRect().top ?? null
      if (!didPreScroll && anchorTopBefore != null && anchorTopAfter != null) {
        const delta = anchorTopAfter - anchorTopBefore
        // Só compensa shifts pequenos; deltas enormes tendem a causar clamp para o fim da página.
        if (Math.abs(delta) > 0.5 && Math.abs(delta) < 200) {
          window.scrollBy(0, delta)
        }
      }
    } finally {
      if (notified) {
        onTransitioningChange?.(false)
      }
      animatingRef.current = false
    }
  }, [ensureOverlay, hasImages, lenisRef, onTransitioningChange, onViewChange, removeOverlay])

  useEffect(() => {
    if (visual !== 'list') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visual, close])

  useLayoutEffect(() => {
    return () => {
      removeOverlay()
      animatingRef.current = false
    }
  }, [removeOverlay])

  // ✅ visibilidade baseada no estado final + clones
  const hideGridImgs = visual === 'list' || clonesActive
  const hideListImgs = visual === 'grid' || clonesActive
  const labelsHidden = clonesActive || visual !== 'grid'

  // Intro should not affect layout, only visuals (opacity/transform).
  const introOn = Boolean((introActive ?? false) && visual === 'grid' && !clonesActive)

  const gridOutOfFlow = visual !== 'grid'
  const listOutOfFlow = listOverlayMode || visual === 'opening' || visual === 'closing' || clonesActive

  return (
    <div
      ref={stageRef}
      style={{
        position: 'relative',
        overflowAnchor: 'none',
        ...(stageHeightPx != null ? { height: `${stageHeightPx}px`, overflow: 'hidden' } : {})
      }}
    >
      {/* GRID (sempre montado) */}
      <div
        ref={gridRootRef}
        className="gallery-stage grid-12"
        style={{
          cursor: hasImages ? 'pointer' : 'default',
          pointerEvents: visual === 'grid' ? 'auto' : 'none',
          rowGap: GRID_ROW_GAP,
          ...(gridOutOfFlow ? { position: 'absolute', top: 0, left: 0, right: 0 } : { position: 'relative' })
        }}
        onClick={visual === 'grid' ? open : undefined}
        aria-hidden={visual !== 'grid'}
      >
        {tiles.map((tile, i) => {
          const delayMs = Math.min(i * STAGGER_STEP_MS, STAGGER_MAX_MS)
          const introBase = introOn ? introConfig.galleryGrid.baseDelayMs : 0
          const labelDelay = labelsHidden ? '0ms' : `${introBase + delayMs}ms`
          const labelOpacityHidden = labelsHidden || (introOn && introHidden)
          const labelTransformHidden = labelsHidden || (introOn && introHidden)

          if (tile.type === 'empty') {
            return (
              <div
                key={tile.key}
                className="gallery-tile"
                style={{ position: 'relative', boxSizing: 'border-box', paddingTop: TILE_TOP_PADDING }}
                aria-hidden
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    ...labelTextStyle,
                    opacity: labelOpacityHidden ? 0 : 1,
                    transform: labelTransformHidden ? 'translateY(-6px)' : 'translateY(0)',
                    transition: `opacity 250ms ${easeOutCss}, transform 250ms ${easeOutCss}`,
                    transitionDelay: labelDelay,
                    pointerEvents: 'none'
                  }}
                >
                  {formatSlot(i + 1)}
                </span>
              </div>
            )
          }

          return (
            <div
              key={`grid-${tile.img.id}-${i}`}
              className="gallery-tile"
              style={{ position: 'relative', boxSizing: 'border-box', paddingTop: TILE_TOP_PADDING }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  ...labelTextStyle,
                  opacity: labelOpacityHidden ? 0 : 1,
                  transform: labelTransformHidden ? 'translateY(-6px)' : 'translateY(0)',
                  transition: `opacity 250ms ${easeOutCss}, transform 250ms ${easeOutCss}`,
                  transitionDelay: labelDelay,
                  pointerEvents: 'none'
                }}
              >
                {formatSlot(i + 1)}
              </span>
              <img
                src={tile.img.src}
                alt={tile.img.alt ?? ''}
                loading={tile.index < (eagerCount ?? 0) ? 'eager' : 'lazy'}
                data-flip="grid"
                data-flip-id={tile.img.id}
                className="gallery-media"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  visibility: hideGridImgs ? 'hidden' : 'visible',
                  opacity: introOn && introHidden ? 0 : 1,
                  transform:
                    introOn && introHidden ? `translateY(${introConfig.galleryGrid.yFromPx}px)` : 'translateY(0)',
                  transition: reduceMotion
                    ? undefined
                    : `opacity ${introConfig.galleryGrid.durationMs}ms ${introConfig.galleryGrid.easeCss}, transform ${introConfig.galleryGrid.durationMs}ms ${introConfig.galleryGrid.easeCss}`,
                  transitionDelay: introOn ? `${introConfig.galleryGrid.baseDelayMs + delayMs}ms` : undefined,
                  willChange: introOn ? 'transform, opacity' : undefined
                }}
              />
            </div>
          )
        })}
      </div>

      {/* LIST (no fluxo da página — usa scroll natural) */}
      {renderList && (
        <div
          ref={listRootRef}
          className="gallery-stage"
          style={{
            background: 'var(--color-background)',
            pointerEvents: visual === 'list' ? 'auto' : 'none',
            visibility: listSurfaceVisible ? 'visible' : 'hidden',
            ...(listOutOfFlow
              ? { position: 'absolute', top: 0, left: 0, right: 0 }
              : { position: 'relative' })
          }}
          aria-hidden={!listSurfaceVisible}
          onClick={visual === 'list' ? close : undefined}
        >
          <div
            className="grid-12"
            style={{
              width: '100%',
              paddingBottom: '2rem',
              rowGap: GRID_ROW_GAP
            }}
          >
            {ordered.map((img) => (
              <div key={`stack-${img.id}`} className="gallery-stack-item" style={{ cursor: 'pointer' }}>
                <img
                  src={img.src}
                  alt={img.alt ?? ''}
                  loading="lazy"
                  data-flip="list"
                  data-flip-id={img.id}
                  className="gallery-media"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    visibility: hideListImgs ? 'hidden' : 'visible'
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
