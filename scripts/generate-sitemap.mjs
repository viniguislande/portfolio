import fs from 'node:fs'
import path from 'node:path'

function getSiteUrl() {
  const raw = (process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '')
  if (!raw) return null
  if (!/^https?:\/\//i.test(raw)) return null
  return raw
}

function discoverProjectSlugs() {
  const assetsDir = path.resolve(process.cwd(), 'assets')
  if (!fs.existsSync(assetsDir)) return []

  const entries = fs.readdirSync(assetsDir, { withFileTypes: true })
  const slugs = []
  for (const e of entries) {
    if (!e.isDirectory()) continue
    const thumb = path.join(assetsDir, e.name, 'Thumbnail.webp')
    if (fs.existsSync(thumb)) slugs.push(e.name)
  }
  slugs.sort((a, b) => a.localeCompare(b))
  return slugs
}

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildSitemapXml(siteUrl, paths) {
  const urls = paths
    .map((p) => {
      const loc = new URL(p, `${siteUrl}/`).toString()
      return `  <url><loc>${xmlEscape(loc)}</loc></url>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urls}\n` +
    `</urlset>\n`
}

const siteUrl = getSiteUrl()
const outPath = path.resolve(process.cwd(), 'public', 'sitemap.xml')

if (!siteUrl) {
  // No domain yet: don't generate an invalid sitemap, but also don't fail the build.
  if (fs.existsSync(outPath)) {
    fs.unlinkSync(outPath)
  }
  console.warn('[sitemap] VITE_SITE_URL not set. Skipping sitemap.xml generation.')
  process.exit(0)
}

const slugs = discoverProjectSlugs()
const routes = ['/', ...slugs.map((s) => `/project/${s}`)]

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, buildSitemapXml(siteUrl, routes), 'utf8')
console.log(`[sitemap] Wrote ${routes.length} URLs to ${path.relative(process.cwd(), outPath)}`)

