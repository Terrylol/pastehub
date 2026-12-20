import messages from '@intlify/unplugin-vue-i18n/messages';
import { get } from '@vueuse/core';
import type { Plugin } from 'vue';
import { createI18n } from 'vue-i18n';

function initialLocale(): 'en' | 'zh' {
  let result: 'en' | 'zh' = 'en';

  try {
    const fromQuery = new URLSearchParams(location.search).get('lang');
    if (fromQuery) {
      result = fromQuery.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    } else {
      const stored = localStorage.getItem('locale');
      if (stored === 'zh' || stored === 'en') {
        result = stored;
      } else {
        const pastehubLang = localStorage.getItem('pastehub:lang');
        if (pastehubLang) {
          result = pastehubLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
        } else {
          const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
          result = candidates.some(raw => (raw ?? '').toLowerCase().startsWith('zh')) ? 'zh' : 'en';
        }
      }
    }
    localStorage.setItem('locale', result);
  } catch {
    // ignore storage / location errors
  }

  return result;
}

const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  messages,
});

export const i18nPlugin: Plugin = {
  install: (app) => {
    app.use(i18n);
  },
};

export const translate = function (localeKey: string) {
  const hasKey = i18n.global.te(localeKey, get(i18n.global.locale));
  return hasKey ? i18n.global.t(localeKey) : localeKey;
};
