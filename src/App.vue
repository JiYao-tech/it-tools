<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import { NGlobalStyle, NMessageProvider, NNotificationProvider, darkTheme, dateEnUS, dateZhCN, enUS, zhCN } from 'naive-ui';
import { darkThemeOverrides, lightThemeOverrides } from './themes';
import { layouts } from './layouts';
import { useStyleStore } from './stores/style.store';

const route = useRoute();
const layout = computed(() => route?.meta?.layout ?? layouts.base);
const styleStore = useStyleStore();

const theme = computed(() => (styleStore.isDarkTheme ? darkTheme : null));
const themeOverrides = computed(() => (styleStore.isDarkTheme ? darkThemeOverrides : lightThemeOverrides));

const { locale, availableLocales } = useI18n();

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

// 语言优先级：URL 参数 > 本地存储 > 浏览器语言
const browserLocale = navigator.language.startsWith('zh') ? 'zh' : 'en';
const localeStorage = useStorage<string>('locale', browserLocale);
const urlLang = new URLSearchParams(window.location.search).get('lang');

// vue-i18n 的 useI18n() 在这里返回的是普通数组，不是 ref
function isSupportedLocale(value: string | null | undefined): value is string {
  return !!value && (availableLocales as readonly string[]).includes(value);
}

if (isSupportedLocale(urlLang)) {
  locale.value = urlLang;
}
else if (isSupportedLocale(localeStorage.value)) {
  locale.value = localeStorage.value;
}
else {
  // Chinese browsers default to Chinese, others fall back to English
  locale.value = browserLocale;
}

watch(locale, (value) => {
  localeStorage.value = value;
});

// 其他标签页切换语言时同步过来
watch(localeStorage, (value) => {
  if (isSupportedLocale(value) && value !== locale.value) {
    locale.value = value;
  }
});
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
