const $=q=>document.querySelector(q), site='https://www.defu5.top', text=$('textarea'),file=$('[type=file]'),out=$('output'),pin=$('#pin')
const t=(k,s)=>chrome.i18n.getMessage(k,s)||''
const uiLang=chrome.i18n.getUILanguage()
document.title=t('popupTitle')
document.documentElement.lang=uiLang
document.querySelectorAll('[data-i18n]').forEach(el=>{const v=t(el.dataset.i18n);if(v)el.textContent=v})
document.querySelectorAll('[data-i18n-alt]').forEach(el=>{const v=t(el.dataset.i18nAlt);if(v)el.alt=v})
document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>{const v=t(el.dataset.i18nPlaceholder);if(v)el.placeholder=v})
const brand=$('#brand').textContent
if($('#brandTag').textContent===brand)$('#brandTag').hidden=true
const siteLang=t('siteLang')||'en'
$('#privacy').href=site+'/'+siteLang+'/extension/privacy/'
$('#home').href=site+'/'+siteLang+'/'
let picture,timer
function show(id){
 clearTimeout(timer);out.textContent=''
 for(const el of document.querySelectorAll('section'))el.hidden=el.id!==id
 $('#compose').classList.toggle('on',id!=='pickup');$('#receive').classList.toggle('on',id==='pickup')
 if(id==='pickup')pin.focus()
}
$('#receive').onclick=()=>show('pickup');$('#again').onclick=$('#compose').onclick=()=>show('editor')
function setImage(f){
 if(f&&(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10485760)){out.textContent=t('errImageType');return}
 if(picture)URL.revokeObjectURL($('#preview').src)
 picture=f;file.value='';text.hidden=!!f;$('#photo').hidden=!f;out.textContent=''
 if(f)$('#preview').src=URL.createObjectURL(f)
}
$('#clear').onclick=()=>setImage(null);$('#choose').onclick=()=>file.click()
file.onchange=()=>setImage(file.files[0]);text.onpaste=e=>{const f=e.clipboardData.files[0];if(f){e.preventDefault();setImage(f)}}
$('#url').onclick=async()=>{
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 if(!/^https?:\/\//.test(tab?.url))return out.textContent=t('errNotWebPage')
 setImage(null);text.value=tab.url
}
$('#shot').onclick=async()=>{try{const src=await chrome.tabs.captureVisibleTab({format:'png'});setImage(await (await fetch(src)).blob())}catch{out.textContent=t('errCapture')}}
chrome.storage.session.get('draft').then(({draft})=>{if(draft){chrome.storage.session.remove('draft');if(Date.now()-draft.time<30000&&!text.value)text.value=draft.text}})
async function api(path,data){
 const r=await fetch(site+'/api/v1/transfers/'+path,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000),...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})})
 if(!r.ok)throw r.status
 return r.json()
}
async function sendImage(f,once){
 const {id,uploadUrl,uploadToken}=await api('image/init',{mimeType:f.type,sizeBytes:f.size,once})
 if(new URL(uploadUrl).origin!==site)throw Error()
 const r=await fetch(uploadUrl,{method:'PUT',redirect:'error',credentials:'omit',headers:{'Content-Type':f.type},body:f,signal:AbortSignal.timeout(60000)})
 if(!r.ok)throw r.status
 return api('image/complete',{id,uploadToken})
}
function task(id,fn){$(id).onclick=async()=>{
 document.querySelectorAll('button,textarea,input').forEach(el=>el.disabled=true);out.textContent=t('statusWorking')
 try{await fn();out.textContent=''}catch(e){out.textContent=({404:t('errInvalid'),410:t('errGone'),429:t('errRate'),400:t('errInput'),413:t('errTooLarge')})[e]||t('errGeneric')}finally{document.querySelectorAll('button,textarea,input').forEach(el=>el.disabled=false)}
}}
function copy(value){return async()=>{try{await navigator.clipboard.writeText(value);out.textContent=t('copied')}catch{out.textContent=t('errCopy')}}}
task('#send',async()=>{
 const once=$('[type=checkbox]').checked
 if(!picture&&(!text.value.trim()||text.value.length>10000))throw 400
 const r=picture?await sendImage(picture,once):await api('text',{content:text.value,once})
 const url=new URL(site+'/t/'+encodeURIComponent(r.id));if(url.origin!==site)throw Error()
 $('#code').textContent=r.code;$('#qr').src=await QR.toDataURL(url.href,{width:328,margin:4})
 $('#copy').onclick=copy(r.code);$('#link').onclick=copy(url.href)
 const clock=new Date(r.expiresAt).toLocaleTimeString(uiLang)
 $('#expires').textContent=t('expires',[clock])+(once?' · '+t('expiresOnce'):'')
 setImage(null);text.value='';show('result');timer=setTimeout(()=>{show('editor');out.textContent=t('expiredNotice')},Math.max(0,Date.parse(r.expiresAt)-Date.now()))
})
pin.onkeydown=e=>{if(e.key==='Enter')$('#get').click()}
task('#get',async()=>{
 const code=pin.value.replace(/\s/g,'').toUpperCase();if(!/^[A-Z0-9]{6}$/.test(code))throw 400
 const r=await api('code/'+code).catch(e=>{if(e!==404)throw e;return api('image/code/'+code)})
 await chrome.tabs.create({url:site+'/t/'+encodeURIComponent(r.id)})
})
