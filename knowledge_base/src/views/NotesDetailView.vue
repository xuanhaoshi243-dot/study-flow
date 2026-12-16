<template>
  <section class="note-document" aria-label="笔记详情">
    <header class="note-document-toolbar">
      <div class="note-document-heading">
        <RouterLink class="note-document-button" :to="{ name: 'notes' }">
          <ArrowLeft class="note-document-icon" aria-hidden="true" />
          返回
        </RouterLink>
        <h1 class="note-document-title">查看笔记</h1>
      </div>
      <RouterLink
        v-if="detailedContent !== null"
        class="note-document-button note-document-button-primary"
        :to="{ name: 'note-edit', params: { id: route.params.id } }"
      >
        <Edit class="note-document-icon" aria-hidden="true" />
        编辑
      </RouterLink>
    </header>

    <p v-if="loading" class="note-document-state" role="status">正在加载笔记…</p>
    <div v-else-if="error" class="note-document-state">
      <p role="alert">{{ error }}</p>
      <button class="note-document-button" type="button" @click="retry">重试</button>
    </div>
    <article v-else-if="detailedContent !== null" class="note-document-paper">
      <NoteMarkdownEditor
        v-if="detailedContent.trim()"
        :model-value="detailedContent"
        :read-only="true"
      />
      <p v-else class="note-detail-empty">空白笔记</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, Edit } from '@element-plus/icons-vue'
import { useRoute } from 'vue-router'
import { useNoteDetail } from '../composables/useNoteDetail'
import NoteMarkdownEditor from '@/components/NoteMarkdownEditor.vue'

const route = useRoute()
const { content: detailedContent, loading, error, retry } = useNoteDetail(() => route.params.id)
</script>

<style scoped src="../assets/note-document.css"></style>

<style scoped>
.note-detail-content,
.note-detail-empty {
  margin: 0;
  padding: var(--note-document-padding);
  line-height: 1.75;
}

.note-document .note-detail-content {
  color: var(--sf-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
