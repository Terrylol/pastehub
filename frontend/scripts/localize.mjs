import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
const base='https://www.defu5.top/'
const codes=(await readdir('src/locales')).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5))
const tags=codes.map(c=>`<link rel="alternate" hreflang="${c==='zh'?'zh-CN':c}" href="${base}${c}/">`).join('\n')+`<link rel="alternate" hreflang="x-default" href="${base}">`
const html=(await readFile('dist/index.html','utf8')).replaceAll('https://paste.defu5.top/',base).replace('</head>',tags+'</head>')
function render(doc,url,lang){
 const description=doc.match(/name="description" content="([^"]+)"/)[1]
 const data={'@context':'https://schema.org','@type':'WebApplication',name:'PasteHub',url,description,inLanguage:lang,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',image:base+'share.png'}
 return doc.replace('</head>',`<script type="application/ld+json">${JSON.stringify(data)}</script></head>`)
  .replace('<div id="app"></div>',`<div id="app"><h1>${doc.match(/<title>(.*?)<\/title>/)[1]}</h1><p>${description}</p></div>`)
}
await writeFile('dist/index.html',render(html,base,'en'))
const urls=[base]
for(const c of codes){
 const t=JSON.parse(await readFile(`src/locales/${c}.json`,'utf8'))
 const title='PasteHub — '+t['10-minute clipboard'],desc=t['Share text and images without an account. Expires in 10 minutes.']
 if(!desc||Object.keys(t).length!==56)throw Error(c)
 const url=base+c+'/';urls.push(url)
 const doc=html.replace('lang="en"',`lang="${c==='zh'?'zh-CN':c}"`).replaceAll('PasteHub — 10-Minute Temporary Clipboard',title).replace(/(description" content=")[^"]*/g,(_,s)=>s+desc).replace('canonical" href="'+base,'canonical" href="'+url).replace('og:url" content="'+base,'og:url" content="'+url)
 await mkdir(`dist/${c}`,{recursive:true});await writeFile(`dist/${c}/index.html`,render(doc,url,c==='zh'?'zh-CN':c))
}
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`)
await writeFile('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>`<url><loc>${u}</loc></url>`).join('\n')+'</urlset>')