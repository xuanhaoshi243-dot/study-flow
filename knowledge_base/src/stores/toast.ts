import { defineStore } from "pinia";
import { ref } from "vue";

export type ToastType = 'success' | 'error' | 'warning' | 'info'

interface ToastMessage {
  message: string
  type: ToastType
}

export const useToastStore = defineStore('toast', () => {
  const currentToast = ref<ToastMessage | null> (null)

  let timer: ReturnType<typeof setTimeout> | undefined

  function show(message: string, type: ToastType) {
    if (timer !== undefined) clearTimeout(timer)

    currentToast.value = {message, type}

    timer = setTimeout(() => {
      currentToast.value = null
      timer = undefined
    }, 3000)
  }

  return {currentToast, show}
})

