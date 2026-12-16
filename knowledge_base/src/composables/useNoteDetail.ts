import { ref, watch } from 'vue'
import axios from 'axios'

export function useNoteDetail(getNoteId: () => unknown) {
  const content = ref<string | null>(null)
  const loading = ref(false)
  const error = ref('')
  const retryCount = ref(0)

  watch([getNoteId, retryCount], async ([noteId], _, onCleanup) => {
    content.value = null
    if (typeof noteId !== 'string') {
      error.value = '笔记编号无效'
      loading.value = false
      return
    }

    const controller = new AbortController()
    onCleanup(() => controller.abort())

    loading.value = true
    error.value = ''

    try {
      const { data } = await axios.get<{ note: { content: string } }>(
        `/api/notes/${noteId}`,
        { signal: controller.signal },
      )
      if (!controller.signal.aborted) content.value = data.note.content
    } catch {
      if (!controller.signal.aborted) error.value = '获取笔记详情失败，请稍后重试'
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, { immediate: true })

  function retry() {
    retryCount.value++
  }

  return { content, loading, error, retry }
}
