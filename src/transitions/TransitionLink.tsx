import { Link, type LinkProps, useHref } from 'react-router-dom'
import { useTransition } from './TransitionProvider'

function isModifiedEvent(event: React.MouseEvent) {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey
}

export default function TransitionLink(props: LinkProps) {
  const { startTransition, isTransitioning } = useTransition()
  const href = useHref(props.to)

  const { onClick, reloadDocument, replace, state, preventScrollReset, relative, viewTransition } =
    props

  // Keep Link's semantics but intercept normal clicks.
  return (
    <Link
      {...props}
      reloadDocument={reloadDocument}
      replace={replace}
      state={state}
      preventScrollReset={preventScrollReset}
      relative={relative}
      viewTransition={viewTransition}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented) return
        if (reloadDocument) return
        if (e.button !== 0) return
        if (isModifiedEvent(e)) return

        // Respect target=_blank etc.
        const target = (e.currentTarget as HTMLAnchorElement).getAttribute('target')
        if (target && target.toLowerCase() !== '_self') return

        if (isTransitioning) {
          e.preventDefault()
          return
        }

        e.preventDefault()
        startTransition(href)
      }}
    />
  )
}

