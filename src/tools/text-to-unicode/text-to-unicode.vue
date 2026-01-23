<script setup lang="ts">
import { convertTextToUnicode, convertUnicodeToText } from './text-to-unicode.service';
import { useCopy } from '@/composable/copy';
import { translate as t } from '@/plugins/i18n.plugin';

const inputText = ref('');
const unicodeFromText = computed(() => inputText.value.trim() === '' ? '' : convertTextToUnicode(inputText.value));
const { copy: copyUnicode } = useCopy({ source: unicodeFromText });

const inputUnicode = ref('');
const textFromUnicode = computed(() => inputUnicode.value.trim() === '' ? '' : convertUnicodeToText(inputUnicode.value));
const { copy: copyText } = useCopy({ source: textFromUnicode });
</script>

<template>
  <c-card :title="t('tools.text-to-unicode.textToUnicodeCardTitle')">
    <c-input-text 
      v-model:value="inputText" 
      multiline 
      :placeholder="t('tools.text-to-unicode.enterTextPlaceholder')" 
      :label="t('tools.text-to-unicode.enterTextToConvertLabel')" 
      autosize 
      autofocus 
      raw-text 
      test-id="text-to-unicode-input" 
    />
    <c-input-text 
      v-model:value="unicodeFromText" 
      :label="t('tools.text-to-unicode.unicodeFromTextLabel')" 
      multiline 
      raw-text 
      readonly 
      mt-2 
      :placeholder="t('tools.text-to-unicode.unicodePlaceholder')" 
      test-id="text-to-unicode-output" 
    />
    <div mt-2 flex justify-center>
      <c-button :disabled="!unicodeFromText" @click="copyUnicode()">
        {{ t('tools.text-to-unicode.copyUnicodeButtonLabel') }}
      </c-button>
    </div>
  </c-card>

  <c-card :title="t('tools.text-to-unicode.unicodeToTextCardTitle')" mt-5>
    <c-input-text 
      v-model:value="inputUnicode" 
      multiline 
      :placeholder="t('tools.text-to-unicode.enterUnicodePlaceholder')" 
      :label="t('tools.text-to-unicode.enterUnicodeToConvertLabel')" 
      autosize 
      raw-text 
      test-id="unicode-to-text-input" 
    />
    <c-input-text 
      v-model:value="textFromUnicode" 
      :label="t('tools.text-to-unicode.textFromUnicodeLabel')" 
      multiline 
      raw-text 
      readonly 
      mt-2 
      :placeholder="t('tools.text-to-unicode.textPlaceholder')" 
      test-id="unicode-to-text-output" 
    />
    <div mt-2 flex justify-center>
      <c-button :disabled="!textFromUnicode" @click="copyText()">
        {{ t('tools.text-to-unicode.copyTextButtonLabel') }}
      </c-button>
    </div>
  </c-card>
</template>