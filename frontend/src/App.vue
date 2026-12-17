<script setup lang="ts">
import { lang, languages, setLang, tr, type Lang } from './i18n'

import { useRouter } from 'vue-router'
const router=useRouter()

function choose(e:Event){
 const next=(e.target as HTMLSelectElement).value as Lang
 setLang(next)
 if(Object.hasOwn(languages,location.pathname.split('/')[1]||'')) void router.replace('/'+next+'/')
}
</script>

<template>
  <main class="page">
    <header class="header">
      <RouterLink class="brand" to="/"><img src="/icon-192.png" alt="" width="30" height="30" style="vertical-align:middle;margin-right:7px">Paste<span>Hub</span></RouterLink>
      <div class="header-actions">

        <select class="lang-toggle" :aria-label="tr('Switch language','切换语言')" :value="lang" @change="choose">
          <option v-for="(name,code) in languages" :key="code" :value="code">{{ name }}</option>
        </select>
        <a class="guides-link" href="/guides/">{{ tr('Guides', '使用指南') }}</a>
      </div>
    </header>

    <RouterView />

    <footer v-if="$route.name !== 'home'">{{ tr('No sign-up. No installation. Gone in 10 minutes.', '无需登录，无需安装，10 分钟后自动过期。') }}</footer>
  </main>
</template>