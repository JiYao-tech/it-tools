<script setup lang="ts">
import { format } from 'date-fns';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const now = useNow();

const targetDate = ref<number | null>(Date.now());

const referenceNow = ref<Date>(new Date());

watch(targetDate, () => {
  referenceNow.value = new Date();
});

function getEffectiveDate(): Date {
  return targetDate.value != null ? new Date(targetDate.value) : new Date();
}

const diffMs = computed(() => Math.abs(getEffectiveDate().getTime() - now.value.getTime()));

const isFuture = computed(() => getEffectiveDate().getTime() >= referenceNow.value.getTime());

const isNow = computed(() => {
  const diff = Math.abs(getEffectiveDate().getTime() - referenceNow.value.getTime());
  return diff < 1000;
});

const dateDiff = computed(() => {
  const from = now.value;
  const to = getEffectiveDate();

  const isTargetAfter = to.getTime() >= from.getTime();
  const start = isTargetAfter ? from : to;
  const end = isTargetAfter ? to : from;

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  let hours = end.getHours() - start.getHours();
  let minutes = end.getMinutes() - start.getMinutes();
  let seconds = end.getSeconds() - start.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes--;
  }
  if (minutes < 0) {
    minutes += 60;
    hours--;
  }
  if (hours < 0) {
    hours += 24;
    days--;
  }
  if (days < 0) {
    const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthDays;
    months--;
  }
  if (months < 0) {
    months += 12;
    years--;
  }

  const totalSeconds = Math.floor(diffMs.value / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const totalWeeks = Math.floor(totalDays / 7);

  return {
    years,
    months,
    days,
    hours,
    minutes,
    seconds,
    totalDays,
    totalHours,
    totalMinutes,
    totalWeeks,
  };
});

const formattedNow = computed(() => format(now.value, 'yyyy-MM-dd HH:mm:ss'));
const formattedTarget = computed(() => format(getEffectiveDate(), 'yyyy-MM-dd HH:mm:ss'));

const directionText = computed(() => {
  if (isNow.value) {
    return t('tools.date-time-difference-calculator.now');
  }
  if (getEffectiveDate().getTime() > referenceNow.value.getTime()) {
    return t('tools.date-time-difference-calculator.future');
  }
  return t('tools.date-time-difference-calculator.past');
});

function setToday() {
  targetDate.value = Date.now();
}

function setTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  targetDate.value = d.getTime();
}

function setNextWeek() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  targetDate.value = d.getTime();
}

function setNextMonth() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  targetDate.value = d.getTime();
}

function setNextYear() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  targetDate.value = d.getTime();
}

function setYesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  targetDate.value = d.getTime();
}

function setLastWeek() {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  targetDate.value = d.getTime();
}

function resetToNow() {
  targetDate.value = Date.now();
}
</script>

<template>
  <div>
    <c-card>
      <div flex flex-col gap-4>
        <div flex flex-wrap items-center justify-between gap-2>
          <div>
            <span text-muted>{{ t('tools.date-time-difference-calculator.currentTime') }}:</span>
            <span ml-2 font-mono>{{ formattedNow }}</span>
          </div>
          <div>
            <n-tag :type="isNow ? 'default' : isFuture ? 'info' : 'warning'" round>
              {{ directionText }}
            </n-tag>
          </div>
        </div>

        <n-date-picker
          v-model:value="targetDate"
          type="datetime"
          :title="t('tools.date-time-difference-calculator.selectDateTime')"
          :placeholder="t('tools.date-time-difference-calculator.selectDateTimePlaceholder')"
          clearable
          style="width: 100%"
        />

        <div flex flex-wrap gap-2>
          <n-button size="small" @click="setToday">
            {{ t('tools.date-time-difference-calculator.presets.today') }}
          </n-button>
          <n-button size="small" @click="setTomorrow">
            {{ t('tools.date-time-difference-calculator.presets.tomorrow') }}
          </n-button>
          <n-button size="small" @click="setYesterday">
            {{ t('tools.date-time-difference-calculator.presets.yesterday') }}
          </n-button>
          <n-button size="small" @click="setNextWeek">
            {{ t('tools.date-time-difference-calculator.presets.nextWeek') }}
          </n-button>
          <n-button size="small" @click="setLastWeek">
            {{ t('tools.date-time-difference-calculator.presets.lastWeek') }}
          </n-button>
          <n-button size="small" @click="setNextMonth">
            {{ t('tools.date-time-difference-calculator.presets.nextMonth') }}
          </n-button>
          <n-button size="small" @click="setNextYear">
            {{ t('tools.date-time-difference-calculator.presets.nextYear') }}
          </n-button>
          <n-button size="small" quaternary @click="resetToNow">
            {{ t('tools.date-time-difference-calculator.presets.reset') }}
          </n-button>
        </div>
      </div>
    </c-card>

    <n-divider />

    <c-card :title="t('tools.date-time-difference-calculator.result.title')">
      <div flex flex-col items-center gap-4>
        <div flex items-center gap-3>
          <n-icon v-if="isNow" :size="40" class="text-gray-400">
            <icon-mdi-clock-outline />
          </n-icon>
          <n-icon v-else-if="!isFuture" :size="40" class="text-orange-500">
            <icon-mdi-arrow-left-bold />
          </n-icon>
          <n-icon v-else :size="40" class="text-blue-500">
            <icon-mdi-arrow-right-bold />
          </n-icon>
          <div text-center>
            <div text-3xl font-bold>
              <template v-if="dateDiff.years > 0">
                {{ dateDiff.years }}
                <span text-lg font-normal>{{ t('tools.date-time-difference-calculator.units.years') }}</span>
              </template>
              <template v-if="dateDiff.months > 0 || dateDiff.years > 0">
                {{ dateDiff.months }}
                <span text-lg font-normal>{{ t('tools.date-time-difference-calculator.units.months') }}</span>
              </template>
              {{ dateDiff.days }}
              <span text-xl font-normal>{{ t('tools.date-time-difference-calculator.units.days') }}</span>
            </div>
            <div mt-1 text-lg op-70>
              {{ dateDiff.hours }}
              <span font-normal>{{ t('tools.date-time-difference-calculator.units.hours') }}</span>
              {{ dateDiff.minutes }}
              <span font-normal>{{ t('tools.date-time-difference-calculator.units.minutes') }}</span>
              {{ dateDiff.seconds }}
              <span font-normal>{{ t('tools.date-time-difference-calculator.units.seconds') }}</span>
            </div>
          </div>
        </div>

        <n-divider style="width: 100%" />

        <div grid grid-cols-2 w-full gap-4 md:grid-cols-4>
          <div rounded bg-gray-5 p-3 text-center dark:bg-gray-800>
            <div text-sm op-70>
              {{ t('tools.date-time-difference-calculator.summary.totalDays') }}
            </div>
            <div text-xl font-bold>
              {{ dateDiff.totalDays.toLocaleString() }}
            </div>
          </div>
          <div rounded bg-gray-5 p-3 text-center dark:bg-gray-800>
            <div text-sm op-70>
              {{ t('tools.date-time-difference-calculator.summary.totalWeeks') }}
            </div>
            <div text-xl font-bold>
              {{ dateDiff.totalWeeks.toLocaleString() }}
            </div>
          </div>
          <div rounded bg-gray-5 p-3 text-center dark:bg-gray-800>
            <div text-sm op-70>
              {{ t('tools.date-time-difference-calculator.summary.totalHours') }}
            </div>
            <div text-xl font-bold>
              {{ dateDiff.totalHours.toLocaleString() }}
            </div>
          </div>
          <div rounded bg-gray-5 p-3 text-center dark:bg-gray-800>
            <div text-sm op-70>
              {{ t('tools.date-time-difference-calculator.summary.totalMinutes') }}
            </div>
            <div text-xl font-bold>
              {{ dateDiff.totalMinutes.toLocaleString() }}
            </div>
          </div>
        </div>

        <div mt-2 text-center text-sm op-70>
          <div>{{ t('tools.date-time-difference-calculator.from') }}: {{ formattedNow }}</div>
          <div>{{ t('tools.date-time-difference-calculator.to') }}: {{ formattedTarget }}</div>
        </div>
      </div>
    </c-card>
  </div>
</template>
