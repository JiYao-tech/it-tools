<script setup lang="ts">
import { compareSync, hashSync } from 'bcryptjs';
import { useThemeVars } from 'naive-ui';
import { useCopy } from '@/composable/copy';
import { translate as t } from '@/plugins/i18n.plugin';

const themeVars = useThemeVars();

const input = ref('');
const saltCount = ref(10);
const hashed = computed(() => hashSync(input.value, saltCount.value));
const { copy } = useCopy({ source: hashed, text: t('tools.bcrypt.copyHashNotification') || 'Hashed string copied to the clipboard' });

const compareString = ref('');
const compareHash = ref('');
const compareMatch = computed(() => compareSync(compareString.value, compareHash.value));
</script>

<template>
  <c-card :title="t('tools.bcrypt.hashCardTitle')">
    <c-input-text
      v-model:value="input"
      :placeholder="t('tools.bcrypt.yourStringPlaceholder')"
      raw-text
      :label="t('tools.bcrypt.yourStringLabel')"
      label-position="left"
      label-align="right"
      label-width="120px"
      mb-2
    />
    <n-form-item :label="t('tools.bcrypt.saltCountLabel')" label-placement="left" label-width="120">
      <n-input-number v-model:value="saltCount" :placeholder="t('tools.bcrypt.saltRoundsPlaceholder')" :max="100" :min="0" w-full />
    </n-form-item>

    <c-input-text :value="hashed" readonly text-center />

    <div mt-5 flex justify-center>
      <c-button @click="copy()">
        {{ t('tools.bcrypt.copyHashButton') }}
      </c-button>
    </div>
  </c-card>

  <c-card :title="t('tools.bcrypt.compareCardTitle')">
    <n-form label-width="120">
      <n-form-item :label="t('tools.bcrypt.compareStringLabel')" label-placement="left">
        <c-input-text v-model:value="compareString" :placeholder="t('tools.bcrypt.compareStringPlaceholder')" raw-text />
      </n-form-item>
      <n-form-item :label="t('tools.bcrypt.compareHashLabel')" label-placement="left">
        <c-input-text v-model:value="compareHash" :placeholder="t('tools.bcrypt.compareHashPlaceholder')" raw-text />
      </n-form-item>
      <n-form-item :label="t('tools.bcrypt.doTheyMatchLabel')" label-placement="left" :show-feedback="false">
        <div class="compare-result" :class="{ positive: compareMatch }">
          {{ compareMatch ? t('tools.bcrypt.yesAnswer') : t('tools.bcrypt.noAnswer') }}
        </div>
      </n-form-item>
    </n-form>
  </c-card>
</template>

<style lang="less" scoped>
.compare-result {
  color: v-bind('themeVars.errorColor');

  &.positive {
    color: v-bind('themeVars.successColor');
  }
}
</style>
