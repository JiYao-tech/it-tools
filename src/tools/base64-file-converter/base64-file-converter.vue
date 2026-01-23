<script setup lang="ts">
import { useBase64 } from '@vueuse/core';
import type { Ref } from 'vue';
import { nextTick, ref, watch } from 'vue';
import { useCopy } from '@/composable/copy';
import { getExtensionFromMimeType, getMimeTypeFromBase64, previewImageFromBase64, useDownloadFileFromBase64Refs } from '@/composable/downloadBase64';
import { useValidation } from '@/composable/validation';
import { isValidBase64 } from '@/utils/base64';
import { useI18n } from 'vue-i18n';
import { useMessage } from 'naive-ui';
import { translate as t } from '@/plugins/i18n.plugin';

const { t: vueT } = useI18n();
const message = useMessage();

const fileName = ref('file');
const fileExtension = ref('');
const base64Input = ref('');
const { download } = useDownloadFileFromBase64Refs(
  {
    source: base64Input,
    filename: fileName,
    extension: fileExtension,
  });
const base64InputValidation = useValidation({
  source: base64Input,
  rules: [
    {
      message: t('tools.base64-file-converter.invalidBase64Message'),
      validator: value => isValidBase64(value.trim()),
    },
  ],
});

watch(
  base64Input,
  (newValue, _) => {
    const { mimeType } = getMimeTypeFromBase64({ base64String: newValue });
    if (mimeType) {
      fileExtension.value = getExtensionFromMimeType(mimeType) || fileExtension.value;
    }
  },
);

function previewImage() {
  if (!base64InputValidation.isValid) {
    return;
  }
  try {
    const image = previewImageFromBase64(base64Input.value);
    image.style.maxWidth = '100%';
    image.style.maxHeight = '400px';
    const previewContainer = document.getElementById('previewContainer');
    if (previewContainer) {
      previewContainer.innerHTML = '';
      previewContainer.appendChild(image);
    }
  }
  catch (_) {
    //
  }
}

function downloadFile() {
  if (!base64InputValidation.isValid) {
    return;
  }

  try {
    download();
  }
  catch (_) {
    //
  }
}

const fileInput = ref() as Ref<File>;
const { base64: fileBase64 } = useBase64(fileInput);
const { copy: copyFileBase64 } = useCopy({ source: fileBase64, text: t('tools.base64-file-converter.fileBase64Placeholder') });

async function onUpload(file: File) {
  if (file) {
    fileInput.value = file;
  }
}

// Image URL to Base64 functionality
const imageUrl = ref('');
const base64Result = ref('');
const showPreviewModal = ref(false);

async function copyWithI18n() {
  if (base64Result.value) {
    try {
      await navigator.clipboard.writeText(base64Result.value);
      message.success(t('tools.image-url-to-base64.copied'));
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  }
}

async function convertImageUrlToBase64(imageUrl: string): Promise<string> {
  try {
    // 获取基础API URL，优先使用环境变量或配置，否则使用相对路径
    const baseUrl = window.location.origin;
    const apiUrl = `${baseUrl}/device-api/api/utility/image-to-base64`;
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      body: new URLSearchParams({ imageUrl }).toString(),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.text();
    return result;
  } catch (error: any) {
    console.error('Error calling image-to-base64 API:', error);
    throw new Error(`Failed to convert image URL to base64: ${error.message || error}`);
  }
}

async function convertImage() {
  if (!imageUrl.value) {
    return;
  }

  try {
    const result = await convertImageUrlToBase64(imageUrl.value);
    base64Result.value = result;
    
    // 自动复制到剪贴板
    await nextTick();
    copyWithI18n();
  } catch (error) {
    console.error('Full error details:', error);
    console.error('Error converting image URL to base64:', error);
    message.error(t('tools.image-url-to-base64.error', { error: (error as Error).message }));
  }
}

function copyBase64() {
  if (base64Result.value) {
    copyWithI18n();
  }
}

function previewImageFromUrl() {
  if (base64Result.value) {
    showPreviewModal.value = true;
  }
}
</script>

<template>
  <!-- Image URL to Base64 Card -->
  <c-card class="image-url-to-base64" mb-5>
    <c-input-text
      v-model:value="imageUrl"
      :label="$t('tools.image-url-to-base64.label')"
      :placeholder="$t('tools.image-url-to-base64.placeholder')"
      label-position="left"
      label-width="120px"
      mb-5
    />

    <div flex justify-center gap-3 mb-5>
      <c-button @click="convertImage">
        {{ $t('tools.image-url-to-base64.convert') }}
      </c-button>
      <c-button :disabled="!base64Result" @click="copyBase64">
        {{ $t('tools.image-url-to-base64.copy') }}
      </c-button>
      <c-button :disabled="!base64Result" @click="previewImageFromUrl">
        {{ $t('tools.image-url-to-base64.preview') }}
      </c-button>
    </div>

    <c-input-text
      v-if="base64Result"
      :value="base64Result"
      :label="$t('tools.image-url-to-base64.resultLabel')"
      multiline
      readonly
      rows="5"
      mb-5
    />

    <c-modal v-model:open="showPreviewModal" :title="$t('tools.image-url-to-base64.previewTitle')" :closable="true">
      <img :src="base64Result" :alt="$t('tools.image-url-to-base64.previewAlt')" class="preview-image" />
    </c-modal>
  </c-card>

  <!-- Original Base64 to file Card -->
  <c-card :title="t('tools.base64-file-converter.base64ToFileCardTitle')">
    <n-grid cols="3" x-gap="12">
      <n-gi span="2">
        <c-input-text
          v-model:value="fileName"
          :label="t('tools.base64-file-converter.fileNameLabel')"
          :placeholder="t('tools.base64-file-converter.fileNamePlaceholder')"
          mb-2
        />
      </n-gi>
      <n-gi>
        <c-input-text
          v-model:value="fileExtension"
          :label="t('tools.base64-file-converter.extensionLabel')"
          :placeholder="t('tools.base64-file-converter.extensionPlaceholder')"
          mb-2
        />
      </n-gi>
    </n-grid>
    <c-input-text
      v-model:value="base64Input"
      multiline
      :placeholder="t('tools.base64-file-converter.base64StringPlaceholder')"
      rows="5"
      :validation="base64InputValidation"
      mb-2
    />

    <div flex justify-center py-2>
      <div id="previewContainer" />
    </div>

    <div flex justify-center gap-3>
      <c-button :disabled="base64Input === '' || !base64InputValidation.isValid" @click="previewImage()">
        {{ t('tools.base64-file-converter.previewImageButton') }}
      </c-button>
      <c-button :disabled="base64Input === '' || !base64InputValidation.isValid" @click="downloadFile()">
        {{ t('tools.base64-file-converter.downloadFileButton') }}
      </c-button>
    </div>
  </c-card>

  <c-card :title="t('tools.base64-file-converter.fileToBase64CardTitle')">
    <c-file-upload :title="t('tools.base64-file-converter.dragAndDropLabel')" @file-upload="onUpload" />
    <c-input-text :value="fileBase64" multiline readonly :placeholder="t('tools.base64-file-converter.fileBase64Placeholder')" rows="5" my-2 />

    <div flex justify-center>
      <c-button @click="copyFileBase64()">
        {{ t('tools.base64-file-converter.copyButtonLabel') }}
      </c-button>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
.image-url-to-base64 {
  max-width: 800px;
  margin: 0 auto;
}

.preview-image {
  max-width: 100%;
  max-height: 80vh;
  width: auto;
  height: auto;
  display: block;
  margin: 0 auto;
}

::v-deep(.n-upload-trigger) {
  width: 100%;
}
</style>