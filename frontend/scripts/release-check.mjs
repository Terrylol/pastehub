import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const text=p=>read('dist/'+p,'utf8')
assert.match(text('index.html'),/rel="manifest"/)
const m=JSON.parse(text('manifest.webmanifest'))
assert.equal(m.display,'standalone');assert.equal(m.start_url,'/')
for(const size of [192,512]){const img=read('dist'+m.icons.find(i=>i.sizes===`${size}x${size}`).src);assert.equal(img.readUInt32BE(16),size);assert.equal(img.readUInt32BE(20),size)}
assert.equal(read('dist/share-clipboard.png').readUInt32BE(16),1200)
const urls=[...text('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);assert.equal(new Set(urls).size,19)
const localeUrls=urls.filter(u=>/^https:\/\/www\.defu5\.top\/(?:[a-z]{2}(?:-TW)?\/)?$/.test(u));assert.equal(localeUrls.length,13)
const guideUrls=urls.filter(u=>u.includes('/guides/'));assert.equal(guideUrls.length,6)
assert.match(text('sitemap.xml'),/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
assert.match(text('sitemap.xml'),/xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/)
assert.equal((text('sitemap.xml').match(/xhtml:link/g)||[]).length,13*13+6*3)
assert.match(text('robots.txt'),/Disallow: \/api\//)
assert.match(text('robots.txt'),/Sitemap: https:\/\/www\.defu5\.top\/sitemap\.xml/)
for(const url of localeUrls){const html=text(new URL(url).pathname.slice(1)+'index.html');assert(html.includes(`canonical" href="${url}"`));assert.equal((html.match(/hreflang=/g)||[]).length,13);assert.match(html,/og:image/);assert.match(html,/<h1>/);assert.equal(JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/s)[1]).url,url)}
for(const g of guideUrls){const html=text(new URL(g).pathname.slice(1)+'index.html');assert.match(html,/FAQPage/);assert.match(html,/Article/);assert.match(html,/<details>/);assert(html.includes(`canonical" href="${g}"`))}
assert.match(text('sw.js'),/offline.html/);console.log('Release assets verified:',urls.length,'pages')
