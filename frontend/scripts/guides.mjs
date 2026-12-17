import {readFile,writeFile,mkdir,readdir,access} from 'node:fs/promises'
const base='https://www.defu5.top/'
const dir='src/guides'
const files=(await readdir(dir)).filter(n=>n.endsWith('.json'))
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const guides=[]
for(const f of files){
 const g=JSON.parse(await readFile(`${dir}/${f}`,'utf8'))
 guides.push(g)
 for(const [lang,content] of Object.entries(g.locales)){
  const path=`dist/${lang==='en'?`guides/${g.slug}/index.html`:`${lang}/guides/${g.slug}/index.html`}`
  const url=base+(lang==='en'?`guides/${g.slug}/`:`${lang}/guides/${g.slug}/`)
  const alt=g.locales.en?`<link rel="alternate" hreflang="en" href="${base}guides/${g.slug}/">`:''
  const altZh=g.locales.zh?`<link rel="alternate" hreflang="zh-CN" href="${base}zh/guides/${g.slug}/">`:''
  const altTw=g.locales['zh-TW']?`<link rel="alternate" hreflang="zh-TW" href="${base}zh-TW/guides/${g.slug}/">`:''
  const alternates=alt+altZh+altTw+`<link rel="alternate" hreflang="x-default" href="${base}guides/${g.slug}/">`
  const article={'@context':'https://schema.org','@type':'Article',headline:content.h1,description:content.description,inLanguage:lang==='zh'?'zh-CN':lang,datePublished:'2026-12-17',author:{'@type':'Organization',name:'PasteHub'},mainEntityOfPage:url}
  const faq={'@context':'https://schema.org','@type':'FAQPage',mainEntity:content.faq.map(q=>({'@type':'Question',name:q.q,acceptedAnswer:{'@type':'Answer',text:q.a}}))}
  const body=content.sections.map(s=>`<section><h2>${esc(s.h2)}</h2>${s.body.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`).join('')
  const faqHtml=content.faq.map(q=>`<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join('')
  const html=`<!doctype html>
<html lang="${lang==='zh'?'zh-CN':lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(content.title)} | PasteHub</title>
<meta name="description" content="${esc(content.description)}">
<link rel="canonical" href="${url}">
${alternates}
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(content.title)}">
<meta property="og:description" content="${esc(content.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base}share-clipboard.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${base}icon-192.png">
<script type="application/ld+json">${JSON.stringify(article)}</script>
<script type="application/ld+json">${JSON.stringify(faq)}</script>
<style>
:root{--ink:#122035;--blue:#1769e0;--line:#dde4ee;--muted:#5b6c85}
*{box-sizing:border-box}
body{margin:0;font:17px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:var(--ink);background:#f7faff}
.wrap{max-width:720px;margin:0 auto;padding:26px 22px 72px}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:6px 0 26px}
.brand{display:inline-flex;align-items:center;gap:8px;color:var(--ink);text-decoration:none;font-weight:700;letter-spacing:-.03em}
.brand img{width:28px;height:28px;border-radius:8px}
.brand span{color:var(--blue)}
.back{color:var(--blue);text-decoration:none;font-size:15px}
h1{font-size:clamp(30px,6vw,44px);line-height:1.15;letter-spacing:-.035em;margin:0 0 18px;font-weight:750}
.lead{font-size:19px;color:var(--muted);margin:0 0 34px}
section{margin:0 0 30px}
h2{font-size:22px;letter-spacing:-.02em;margin:0 0 10px;font-weight:700}
p{margin:0 0 12px}
details{border-top:1px solid var(--line);padding:14px 0}
details:last-of-type{border-bottom:1px solid var(--line)}
summary{cursor:pointer;font-weight:650;list-style:none;position:relative;padding-right:26px}
summary::-webkit-details-marker{display:none}
summary::after{content:'+';position:absolute;right:4px;top:-2px;color:var(--blue);font-size:22px;font-weight:400}
details[open] summary::after{content:'−'}
details p{margin:10px 0 0;color:var(--muted)}
.cta{margin:38px 0 0;padding:22px;border:1px solid var(--line);border-radius:14px;background:#fff}
.cta p{margin:0 0 14px;color:var(--muted)}
.btn{display:inline-block;background:var(--blue);color:#fff;text-decoration:none;padding:11px 20px;border-radius:9px;font-weight:600;font-size:16px}
footer{margin-top:44px;padding-top:20px;border-top:1px solid var(--line);color:#8a97a8;font-size:13px}
nav.guides{display:flex;flex-wrap:wrap;gap:8px 20px;margin:0 0 40px}
nav.guides a{color:var(--blue);text-decoration:none;font-size:15px}
nav.guides a:hover{text-decoration:underline}
</style>
</head>
<body>
<div class="wrap">
<header>
<a class="brand" href="${base}"><img src="${base}icon-192.png" alt="">Paste<span>Hub</span></a>
<a class="back" href="${base}${lang==='en'?'':lang+'/'}">${lang==='zh'?'返回首页':'Back to the tool'}</a>
</header>
<article>
<h1>${esc(content.h1)}</h1>
<p class="lead">${esc(content.lead)}</p>
${body}
<h2>${lang==='zh'?'常见问题':'Common questions'}</h2>
${faqHtml}
</article>
<div class="cta">
<p>${lang==='zh'?'现在就试试，不需要注册，也不用安装任何东西。':'Try it now. No account, no install.'}</p>
<a class="btn" href="${base}${lang==='en'?'':lang+'/'}">${lang==='zh'?'打开 PasteHub':'Open PasteHub'}</a>
</div>
<footer>${lang==='zh'?'内容十分钟后自动失效，服务端在传输过程中可以读取内容，请勿用于传递密码或密钥。':'Content expires after ten minutes. The server can read it while it is being delivered, so do not use it for passwords or keys.'}</footer>
</div>
</body>
</html>`
  await mkdir(path.replace(/index\.html$/,''),{recursive:true})
  await writeFile(path,html)
 }
}
const sitemap=await readFile('dist/sitemap.xml','utf8')
const stamp=new Date().toISOString().slice(0,10)
const entries=[]
for(const g of guides){
 const langs=Object.keys(g.locales)
 const alts=langs.map(l=>`<xhtml:link rel="alternate" hreflang="${l==='zh'?'zh-CN':l}" href="${base}${l==='en'?`guides/${g.slug}/`:`${l}/guides/${g.slug}/`}"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${base}guides/${g.slug}/"/>`
 for(const l of langs)entries.push(`<url><loc>${base}${l==='en'?`guides/${g.slug}/`:`${l}/guides/${g.slug}/`}</loc><lastmod>${stamp}</lastmod>${alts}</url>`)
}
await writeFile('dist/sitemap.xml',sitemap.replace('</urlset>',entries.join('\n')+'</urlset>'))
const list=guides.map(g=>`<a href="${base}${g.locales.en?`guides/${g.slug}/`:`${Object.keys(g.locales)[0]}/guides/${g.slug}/`}">${esc(g.locales.en?.title??Object.values(g.locales)[0].title)}</a>`).join('')
await mkdir('dist/guides',{recursive:true})
await writeFile('dist/guides/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PasteHub Guides | How to move things between devices</title><meta name="description" content="Short, practical guides for moving text and images between devices with PasteHub."><link rel="canonical" href="${base}guides/"><meta property="og:image" content="${base}share-clipboard.png"><link rel="icon" type="image/png" href="${base}icon-192.png"></head><body><div class="wrap"><header><a class="brand" href="${base}"><img src="${base}icon-192.png" alt="">Paste<span>Hub</span></a><a class="back" href="${base}">Back to the tool</a></header><h1>PasteHub guides</h1><p class="lead">Short guides for the things people actually try to move between devices.</p><nav class="guides">${list}</nav><footer>Content expires after ten minutes. Do not use it for passwords or keys.</footer></div><style>body{margin:0;font:17px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#122035;background:#f7faff}.wrap{max-width:720px;margin:0 auto;padding:26px 22px 72px}header{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:6px 0 26px}.brand{display:inline-flex;align-items:center;gap:8px;color:#122035;text-decoration:none;font-weight:700;letter-spacing:-.03em}.brand img{width:28px;height:28px;border-radius:8px}.brand span{color:#1769e0}.back{color:#1769e0;text-decoration:none;font-size:15px}h1{font-size:clamp(30px,6vw,44px);letter-spacing:-.035em;margin:0 0 18px}.lead{font-size:19px;color:#5b6c85;margin:0 0 34px}nav.guides{display:flex;flex-direction:column;gap:12px}nav.guides a{color:#1769e0;font-size:18px}footer{margin-top:44px;padding-top:20px;border-top:1px solid #dde4ee;color:#8a97a8;font-size:13px}</style></body></html>`)
console.log('Guides built:',guides.length,'articles,',entries.length,'urls')
