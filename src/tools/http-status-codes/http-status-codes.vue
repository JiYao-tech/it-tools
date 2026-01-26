<script setup lang="ts">
import { codesByCategories } from './http-status-codes.constants';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { translate as t } from '@/plugins/i18n.plugin';

const search = ref('');

const { searchResult } = useFuzzySearch({
  search,
  data: codesByCategories.flatMap(({ codes, category }) => codes.map(code => ({ ...code, category }))),
  options: {
    keys: [{ name: 'code', weight: 3 }, { name: 'name', weight: 2 }, 'description', 'category'],
  },
});

const codesByCategoryFiltered = computed(() => {
  if (!search.value) {
    return codesByCategories;
  }

  return [{ category: t('tools.http-status-codes.searchResultsLabel'), codes: searchResult.value }];
});

// Map category labels to their translated equivalents
const translatedCategories: Record<string, string> = {
  '1xx informational response': t('tools.http-status-codes.informationalResponseLabel'),
  '2xx success': t('tools.http-status-codes.successLabel'),
  '3xx redirection': t('tools.http-status-codes.redirectionLabel'),
  '4xx client error': t('tools.http-status-codes.clientErrorLabel'),
  '5xx server error': t('tools.http-status-codes.serverErrorLabel'),
};
</script>

<template>
  <div>
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.http-status-codes.searchPlaceholder')"
      autofocus raw-text mb-10
    />

    <div v-for="{ codes, category } of codesByCategoryFiltered" :key="category" mb-8>
      <div mb-2 text-xl>
        {{ translatedCategories[category] || category }}
      </div>

      <c-card v-for="{ code, description, name, type } of codes" :key="code" mb-2>
        <div text-lg font-bold>
          {{ code }} {{ name }}
        </div>
        <div op-70>
          {{ description }} {{ type !== 'HTTP' ? t('tools.http-status-codes.forTypeLabel').replace('{type}', type) : '' }}
        </div>
      </c-card>
    </div>
  </div>
</template>
