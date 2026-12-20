<script setup lang="ts">
import { lang, languages, setLang, tr, type Lang } from './i18n'

import { useRouter } from 'vue-router'
const router=useRouter()

function choose(e:Event){
 const next=(e.target as HTMLSelectElement).value as Lang
 setLang(next)
 if(router.currentRoute.value.name==='home') void router.replace('/'+next+'/')
}
</script>

<template>
  <main class="page">
    <header class="header">
      <RouterLink class="brand" :to="`/${lang}/`"><img src="/icon-192.png" alt="" width="30" height="30" style="vertical-align:middle;margin-right:7px">Paste<span>Hub</span></RouterLink>
      <nav class="header-actions">
        <a class="tools" :href="lang==='zh'?'/zh/tools/':lang==='zh-TW'?'/tools/?lang=zh':'/tools/'">{{ tr('Tools','工具箱') }}</a>
        <a :href="`/${lang}/guides/`">{{ tr('Guides', '使用指南') }}</a><label class="language"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2"/></svg><select class="lang-toggle" :aria-label="tr('Switch language','切换语言')" :value="lang" @change="choose">
          <option v-for="(name,code) in languages" :key="code" :value="code">{{ name }}</option>
        </select></label><a class="extension" :href="`/${lang}/extension/`"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4a3 3 0 1 1 6 0h5v5a3 3 0 1 1 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 0 0-6V4Z"/></svg>{{ tr('Chrome extension','Chrome 扩展') }}</a><a class="script" :href="`/${lang}/userscript/`"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4a3 3 0 1 1 6 0h5v5a3 3 0 1 1 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 0 0-6V4Z"/></svg>{{ tr('Userscript','油猴脚本') }}</a><details @keydown.esc="($event.currentTarget as HTMLDetailsElement).open=false"><summary :aria-label="tr('Menu','菜单')"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg></summary><div><a class="tools" :href="lang==='zh'?'/zh/tools/':lang==='zh-TW'?'/tools/?lang=zh':'/tools/'">{{ tr('Tools','工具箱') }}</a><a :href="`/${lang}/guides/`">{{ tr('Guides', '使用指南') }}</a><a class="extension" :href="`/${lang}/extension/`"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4a3 3 0 1 1 6 0h5v5a3 3 0 1 1 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 0 0-6V4Z"/></svg>{{ tr('Chrome extension','Chrome 扩展') }}</a><a class="script" :href="`/${lang}/userscript/`"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4a3 3 0 1 1 6 0h5v5a3 3 0 1 1 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 0 0-6V4Z"/></svg>{{ tr('Userscript','油猴脚本') }}</a></div></details>
      </nav>
    </header>
    <RouterView />
    <footer><a :href="`/${lang}/guides/`">{{ tr('Guides', '使用指南') }}</a><a :href="`/five/`">{{ tr('Five Seats', '五人席') }}</a><span>·</span>PasteHub</footer>
  </main>
</template>
