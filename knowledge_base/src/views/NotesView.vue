<template>
  <main class="notes-page">
    <header class="notes-header">
      <div>
        <h1>我的笔记</h1>
        <p class="notes-description">记录想法，整理每一次学习。</p>
      </div>
      <div class="notes-actions">
        <button class="notes-button" type="button" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5" />
          </svg>
          导出
        </button>
        <button
          class="notes-button notes-button-primary"
          type="button"
          :disabled="creatingNote"
          @click="createEmptyNote"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {{ creatingNote ? '创建中…' : '新建笔记' }}
        </button>
      </div>
    </header>

    <section class="quick-note" aria-labelledby="quick-note-label">
      <label id="quick-note-label" class="quick-note-heading" for="quick-note-content">快速记录</label>
      <textarea
        id="quick-note-content"
        class="quick-note-input"
        rows="7"
        placeholder="写下此刻的想法…"
        v-model="quickNoteContent"
      ></textarea>
      <div class="quick-note-tools">
        <span class="quick-note-destination">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM6 3v18M10 8h6M10 12h4" />
          </svg>
          全部笔记
        </span>
        <div class="quick-note-utilities">
          <button class="notes-button" type="button" disabled>插入图片</button>
          <button class="notes-button" type="button" disabled>插入文件</button>
          <button
            class="notes-button"
            type="button"
            @click="quickNoteContent = ''"
            :disabled="quickNoteContent.length === 0"
          >
            清空
          </button>
        </div>
      </div>
      <div class="quick-note-actions">
        <button class="notes-button quick-note-editor" type="button" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          打开笔记编辑器
        </button>
        <button class="notes-button notes-button-primary quick-note-submit" type="button" :disabled="quickNoteContent.trim().length === 0 || quickNoteSaving" @click="submitQuickNotes">
          提交到笔记库
        </button>
      </div>
      <p v-if="quickNoteError" role="alert">{{ quickNoteError }}</p>
    </section>

    <!-- 工具栏仅展示样式，后面再学习输入绑定和点击事件。 -->
    <div class="notes-toolbar">
      <button class="notes-button notes-folder" type="button" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h7l2 2h9v12H3ZM3 6V4h7l2 2h9v2" />
        </svg>
        全部文件夹
        <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
      </button>
      <label class="notes-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <span class="visually-hidden">搜索笔记</span>
        <input type="search" placeholder="搜索笔记内容…" disabled />
      </label>
    </div>

    <p v-if="notesLoading" class="notes-description" role="status">正在加载笔记...</p>
    <div v-else-if="notesError" class="notes-description" role="alert">
      {{ notesError }}
      <button @click="fetchNotes">重试</button>
    </div>
    <template v-else>
      <div class="notes-list-heading">
        <div class="notes-list-summary">
          <span>{{ notes.length }} 篇笔记</span>
        </div>
        <span class="notes-sort">最近更新 <span aria-hidden="true">↓</span></span>
      </div>

      <section class="notes-grid" aria-label="笔记列表" v-if="notes.length !== 0">
        <article class="note-card" v-for="note in notes" :key="note.id">
          <div class="note-card-top">
            <span class="note-document" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M14 3H5v18h14V8ZM14 3v5h5M8 12h8M8 16h5" /></svg>
            </span>
            <button
              class="note-favorite"
              :class="{ 'is-favorite': note.isFavorite }"
              type="button"
              disabled
              :aria-label="note.isFavorite ? '已收藏' : '未收藏'"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"
                />
              </svg>
            </button>
          </div>
          <RouterLink
            class="note-card-link"
            :to="{ name: 'notes/:id', params: { id: note.id } }"
            :aria-label="`查看笔记 ${note.heading || note.excerpt}`"
          >
            <h2 v-if="note.heading">{{ note.heading }}</h2>
            <p v-if="note.excerpt" class="note-excerpt">{{ note.excerpt }}</p>
          </RouterLink>
          <footer class="note-card-footer">
            <span class="note-folder-name">{{ note.folderName }}</span>
            <time :datetime="note.updatedAt">{{ formatDate(note.updatedAt) }}</time>
          </footer>
        </article>
      </section>

      <section class="notes-empty" aria-label="笔记空状态" v-else>
        <span class="empty-illustration" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM6 3v18M10 8h6M10 12h4" />
          </svg>
        </span>
        <h2>还没有笔记</h2>
        <p>创建第一篇笔记，开始记录你的学习。</p>
        <button
          class="notes-button notes-button-primary"
          type="button"
          :disabled="creatingNote"
          @click="createEmptyNote"
        >
          {{ creatingNote ? '创建中…' : '新建第一篇笔记' }}
        </button>
      </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import MarkdownIt from 'markdown-it'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useQuickNoteDraftsStore } from '../stores/quickNoteDrafts'
import { useToastStore } from '../stores/toast'


// 一条笔记数据应该有哪些字段
// 可以给请求结果用上这个类型
interface ApiNote {
  id: number
  content: string
  folder_id: number | null
  is_favorite: number | boolean
  updated_at: string
}

type NoteCard = ReturnType<typeof toNoteCard>

const previewParser = new MarkdownIt({ html: false })
const authStore = useAuthStore()
const draftStore = useQuickNoteDraftsStore()
const Toast = useToastStore()

const quickNoteContent = computed({
  // v-model 读取该变量时走 get
  get() {
    const userId = authStore.user?.id
    if (userId === undefined) return ''

    return draftStore.drafts[userId] ?? ''
  },

  // 用户输入走 set
  set(content: string) {
    const userId = authStore.user?.id
    if (userId === undefined) return 

    draftStore.drafts[userId] = content
  }
})
const quickNoteError = ref('')
const quickNoteSaving = ref(false)
const creatingNote = ref(false)
const notesLoading = ref(true)
const notesError = ref('')
const notes = ref<NoteCard[]>([])
const router = useRouter()

// 显示时按浏览器本地时区格式化更新时间。
function formatDate(value: string) {
  return new Date(value).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

async function fetchNotes() {
  notesLoading.value = true
  notesError.value = ''
  try {
    const res = await axios.get<{ notes: ApiNote[] }>('/api/notes')
    notes.value = res.data.notes.map(toNoteCard)
  } catch (err) {
    notesError.value = '获取笔记失败，请稍后重试'
    console.error('获取笔记失败', err)
  } finally {
    notesLoading.value = false
  }
}

function toNoteCard(note: ApiNote) {
  const tokens = previewParser.parse(note.content, {})
  const textBlocks = tokens.map((token) => {
    if (token.type === 'fence' || token.type === 'code_block') return token.content.trim()
    return token.children?.map((part) => {
      if (part.type === 'softbreak' || part.type === 'hardbreak') return ' '
      return part.content
    }).join('').trim() ?? ''
  })

  // 只把开头的 Markdown 标题放在首行，避免在摘录里重复显示。
  const heading = tokens[0]?.type === 'heading_open' ? textBlocks[1] ?? '' : ''
  const bodyBlocks = heading ? textBlocks.slice(2) : textBlocks
  const fallback = note.content.trim() ? '笔记内容' : '空白笔记'
  const excerpt = bodyBlocks.filter(Boolean).join(' ') || (heading ? '' : fallback)
  const characters = Array.from(excerpt)

  return {
    id: note.id,
    heading,
    excerpt: characters.length > 100 ? `${characters.slice(0, 100).join('').trimEnd()}…` : excerpt,
    folderName: note.folder_id === null ? '根目录' : '文件夹',
    isFavorite: note.is_favorite === 1 || note.is_favorite === true,
    updatedAt: note.updated_at,
  }
}

async function createEmptyNote() {
  if (creatingNote.value) return

  creatingNote.value = true
  try {
    const { data } = await axios.post<{ id: number }>('/api/notes', { content: '' })
    if (router.currentRoute.value.name !== 'notes') return
    await router.push({ name: 'note-edit', params: { id: data.id } })
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      authStore.user = null
      await router.replace({ name: 'login', query: { reason: 'session-expired' } })
      return
    }

    const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined
    Toast.show(typeof message === 'string' ? message : '新建笔记失败', 'error')
  } finally {
    creatingNote.value = false
  }
}

async function submitQuickNotes() {
  if (quickNoteSaving.value === true) return
  const submittedContent = quickNoteContent.value
  if (!submittedContent.trim()) return
  
  quickNoteError.value = ''
  quickNoteSaving.value = true
  try {
      await axios.post('/api/notes',{
      content: submittedContent,
    })
    
    if (quickNoteContent.value === submittedContent) 
      quickNoteContent.value = ''

    Toast.show('笔记已保存', 'success')
    await fetchNotes()
  } catch(err) {
    if (axios.isAxiosError(err)) {
      // 登录状态过期   
      if (err.response?.status === 401) {

        authStore.user = null
        await router.replace({
          name: 'login', 
          // 登录页读取 route.query.reason(参数显示在地址上)，看到这个值才显示「登录已失效，请重新登录」
          query: {reason: 'session-expired'},
        })
        return
      }

      const message = err.response?.data?.message
      if (typeof message === 'string' && message.trim() !== '') {
        quickNoteError.value = message
        return        
      }
    }
    quickNoteError.value = '提交笔记失败，请稍后重试'
  } finally {
    quickNoteSaving.value = false
  }
}

onMounted(fetchNotes)
</script>

<style scoped>
.notes-page {
  min-width: 0;
}
.notes-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}
h1,
h2,
p {
  margin: 0;
}
.notes-page .notes-header h1 {
  margin-bottom: 0;
  color: var(--sf-text);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.5px;
}
.notes-description {
  margin-top: 6px;
  color: var(--sf-text-secondary);
  font-size: 14px;
}
.notes-actions {
  display: flex;
  gap: 10px;
}
svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.notes-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 9px 14px;
  border: 1px solid var(--sf-border);
  border-radius: 12px;
  background: var(--sf-surface);
  color: var(--sf-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
}
.notes-button:disabled,
.note-favorite:disabled,
input:disabled {
  cursor: not-allowed;
}
.notes-button-primary {
  border-color: var(--sf-text);
  background: var(--sf-text);
  color: var(--sf-surface);
}
.quick-note {
  margin-top: 28px;
  padding: 24px;
  border: 1px solid var(--sf-border);
  border-radius: 20px;
  background: var(--sf-background);
}
.quick-note-heading {
  display: block;
  margin-bottom: 14px;
  color: var(--sf-text);
  font-size: 14px;
  font-weight: 600;
}
.quick-note-input {
  display: block;
  width: 100%;
  min-height: 200px;
  padding: 18px 20px;
  resize: vertical;
  border: 1px solid var(--sf-border);
  border-radius: 14px;
  background: var(--sf-surface);
  color: var(--sf-text);
  box-shadow: 0 2px 4px rgb(0 0 0 / 3%);
  font: inherit;
  font-size: 15px;
  line-height: 1.8;
  opacity: 1;
  cursor: text;
}
.quick-note-input:focus {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--sf-text) 50%, transparent),
    0 2px 4px rgb(0 0 0 / 3%);
}
@media (prefers-reduced-motion: no-preference) {
  .quick-note-input {
    transition: box-shadow 150ms ease;
  }
}
@media (forced-colors: active) {
  .quick-note-input:focus {
    outline-color: Highlight;
  }
}
.quick-note-input::placeholder {
  color: var(--sf-text-secondary);
  opacity: 1;
}
.quick-note-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}
.quick-note-destination {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--sf-text-secondary);
  font-size: 12px;
}
.quick-note-destination svg {
  width: 16px;
  height: 16px;
}
.quick-note-utilities {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  max-width: 100%;
  margin-left: auto;
}
.quick-note-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}
.quick-note-actions .notes-button {
  min-height: 46px;
  font-size: 14px;
}
.quick-note-editor {
  flex-shrink: 0;
}
.quick-note-submit {
  flex: 1;
}
.notes-toolbar {
  display: flex;
  gap: 12px;
  margin-top: 28px;
}
.notes-folder {
  flex-shrink: 0;
}
.chevron {
  width: 14px;
  height: 14px;
  margin-left: 8px;
}
.notes-search {
  display: flex;
  align-items: center;
  flex: 1;
  gap: 10px;
  min-width: 0;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--sf-border);
  border-radius: 12px;
  background: var(--sf-soft);
  color: var(--sf-text-secondary);
}
.notes-search input {
  width: 100%;
  min-width: 0;
  padding: 10px 0;
  border: 0;
  background: transparent;
  color: var(--sf-text);
  font: inherit;
  font-size: 13px;
  opacity: 1;
}
.notes-search input::placeholder {
  color: var(--sf-text-secondary);
  opacity: 1;
}
.notes-list-heading {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 25px 0 14px;
  color: var(--sf-text-secondary);
  font-size: 12px;
}
.notes-list-summary {
  display: flex;
  align-items: center;
  gap: 10px;
}
.notes-sort {
  display: flex;
  gap: 6px;
}
.notes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}
.note-card {
  position: relative;
  display: grid;
  grid-template-rows: 32px minmax(0, 1fr) auto;
  gap: 10px;
  min-width: 0;
  height: 236px;
  padding: 16px;
  border: 1px solid var(--sf-border);
  border-radius: 16px;
  background: var(--sf-surface);
}
.note-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.note-document {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--sf-selected);
  color: var(--sf-accent);
}
.note-favorite {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--sf-text-secondary);
}
.note-favorite:disabled {
  pointer-events: none;
}
.note-favorite.is-favorite {
  color: var(--sf-accent);
}
.note-favorite.is-favorite svg {
  fill: var(--sf-selected);
}
.note-card-link {
  min-height: 0;
  padding: 0;
  border-radius: inherit;
  background: transparent;
  color: var(--sf-text);
  text-decoration: none;
}
.note-card-link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  cursor: pointer;
}
.note-card-link:focus-visible::after {
  outline: 2px solid var(--sf-accent);
  outline-offset: 3px;
}
.note-card-link h2 {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--sf-text);
  font-size: 15px;
  line-height: 1.5;
  font-weight: 600;
  overflow-wrap: anywhere;
  margin: 0 0 6px;
}
@media (hover: hover) {
  .note-card:has(.note-card-link:hover) {
    border-color: var(--sf-accent);
  }
}
.note-excerpt {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  min-height: 0;
  align-self: start;
  color: var(--sf-text-secondary);
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.note-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--sf-text-secondary);
  font-size: 11px;
}
.note-folder-name {
  min-width: 0;
  max-width: 40%;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--sf-soft);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.note-card-footer time {
  flex-shrink: 0;
  white-space: nowrap;
}
.notes-empty {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 12px;
  padding: 72px 16px;
  text-align: center;
}
.notes-empty[hidden] {
  display: none;
}
.empty-illustration {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  margin-bottom: 8px;
  border-radius: 22px;
  background: var(--sf-soft);
  color: var(--sf-text-secondary);
}
.empty-illustration svg {
  width: 32px;
  height: 32px;
}
.notes-empty h2 {
  color: var(--sf-text);
  font-size: 18px;
  font-weight: 600;
}
.notes-empty p {
  color: var(--sf-text-secondary);
  font-size: 13px;
  line-height: 1.8;
}
.notes-empty .notes-button {
  margin-top: 10px;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 640px) {
  .notes-page .notes-header h1 {
    font-size: 22px;
  }
  .notes-header {
    gap: 16px;
  }
  .quick-note {
    margin-top: 22px;
    padding: 16px;
    border-radius: 16px;
  }
  .quick-note-input {
    min-height: 180px;
    padding: 14px;
    font-size: 14px;
  }
  .quick-note-actions {
    flex-direction: column;
    gap: 10px;
  }
  .notes-toolbar {
    flex-wrap: wrap;
    margin-top: 22px;
  }
  .notes-search {
    flex-basis: 100%;
  }
  .notes-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .notes-empty {
    padding: 48px 8px;
  }
}
</style>
