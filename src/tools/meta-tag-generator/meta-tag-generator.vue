<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { generateMeta } from '@it-tools/oggen';
import _ from 'lodash';
import { image, ogSchemas, twitter, website } from './og-schemas';
import type { OGSchemaType, OGSchemaTypeElementSelect } from './OGSchemaType.type';
import TextareaCopyable from '@/components/TextareaCopyable.vue';

const { t } = useI18n();

// Since type guards do not work in template

// Apply internationalization to schema objects
function applyI18n(obj: any): any {
  if (typeof obj === 'string' && obj.startsWith('tools.og-meta-generator.')) {
    return t(obj);
  }
  if (Array.isArray(obj)) {
    return obj.map(item => applyI18n(item));
  }
  if (typeof obj === 'object' && obj !== null) {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = applyI18n(value);
    }
    return result;
  }
  // Handle function types by converting to string
  if (typeof obj === 'function') {
    return obj();
  }
  return obj;
}

// Helper function to ensure name is a string for the key
function getStringKey(obj: any): string {
  if (typeof obj.name === 'string') {
    return obj.name;
  }
  else if (typeof obj.name === 'function') {
    return obj.name();
  }
  return String(obj.name || 'unknown');
}

const metadata = ref<{ type: string; [k: string]: any }>({
  'type': 'website',
  'twitter:card': 'summary_large_image',
});

watch(
  () => ref(metadata.value.type),
  (_ignored, prevSection) => {
    const section = ogSchemas[prevSection.value];

    if (!section) {
      return;
    }

    section.elements.forEach(({ key }) => {
      metadata.value[key] = '';
    });
  },
);

const sections = computed(() => {
  const secs: OGSchemaType[] = [website, image, twitter].map(schema => applyI18n(schema));
  const additionalSchema = ogSchemas[metadata.value.type];

  if (additionalSchema) {
    secs.push(applyI18n(additionalSchema));
  }

  return secs;
});

const metaTags = computed(() => {
  const twitterMeta = _.chain(metadata.value)
    .pickBy((_value, k) => k.startsWith('twitter:'))
    .mapKeys((_value, k) => k.replace(/^twitter:/, ''))
    .value();

  const otherMeta = _.pickBy(metadata.value, (_value, k) => !k.startsWith('twitter:'));

  return generateMeta({ ...otherMeta, twitter: twitterMeta }, { generateTwitterCompatibleMeta: true });
});
</script>

<template>
  <div>
    <div v-for="section of sections" :key="getStringKey(section)" style="margin-bottom: 15px">
      <div mb-5px>
        {{ section.name }}
      </div>

      <n-input-group v-for="{ key, type, label, placeholder, ...element } of section.elements" :key="key">
        <n-input-group-label style="flex: 0 0 110px">
          {{ label }}
        </n-input-group-label>

        <c-input-text v-if="type === 'input'" v-model:value="metadata[key]" :placeholder="placeholder" clearable />
        <n-dynamic-input
          v-else-if="type === 'input-multiple'"
          v-model:value="metadata[key]"
          :min="1"
          :placeholder="placeholder"
          :default-value="['']"
          :show-sort-button="true"
        />

        <c-select
          v-else-if="type === 'select'"
          v-model:value="metadata[key]"
          w-full
          :placeholder="placeholder"
          :options="(element as OGSchemaTypeElementSelect).options"
        />
      </n-input-group>
    </div>
  </div>
  <div>
    <n-form-item :label="t('tools.og-meta-generator.yourMetaTagsLabel')">
      <TextareaCopyable :value="metaTags" language="html" />
    </n-form-item>
  </div>
</template>

<style lang="less" scoped>
.n-input-group {
  margin-bottom: 5px;
}

::v-deep(.n-form-item-blank) {
  min-height: 0 !important;
}
::v-deep(.n-dynamic-input-item) {
  margin-bottom: 5px;
}
</style>
