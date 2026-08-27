<script setup lang="ts">
import cronstrue from 'cronstrue/i18n';
import { isValidCron } from 'cron-validator';
import { useI18n } from 'vue-i18n';
import { useStyleStore } from '@/stores/style.store';
import { translate as t } from '@/plugins/i18n.plugin';

function isCronValid(v: string) {
  return isValidCron(v, { allowBlankDay: true, alias: true, seconds: true });
}

const styleStore = useStyleStore();

const cron = ref('40 * * * *');
const cronstrueConfig = reactive({
  verbose: true,
  dayOfWeekStartIndexZero: true,
  use24HourTimeFormat: true,
  throwExceptionOnParseError: true,
});

const helpers = [
  {
    symbol: '*',
    meaning: t('tools.crontab-generator.anyValueSymbol'),
    example: '* * * *',
    equivalent: t('tools.crontab-generator.anyValueSymbol'),
  },
  {
    symbol: '-',
    meaning: t('tools.crontab-generator.rangeOfValuesSymbol'),
    example: '1-10 * * *',
    equivalent: t('tools.crontab-generator.rangeOfValuesSymbol'),
  },
  {
    symbol: ',',
    meaning: t('tools.crontab-generator.listOfValuesSymbol'),
    example: '1,10 * * *',
    equivalent: t('tools.crontab-generator.listOfValuesSymbol'),
  },
  {
    symbol: '/',
    meaning: t('tools.crontab-generator.stepValuesSymbol'),
    example: '*/10 * * *',
    equivalent: t('tools.crontab-generator.stepValuesSymbol'),
  },
  {
    symbol: '@yearly',
    meaning: t('tools.crontab-generator.onceEveryYearSymbol'),
    example: '@yearly',
    equivalent: '0 0 1 1 *',
  },
  {
    symbol: '@annually',
    meaning: t('tools.crontab-generator.sameAsYearlySymbol'),
    example: '@annually',
    equivalent: '0 0 1 1 *',
  },
  {
    symbol: '@monthly',
    meaning: t('tools.crontab-generator.onceAMonthSymbol'),
    example: '@monthly',
    equivalent: '0 0 1 * *',
  },
  {
    symbol: '@weekly',
    meaning: t('tools.crontab-generator.onceAWeekSymbol'),
    example: '@weekly',
    equivalent: '0 0 * * 0',
  },
  {
    symbol: '@daily',
    meaning: t('tools.crontab-generator.onceADaySymbol'),
    example: '@daily',
    equivalent: '0 0 * * *',
  },
  {
    symbol: '@midnight',
    meaning: t('tools.crontab-generator.sameAsDailySymbol'),
    example: '@midnight',
    equivalent: '0 0 * * *',
  },
  {
    symbol: '@hourly',
    meaning: t('tools.crontab-generator.onceAnHourSymbol'),
    example: '@hourly',
    equivalent: '0 * * * *',
  },
  {
    symbol: '@reboot',
    meaning: t('tools.crontab-generator.runAtStartupSymbol'),
    example: '',
    equivalent: '',
  },
];

const tableHeaders = computed(() => [
  { key: 'symbol', label: t('tools.crontab-generator.symbolLabel') },
  { key: 'meaning', label: t('tools.crontab-generator.meaningLabel') },
  { key: 'example', label: t('tools.crontab-generator.exampleLabel') },
  { key: 'equivalent', label: t('tools.crontab-generator.equivalentLabel') },
]);

const { locale } = useI18n();

const cronString = computed(() => {
  // Force reactivity on locale changes
  const currentLocale = locale.value;

  if (isCronValid(cron.value)) {
    try {
      // 尝试使用cronstrue的中文本地化，如果失败则使用英文
      const config = { ...cronstrueConfig, locale: currentLocale === 'zh' ? 'zh_CN' : 'en' };
      return cronstrue.toString(cron.value, config);
    }
    catch (e) {
      console.error('Error parsing cron expression:', e);
      // 如果解析失败，尝试不带本地化的默认配置
      try {
        return cronstrue.toString(cron.value);
      }
      catch (fallbackError) {
        return t('tools.crontab-generator.invalidCronMessage');
      }
    }
  }
  return ' ';
});

const cronValidationRules = [
  {
    validator: (value: string) => isCronValid(value),
    message: t('tools.crontab-generator.invalidCronMessage'),
  },
];
</script>

<template>
  <c-card>
    <div mx-auto max-w-sm>
      <c-input-text
        v-model:value="cron"
        size="large"
        :placeholder="t('tools.crontab-generator.placeholder')"
        :validation-rules="cronValidationRules"
        mb-3
      />
    </div>

    <div class="cron-string">
      {{ cronString }}
    </div>

    <n-divider />

    <div flex justify-center>
      <n-form :show-feedback="false" label-width="170" label-placement="left">
        <n-form-item :label="t('tools.crontab-generator.verboseLabel')">
          <n-switch v-model:value="cronstrueConfig.verbose" />
        </n-form-item>
        <n-form-item :label="t('tools.crontab-generator.use24HourTimeFormatLabel')">
          <n-switch v-model:value="cronstrueConfig.use24HourTimeFormat" />
        </n-form-item>
        <n-form-item :label="t('tools.crontab-generator.daysStartAt0Label')">
          <n-switch v-model:value="cronstrueConfig.dayOfWeekStartIndexZero" />
        </n-form-item>
      </n-form>
    </div>
  </c-card>
  <c-card>
    <pre>
┌──────────── {{ t('tools.crontab-generator.secondsLabel') }}
| ┌────────── {{ t('tools.crontab-generator.minuteLabel') }}
| | ┌──────── {{ t('tools.crontab-generator.hourLabel') }}
| | | ┌────── {{ t('tools.crontab-generator.dayOfMonthLabel') }}
| | | | ┌──── {{ t('tools.crontab-generator.monthLabel') }}
| | | | | ┌── {{ t('tools.crontab-generator.dayOfWeekLabel') }}
| | | | | |
* * * * * * {{ t('tools.crontab-generator.commandLabel') }}</pre>

    <div v-if="styleStore.isSmallScreen">
      <c-card v-for="{ symbol, meaning, example, equivalent } in helpers" :key="symbol" mb-3 important:border-none>
        <div>
          {{ t('tools.crontab-generator.symbolLabel') }}: <strong>{{ symbol }}</strong>
        </div>
        <div>
          {{ t('tools.crontab-generator.meaningLabel') }}: <strong>{{ meaning }}</strong>
        </div>
        <div>
          {{ t('tools.crontab-generator.exampleLabel') }}:
          <strong><code>{{ example }}</code></strong>
        </div>
        <div>
          {{ t('tools.crontab-generator.equivalentLabel') }}: <strong>{{ equivalent }}</strong>
        </div>
      </c-card>
    </div>

    <c-table v-else :data="helpers" :headers="tableHeaders" />
  </c-card>
</template>

<style lang="less" scoped>
::v-deep(input) {
  font-size: 30px;
  font-family: monospace;
  padding: 5px;
  text-align: center;
}

.cron-string {
  text-align: center;
  font-size: 22px;
  opacity: 0.8;
  margin: 5px 0 15px;
}

pre {
  overflow: auto;
  padding: 10px 0;
}
</style>
