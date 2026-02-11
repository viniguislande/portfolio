import App from './App'
import { projects } from './data/projects'
import heroImage from '../assets/hero_main.webp'

type HeadElement = {
  type: string
  props?: Record<string, unknown>
  children?: string
}

function getEnvSiteUrl(): string {
  const fromImportMeta = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env?.VITE_SITE_URL
  const fromProcess = typeof process !== 'undefined' ? process.env?.VITE_SITE_URL : undefined
  return (fromImportMeta ?? fromProcess ?? '').trim().replace(/\/+$/, '')
}

function isAbsoluteHttpUrl(url: string) {
  return /^https?:\/\//i.test(url)
}

function toAbsoluteUrl(siteUrl: string, pathOrUrl: string) {
  if (!siteUrl || !isAbsoluteHttpUrl(siteUrl)) return null
  try {
    return new URL(pathOrUrl, `${siteUrl}/`).toString()
  } catch {
    return null
  }
}

function baseMeta() {
  return {
    title: 'Vinicius Guislande - Digital Designer',
    description:
      "I design custom websites for companies that don't accept generic solutions. Strategy first, Craft-driven execution. Built to scale, enhanced by AI where it actually matters.",
  }
}

function projectMeta(slug: string) {
  const p = projects.find((x) => x.slug === slug)
  if (!p) return null
  return {
    title: `${p.name} - Vinicius Guislande`,
    description: `Selected work: ${p.name} (${p.year}).`,
    project: p,
  }
}

function buildHead(urlPath: string) {
  const siteUrl = getEnvSiteUrl()
  const isProject = urlPath.startsWith('/project/')
  const slug = isProject ? urlPath.replace(/^\/project\//, '').split(/[/?#]/)[0] : ''

  const base = baseMeta()
  const pm = slug ? projectMeta(slug) : null

  const title = pm?.title ?? base.title
  const description = pm?.description ?? base.description

  const canonical = toAbsoluteUrl(siteUrl, urlPath)
  const ogUrl = canonical

  const imagePath = (pm?.project?.thumbnailPath as string | undefined) ?? heroImage
  const ogImage = toAbsoluteUrl(siteUrl, imagePath) ?? (siteUrl ? `${siteUrl}${imagePath}` : null)

  const elements = new Set<HeadElement>()

  elements.add({ type: 'meta', props: { name: 'description', content: description } })

  if (canonical) {
    elements.add({ type: 'link', props: { rel: 'canonical', href: canonical } })
  }

  // Open Graph
  elements.add({ type: 'meta', props: { property: 'og:title', content: title } })
  elements.add({ type: 'meta', props: { property: 'og:description', content: description } })
  elements.add({ type: 'meta', props: { property: 'og:type', content: isProject ? 'article' : 'website' } })
  if (ogUrl) elements.add({ type: 'meta', props: { property: 'og:url', content: ogUrl } })
  if (ogImage) elements.add({ type: 'meta', props: { property: 'og:image', content: ogImage } })

  // Twitter
  elements.add({ type: 'meta', props: { name: 'twitter:card', content: 'summary_large_image' } })
  elements.add({ type: 'meta', props: { name: 'twitter:title', content: title } })
  elements.add({ type: 'meta', props: { name: 'twitter:description', content: description } })
  if (ogImage) elements.add({ type: 'meta', props: { name: 'twitter:image', content: ogImage } })

  // JSON-LD (safe generic; improves rich understanding)
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Vinicius Guislande',
    jobTitle: 'Digital Designer',
    url: canonical ?? (siteUrl && isAbsoluteHttpUrl(siteUrl) ? siteUrl : undefined),
    sameAs: ['https://www.linkedin.com/in/vinicius-guislande/', 'https://dribbble.com/iniV'],
  }

  const creativeWork =
    pm?.project && canonical
      ? {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: pm.project.name,
          url: canonical,
          datePublished: String(pm.project.year),
          author: { '@type': 'Person', name: 'Vinicius Guislande' },
          image: ogImage ?? undefined,
        }
      : null

  elements.add({
    type: 'script',
    props: { type: 'application/ld+json' },
    children: JSON.stringify(creativeWork ?? person),
  })

  return {
    lang: 'en',
    title,
    elements,
  }
}

export async function prerender(data: { url?: string }) {
  const { renderToString } = await import('react-dom/server')
  const urlPath = data?.url ?? '/'

  const html = renderToString(<App url={urlPath} />)

  // Explicitly include dynamic routes too (React Router doesn't always emit all links in DOM).
  const projectLinks = projects.map((p) => `/project/${p.slug}`)

  return {
    html,
    links: new Set<string>(['/', ...projectLinks]),
    head: buildHead(urlPath),
  }
}

