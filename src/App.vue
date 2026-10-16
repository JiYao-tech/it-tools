<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import { syncRef } from '@vueuse/core';
import { NGlobalStyle, NMessageProvider, NNotificationProvider, darkTheme, dateEnUS, dateZhCN, enUS, zhCN } from 'naive-ui';
import { darkThemeOverrides, lightThemeOverrides } from './themes';
import { layouts } from './layouts';
import { useStyleStore } from './stores/style.store';

const route = useRoute();
const layout = computed(() => route?.meta?.layout ?? layouts.base);
const styleStore = useStyleStore();

const theme = computed(() => (styleStore.isDarkTheme ? darkTheme : null));
const themeOverrides = computed(() => (styleStore.isDarkTheme ? darkThemeOverrides : lightThemeOverrides));

const { locale } = useI18n();

const nLocale = computed(() => {
  if (locale.value === 'zh') {
    return zhCN;
  }
  return enUS;
});

const nDateLocale = computed(() => {
  if (locale.value === 'zh') {
    return dateZhCN;
  }
  return dateEnUS;
});

// Set initial locale based on URL parameters before syncing with storage
const urlParams = new URLSearchParams(window.location.search);
const urlLang = urlParams.get('lang');

// Set locale based on URL parameter first, otherwise detect from browser language
if (urlLang && ['en', 'zh', 'de', 'es', 'fr', 'no', 'pt', 'ru', 'uk', 'vi'].includes(urlLang)) {
  locale.value = urlLang;
}
else {
  // Chinese browsers default to Chinese, others fall back to English
  const browserLang = navigator.language.startsWith('zh') ? 'zh' : 'en';
  locale.value = browserLang;
}

syncRef(
  locale,
  useStorage('locale', locale),
);
</script>

<template>
  <n-config-provider :theme="theme" :theme-overrides="themeOverrides" :locale="nLocale" :date-locale="nDateLocale">
    <NGlobalStyle />
    <NMessageProvider placement="bottom">
      <NNotificationProvider placement="bottom-right">
        <component :is="layout">
          <RouterView />
        </component>
      </NNotificationProvider>
    </NMessageProvider>
  </n-config-provider>
</template>

<style>
body {
  min-height: 100%;
  margin: 0;
  padding: 0;
}

html {
  height: 100%;
  margin: 0;
  padding: 0;
}

* {
  box-sizing: border-box;
}
</style>
