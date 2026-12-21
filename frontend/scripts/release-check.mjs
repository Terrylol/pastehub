import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const text=p=>read('dist/'+p,'utf8')
const toolFile=p=>read('../tools/dist/'+p,'utf8')
assert.match(text('index.html'),/rel="manifest"/)
const m=JSON.parse(text('manifest.webmanifest'))
assert.equal(m.display,'standalone');assert.equal(m.start_url,'/')
for(const size of [192,512]){const img=read('dist'+m.icons.find(i=>i.sizes===`${size}x${size}`).src);assert.equal(img.readUInt32BE(16),size);assert.equal(img.readUInt32BE(20),size)}
assert.equal(read('dist/share-clipboard.png').readUInt32BE(16),1200)
const urls=[...text('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
const tags=['en','zh','zh-TW','ja','ko','es','fr','de','pt','ru','vi','id']
const paths=['guides/','extension/','extension/privacy/','userscript/','guides/phone-to-computer/','guides/share-screenshots-between-devices/','guides/one-time-secret-link/']
const manifest=JSON.parse(read('../tools/dist/seo-manifest.json','utf8'))
const toolPages=manifest.tools
assert.equal(toolPages.length,86)
const baseUrls=13+tags.length*paths.length
const toolUrls=2+toolPages.length*2
const expected=baseUrls+toolUrls+1
assert.equal(new Set(urls).size,expected);assert.equal(urls.length,expected)
for(const tag of tags){
 for(const part of paths){
  const route=tag+'/'+part, url='https://www.defu5.top/'+route
  assert(urls.includes(url),url)
  const doc=text(route+'index.html')
  assert(doc.includes(`<html lang="${tag==='zh'?'zh-CN':tag}">`),url)
  assert(doc.includes(`canonical" href="${url}"`),url)
  assert.equal((doc.match(/hreflang=/g)||[]).length,tags.length+1)
  assert(doc.includes(`<a href="/${tag}/guides/"`),url)
  assert(doc.includes(`href="/${tag}/extension/"`),url)
  assert.match(doc,/<select/);assert.match(doc,/<h1>/);assert(!doc.includes('undefined'))
  for(const target of tags)assert(doc.includes(`href="https://www.defu5.top/${target}/${part}"`))
  if(part==='extension/')assert.match(doc,/download href="\/extension\/pastehub-1\.1\.0.zip"/)
  if(part==='userscript/'){assert.match(doc,/greasyfork\.org\/[a-zA-Z-]+\/scripts\/611432-pastehub-quick-share/);assert.match(doc,/update\.greasyfork\.org\/scripts\/611432/);assert.match(doc,/TAMPERMONKEY/);assert(doc.includes(`href="/${tag}/userscript/"`),url)}
 }
 assert(text('offline.html').includes(`value="${tag}"`))
}
const localeUrls=urls.filter(u=>/^https:\/\/www\.defu5\.top\/(?:[a-z]{2}(?:-TW)?\/)?$/.test(u));assert.equal(localeUrls.length,13)
for(const page of ['extension/','extension/privacy/','userscript/']){assert.match(text(page+'index.html'),/<h1/)}
const guideUrls=urls.filter(u=>/\/guides\/[^/]+\/$/.test(u));assert.equal(guideUrls.length,36)
assert.match(text('sitemap.xml'),/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
assert.match(text('sitemap.xml'),/xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/)
assert.equal((text('sitemap.xml').match(/xhtml:link/g)||[]).length,baseUrls*13+toolUrls*3)
assert.match(text('robots.txt'),/Disallow: \/api\//)
assert.match(text('robots.txt'),/Sitemap: https:\/\/www\.defu5\.top\/sitemap\.xml/)
for(const url of localeUrls){const html=text(new URL(url).pathname.slice(1)+'index.html');assert(html.includes(`canonical" href="${url}"`));assert.equal((html.match(/hreflang=/g)||[]).length,13);assert.match(html,/og:image/);assert.match(html,/<h1>/);assert.equal(JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/s)[1]).url,url)}
for(const g of guideUrls){const html=text(new URL(g).pathname.slice(1)+'index.html');assert.match(html,/FAQPage/);assert.match(html,/Article/);assert.match(html,/<details>/);assert(html.includes(`canonical" href="${g}"`))}
const toolsRoot=toolFile('index.html')
assert(toolsRoot.includes('<title>Tools - PasteHub</title>'))
assert(toolsRoot.includes('canonical" href="https://www.defu5.top/tools/"'))
assert(toolsRoot.includes('hreflang="zh-CN" href="https://www.defu5.top/zh/tools/"'))
assert.match(toolsRoot,/<h1/);assert(toolsRoot.includes('/tools/json-prettify'))
assert.match(toolsRoot,/<script type="module"[^>]+src="\/tools\/assets\/index-/)
for(const t of toolPages){
 const en='https://www.defu5.top/tools'+t.path, zh='https://www.defu5.top/zh/tools'+t.path+'/'
 assert(urls.includes(en),en);assert(urls.includes(zh),zh)
 const enDoc=toolFile(t.path.slice(1)+'/index.html')
 assert(enDoc.includes(`canonical" href="${en}"`),en)
 assert(enDoc.includes(`hreflang="zh-CN" href="${zh}"`),en)
 assert.equal((enDoc.match(/rel="alternate" hreflang=/g)||[]).length,3)
 assert.match(enDoc,/<h1/);assert(enDoc.includes('/tools/assets/index-'),en)
 const zhDoc=text('zh/tools'+t.path+'/index.html')
 assert(zhDoc.includes(`canonical" href="${zh}"`),zh)
 assert(zhDoc.includes(`hreflang="en" href="${en}"`),zh)
 assert.equal((zhDoc.match(/rel="alternate" hreflang=/g)||[]).length,3)
 assert.match(zhDoc,/<h1/);assert(zhDoc.includes('application/ld+json'),zh)
}
const zhToolsIndex=text('zh/tools/index.html')
assert(zhToolsIndex.includes('canonical" href="https://www.defu5.top/zh/tools/"'))
assert(zhToolsIndex.includes('hreflang="en" href="https://www.defu5.top/tools/"'))
for(const t of toolPages)assert(zhToolsIndex.includes(`/zh/tools${t.path}/`))
assert(urls.includes('https://www.defu5.top/five/'))
assert(text('zh/guides/index.html').includes('href="/five/"'))
assert(text('zh/guides/index.html').includes('href="/tools/?lang=zh"'))
assert.match(text('sw.js'),/offline.html/);console.log('Release assets verified:',urls.length,'pages')
