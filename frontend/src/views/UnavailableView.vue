<script setup lang="ts">
import { tr } from '../i18n'
</script>

<template>
  <section class="hero result-page" aria-labelledby="unavailable-title">
    <p class="eyebrow">{{ tr('Temporary delivery', '临时投递') }}</p>
    <h1 id="unavailable-title">
      {{ tr('This content is', '这条内容已经') }}<br />
      {{ tr('no longer here.', '不在这里了。') }}
    </h1>
    <p class="subtitle">
      {{
        tr(
          'It may have expired or been deleted by its creator. Temporary content cannot be restored.',
          '它可能已过期或被创建者删除。临时内容无法恢复。',
        )
      }}
    </p>
    <RouterLink class="home-button" to="/">{{ tr('Create a new delivery', '创建新的投递') }}</RouterLink>
  </section>
</template>
