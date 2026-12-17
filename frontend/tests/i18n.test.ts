import { beforeEach, describe, expect, it, vi } from 'vitest'

async function loadI18n() {
  vi.resetModules()
  return await import('../src/i18n')
}

describe('i18n', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults to English for non-Chinese browsers', async () => {
    vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US'] })
    const { tr, lang } = await loadI18n()
    expect(lang.value).toBe('en')
    expect(tr('Send', '发送')).toBe('Send')
  })

  it('defaults to Chinese for Chinese browsers', async () => {
    vi.stubGlobal('navigator', { language: 'zh-CN', languages: ['zh-CN'] })
    const { tr, lang } = await loadI18n()
    expect(lang.value).toBe('zh')
    expect(tr('Send', '发送')).toBe('发送')
  })

  it('reacts to a language change', async () => {
    vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US'] })
    const { tr, setLang } = await loadI18n()
    expect(tr('Send', '发送')).toBe('Send')
    setLang('zh')
    expect(tr('Send', '发送')).toBe('发送')
  })

  it('persists the chosen language across pages and reloads', async () => {
    vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US'] })
    const first = await loadI18n()
    first.setLang('zh')
    const second = await loadI18n()
    expect(second.lang.value).toBe('zh')
    expect(second.tr('Send', '发送')).toBe('发送')
  })

  it('toggles between Chinese and English and stores the result', async () => {
    vi.stubGlobal('navigator', { language: 'zh-CN', languages: ['zh-CN'] })
    const { lang, toggleLang } = await loadI18n()
    expect(lang.value).toBe('zh')
    toggleLang()
    expect(lang.value).toBe('en')
    expect(localStorage.getItem('pastehub:lang')).toBe('en')
    toggleLang()
    expect(lang.value).toBe('zh')
    expect(localStorage.getItem('pastehub:lang')).toBe('zh')
  })
})
