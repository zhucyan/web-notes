<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const dialog = ref<HTMLDialogElement>()
const image = ref<{ src: string; alt: string }>()
const scale = ref(1)
const x = ref(0)
const y = ref(0)
const drag = ref<{ id: number; x: number; y: number }>()
const minScale = 0.25
const maxScale = 8

function reset() {
  drag.value = undefined
  scale.value = 1
  x.value = y.value = 0
}

function openImage(event: MouseEvent) {
  const img = event.target
  if (event.defaultPrevented || !(img instanceof HTMLImageElement) || !img.naturalWidth) return
  if (!img.matches('.vp-doc img') || img.closest('a, button, .mermaid-figure, dialog')) return
  reset()
  image.value = { src: img.currentSrc || img.src, alt: img.alt }
  dialog.value?.showModal()
}

onMounted(() => document.addEventListener('click', openImage))
onUnmounted(() => document.removeEventListener('click', openImage))
watch(() => route.path, () => dialog.value?.close())

function zoom(factor: number, originX = 0, originY = 0) {
  const next = Math.min(maxScale, Math.max(minScale, scale.value * factor))
  // Keep the point under the cursor stationary as the image scales.
  x.value = originX + (x.value - originX) * next / scale.value
  y.value = originY + (y.value - originY) * next / scale.value
  scale.value = next
}

function onWheel(event: WheelEvent) {
  if (!event.deltaY || drag.value) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  zoom(event.deltaY < 0 ? 1.15 : 1 / 1.15,
    event.clientX - rect.left - rect.width / 2,
    event.clientY - rect.top - rect.height / 2)
}

function startDrag(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  const img = event.currentTarget as HTMLImageElement
  img.setPointerCapture(event.pointerId)
  drag.value = { id: event.pointerId, x: event.clientX - x.value, y: event.clientY - y.value }
}

function move(event: PointerEvent) {
  if (drag.value?.id !== event.pointerId) return
  x.value = event.clientX - drag.value.x
  y.value = event.clientY - drag.value.y
}
</script>

<template>
  <dialog ref="dialog" class="image-preview" aria-label="图片预览" @click.self="dialog?.close()" @close="image = undefined">
    <div class="viewport" @click.self="dialog?.close()" @wheel.prevent="onWheel">
      <img v-if="image" :src="image.src" :alt="image.alt" draggable="false"
        :style="{ transform: `translate(${x}px, ${y}px) scale(${scale})` }"
        @pointerdown="startDrag" @pointermove="move" @lostpointercapture="drag = undefined" />
    </div>
    <div class="controls">
      <button type="button" aria-label="缩小" :disabled="scale <= minScale" @click="zoom(0.8)">−</button>
      <span>{{ Math.round(scale * 100) }}%</span>
      <button type="button" aria-label="放大" :disabled="scale >= maxScale" @click="zoom(1.25)">+</button>
      <button type="button" @click="reset">重置</button>
      <button type="button" aria-label="关闭预览" autofocus @click="dialog?.close()">✕</button>
    </div>
  </dialog>
</template>

<style scoped>
:global(.vp-doc img:not(a *, button *, .mermaid-figure *, dialog *)) {
  cursor: zoom-in;
}

:global(html:has(.image-preview[open])) {
  overflow: hidden;
}

.image-preview {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.image-preview::backdrop {
  background: rgb(0 0 0 / 80%);
}

.viewport {
  position: absolute;
  inset: 0 0 72px;
  display: grid;
  place-items: center;
  overflow: hidden;
  cursor: zoom-out;
}

.viewport img {
  max-width: 96vw;
  max-height: calc(100dvh - 96px);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.viewport img:active {
  cursor: grabbing;
}

.controls {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 12px;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-elv);
  white-space: nowrap;
}

.controls span {
  width: 5ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.controls button {
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  border-radius: 8px;
}

.controls button:hover {
  background: var(--vp-c-default-soft);
}

.controls button:disabled {
  opacity: 0.45;
}
</style>
