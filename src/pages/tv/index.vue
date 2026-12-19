<script setup lang="ts">

import {onMounted, onUnmounted, ref} from "vue"
import {useBaseStore} from "@/stores/base.ts"
import {useRuntimeStore} from "@/stores/runtime.ts"
import {useSettingStore} from "@/stores/setting.ts"
import {emitter, EventKey} from "@/utils/eventBus.ts"
import BaseButton from "@/components/BaseButton.vue";

const store = useBaseStore()
const runtimeStore = useRuntimeStore()
const settingStore = useSettingStore()

// 电视遥控器 D-pad 焦点索引
const focusIndex = ref(0)

const menuItems = [
  {label: '继续背单词', action: () => routerGoPractice()},
  {label: '错词本', action: () => changeDict(store.wrong)},
  {label: '收藏', action: () => changeDict(store.collect)},
  {label: '简单词', action: () => changeDict(store.simple)},
  {label: '设置', action: () => openSetting()},
  {label: '切换桌面模式', action: () => window.location.hash = '#/practice'},
]

function changeDict(dict: any) {
  store.changeDict(dict)
  routerGoPractice()
}

function routerGoPractice() {
  // 跳转到练习页
  window.location.hash = '#/practice'
}

function openSetting() {
  runtimeStore.showSettingModal = true
}

function handleKey(e: KeyboardEvent) {
  const max = menuItems.length - 1
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault()
    focusIndex.value = Math.min(focusIndex.value + 1, max)
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault()
    focusIndex.value = Math.max(focusIndex.value - 1, 0)
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    menuItems[focusIndex.value].action()
  } else if (e.key === 'Backspace' || e.key === 'Escape') {
    // 返回键：退回到首页
    window.location.hash = '/'
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKey)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKey)
})

</script>

<template>
  <div class="tv-page">
    <div class="tv-header">
      <h1>Typing Word</h1>
      <div class="tv-subtitle">电视大屏模式 · 遥控器方向键导航 · 回车确认</div>
    </div>

    <div class="tv-menu">
      <div
        v-for="(item, i) in menuItems"
        :key="i"
        class="tv-menu-item"
        :class="{active: focusIndex === i}"
        tabindex="0"
        role="button"
        aria-label="菜单项"
      >
        <div class="tv-menu-label">{{ item.label }}</div>
      </div>
    </div>

    <div class="tv-footer">
      <div class="tv-hint">↑↓←→ 选择 · 回车 确认 · 返回 键退出</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@import "@/assets/css/variable";

.tv-page {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  background: var(--color-main-bg);
  color: var(--color-font-1);
  font-family: var(--font-family);
  overflow: hidden;
  padding: 0;
}

.tv-header {
  position: absolute;
  top: 6rem;
  left: 0;
  right: 0;
  text-align: center;
  z-index: 10;
  padding: 0 20rem;
  box-sizing: border-box;
}

.tv-header h1 {
  font-size: 72rem;
  margin: 0;
  color: var(--color-main-active);
  text-shadow: 0 2rem 4rem rgba(0,0,0,0.15);
}

.tv-subtitle {
  margin-top: 12rem;
  font-size: 24rem;
  color: var(--color-font-2);
  opacity: 0.85;
}

.tv-menu {
  position: absolute;
  top: 45%;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rem;
  padding: 0 40rem;
  box-sizing: border-box;
}

.tv-menu-item {
  width: 80rem;
  height: 56rem;
  background: var(--color-item-bg);
  border: 3rem solid var(--color-item-border);
  border-radius: 12rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rem;
  color: var(--color-font-1);
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;
  outline: none;

  &:hover,
  &:focus-visible,
  &.active {
    background: var(--color-item-active);
    border-color: var(--color-main-active);
    color: var(--color-main-active);
    transform: scale(1.05);
    box-shadow: 0 4rem 12rem rgba(0,0,0,0.2);
  }
}

.tv-footer {
  position: absolute;
  bottom: 8rem;
  left: 0;
  right: 0;
  text-align: center;
  z-index: 10;
  padding: 0 20rem;
  box-sizing: border-box;
}

.tv-hint {
  font-size: 22rem;
  color: var(--color-font-3);
  opacity: 0.7;
  letter-spacing: 2rem;
}
</style>
