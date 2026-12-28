<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ source: string }>()
const source = computed(() => decodeURIComponent(props.source))
const menu = ref<HTMLDetailsElement>()
const dialog = ref<HTMLDialogElement>()
const dialogTarget = ref<HTMLDivElement>()
const canvas = ref<HTMLDivElement>()
const expandButton = ref<HTMLButtonElement>()
const showSource = ref(false)
const expanded = ref(false)
const status = ref('')
const scale = ref(1)
const offset = ref({ x: 0, y: 0 })
const dragging = ref(false)
let dragOrigin: { id: number; x: number; y: number } | undefined

const minScale = 0.5
const maxScale = 4
const transform = computed(() => expanded.value
  ? `translate(${offset.value.x}px, ${offset.value.y}px) scale(${scale.value})`
  : undefined)

function closeMenu() {
  if (!menu.value?.open) return
  menu.value.open = false
  menu.value.querySelector('summary')?.focus()
}

function dismissMenuOnBlur(event: FocusEvent) {
  if (menu.value && event.relatedTarget instanceof Node && !menu.value.contains(event.relatedTarget)) {
    menu.value.open = false
  }
}

function toggleSource() {
  showSource.value = !showSource.value
  closeMenu()
}

function resetView() {
  scale.value = 1
  offset.value = { x: 0, y: 0 }
}

function openPreview() {
  if (!dialog.value || !dialogTarget.value) return
  closeMenu()
  resetView()
  dialog.value.showModal()
  expanded.value = true
}

function closePreview() {
  expanded.value = false
  dragging.value = false
  dragOrigin = undefined
  expandButton.value?.focus()
}

function zoom(factor: number) {
  scale.value = Math.min(maxScale, Math.max(minScale, scale.value * factor))
}

function zoomWithWheel(event: WheelEvent) {
  if (!expanded.value || !event.deltaY) return
  event.preventDefault()
  zoom(event.deltaY < 0 ? 1.15 : 1 / 1.15)
}

function startDrag(event: PointerEvent) {
  if (!expanded.value || !event.isPrimary || event.button !== 0) return
  if (event.target instanceof Element && event.target.closest('a')) return
  dragOrigin = {
    id: event.pointerId,
    x: event.clientX - offset.value.x,
    y: event.clientY - offset.value.y,
  }
  dragging.value = true
  const viewport = event.currentTarget as HTMLElement
  viewport.setPointerCapture(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (dragOrigin?.id !== event.pointerId) return
  offset.value = { x: event.clientX - dragOrigin.x, y: event.clientY - dragOrigin.y }
}

function endDrag(event: PointerEvent) {
  if (dragOrigin?.id !== event.pointerId) return
  dragOrigin = undefined
  dragging.value = false
}

function getDiagram() {
  const svg = canvas.value?.querySelector<SVGSVGElement>('.mermaid > svg')
  if (!svg) throw new Error('图表正在加载，请稍后再试')
  return svg
}

async function makePng(svg: SVGSVGElement) {
  const bounds = svg.viewBox.baseVal
  const width = bounds.width || svg.width.baseVal.value
  const height = bounds.height || svg.height.baseVal.value
  if (!(width > 0 && height > 0)) throw new Error('无法获取图表尺寸')

  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  clone.style.removeProperty('max-width')
  clone.style.removeProperty('max-height')

  const image = new Image()
  const svgText = new XMLSerializer().serializeToString(clone)
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
  await image.decode()

  const density = Math.min(2, 4096 / Math.max(width, height))
  const bitmap = document.createElement('canvas')
  bitmap.width = Math.max(1, Math.round(width * density))
  bitmap.height = Math.max(1, Math.round(height * density))
  const context = bitmap.getContext('2d')
  if (!context) throw new Error('无法生成 PNG')
  context.drawImage(image, 0, 0, bitmap.width, bitmap.height)

  return new Promise<Blob>((resolve, reject) => {
    bitmap.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成 PNG')), 'image/png')
  })
}

async function perform(action: () => Promise<void>, success: string, failure: string) {
  closeMenu()
  status.value = ''
  try {
    await action()
    status.value = success
  } catch {
    status.value = failure
  }
}

function copySource() {
  return perform(
    () => navigator.clipboard.writeText(source.value),
    '已复制 Mermaid 源码',
    '无法访问剪贴板，可以打开源码后手动复制',
  )
}

function copyImage() {
  return perform(async () => {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      throw new Error('不支持写入图片')
    }
    // Pass the promise immediately so the clipboard write starts in the click handler.
    const png = makePng(getDiagram())
    const item = new ClipboardItem({ 'image/png': png })
    await Promise.all([png, navigator.clipboard.write([item])])
  }, '已复制 PNG 图片', '无法复制图片，可以尝试下载 PNG')
}

function downloadImage() {
  return perform(async () => {
    const png = await makePng(getDiagram())
    const url = URL.createObjectURL(png)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mermaid-diagram.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, '已开始下载 PNG', '无法导出 PNG，请确认图表已渲染')
}
</script>

<template>
  <div class="mermaid-figure">
    <div class="mermaid-actions" aria-label="Mermaid 图表操作">
      <details ref="menu" class="mermaid-menu" @keydown.esc.stop="closeMenu" @focusout="dismissMenuOnBlur">
        <summary aria-label="更多操作" title="更多操作">⋯</summary>
        <div class="mermaid-menu-panel">
          <button type="button" :aria-pressed="showSource" @click="toggleSource">
            {{ showSource ? '显示图表' : '显示源码' }}
          </button>
          <button type="button" @click="copySource">复制源码</button>
          <button type="button" @click="copyImage">复制为 PNG</button>
          <button type="button" @click="downloadImage">下载 PNG</button>
        </div>
      </details>
      <button ref="expandButton" type="button" aria-label="展开图表" title="展开图表" @click="openPreview">⤢</button>
    </div>

    <pre v-if="showSource" class="mermaid-source"><code>{{ source }}</code></pre>
    <Teleport :to="dialogTarget || 'body'" :disabled="!expanded">
      <div
        v-show="expanded || !showSource"
        class="mermaid-viewport"
        :class="{ 'is-expanded': expanded, 'is-dragging': dragging }"
        @wheel="zoomWithWheel"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @lostpointercapture="endDrag"
      >
        <div ref="canvas" class="mermaid-canvas" :style="{ transform }"><slot /></div>
      </div>
    </Teleport>
    <div class="mermaid-status" role="status">{{ status }}</div>

    <dialog ref="dialog" class="mermaid-dialog" aria-label="Mermaid 图表预览" @close="closePreview">
      <div class="mermaid-preview-toolbar">
        <button type="button" aria-label="缩小" :disabled="scale <= minScale" @click="zoom(1 / 1.25)">−</button>
        <span>{{ Math.round(scale * 100) }}%</span>
        <button type="button" aria-label="放大" :disabled="scale >= maxScale" @click="zoom(1.25)">+</button>
        <button type="button" @click="resetView">重置</button>
        <button type="button" aria-label="关闭预览" autofocus @click="dialog?.close()">✕</button>
      </div>
      <div ref="dialogTarget" class="mermaid-preview-body"></div>
    </dialog>
  </div>
</template>

<style scoped>
.mermaid-figure {
  position: relative;
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
}

.mermaid-actions,
.mermaid-preview-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px;
}

.mermaid-actions {
  justify-content: flex-end;
}

.mermaid-actions button,
.mermaid-menu summary,
.mermaid-preview-toolbar button {
  display: grid;
  min-width: 34px;
  min-height: 34px;
  padding: 0 8px;
  place-items: center;
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
}

.mermaid-menu summary {
  list-style: none;
  font-size: 20px;
}

.mermaid-menu summary::-webkit-details-marker {
  display: none;
}

.mermaid-actions button:hover,
.mermaid-menu summary:hover,
.mermaid-menu[open] summary,
.mermaid-preview-toolbar button:hover {
  background: var(--vp-c-default-soft);
}

.mermaid-preview-toolbar button:disabled {
  opacity: 0.45;
  cursor: default;
}

.mermaid-menu {
  position: relative;
}

.mermaid-menu-panel {
  position: absolute;
  z-index: 1;
  top: calc(100% + 4px);
  right: 0;
  min-width: 142px;
  padding: 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-2);
}

.mermaid-menu-panel button {
  width: 100%;
  justify-items: start;
  text-align: left;
}

.mermaid-viewport {
  overflow: auto;
  padding: 8px 16px 16px;
}

.mermaid-canvas {
  text-align: center;
}

.mermaid-canvas :deep(.mermaid > svg) {
  display: inline-block;
}

.mermaid-source {
  overflow: auto;
  margin: 0 12px 12px;
  padding: 12px;
  border-radius: 6px;
  background: var(--vp-code-block-bg);
}

.mermaid-status {
  padding: 0 12px 8px;
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.mermaid-status:empty {
  padding: 0;
}

.mermaid-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(1200px, calc(100vw - 24px));
  height: min(900px, 90dvh);
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
}

.mermaid-dialog[open] {
  display: flex;
  flex-direction: column;
}

.mermaid-dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

.mermaid-preview-toolbar {
  justify-content: flex-end;
  border-bottom: 1px solid var(--vp-c-divider);
}

.mermaid-preview-toolbar span {
  min-width: 4ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.mermaid-preview-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.mermaid-viewport.is-expanded {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  overflow: hidden;
  padding: 16px;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.mermaid-viewport.is-dragging {
  cursor: grabbing;
}

.is-expanded .mermaid-canvas :deep(.mermaid > svg) {
  max-height: min(820px, calc(90dvh - 84px));
}
</style>
