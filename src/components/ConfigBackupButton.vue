<script setup lang="ts">
import { IconFileDownload, IconFileUpload, IconSettings, IconX } from '@tabler/icons-vue';
import { useThemeVars } from 'naive-ui';
import {
  applyConfigBackup,
  buildConfigBackup,
  downloadConfigBackup,
  parseConfigBackup,
} from '@/modules/config-backup/config-backup.service';
import type { ConfigBackup } from '@/modules/config-backup/config-backup.service';

const { t, availableLocales } = useI18n();
const message = useMessage();
const themeVars = useThemeVars();

// vue-i18n 的 useI18n() 在这里返回的是普通数组，不是 ref
const localeList = computed<readonly string[]>(() => (Array.isArray(availableLocales) ? availableLocales as string[] : []));

const isOpen = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const currentBackup = ref<ConfigBackup | null>(null);
const importedBackup = ref<ConfigBackup | null>(null);
const importedFileName = ref('');
const importError = ref('');

const currentFavoriteCount = computed(() => currentBackup.value?.favorites.length ?? 0);
const importedFavoriteCount = computed(() => importedBackup.value?.favorites.length ?? 0);

function themeLabel(colorScheme?: string) {
  if (colorScheme === 'dark') {
    return t('configBackup.themeDark');
  }

  if (colorScheme === 'light') {
    return t('configBackup.themeLight');
  }

  return t('configBackup.themeAuto');
}

function resetImport() {
  importedBackup.value = null;
  importedFileName.value = '';
  importError.value = '';

  if (fileInput.value) {
    fileInput.value.value = '';
  }
}

function openModal() {
  resetImport();
  currentBackup.value = buildConfigBackup();
  isOpen.value = true;
}

onKeyStroke('Escape', () => {
  if (isOpen.value) {
    isOpen.value = false;
  }
});

function exportConfig() {
  const filename = downloadConfigBackup(buildConfigBackup());
  message.success(t('configBackup.exported', { filename }));
}

function pickFile() {
  resetImport();
  fileInput.value?.click();
}

async function onFileSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];

  if (!file) {
    return;
  }

  resetImport();
  importedFileName.value = file.name;

  let content: string;

  try {
    content = await file.text();
  }
  catch {
    importError.value = t('configBackup.errors.read-failed');
    return;
  }

  const result = parseConfigBackup(content, { availableLocales: localeList.value });

  if (!result.success) {
    importError.value = t(`configBackup.errors.${result.errorCode}`);
    return;
  }

  importedBackup.value = result.backup;
}

function confirmImport() {
  if (!importedBackup.value) {
    return;
  }

  const applied = applyConfigBackup(importedBackup.value, { availableLocales: localeList.value });

  if (!applied) {
    importError.value = t('configBackup.errors.write-failed');
    return;
  }

  window.location.reload();
}
</script>

<template>
  <c-tooltip :tooltip="t('configBackup.button')" position="bottom">
    <c-button circle variant="text" :aria-label="t('configBackup.button')" @click="openModal">
      <n-icon size="25" :component="IconSettings" />
    </c-button>
  </c-tooltip>

  <c-modal v-model:open="isOpen">
    <div class="config-backup">
      <div class="header">
        <div class="title">
          {{ t('configBackup.title') }}
        </div>

        <c-button circle variant="text" :aria-label="t('configBackup.close')" @click="isOpen = false">
          <n-icon size="20" :component="IconX" />
        </c-button>
      </div>

      <div class="subtitle">
        {{ t('configBackup.subtitle') }}
      </div>

      <c-alert type="warning" class="mt-16px">
        {{ t('configBackup.hint') }}
      </c-alert>

      <div class="section">
        <div class="section-title">
          {{ t('configBackup.current') }}
        </div>

        <div class="summary">
          <span>{{ t('configBackup.favoritesCount', { count: currentFavoriteCount }) }}</span>
          <span>{{ t('configBackup.locale') }}: {{ currentBackup?.settings.locale ?? '-' }}</span>
          <span>{{ t('configBackup.theme') }}: {{ themeLabel(currentBackup?.settings.colorScheme) }}</span>
          <span>{{ t('configBackup.menuCollapsed') }}: {{ currentBackup?.settings.isMenuCollapsed ? t('configBackup.yes') : t('configBackup.no') }}</span>
        </div>
      </div>

      <div class="actions">
        <c-button type="primary" @click="exportConfig">
          <n-icon :component="IconFileDownload" mr-6px />
          {{ t('configBackup.export') }}
        </c-button>

        <c-button @click="pickFile">
          <n-icon :component="IconFileUpload" mr-6px />
          {{ t('configBackup.import') }}
        </c-button>

        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="onFileSelected"
        >
      </div>

      <c-alert v-if="importError" type="error" class="mt-16px">
        {{ importError }}
      </c-alert>

      <div v-else-if="importedBackup" class="preview">
        <div class="preview-header">
          <span class="preview-file">{{ importedFileName }}</span>
          <span class="preview-tag">{{ t('configBackup.importPreview') }}</span>
        </div>

        <div class="summary">
          <span>{{ t('configBackup.favoritesCount', { count: importedFavoriteCount }) }}</span>
          <span v-if="importedBackup.settings.locale">{{ t('configBackup.locale') }}: {{ importedBackup.settings.locale }}</span>
          <span v-if="importedBackup.settings.colorScheme">{{ t('configBackup.theme') }}: {{ themeLabel(importedBackup.settings.colorScheme) }}</span>
          <span v-if="importedBackup.settings.isMenuCollapsed !== undefined">{{ t('configBackup.menuCollapsed') }}: {{ importedBackup.settings.isMenuCollapsed ? t('configBackup.yes') : t('configBackup.no') }}</span>
          <span v-if="importedBackup.settings.collapsedCategories">{{ t('configBackup.collapsedCategories') }}: {{ Object.keys(importedBackup.settings.collapsedCategories).length }}</span>
        </div>

        <c-alert type="warning" class="mt-12px">
          {{ t('configBackup.replaceWarning') }}
        </c-alert>

        <div class="preview-actions">
          <c-button @click="resetImport">
            {{ t('configBackup.cancel') }}
          </c-button>

          <c-button type="warning" @click="confirmImport">
            {{ t('configBackup.confirmImport') }}
          </c-button>
        </div>
      </div>
    </div>
  </c-modal>
</template>

<style lang="less" scoped>
.config-backup {
  font-size: 13px;
  line-height: 1.6;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title {
  font-size: 16px;
  font-weight: 500;
}

.subtitle {
  color: v-bind('themeVars.textColor3');
  font-size: 12px;
  margin-top: 2px;
}

.section {
  margin-top: 16px;
}

.section-title {
  color: v-bind('themeVars.textColor3');
  font-size: 12px;
  margin-bottom: 4px;
}

.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 16px;
}

.actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.preview {
  margin-top: 16px;
  border: 1px solid v-bind('themeVars.dividerColor');
  border-radius: 8px;
  padding: 12px;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.preview-file {
  font-family: monospace;
  word-break: break-all;
}

.preview-tag {
  flex-shrink: 0;
  font-size: 12px;
  color: v-bind('themeVars.textColor3');
}

.preview-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
