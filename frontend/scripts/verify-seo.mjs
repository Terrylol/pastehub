import { readFile } from 'node:fs/promises'
const root = new URL('../', import.meta.url)
const read = (name) => readFile(new URL(name, root), 'utf8')
const requireText = (source, expected, file) => {
  if (!source.includes(expected)) throw new Error(`${file} is missing: ${expected}`)
}

const [html, robots, sitemap] = await Promise.all([
  read('index.html'),
  read('public/robots.txt'),
  read('public/sitemap.xml'),
])

requireText(html, '<title>PasteHub - Online Clipboard for Sharing Text and Images Across Devices</title>', 'index.html')
requireText(html, 'name="description"', 'index.html')
requireText(html, 'rel="canonical" href="https://www.defu5.top/"', 'index.html')
requireText(html, 'property="og:title"', 'index.html')
requireText(html, 'property="og:description"', 'index.html')
requireText(html, 'property="og:url" content="https://www.defu5.top/"', 'index.html')
requireText(robots, 'Sitemap: https://www.defu5.top/sitemap.xml', 'robots.txt')
requireText(sitemap, '<loc>https://www.defu5.top/</loc>', 'sitemap.xml')

if (sitemap.includes('/t/') || sitemap.includes('/created/') || sitemap.includes('/api/')) {
  throw new Error('sitemap.xml must not list temporary or API routes')
}

console.log('SEO static files verified')
