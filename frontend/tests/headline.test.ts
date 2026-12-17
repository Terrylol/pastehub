import {it,expect} from 'vitest'
import {setLang,tr} from '../src/i18n'
it('separates the headline from expiry and the browser title',()=>{
 setLang('zh');expect(document.title).toBe('PasteHub - 在线剪贴板，跨设备传输文字和图片');expect(tr('Copy here.','')).toBe('随处复制，');expect(tr('Paste anywhere.','')).toBe('随处粘贴。');expect(tr('No sign-up. No installation. Gone in 10 minutes.','')).toBe('无需登录，无需安装，10 分钟后自动过期。');setLang('en');expect(document.title).toContain('Online Clipboard')
})
