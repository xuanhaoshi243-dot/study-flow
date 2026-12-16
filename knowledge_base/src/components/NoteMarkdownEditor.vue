<template>
  <div ref="editorRoot" class="note-editor"></div>
</template>

<script lang="ts" setup>
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import { Crepe } from '@milkdown/crepe';
  import { listenerConfigCtx } from '@milkdown/kit/plugin/listener';
  import '@milkdown/crepe/theme/common/style.css'
  import '@milkdown/crepe/theme/frame.css'

  // 用defineModel接收父组件传的数据
  const markdown = defineModel<string>({required: true})
  // 放编辑区的 dom 容器，执行setup时，div 还没挂到页面上，起初是 null，挂载后就有值了
  const editorRoot = ref<HTMLDivElement | null>(null)
  // 给 crepe 组件加一个只读开关
  const props = defineProps<{readOnly?:boolean}>()

  let crepe: Crepe | undefined

  onMounted(async ()=> {
    if (!editorRoot.value) return

    crepe = new Crepe({
      root: editorRoot.value, 
      // 负责把正文载入 Crepe
      defaultValue: markdown.value, 
      preserveSource: true,
      featureConfigs: {
        [Crepe.Feature.Placeholder]: { text: '写下你的笔记…', mode: 'doc' },
      },
    })

    
    crepe.setReadonly(props.readOnly ?? false)

    if (!props.readOnly) {
        // editor 是 crepe 内部的编译器，set给其监听插件设置选项，默认会在最后一次变化后等 200 毫秒。设为 0 后，输入会立即同步。这样打完最后一个字就点击「保存」，saveNote() 能读到刚输入的内容
      crepe.editor.config((ctx) => {
        ctx.set(listenerConfigCtx, {debounce: 0})
      })

      // 注册正文变化之后执行的动作
      crepe.on((listener) => {
        // 只需要第二个参数，第一个参数下划线标记未使用
        listener.markdownUpdated((_ctx, nextMarkdown) => {
          markdown.value = nextMarkdown
        })
      })
    }

    // 创建可编辑区
    // 	配置和监听都登记好之后，真正把编辑器创建到 root 里。
    await crepe.create()
  })

  onBeforeUnmount(() => {
    // 离开编辑页时清理掉
    // 组件卸载
    void crepe?.destroy()
  })
</script>

<style scoped>
.note-editor :deep(.milkdown) {
  --crepe-color-background: var(--sf-surface);
  --crepe-color-on-background: var(--sf-text);
  --crepe-color-surface: var(--sf-background);
  --crepe-color-surface-low: var(--sf-soft);
  --crepe-color-on-surface: var(--sf-text);
  --crepe-color-on-surface-variant: var(--sf-text-secondary);
  --crepe-color-outline: var(--sf-border);
  --crepe-color-primary: var(--sf-accent);
  --crepe-color-secondary: var(--sf-selected);
  --crepe-color-on-secondary: var(--sf-text);
  --crepe-color-inverse: var(--sf-soft);
  --crepe-color-on-inverse: var(--sf-text);
  --crepe-color-hover: var(--sf-soft);
  --crepe-color-selected: var(--sf-selected);
  --crepe-color-inline-area: var(--sf-soft);
  --crepe-color-inline-code: var(--sf-accent);
  --crepe-font-default: inherit;
  --crepe-font-title: inherit;
  border-radius: inherit;
}

.note-editor :deep(.milkdown .ProseMirror) {
  min-height: clamp(260px, 55vh, 560px);
  padding: var(--note-document-padding);
  border-radius: 12px;
}

.note-editor :deep(.milkdown .ProseMirror p) {
  color: var(--sf-text);
}
</style>
