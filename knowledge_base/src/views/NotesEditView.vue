<template>
  <section class="note-document" aria-label="编辑笔记">
    <header class="note-document-toolbar note-document-toolbar-sticky">
      <div class="note-document-heading">
        <RouterLink
          class="note-document-button"
          :to="{ name: 'notes/:id', params: { id: route.params.id } }"
        >
          <ArrowLeft class="note-document-icon" aria-hidden="true" />
          返回
        </RouterLink>
        <h1 class="note-document-title">编辑笔记</h1>
      </div>

      <div class="note-document-actions">
        <span v-if="hasChanges && !saveLoading" class="note-document-status">有未保存修改</span>
        <button
          class="note-document-button note-document-button-primary"
          type="button"
          :disabled="loading || saveLoading || !hasChanges"
          @click="saveNote"
        >
          {{ saveLoading ? '保存中…' : '保存' }}
        </button>
      </div>
    </header>

    <p v-if="loading" class="note-document-state" role="status">正在加载笔记…</p>
    <div v-else-if="error" class="note-document-state">
      <p role="alert">{{ error }}</p>
      <button class="note-document-button" type="button" @click="retry">重试</button>
    </div>
    <div v-else-if="savedContent !== null" class="note-document-paper">
      <NoteMarkdownEditor :key="String(route.params.id)" v-model="detailedContent" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import NoteMarkdownEditor from '../components/NoteMarkdownEditor.vue'
import { useNoteDetail } from '../composables/useNoteDetail'
import { useToastStore } from '../stores/toast'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { content, loading, error, retry } = useNoteDetail(() => route.params.id)

const detailedContent = ref('')
const savedContent = ref<string | null>(null)
const saveLoading = ref(false)

watch(content, (loadedContent) => {
  detailedContent.value = loadedContent ?? ''
  savedContent.value = loadedContent
})

const hasChanges = computed(() =>
  savedContent.value !== null && detailedContent.value !== savedContent.value,
)

function allowLeaving() {
  if (!hasChanges.value) return true
  if (saveLoading.value) return false
  return window.confirm('离开会放弃未保存的修改。确定离开吗？')
}

onBeforeRouteLeave(allowLeaving)
onBeforeRouteUpdate((to, from) => to.params.id === from.params.id || allowLeaving())

async function saveNote() {
  const noteId = route.params.id
  if (typeof noteId !== 'string' || saveLoading.value || !hasChanges.value) return

  const submittedContent = detailedContent.value
  saveLoading.value = true
  try {
    const { data } = await axios.patch<{ message: string }>(`/api/notes/${noteId}`, {
      content: submittedContent,
    })
    if (route.params.id !== noteId || route.name !== 'note-edit') return

    savedContent.value = submittedContent
    if (!hasChanges.value) {
      await router.replace({ name: 'notes/:id', params: { id: noteId } })
    }

    if (hasChanges.value) {
      toast.show('已保存提交的内容，仍有新修改', 'info')
    } else {
      toast.show(data.message, 'success')
    }
  } catch (err) {
    const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined
    toast.show(typeof message === 'string' ? message : '保存失败', 'error')
  } finally {
    saveLoading.value = false
  }
}
</script>

<style scoped src="../assets/note-document.css"></style>
