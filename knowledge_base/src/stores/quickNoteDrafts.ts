import { ref } from "vue";
import { defineStore } from 'pinia'

export const useQuickNoteDraftsStore = defineStore('quickNoteDrafts', ()=>{
  // 一行行的 属性名: 值 属性名为用户id，值为笔记
  // Record是 TypeScript 内置的类型工具，用来规定对象中每个键值对的类型
  const drafts = ref<Record<number, string>>({})

  return {drafts}
})