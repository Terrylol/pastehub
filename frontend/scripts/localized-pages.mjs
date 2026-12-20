import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const base='https://www.defu5.top/'
const localDate=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`}
const load=p=>JSON.parse(readFileSync(p,'utf8'))
const names={en:'English',zh:'简体中文','zh-TW':'繁體中文',ja:'日本語',ko:'한국어',es:'Español',fr:'Français',de:'Deutsch',pt:'Português',ru:'Русский',vi:'Tiếng Việt',id:'Bahasa Indonesia'}
const langs=Object.keys(names), tag=l=>l==='zh'?'zh-CN':l
const extension=load('scripts/extension-copy.json')
const userscript=load('scripts/userscript-copy.json')
const guides=readdirSync('src/guides').filter(f=>f.endsWith('.json')).sort().map(f=>load(`src/guides/${f}`))
const required='title headline accent intro download requirements install unzip unzipBody manage manageBody load loadBody tryTitle tryBody limits versions changes privacy upload uploadBody permissions permissionsBody retention retentionBody choices choicesBody contact altTitle altBody altLink'.split(' ')
const version=load('../chrome/manifest.json').version
const pkg=`/extension/pastehub-${version}.zip`
const gfLocale=l=>l==='zh'?'zh-CN':l
const gfUrl=l=>`https://greasyfork.org/${gfLocale(l)}/scripts/611432-pastehub-quick-share`
const gfInstall='https://update.greasyfork.org/scripts/611432/PasteHub%20-%20Quick%20Share.user.js'
assert(existsSync('dist'+pkg),pkg)
const esc=s=>{assert(typeof s==='string'&&s.trim(),`Missing text: ${s}`);return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const ui=Object.fromEntries(langs.map(l=>[l,load(`src/locales/${l}.json`)]))
const check=(o,keys,label)=>{for(const k of keys)assert(typeof o?.[k]==='string'&&o[k].trim(),`Missing ${label}: ${k}`)}
assert.deepEqual(readdirSync('src/locales').filter(f=>f.endsWith('.json')).sort(),langs.map(l=>l+'.json').sort())
const scriptRequired='title headline accent intro cta directNote install step1 step1Body step2 step2Body step3 step3Body tryTitle tryBody featuresTitle featuresBody limitsTitle limitsBody versionsTitle versionsBody sourceLabel'.split(' ')
for(const l of langs){
 check(ui[l],Object.keys(ui.en),l);check(extension[l],required,'extension '+l);check(userscript[l],scriptRequired,'userscript '+l)
 for(const g of guides){
  assert(/^[a-z0-9-]+$/.test(g.slug));const c=g.locales[l]
  check(c,['title','description','h1','lead'],g.slug+' '+l);assert(c.sections.length&&c.faq.length)
  c.sections.forEach(s=>{esc(s.h2);assert(s.body.length);s.body.forEach(esc)})
  c.faq.forEach(q=>check(q,['q','a'],g.slug+' '+l))
 }
}
const preference=`function preferred(){const allowed=${JSON.stringify(langs)};let options=[location.pathname.split('/')[1]];try{options.push(sessionStorage.getItem('pastehub:route'),localStorage.getItem('pastehub:lang'))}catch{}for(const key of options)if(allowed.includes(key))return key;for(const raw of navigator.languages||[navigator.language]){const s=raw.toLowerCase(),b=s.split('-')[0];if(b==='zh'&&!s.includes('hans')&&/-(tw|hk|mo|hant)\\b/.test(s))return 'zh-TW';if(allowed.includes(b))return b}return 'en'}`
const save=`function save(l){try{sessionStorage.setItem('pastehub:route',l);localStorage.setItem('pastehub:lang',l)}catch{}}`
const selector=l=>`<select id="locale" aria-label="${esc(ui[l]['Switch language'])}">${langs.map(k=>`<option value="${k}"${l===k?' selected':''}>${names[k]}</option>`).join('')}</select>`
const stamp='2026-12-17',entries=[]
const ld=obj=>`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...obj}).replaceAll('<','\\u003c')}</script>`
function emit(l,part,title,desc,body,schema=''){
 const t=ui[l],e=extension[l],home=`/${l}/`,path=l+'/'+part,url=base+path
 const alternates=[...langs,'x-default'].map(k=>`rel="alternate" hreflang="${tag(k)}" href="${base}${k==='x-default'?'en':k}/${part}"`)
 const links=`<a href="${l==='zh'?'/zh/tools/':l==='zh-TW'?'/tools/?lang=zh':'/tools/'}">${esc(t.Tools)}</a><a href="${home}guides/">${esc(t.Guides)}</a><a class="extension" href="${home}extension/">${esc(t['Chrome extension'])}</a><a class="script" href="${home}userscript/">${esc(t['Userscript'])}</a>`
 const page=`<!doctype html><html lang="${tag(l)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | PasteHub</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">${alternates.map(a=>`<link ${a}>`).join('')}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}share-clipboard.png"><meta property="og:type" content="${schema?'article':'website'}"><link rel="stylesheet" href="/pages.css">${schema}</head>
<body><header><a class="brand" href="${home}"><img src="/icon-192.png" width="30" height="30" alt="">Paste<span>Hub</span></a><nav>${links}${selector(l)}<details><summary aria-label="${esc(t.Menu)}">☰</summary><div>${links}</div></details></nav></header>
${body}<footer><a href="${home}">PasteHub</a> · <a href="${home}extension/privacy/">${esc(e.privacy)}</a> · <a href="/five/">五人席</a></footer>
<script>${save};try{sessionStorage.setItem('pastehub:route','${l}')}catch{};document.querySelector('#locale').onchange=event=>{const k=event.target.value;if(!${JSON.stringify(langs)}.includes(k))return;save(k);location.assign('/'+k+'/${part}'+location.hash)};addEventListener('pageshow',()=>document.querySelector('#locale').value='${l}')</script></body></html>`
 mkdirSync('dist/'+path,{recursive:true});writeFileSync('dist/'+path+'index.html',page)
 if(l==='en'){
  mkdirSync('dist/'+part,{recursive:true});writeFileSync('dist/'+part+'index.html',page.replace('<head>',`<head><script>${preference};location.replace('/'+preferred()+'/${part}'+location.search+location.hash)</script>`))
 }
 entries.push(`<url><loc>${url}</loc><lastmod>${stamp}</lastmod>${alternates.map(a=>`<xhtml:link ${a}/>`).join('')}</url>`)
}
for(const l of langs){
 const e=extension[l],t=ui[l],home=`/${l}/`,guidesUrl=home+'guides/'
 const cards=guides.map(g=>`<a class="card" href="${guidesUrl}${g.slug}/"><h2>${esc(g.locales[l].h1)} ↗</h2><p>${esc(g.locales[l].description)}</p></a>`).join('')
 emit(l,'guides/',t.Guides,t['Guides for moving text and images.'],`<main><h1>${esc(t['Guides for moving text and images.'])}</h1>${cards}</main>`)
 for(const g of guides){
  const c=g.locales[l]
  const article=ld({'@type':'Article',headline:c.h1,description:c.description,inLanguage:tag(l),datePublished:stamp,author:{'@type':'Organization',name:'PasteHub'}})
  const faq=ld({'@type':'FAQPage',mainEntity:c.faq.map(q=>({'@type':'Question',name:q.q,acceptedAnswer:{'@type':'Answer',text:q.a}}))})
  emit(l,`guides/${g.slug}/`,c.title,c.description,`<main><a href="${guidesUrl}">← ${esc(t.Guides)}</a><article><h1>${esc(c.h1)}</h1><p>${esc(c.lead)}</p>${c.sections.map(s=>`<h2>${esc(s.h2)}</h2>${s.body.map(b=>`<p>${esc(b)}</p>`).join('')}`).join('')}<h2>FAQ</h2>${c.faq.map(q=>`<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join('')}</article><a class="cta" href="${home}">${esc(t['Create a new delivery'])} →</a></main>`,article+faq)
 }
 const release=['12 languages · uses your browser language','支持 12 种语言，自动匹配浏览器界面语言。','支援 12 種語言，自動配合瀏覽器介面語言。','ブラウザの表示言語に合わせて12言語に対応。','브라우저 표시 언어에 맞춰 12개 언어를 지원합니다.','12 idiomas según el idioma del navegador.','12 langues selon la langue du navigateur.','12 Sprachen passend zur Browsersprache.','12 idiomas conforme o idioma do navegador.','12 языков с автоматическим выбором по языку браузера.','12 ngôn ngữ theo ngôn ngữ trình duyệt.','12 bahasa sesuai bahasa peramban.'][langs.indexOf(l)]
 const blocks=keys=>keys.map(k=>`<section><h2>${esc(e[k])}</h2><p>${esc(e[k+'Body'])}</p>${k==='manage'?'<code>chrome://extensions/</code>':''}</section>`).join('')
 emit(l,'extension/',e.title,e.intro,`<main class="wide"><div class="hero"><div><b>${esc(t['Chrome extension'])} · ${version}</b><h1>${esc(e.headline)} <span>${esc(e.accent)}</span></h1><p>${esc(e.intro)}</p><a class="cta" download href="${pkg}">${esc(e.download)} ↓</a><small>${esc(e.requirements)}</small></div><img src="/extension/send.png" alt="${esc(e.title)}"></div><h2>${esc(e.install)}</h2><div class="steps">${blocks(['unzip','manage','load'])}</div><article><h2>${esc(e.tryTitle)}</h2><p>${esc(e.tryBody)}</p><p>${esc(e.limits)}</p><h2>${esc(e.versions)}</h2><p>${version} · ${stamp} · ${esc(release)}</p><p>1.0.0 · ${esc(e.changes)}</p></article><article><h2>${esc(e.altTitle)}</h2><p>${esc(e.altBody)}</p><a class="cta" href="${home}userscript/">${esc(e.altLink)} →</a></article></main>`)
 emit(l,'extension/privacy/',e.privacy,e.uploadBody,`<main><article><h1>${esc(e.privacy)}</h1><small>PasteHub · ${version} · ${stamp}</small>${blocks(['upload','permissions','retention','choices'])}<a href="https://github.com/Terrylol/pastehub/issues">${esc(e.contact)} ↗</a></article></main>`)
 const u=userscript[l]
 emit(l,'userscript/',u.title,u.intro,`<main class="wide"><div class="hero"><div><b>TAMPERMONKEY · ${esc(u.title)}</b><h1>${esc(u.headline)} <span>${esc(u.accent)}</span></h1><p>${esc(u.intro)}</p><a class="cta" href="${gfUrl(l)}">${esc(u.cta)} ↓</a><small>${esc(u.directNote)} · <a href="${gfInstall}">pastehub.user.js</a></small></div><img src="/extension/send.png" alt="${esc(u.title)}"></div><h2>${esc(u.install)}</h2><div class="steps">${[['step1','step1Body'],['step2','step2Body'],['step3','step3Body']].map(([a,b])=>`<section><h2>${esc(u[a])}</h2><p>${esc(u[b])}</p></section>`).join('')}</div><article><h2>${esc(u.tryTitle)}</h2><p>${esc(u.tryBody)}</p><h2>${esc(u.featuresTitle)}</h2><p>${esc(u.featuresBody)}</p><h2>${esc(u.limitsTitle)}</h2><p>${esc(u.limitsBody)}</p><h2>${esc(u.versionsTitle)}</h2><p>${esc(u.versionsBody)}</p><p><a href="https://github.com/Terrylol/pastehub/tree/master/userscripts">${esc(u.sourceLabel)} ↗</a> · <a href="${gfUrl(l)}">Greasy Fork ↗</a></p></article></main>`)
}
const sitemap=readFileSync('dist/sitemap.xml','utf8').replace(/<url><loc>https:\/\/www\.defu5\.top\/(?:zh\/)?tools[^<]*<\/loc>[\s\S]*?<\/url>/g,'').replace(/<url><loc>https:\/\/www\.defu5\.top\/five\/<\/loc>[\s\S]*?<\/url>/g,'')
const manifest=load('../tools/dist/seo-manifest.json')
const today=localDate()
const toolEn=p=>`${base}tools${p}`,toolZh=p=>`${base}zh/tools${p}/`
const pairAlts=(en,zh)=>`<xhtml:link rel="alternate" hreflang="en" href="${en}"/><xhtml:link rel="alternate" hreflang="zh-CN" href="${zh}"/><xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`
const toolsEntries=[`<url><loc>${toolEn('/')}</loc><lastmod>${today}</lastmod>${pairAlts(toolEn('/'),toolZh(''))}</url>`,`<url><loc>${toolZh('')}</loc><lastmod>${today}</lastmod>${pairAlts(toolEn('/'),toolZh(''))}</url>`]
for(const t of manifest.tools){
 const en=toolEn(t.path),zh=toolZh(t.path)
 toolsEntries.push(`<url><loc>${en}</loc><lastmod>${today}</lastmod>${pairAlts(en,zh)}</url>`,`<url><loc>${zh}</loc><lastmod>${today}</lastmod>${pairAlts(en,zh)}</url>`)
}
const zhToolsTitle='开发者工具箱'
const zhToolsDesc=`PasteHub 工具箱：JSON 格式化、时间戳转换、URL 解析、编码解码、哈希、正则测试等 ${manifest.tools.length} 个开发者在线工具，全部在浏览器本地运行。`
const zhSchema=obj=>`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...obj}).replaceAll('<','\\u003c')}</script>`
function writeZhToolPage(sub,title,desc,body,schemas,enHref,zhUrl){
 const alts=`<link rel="alternate" hreflang="en" href="${enHref}"><link rel="alternate" hreflang="zh-CN" href="${zhUrl}"><link rel="alternate" hreflang="x-default" href="${enHref}">`
 const page=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${zhUrl}">${alts}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${zhUrl}"><meta property="og:image" content="${base}share-clipboard.png"><meta property="og:type" content="website"><link rel="stylesheet" href="/pages.css">${schemas.join('')}</head>
<body><header><a class="brand" href="/zh/"><img src="/icon-192.png" width="30" height="30" alt="">Paste<span>Hub</span></a><nav><a href="/zh/tools/">工具箱</a><a href="/zh/guides/">使用指南</a><a class="extension" href="/zh/extension/">Chrome 扩展</a><a class="script" href="/zh/userscript/">油猴脚本</a><a href="${enHref}" hreflang="en" lang="en">English</a></nav></header>
${body}<footer><a href="/zh/">PasteHub</a> · <a href="/zh/extension/privacy/">隐私说明</a> · <a href="/five/">五人席</a></footer></body></html>`
 mkdirSync(`dist/zh/tools/${sub}`,{recursive:true});writeFileSync(`dist/zh/tools/${sub}index.html`,page)
}
const zhCards=manifest.tools.map(t=>`<a class="card" href="/zh/tools${t.path}/"><h2>${esc(t.nameZh)} ↗</h2><p>${esc(t.descZh)}</p></a>`).join('')
writeZhToolPage('',`${zhToolsTitle} | PasteHub`,zhToolsDesc,
 `<main class="wide"><h1>${zhToolsTitle}</h1><p>${esc(zhToolsDesc)}</p><p>共 ${manifest.tools.length} 个工具，全部在浏览器本地运行，无需注册或安装。<a href="/tools/" hreflang="en" lang="en">English</a></p>${zhCards}</main>`,
 [zhSchema({'@type':'CollectionPage',name:zhToolsTitle,description:zhToolsDesc,url:toolZh(''),inLanguage:'zh-CN',isPartOf:{'@type':'WebSite',name:'PasteHub',url:base},mainEntity:{'@type':'ItemList',numberOfItems:manifest.tools.length,itemListElement:manifest.tools.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.nameZh,url:toolZh(t.path)}))}})],
 toolEn('/'),toolZh(''))
for(const t of manifest.tools){
 const enHref=toolEn(t.path),zhUrl=toolZh(t.path)
 const title=`${t.nameZh} - 工具箱 | PasteHub`
 const schemas=[zhSchema({'@type':'WebApplication',name:t.nameZh,description:t.descZh,url:zhUrl,inLanguage:'zh-CN',applicationCategory:'DeveloperApplication',operatingSystem:'Any',isAccessibleForFree:true,keywords:(t.keywords||[]).join(', '),isPartOf:{'@type':'WebSite',name:'PasteHub 工具箱',url:toolZh('')},publisher:{'@type':'Organization',name:'PasteHub',url:base}}),
  zhSchema({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'PasteHub',item:base},{'@type':'ListItem',position:2,name:'工具箱',item:toolZh('')},{'@type':'ListItem',position:3,name:t.nameZh,item:zhUrl}]})]
 const kw=t.keywords&&t.keywords.length?`<p>标签：${esc(t.keywords.join('、'))}</p>`:''
 writeZhToolPage(`${t.path.slice(1)}/`,title,t.descZh,
  `<main><a href="/zh/tools/">← ${zhToolsTitle}</a><article><h1>${esc(t.nameZh)}</h1><p>${esc(t.descZh)}</p>${kw}<p>在浏览器中本地运行，输入内容不会上传服务器。</p><a class="cta" href="/tools${t.path}?lang=zh">打开工具 →</a></article><p><a href="/zh/tools/">更多工具</a> · <a href="${enHref}" hreflang="en" lang="en">English</a></p></main>`,
  schemas,enHref,zhUrl)
}
const fiveEntries=[`<url><loc>${base}five/</loc><lastmod>${today}</lastmod></url>`]
writeFileSync('dist/sitemap.xml',sitemap.replace('</urlset>',entries.join('\n')+'\n'+toolsEntries.join('\n')+'\n'+fiveEntries.join('\n')+'</urlset>'))
const notices={
 en:'You’re offline. Reconnect to send or receive content.',zh:'网络已断开。恢复连接后即可发送或取件。','zh-TW':'網路已中斷。恢復連線後即可傳送或取件。',ja:'オフラインです。送受信するにはネットワークに接続してください。',ko:'오프라인입니다. 인터넷에 다시 연결한 후 보내거나 받으세요.',es:'Sin conexión. Vuelve a conectarte para enviar o recibir contenido.',fr:'Vous êtes hors ligne. Reconnectez-vous pour envoyer ou recevoir du contenu.',de:'Du bist offline. Zum Senden und Empfangen ist eine Internetverbindung erforderlich.',pt:'Sem conexão. Reconecte-se para enviar ou receber conteúdo.',ru:'Нет подключения к сети. Для отправки и получения данных нужен интернет.',vi:'Bạn đang ngoại tuyến. Hãy kết nối lại để gửi hoặc nhận nội dung.',id:'Anda sedang offline. Sambungkan kembali untuk mengirim atau menerima konten.'
}
check(notices,langs,'offline')
const offline=Object.fromEntries(langs.map(l=>[l,[notices[l],ui[l].Retry,ui[l]['Switch language']]]))
writeFileSync('dist/offline.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PasteHub</title><style>body{max-width:32rem;margin:10vh auto;padding:24px;background:#f8fafc;color:#11213b;text-align:center;font:17px/1.6 system-ui}button,select{border:0;padding:12px;border-radius:12px;font:inherit}button{background:#225fe1;color:white}</style>${selector('en')}<h1>PasteHub</h1><p>${notices.en}</p><button>Retry</button><script>${preference};${save};const content=${JSON.stringify(offline)},select=document.querySelector('select');function render(l){select.value=l;document.documentElement.lang=l==='zh'?'zh-CN':l;const [msg,retry,label]=content[l];document.title='PasteHub | '+msg;document.querySelector('p').textContent=msg;document.querySelector('button').textContent=retry;select.setAttribute('aria-label',label)}render(preferred());select.onchange=()=>{save(select.value);render(select.value)};document.querySelector('button').onclick=()=>location.reload()</script></html>`)
console.log('Localized pages:',entries.length,'languages:',langs.length)
