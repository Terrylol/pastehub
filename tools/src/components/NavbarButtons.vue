<script setup lang="ts">
import { IconHome, IconInfoCircle, IconMoon, IconSun } from '@tabler/icons-vue';
import { useStyleStore } from '@/stores/style.store';

const styleStore = useStyleStore();
const { isDarkTheme } = toRefs(styleStore);
const { locale } = useI18n();

// PasteHub 主站有 12 种语言，工具箱只有中英文：中文系回 /zh/，其他回 /en/
const pastehubHome = computed(() => (locale.value.startsWith('zh') ? '/zh/' : '/en/'));
</script>

<template>
  <c-tooltip :tooltip="locale.startsWith('zh') ? '返回 PasteHub 主页' : 'Back to PasteHub'" position="bottom">
    <c-button
      :href="pastehubHome"
      variant="text"
      :aria-label="locale.startsWith('zh') ? '返回 PasteHub 主页' : 'Back to PasteHub'"
    >
      <n-icon size="25" :component="IconHome" />
      <span ml-1>PasteHub</span>
    </c-button>
  </c-tooltip>

  <c-tooltip :tooltip="$t('home.nav.about')" position="bottom">
    <c-button circle variant="text" to="/about" :aria-label="$t('home.nav.aboutLabel')">
      <n-icon size="25" :component="IconInfoCircle" />
    </c-button>
  </c-tooltip>
  <c-tooltip :tooltip="isDarkTheme ? $t('home.nav.lightMode') : $t('home.nav.darkMode')" position="bottom">
    <c-button circle variant="text" :aria-label="$t('home.nav.mode')" @click="() => styleStore.toggleDark()">
      <n-icon v-if="isDarkTheme" size="25" :component="IconSun" />
      <n-icon v-else size="25" :component="IconMoon" />
    </c-button>
  </c-tooltip>
</template>

<style lang="less" scoped>
.n-button {
  &:not(:last-child) {
    margin-right: 5px;
  }
}
</style>
