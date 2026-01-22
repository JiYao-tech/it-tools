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

const { t } = useI18n();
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
      message: 'Invalid base 64 string',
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
const { copy: copyFileBase64 } = useCopy({ source: fileBase64, text: 'Base64 string copied to the clipboard' });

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
  <c-card title="Base64 to file">
    <n-grid cols="3" x-gap="12">
      <n-gi span="2">
        <c-input-text
          v-model:value="fileName"
          label="File Name"
          placeholder="Download filename"
          mb-2
        />
      </n-gi>
      <n-gi>
        <c-input-text
          v-model:value="fileExtension"
          label="Extension"
          placeholder="Extension"
          mb-2
        />
      </n-gi>
    </n-grid>
    <c-input-text
      v-model:value="base64Input"
      multiline
      placeholder="Put your base64 file string here..."
      rows="5"
      :validation="base64InputValidation"
      mb-2
    />

    <div flex justify-center py-2>
      <div id="previewContainer" />
    </div>

    <div flex justify-center gap-3>
      <c-button :disabled="base64Input === '' || !base64InputValidation.isValid" @click="previewImage()">
        Preview image
      </c-button>
      <c-button :disabled="base64Input === '' || !base64InputValidation.isValid" @click="downloadFile()">
        Download file
      </c-button>
    </div>
  </c-card>

  <c-card title="File to base64">
    <c-file-upload title="Drag and drop a file here, or click to select a file" @file-upload="onUpload" />
    <c-input-text :value="fileBase64" multiline readonly placeholder="File in base64 will be here" rows="5" my-2 />

    <div flex justify-center>
      <c-button @click="copyFileBase64()">
        Copy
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
