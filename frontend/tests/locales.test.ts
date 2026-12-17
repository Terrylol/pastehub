import {it,expect,vi} from 'vitest'
it('matches preference order, regions and localized metadata',async()=>{
 localStorage.clear(); vi.stubGlobal('navigator',{languages:['xx','ja-JP','zh-CN']})
 const m=await import('../src/i18n');expect(m.lang.value).toBe('ja');expect(m.tr('Send','发送')).toBe('送信'); expect(document.title).toContain('クリップボード');expect(Object.keys(m.languages)).toHaveLength(12);
 expect(m.matchLocale(['zh-HK'])).toBe('zh-TW');expect(m.matchLocale(['pt-BR'])).toBe('pt');expect(m.matchLocale(['xx'])).toBe('en');m.setLang('fr');expect(localStorage.getItem('pastehub:lang')).toBe('fr');vi.unstubAllGlobals()
})