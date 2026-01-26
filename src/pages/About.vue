<script setup lang="ts">
import { useHead } from '@vueuse/head';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

useHead({ title: 'About - IT Tools' });
</script>

<template>
  <c-markdown :markdown="t('about.content')" mx-auto mt-50px max-w-600px />
</template>
