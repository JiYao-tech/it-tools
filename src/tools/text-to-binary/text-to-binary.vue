<script setup lang="ts">
import { convertAsciiBinaryToText, convertTextToAsciiBinary } from './text-to-binary.models';
import { withDefaultOnError } from '@/utils/defaults';
import { useCopy } from '@/composable/copy';
import { isNotThrowing } from '@/utils/boolean';
import { translate as t } from '@/plugins/i18n.plugin';

const inputText = ref('');
const binaryFromText = computed(() => convertTextToAsciiBinary(inputText.value));
const { copy: copyBinary } = useCopy({ source: binaryFromText });

const inputBinary = ref('');
const textFromBinary = computed(() => withDefaultOnError(() => convertAsciiBinaryToText(inputBinary.value), ''));
const inputBinaryValidationRules = [
  {
    validator: (value: string) => isNotThrowing(() => convertAsciiBinaryToText(value)),
    message: t('tools.text-to-binary.invalidBinaryMessage'),
  },
];
const { copy: copyText } = useCopy({ source: textFromBinary });
</script>

<template>
  <c-card :title="t('tools.text-to-binary.textToBinaryCardTitle')">
    <c-input-text 
      v-model:value="inputText" 
      multiline 
      :placeholder="t('tools.text-to-binary.enterTextPlaceholder')" 
      :label="t('tools.text-to-binary.enterTextToConvertLabel')" 
      autosize 
      autofocus 
      raw-text 
      test-id="text-to-binary-input" 
    />
    <c-input-text 
      v-model:value="binaryFromText" 
      :label="t('tools.text-to-binary.binaryFromTextLabel')" 
      multiline 
      raw-text 
      readonly 
      mt-2 
      :placeholder="t('tools.text-to-binary.binaryPlaceholder')" 
      test-id="text-to-binary-output" 
    />
    <div mt-2 flex justify-center>
      <c-button :disabled="!binaryFromText" @click="copyBinary()">
        {{ t('tools.text-to-binary.copyBinaryButtonLabel') }}
      </c-button>
    </div>
  </c-card>

  <c-card :title="t('tools.text-to-binary.binaryToTextCardTitle')" mt-5>
    <c-input-text 
      v-model:value="inputBinary" 
      multiline 
      :placeholder="t('tools.text-to-binary.enterBinaryPlaceholder')" 
      :label="t('tools.text-to-binary.enterBinaryToConvertLabel')" 
      autosize 
      raw-text 
      :validation-rules="inputBinaryValidationRules" 
      test-id="binary-to-text-input" 
    />
    <c-input-text 
      v-model:value="textFromBinary" 
      :label="t('tools.text-to-binary.textFromBinaryLabel')" 
      multiline 
      raw-text 
      readonly 
      mt-2 
      :placeholder="t('tools.text-to-binary.textPlaceholder')" 
      test-id="binary-to-text-output" 
    />
    <div mt-2 flex justify-center>
      <c-button :disabled="!textFromBinary" @click="copyText()">
        {{ t('tools.text-to-binary.copyTextButtonLabel') }}
      </c-button>
    </div>
  </c-card>
</template>