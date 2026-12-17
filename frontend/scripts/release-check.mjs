import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const text=p=>read('dist/'+p,'utf8')
assert.match(text('index.html'),/rel="manifest"/)
const m=JSON.parse(text('manifest.webmanifest'))
assert.equal(m.display,'standalone');assert.equal(m.start_url,'/')
for(const size of [192,512]){const img=read('dist'+m.icons.find(i=>i.sizes===`${size}x${size}`).src);assert.equal(img.readUInt32BE(16),size);assert.equal(img.readUInt32BE(20),size)}
assert.equal(read('dist/share-clipboard.png').readUInt32BE(16),1200)
const urls=[...text('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);assert.equal(new Set(urls).size,13)
for(const url of urls){const html=text(new URL(url).pathname.slice(1)+'index.html');assert(html.includes(`canonical" href="${url}"`));assert.equal((html.match(/hreflang=/g)||[]).length,13);assert.match(html,/og:image/);assert.match(html,/<h1>/);assert.equal(JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/s)[1]).url,url)}
assert.match(text('sw.js'),/offline.html/);console.log('Release assets verified:',urls.length,'pages')
