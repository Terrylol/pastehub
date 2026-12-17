import {ref,watch} from 'vue'
export const languages = {"en": "English", "zh": "简体中文", "zh-TW": "繁體中文", "ja": "日本語", "ko": "한국어", "es": "Español", "fr": "Français", "de": "Deutsch", "pt": "Português", "ru": "Русский", "vi": "Tiếng Việt", "id": "Bahasa Indonesia"} as const
export type Lang = keyof typeof languages
const files = import.meta.glob<Record<string,string>>('./locales/*.json',{eager:true,import:'default'})
const valid=(s:string|null):s is Lang=>!!s && Object.hasOwn(languages,s)
export function matchLocale(tags:readonly string[]):Lang {
 for(const raw of tags){
  const tag=raw.toLowerCase(), base=tag.split('-')[0]||''
  if(base==='zh')return /-(hant|tw|mo|hk)\b/.test(tag)&&!tag.includes('hans')?'zh-TW':'zh'
  if(valid(base))return base
 }
 return 'en'
}
function initial():Lang {
 const route=location.pathname.split('/')[1]||''
 if(valid(route)){try{sessionStorage.setItem('pastehub:route',route)}catch{};return route}
 try{const routeLang=sessionStorage.getItem('pastehub:route');if(valid(routeLang))return routeLang}catch{}
 try{const stored=localStorage.getItem('pastehub:lang');if(valid(stored))return stored}catch{}
 return matchLocale(navigator.languages?.length?navigator.languages:[navigator.language])
}
export const lang=ref<Lang>(initial())
export function tr(en:string,zh:string){return files[`./locales/${lang.value}.json`]?.[en]??(lang.value==='zh'?zh:en)}
export function setLang(next:Lang){lang.value=next;try{sessionStorage.setItem('pastehub:route',next)}catch{};try{localStorage.setItem('pastehub:lang',next)}catch{}}
export function toggleLang(){setLang(lang.value==='zh'?'en':'zh')}
watch(lang,value=>{
 document.documentElement.lang=value==='zh'?'zh-CN':value
 document.title='PasteHub - '+tr('Online Clipboard for Sharing Text and Images Across Devices','在线剪贴板，跨设备传输文字和图片')
 const desc=tr('Share text and images without an account. Expires in 10 minutes.','无需登录，跨设备分享文本与图片，10 分钟后自动过期。')
 document.querySelectorAll('meta[name="description"],meta[property="og:description"]').forEach(el=>el.setAttribute('content',desc))
 document.querySelector('meta[property="og:title"]')?.setAttribute('content',document.title)
},{immediate:true,flush:'sync'})
