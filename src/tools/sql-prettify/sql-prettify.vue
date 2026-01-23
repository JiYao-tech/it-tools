<script setup lang="ts">
import { type FormatOptionsWithLanguage, format as formatSQL } from 'sql-formatter';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useStyleStore } from '@/stores/style.store';
import { translate as t } from '@/plugins/i18n.plugin';

const inputElement = ref<HTMLElement>();
const styleStore = useStyleStore();
const config = reactive<FormatOptionsWithLanguage>({
  keywordCase: 'upper',
  useTabs: false,
  language: 'sql',
  indentStyle: 'standard',
  tabulateAlias: true,
});

const rawSQL = ref('select field1,field2,field3 from my_table where my_condition;');
const prettySQL = computed(() => formatSQL(rawSQL.value, config));
</script>

<template>
  <div style="flex: 0 0 100%">
    <div style="max-width: 600px" :class="{ 'flex-col': styleStore.isSmallScreen }" mx-auto mb-5 flex gap-2>
      <c-select
        v-model:value="config.language"
        flex-1
        :label="t('tools.sql-prettify.dialectLabel')"
        :options="[
          { label: t('tools.sql-prettify.dialectBigQuery'), value: 'bigquery' },
          { label: t('tools.sql-prettify.dialectDB2'), value: 'db2' },
          { label: t('tools.sql-prettify.dialectHive'), value: 'hive' },
          { label: t('tools.sql-prettify.dialectMariaDB'), value: 'mariadb' },
          { label: t('tools.sql-prettify.dialectMySQL'), value: 'mysql' },
          { label: t('tools.sql-prettify.dialectN1QL'), value: 'n1ql' },
          { label: t('tools.sql-prettify.dialectPLSQL'), value: 'plsql' },
          { label: t('tools.sql-prettify.dialectPostgreSQL'), value: 'postgresql' },
          { label: t('tools.sql-prettify.dialectRedshift'), value: 'redshift' },
          { label: t('tools.sql-prettify.dialectSpark'), value: 'spark' },
          { label: t('tools.sql-prettify.dialectStandardSQL'), value: 'sql' },
          { label: t('tools.sql-prettify.dialectSQLite'), value: 'sqlite' },
          { label: t('tools.sql-prettify.dialectTSQL'), value: 'tsql' },
        ]"
      />
      <c-select
        v-model:value="config.keywordCase" :label="t('tools.sql-prettify.keywordCaseLabel')"
        flex-1
        :options="[
          { label: t('tools.sql-prettify.keywordCaseUppercase'), value: 'upper' },
          { label: t('tools.sql-prettify.keywordCaseLowercase'), value: 'lower' },
          { label: t('tools.sql-prettify.keywordCasePreserve'), value: 'preserve' },
        ]"
      />
      <c-select
        v-model:value="config.indentStyle" :label="t('tools.sql-prettify.indentStyleLabel')"
        flex-1
        :options="[
          { label: t('tools.sql-prettify.indentStyleStandard'), value: 'standard' },
          { label: t('tools.sql-prettify.indentStyleTabularLeft'), value: 'tabularLeft' },
          { label: t('tools.sql-prettify.indentStyleTabularRight'), value: 'tabularRight' },
        ]"
      />
    </div>
  </div>

  <n-form-item :label="t('tools.sql-prettify.sqlQueryLabel')">
    <c-input-text
      ref="inputElement"
      v-model:value="rawSQL"
      :placeholder="t('tools.sql-prettify.sqlQueryPlaceholder')"
      rows="20"
      multiline
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      monospace
    />
  </n-form-item>
  <n-form-item :label="t('tools.sql-prettify.prettifyVersionLabel')">
    <TextareaCopyable :value="prettySQL" language="sql" :follow-height-of="inputElement" />
  </n-form-item>
</template>

<style lang="less" scoped>
.result-card {
  position: relative;
  .copy-button {
    position: absolute;
    top: 10px;
    right: 10px;
  }
}
</style>
