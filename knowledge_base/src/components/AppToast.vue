<template>
  <Transition name="toast">
    <p v-if="message" class="toast-message">
      <component
        v-if="type"
        :is="toastIcons[type]"
        class="toast-icon"
        :class="`toast-icon--${type}`"
        aria-hidden="true"
      />
      <span>{{ message }}</span>
    </p>
  </Transition>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  CircleCheckFilled,
  CircleCloseFilled,
  InfoFilled,
  WarnTriangleFilled,
} from '@element-plus/icons-vue'
import { useToastStore, type ToastType } from '../stores/toast'

const toastIcons: Record<ToastType, Component> = {
  success: CircleCheckFilled,
  error: CircleCloseFilled,
  warning: WarnTriangleFilled,
  info: InfoFilled,
}

const toastStore = useToastStore()

// 随 store 中的当前消息更新文案与图标类型。
const message = computed(() => toastStore.currentToast?.message)
const type = computed(() => toastStore.currentToast?.type)
</script>

<style scoped>
.toast-message {
  position: fixed;
  z-index: 20;
  inset: 16px 16px auto;
  inline-size: max-content;
  max-inline-size: min(480px, calc(100% - 32px));
  min-block-size: 48px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 auto;
  padding: 10px 16px;
  border: 1px solid #dde1e7;
  border-radius: 12px;
  background: #fff;
  color: #242830;
  box-shadow: 0 3px 12px rgb(36 40 48 / 8%);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

@media (prefers-reduced-motion: no-preference) {
  .toast-leave-active {
    transition: opacity 220ms ease-in-out, transform 220ms ease-in-out;
  }

  .toast-leave-to {
    opacity: 0;
    transform: translateY(-6px);
  }
}

.toast-icon {
  flex-shrink: 0;
  inline-size: 18px;
  block-size: 18px;
}

.toast-icon--success {
  color: #557662;
}

.toast-icon--error {
  color: #986363;
}

.toast-icon--warning {
  color: #8b734e;
}

.toast-icon--info {
  color: #607597;
}
</style>
