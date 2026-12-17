import { matchLocale } from './i18n'
import type { Router } from 'vue-router'
import {ref} from 'vue'
export const analytics=ref(false)
export const restricted = navigator.doNotTrack === '1' || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl === true
function syncPreference(){
  try {
    const enabled = !restricted && localStorage.getItem('ph:analytics') !== 'no'
    localStorage.removeItem('ph:visitor')
    if(!enabled) sessionStorage.removeItem('ph:visitor')
    analytics.value=enabled
  } catch {analytics.value=false}
}
syncPreference()
window.addEventListener('storage',e=>{if(e.key==='ph:analytics'||e.key===null)syncPreference()})
export function consent(enabled:boolean){
  try{
    localStorage.setItem('ph:analytics',enabled?'yes':'no')
    syncPreference()
    window.dispatchEvent(new Event('ph-consent'))
  }catch{}
}
export function track(router: Router) {
  if(restricted||!crypto.randomUUID)return
  try {
    window.addEventListener('ph-consent',()=>record(true))
    const host=document.referrer?new URL(document.referrer).hostname:''
    const source=!host||host===location.hostname?'直接':/(google\.|bing\.|baidu\.|duckduckgo\.)/.test(host)?'搜索':/(twitter|facebook|reddit|weibo|t\.co|x\.com)/.test(host)?'社交':'外链'
    function record(view:boolean){
      if(!analytics.value||(!view&&document.hidden))return
      let visitor:string
      try{visitor=sessionStorage.getItem('ph:visitor')||crypto.randomUUID();sessionStorage.setItem('ph:visitor',visitor)}catch{return}
      void fetch('/api/metrics/event',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor,source,language:matchLocale(navigator.languages),mobile:/Android|Mobile|iPad/i.test(navigator.userAgent),view}),keepalive:true}).catch(()=>{})
    }
    router.afterEach((_to,_from,failure)=>{if(!failure)record(true)})
    setInterval(()=>record(false),60000)
  }catch{/* unavailable local storage: skip analytics */}
}
