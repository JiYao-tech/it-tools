<script setup lang="ts">
import { useThemeVars } from 'naive-ui';
import { useRoute } from 'vue-router';
import { useStyleStore } from '@/stores/style.store';

const route = useRoute();
const { t } = useI18n();
const themeVars = useThemeVars();
const styleStore = useStyleStore();
const { isMenuCollapsed, isSmallScreen } = toRefs(styleStore);
const siderPosition = computed(() => (isSmallScreen.value ? 'absolute' : 'static'));

const isToolPage = computed(() => route.meta.isTool === true);

// 仅在工具详情页自动收起侧边栏，回到主页等其他页面时自动展开
watch(
  [() => route.path, isSmallScreen],
  () => {
    if (isSmallScreen.value) {
      return;
    }
    isMenuCollapsed.value = isToolPage.value;
  },
  { immediate: true },
);
</script>

<template>
  <n-layout has-sider>
    <n-layout-sider
      bordered
      collapse-mode="width"
      :collapsed-width="0"
      :width="240"
      :collapsed="isMenuCollapsed"
      :show-trigger="false"
      :native-scrollbar="false"
      :position="siderPosition"
    >
      <slot name="sider" />
    </n-layout-sider>
    <n-layout class="content">
      <slot name="content" />
      <div v-show="isSmallScreen && !isMenuCollapsed" class="overlay" @click="isMenuCollapsed = true" />
    </n-layout>

    <button
      v-if="isToolPage && isMenuCollapsed"
      type="button"
      class="edge-trigger"
      :aria-label="t('home.toggleMenu')"
      @click="isMenuCollapsed = false"
    >
      <span class="edge-handle">
        <icon-mdi-chevron-right />
      </span>
    </button>
  </n-layout>
</template>

<style lang="less" scoped>
.edge-trigger {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 24px;
  height: 100%;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;

  .edge-handle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 56px;
    border-radius: 0 8px 8px 0;
    background-color: v-bind('themeVars.cardColor');
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    color: v-bind('themeVars.textColor2');
    opacity: 0;
    transform: translateX(-100%);
    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  &:hover .edge-handle,
  &:focus-visible .edge-handle {
    opacity: 1;
    transform: translateX(0);
  }
}

.overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #00000080;
  cursor: pointer;
}

.content {
  // background-color: #f1f5f9;
  ::v-deep(.n-layout-scroll-container) {
    padding: 26px;
  }
}

.n-layout {
  height: 100vh;
}
</style>
