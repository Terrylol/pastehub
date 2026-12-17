<script setup lang="ts">
import { lang, languages, setLang, tr, type Lang } from './i18n'
import { analytics,consent } from './metrics'
import { useRouter } from 'vue-router'
const router=useRouter()
const dnt=navigator.doNotTrack==='1'
const consentLabels={"en": "Allow traffic stats (local browser ID)", "zh": "允许访问统计（本机浏览器标识）", "zh-TW": "允許流量統計（本機瀏覽器識別碼）", "ja": "アクセス統計を許可（ブラウザID）", "ko": "방문 통계 허용 (브라우저 ID)", "es": "Permitir estadísticas (ID del navegador)", "fr": "Autoriser les statistiques (ID du navigateur)", "de": "Statistik erlauben (Browser-ID)", "pt": "Permitir estatísticas (ID do navegador)", "ru": "Разрешить статистику (ID браузера)", "vi": "Cho phép thống kê (ID trình duyệt)", "id": "Izinkan statistik (ID peramban)"}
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
      </div>
    </header>

    <RouterView />

    <footer>{{ tr('Temporary content, gone in 10 minutes.', '临时内容，10 分钟后消失。') }}<br><label v-if="!dnt"><input type="checkbox" :checked="analytics" @change="consent(($event.target as HTMLInputElement).checked)"> {{ consentLabels[lang] }}</label></footer>
  </main>
</template>