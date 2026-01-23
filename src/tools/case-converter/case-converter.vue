<script setup lang="ts">
import {
  camelCase,
  capitalCase,
  constantCase,
  dotCase,
  headerCase,
  noCase,
  paramCase,
  pascalCase,
  pathCase,
  sentenceCase,
  snakeCase,
} from 'change-case';
import InputCopyable from '../../components/InputCopyable.vue';
import { translate as t } from '@/plugins/i18n.plugin';

const baseConfig = {
  stripRegexp: /[^A-Za-zÀ-ÖØ-öø-ÿ]+/gi,
};

const input = ref('lorem ipsum dolor sit amet');

const formats = computed(() => [
  {
    label: t('tools.case-converter.lowercaseLabel'),
    value: input.value.toLocaleLowerCase(),
  },
  {
    label: t('tools.case-converter.uppercaseLabel'),
    value: input.value.toLocaleUpperCase(),
  },
  {
    label: t('tools.case-converter.camelcaseLabel'),
    value: camelCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.capitalcaseLabel'),
    value: capitalCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.constantcaseLabel'),
    value: constantCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.dotcaseLabel'),
    value: dotCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.headercaseLabel'),
    value: headerCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.nocaseLabel'),
    value: noCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.paramcaseLabel'),
    value: paramCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.pascalcaseLabel'),
    value: pascalCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.pathcaseLabel'),
    value: pathCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.sentencecaseLabel'),
    value: sentenceCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.snakecaseLabel'),
    value: snakeCase(input.value, baseConfig),
  },
  {
    label: t('tools.case-converter.mockingcaseLabel'),
    value: input.value
      .split('')
      .map((char, index) => (index % 2 === 0 ? char.toUpperCase() : char.toLowerCase()))
      .join(''),
  },
]);

const inputLabelAlignmentConfig = {
  labelPosition: 'left',
  labelWidth: '120px',
  labelAlign: 'right',
};
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="input"
      :label="t('tools.case-converter.yourStringLabel')"
      :placeholder="t('tools.case-converter.yourStringPlaceholder')"
      raw-text
      v-bind="inputLabelAlignmentConfig"
    />

    <div my-16px divider />

    <InputCopyable
      v-for="format in formats"
      :key="format.label"
      :value="format.value"
      :label="format.label"
      v-bind="inputLabelAlignmentConfig"
      mb-1
    />
  </c-card>
</template>
