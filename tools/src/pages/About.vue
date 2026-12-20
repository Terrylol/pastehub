<script setup lang="ts">
import { useHead } from '@vueuse/head';
import { computed } from 'vue';

const { t, locale } = useI18n();

useHead({ title: computed(() => (locale.value.startsWith('zh') ? '关于 - PasteHub 工具箱' : 'About - PasteHub Tools')) });
</script>

<template>
  <c-markdown :markdown="t('about.content')" mx-auto mt-50px max-w-600px />
</template>
