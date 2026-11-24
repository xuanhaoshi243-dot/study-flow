<template>
  <h1>{{ detailedTitle }}</h1>
  <p>{{ detailedContent }}</p>
</template>

<script setup lang="ts">
  import { useRoute } from 'vue-router';
  import { ref, watch } from 'vue';
  import axios from 'axios';

  const route = useRoute()
  const detailedTitle = ref('')
  const detailedContent = ref('')

  // 处理竞态问题
  let latestReqId = 0


  watch(
    // 盯网址里的笔记编号
    () => route.params.id,
    // 编号变了干什么？（调用函数）
    (id, _oldId, onCleanUp) => {
      if (typeof id !== 'string') return

      const controller = new AbortController()

      // 接收一个以后再执行的函数，登记一个清理动作，下次回调执行前执行
      onCleanUp(() => controller.abort())

      // 清理动作执行的前提是这里把signal传到了对应的 axios 请求里
      return GetDetailedNote(id, controller.signal)
    },
    { immediate: true },
  )

  async function GetDetailedNote(id: string, signal: AbortSignal) {
    const reqId = ++latestReqId

    try {
      const res = await axios.get(`/api/notes/${id}`, {signal})
      
      if (reqId !== latestReqId) return

      detailedContent.value = res.data.note.content
      detailedTitle.value = res.data.note.title
    } catch(err) {
      // 若主动取消（controller.abort()）就不显示错误，直接返回
      if (axios.isCancel(err)) return
      if (reqId === latestReqId) console.error(err);
    }
  }
</script>

<style scoped>

</style>