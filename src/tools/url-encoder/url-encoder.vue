<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import { translate as t } from '@/plugins/i18n.plugin';

const encodeInput = ref('Hello world');
const encodeOutput = computed(() => withDefaultOnError(() => encodeURIComponent(encodeInput.value), ''));

const encodedValidation = useValidation({
  source: encodeInput,
  rules: [
    {
      validator: value => isNotThrowing(() => encodeURIComponent(value)),
      message: t('tools.url-encoder.parseErrorMessage'),
    },
  ],
});

const { copy: copyEncoded } = useCopy({ source: encodeOutput, text: t('tools.url-encoder.copyEncodeNotification') });

const decodeInput = ref('Hello%20world');
const decodeOutput = computed(() => withDefaultOnError(() => decodeURIComponent(decodeInput.value), ''));

const decodeValidation = useValidation({
  source: decodeInput,
  rules: [
    {
      validator: value => isNotThrowing(() => decodeURIComponent(value)),
      message: t('tools.url-encoder.parseErrorMessage'),
    },
  ],
});

const { copy: copyDecoded } = useCopy({ source: decodeOutput, text: t('tools.url-encoder.copyDecodeNotification') });
</script>

<template>
  <c-card :title="t('tools.url-encoder.encodeCardTitle')">
    <c-input-text
      v-model:value="encodeInput"
      :label="t('tools.url-encoder.yourStringLabel')"
      :validation="encodedValidation"
      multiline
      autosize
      :placeholder="t('tools.url-encoder.stringToEncodePlaceholder')"
      rows="2"
      mb-3
    />

    <c-input-text
      :label="t('tools.url-encoder.yourEncodedStringLabel')"
      :value="encodeOutput"
      multiline
      autosize
      readonly
      :placeholder="t('tools.url-encoder.encodedStringPlaceholder')"
      rows="2"
      mb-3
    />

    <div flex justify-center>
      <c-button @click="copyEncoded()">
        {{ t('tools.url-encoder.copyButton') }}
      </c-button>
    </div>
  </c-card>
  <c-card :title="t('tools.url-encoder.decodeCardTitle')">
    <c-input-text
      v-model:value="decodeInput"
      :label="t('tools.url-encoder.yourEncodedStringLabel')"
      :validation="decodeValidation"
      multiline
      autosize
      :placeholder="t('tools.url-encoder.stringToDecodePlaceholder')"
      rows="2"
      mb-3
    />

    <c-input-text
      :label="t('tools.url-encoder.yourDecodedStringLabel')"
      :value="decodeOutput"
      multiline
      autosize
      readonly
      :placeholder="t('tools.url-encoder.decodedStringPlaceholder')"
      rows="2"
      mb-3
    />

    <div flex justify-center>
      <c-button @click="copyDecoded()">
        {{ t('tools.url-encoder.copyButton') }}
      </c-button>
    </div>
  </c-card>
</template>
