<script setup lang="ts">
import JSON5 from 'json5';
import type { UseValidationRule } from '@/composable/validation';
import { withDefaultOnError } from '@/utils/defaults';
import { translate as t } from '@/plugins/i18n.plugin';

const defaultValue = '{\n\t"hello": [\n\t\t"world"\n\t]\n}';
const transformer = (value: string) => withDefaultOnError(() => JSON.stringify(JSON5.parse(value), null, 0), '');

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v === '' || JSON5.parse(v),
    message: t('tools.json-minify.invalidJsonMessage'),
  },
];
</script>

<template>
  <format-transformer
    :input-label="t('tools.json-minify.rawJsonLabel')"
    :input-default="defaultValue"
    :input-placeholder="t('tools.json-minify.rawJsonPlaceholder')"
    :output-label="t('tools.json-minify.minifiedVersionLabel')"
    output-language="json"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
