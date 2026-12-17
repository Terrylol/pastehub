import { ref } from 'vue'

// Deterministic stand-in for src/i18n.ts, which is provided by another agent.
export const lang = ref<'en' | 'zh'>('en')
export const tr = (en: string, zh: string) => (lang.value === 'zh' ? zh : en)
export const setLang = (next: 'en' | 'zh') => { lang.value = next }
export const toggleLang = () => { lang.value = lang.value === 'zh' ? 'en' : 'zh' }
