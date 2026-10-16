<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import * as monaco from 'monaco-editor';
import { useStyleStore } from '@/stores/style.store';

const props = withDefaults(defineProps<{ options?: monaco.editor.IDiffEditorOptions }>(), { options: () => ({}) });

const { t } = useI18n();

const { options } = toRefs(props);

const editorContainer = ref<HTMLElement | null>(null);
let editor: monaco.editor.IStandaloneDiffEditor | null = null;
let resizeObserver: ResizeObserver | null = null;

monaco.editor.defineTheme('it-tools-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#00000000',
  },
});

monaco.editor.defineTheme('it-tools-light', {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#00000000',
  },
});

const styleStore = useStyleStore();

watch(
  () => styleStore.isDarkTheme,
  isDarkTheme => monaco.editor.setTheme(isDarkTheme ? 'it-tools-dark' : 'it-tools-light'),
  { immediate: true },
);

watch(
  () => options.value,
  options => editor?.updateOptions(options),
  { immediate: true, deep: true },
);

onMounted(() => {
  // vue-tsc 1.8 对模板 ref 的类型推断与 lib.dom 类型存在结构性冲突，此处显式收窄
  const container = editorContainer.value as unknown as HTMLElement | null;
  if (!container) {
    return;
  }

  editor = monaco.editor.createDiffEditor(container, {
    originalEditable: true,
    minimap: {
      enabled: false,
    },
  });

  editor.setModel({
    original: monaco.editor.createModel(t('ui.cDiffEditor.originalText'), 'txt'),
    modified: monaco.editor.createModel(t('ui.cDiffEditor.modifiedText'), 'txt'),
  });

  // 监听容器尺寸变化，重新布局编辑器
  resizeObserver = new ResizeObserver(() => {
    editor?.layout();
  });
  resizeObserver.observe(container);
});

onUnmounted(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  editor?.dispose();
  editor = null;
});
</script>

<template>
  <div ref="editorContainer" h-600px />
</template>
