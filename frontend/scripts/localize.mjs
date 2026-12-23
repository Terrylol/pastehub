import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
const base='https://www.defu5.top/'
const codes=(await readdir('src/locales')).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5))
const tags=codes.map(c=>`<link rel="alternate" hreflang="${c==='zh'?'zh-CN':c}" href="${base}${c}/">`).join('\n')+`<link rel="alternate" hreflang="x-default" href="${base}">`
const html=(await readFile('dist/index.html','utf8')).replaceAll('https://paste.defu5.top/',base).replace('</head>',tags+'</head>')
function render(doc,url,lang,t){
 const description=doc.match(/name="description" content="([^"]+)"/)[1]
 const data={'@context':'https://schema.org','@type':'WebApplication',name:'PasteHub',url,description,inLanguage:lang,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',image:base+'share-clipboard.png'}
 return doc.replace('</head>',`<script type="application/ld+json">${JSON.stringify(data)}</script></head>`)
  .replace('<div id="app"></div>',`<div id="app"><h1>${t['Copy here.']} <em>${t['Paste anywhere.']}</em></h1><p>${t['No sign-up. No installation. Gone in 10 minutes.']}</p><nav><a href="/en/guides/">Guides</a> · <a href="/en/guides/phone-to-computer/">Phone to computer</a> · <a href="/en/guides/share-screenshots-between-devices/">Screenshots</a> · <a href="/en/guides/one-time-secret-link/">One-time link</a> · <a href="/tools/">Tools</a> · <a href="/en/extension/">Chrome extension</a> · <a href="/en/userscript/">Userscript</a> · <a href="/zh/">中文</a></nav></div>`)
}
await writeFile('dist/index.html',render(html,base,'en',JSON.parse(await readFile('src/locales/en.json','utf8'))))
const urls=[base]
for(const c of codes){
 const t=JSON.parse(await readFile(`src/locales/${c}.json`,'utf8'))
 const title='PasteHub - '+t['Online Clipboard for Sharing Text and Images Across Devices'],desc=t['Share text and images without an account. Expires in 10 minutes.']
 if(!desc||Object.keys(t).length!==65)throw Error(c)
 const url=base+c+'/';urls.push(url)
 const doc=html.replace('lang="en"',`lang="${c==='zh'?'zh-CN':c}"`).replaceAll('PasteHub - Online Clipboard for Sharing Text and Images Across Devices',title).replace(/(description" content=")[^"]*/g,(_,s)=>s+desc).replace('canonical" href="'+base,'canonical" href="'+url).replace('og:url" content="'+base,'og:url" content="'+url)
 await mkdir(`dist/${c}`,{recursive:true});await writeFile(`dist/${c}/index.html`,render(doc,url,c==='zh'?'zh-CN':c,t))
}
const alternates=codes.map(c=>`<xhtml:link rel="alternate" hreflang="${c==='zh'?'zh-CN':c}" href="${base}${c}/"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${base}"/>`
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /t/\nDisallow: /created/\nDisallow: /expired\nDisallow: /pastehub/\n\nSitemap: ${base}sitemap.xml\n`)
const stamp=new Date().toISOString().slice(0,10)
await writeFile('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+urls.map(u=>`<url><loc>${u}</loc><lastmod>${stamp}</lastmod>${alternates}</url>`).join('\n')+'</urlset>')