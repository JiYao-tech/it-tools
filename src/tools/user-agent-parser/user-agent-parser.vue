<script setup lang="ts">
import { UAParser } from 'ua-parser-js';
import { Adjustments, Browser, Cpu, Devices, Engine } from '@vicons/tabler';
import UserAgentResultCards from './user-agent-result-cards.vue';
import type { UserAgentResultSection } from './user-agent-parser.types';
import { withDefaultOnError } from '@/utils/defaults';
import { translate as t } from '@/plugins/i18n.plugin';

const ua = ref(navigator.userAgent as string);

// If not input in the ua field is present return an empty object of type UAParser.IResult because otherwise
// UAParser returns the values for the current Browser. This is confusing because results are shown for an empty
// UA field value.
function getUserAgentInfo(userAgent: string) {
  return userAgent.trim().length > 0
    ? UAParser(userAgent.trim())
    : ({ ua: '', browser: {}, cpu: {}, device: {}, engine: {}, os: {} } as UAParser.IResult);
}
const userAgentInfo = computed(() => withDefaultOnError(() => getUserAgentInfo(ua.value), undefined));

const sections: UserAgentResultSection[] = [
  {
    heading: t('tools.user-agent-parser.browserHeading'),
    icon: Browser,
    content: [
      {
        label: t('tools.user-agent-parser.browserNameLabel'),
        getValue: block => block?.browser.name,
        undefinedFallback: t('tools.user-agent-parser.browserNameUndefined'),
      },
      {
        label: t('tools.user-agent-parser.browserVersionLabel'),
        getValue: block => block?.browser.version,
        undefinedFallback: t('tools.user-agent-parser.browserVersionUndefined'),
      },
    ],
  },
  {
    heading: t('tools.user-agent-parser.engineHeading'),
    icon: Engine,
    content: [
      {
        label: t('tools.user-agent-parser.engineNameLabel'),
        getValue: block => block?.engine.name,
        undefinedFallback: t('tools.user-agent-parser.engineNameUndefined'),
      },
      {
        label: t('tools.user-agent-parser.engineVersionLabel'),
        getValue: block => block?.engine.version,
        undefinedFallback: t('tools.user-agent-parser.engineVersionUndefined'),
      },
    ],
  },
  {
    heading: t('tools.user-agent-parser.osHeading'),
    icon: Adjustments,
    content: [
      {
        label: t('tools.user-agent-parser.osNameLabel'),
        getValue: block => block?.os.name,
        undefinedFallback: t('tools.user-agent-parser.osNameUndefined'),
      },
      {
        label: t('tools.user-agent-parser.osVersionLabel'),
        getValue: block => block?.os.version,
        undefinedFallback: t('tools.user-agent-parser.osVersionUndefined'),
      },
    ],
  },
  {
    heading: t('tools.user-agent-parser.deviceHeading'),
    icon: Devices,
    content: [
      {
        label: t('tools.user-agent-parser.deviceModelLabel'),
        getValue: block => block?.device.model,
        undefinedFallback: t('tools.user-agent-parser.deviceModelUndefined'),
      },
      {
        label: t('tools.user-agent-parser.deviceTypeLabel'),
        getValue: block => block?.device.type,
        undefinedFallback: t('tools.user-agent-parser.deviceTypeUndefined'),
      },
      {
        label: t('tools.user-agent-parser.deviceVendorLabel'),
        getValue: block => block?.device.vendor,
        undefinedFallback: t('tools.user-agent-parser.deviceVendorUndefined'),
      },
    ],
  },
  {
    heading: t('tools.user-agent-parser.cpuHeading'),
    icon: Cpu,
    content: [
      {
        label: t('tools.user-agent-parser.cpuArchitectureLabel'),
        getValue: block => block?.cpu.architecture,
        undefinedFallback: t('tools.user-agent-parser.cpuArchitectureUndefined'),
      },
    ],
  },
];
</script>

<template>
  <div>
    <c-input-text
      v-model:value="ua"
      :label="t('tools.user-agent-parser.inputLabel')"
      multiline
      :placeholder="t('tools.user-agent-parser.inputPlaceholder')"
      clearable
      raw-text
      rows="2"
      autosize
      monospace
      mb-3
    />

    <UserAgentResultCards :user-agent-info="userAgentInfo" :sections="sections" />
  </div>
</template>
