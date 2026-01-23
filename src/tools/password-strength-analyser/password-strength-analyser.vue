<script setup lang="ts">
import _ from 'lodash';
import { getPasswordCrackTimeEstimation } from './password-strength-analyser.service';
import { translate as t } from '@/plugins/i18n.plugin';

const password = ref('');

// 国际化版本的时间格式化函数
function getLocalizedHumanFriendlyDuration(seconds: number) {
  if (seconds <= 0.001) {
    return t('tools.password-strength-analyser.instantly');
  }

  if (seconds <= 1) {
    return t('tools.password-strength-analyser.lessThanASecond');
  }

  const timeUnits = [
    { unit: 'millenium', secondsInUnit: 31536000000, format: prettifyExponentialNotation, plural: 'millennia' },
    { unit: 'century', secondsInUnit: 3153600000, plural: 'centuries' },
    { unit: 'decade', secondsInUnit: 315360000, plural: 'decades' },
    { unit: 'year', secondsInUnit: 31536000, plural: 'years' },
    { unit: 'month', secondsInUnit: 2592000, plural: 'months' },
    { unit: 'week', secondsInUnit: 604800, plural: 'weeks' },
    { unit: 'day', secondsInUnit: 86400, plural: 'days' },
    { unit: 'hour', secondsInUnit: 3600, plural: 'hours' },
    { unit: 'minute', secondsInUnit: 60, plural: 'minutes' },
    { unit: 'second', secondsInUnit: 1, plural: 'seconds' },
  ];

  // 辅助函数：格式化指数记数法
  function prettifyExponentialNotation(exponentialNotation: number) {
    const [base, exponent] = exponentialNotation.toString().split('e');
    const baseAsNumber = Number.parseFloat(base);
    const prettyBase = baseAsNumber % 1 === 0 ? baseAsNumber.toLocaleString() : baseAsNumber.toFixed(2);
    return exponent ? `${prettyBase}e${exponent}` : prettyBase;
  }

  const result = _.chain(timeUnits)
    .map(({ unit, secondsInUnit, plural, format = (val: any) => val }) => {
      const quantity = Math.floor(seconds / secondsInUnit);
      const remainingSeconds = seconds % secondsInUnit;

      if (quantity <= 0) {
        return undefined;
      }

      const formattedQuantity = format(quantity);
      const translationKey = quantity > 1 ? `tools.password-strength-analyser.${plural}` : `tools.password-strength-analyser.${unit}`;
      return `${formattedQuantity} ${t(translationKey)}`;
    })
    .compact()
    .take(2)
    .join(', ')
    .value();

  return result || t('tools.password-strength-analyser.instantly');
}

const crackTimeEstimation = computed(() => {
  const originalResult = getPasswordCrackTimeEstimation({ password: password.value });
  // 用本地化的时间格式替换原有的格式化时间
  const localizedCrackDuration = getLocalizedHumanFriendlyDuration(originalResult.secondsToCrack);
  return {
    ...originalResult,
    crackDurationFormatted: localizedCrackDuration,
  };
});

const details = computed(() => [
  {
    label: t('tools.password-strength-analyser.passwordLengthLabel'),
    value: crackTimeEstimation.value.passwordLength,
  },
  {
    label: t('tools.password-strength-analyser.entropyLabel'),
    value: Math.round(crackTimeEstimation.value.entropy * 100) / 100,
  },
  {
    label: t('tools.password-strength-analyser.charsetSizeLabel'),
    value: crackTimeEstimation.value.charsetLength,
  },
  {
    label: t('tools.password-strength-analyser.scoreLabel'),
    value: `${Math.round(crackTimeEstimation.value.score * 100)} / 100`,
  },
]);
</script>

<template>
  <div flex flex-col gap-3>
    <c-input-text
      v-model:value="password"
      type="password"
      :placeholder="t('tools.password-strength-analyser.passwordPlaceholder')"
      clearable
      autofocus
      raw-text
      test-id="password-input"
    />

    <c-card text-center>
      <div op-60>
        {{ t('tools.password-strength-analyser.crackDurationLabel') }}
      </div>
      <div text-2xl data-test-id="crack-duration">
        {{ crackTimeEstimation.crackDurationFormatted }}
      </div>
    </c-card>
    <c-card>
      <div v-for="({ label, value }) of details" :key="label" flex gap-3>
        <div flex-1 text-right op-60>
          {{ label }}
        </div>
        <div flex-1 text-left>
          {{ value }}
        </div>
      </div>
    </c-card>
    <div op-70>
      <span font-bold>{{ t('tools.password-strength-analyser.noteLabel') }}</span>
      {{ t('tools.password-strength-analyser.noteDescription') }}
    </div>
  </div>
</template>
