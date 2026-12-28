// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import MermaidToolbar from './MermaidToolbar.vue'
import ImagePreview from './ImagePreview.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(ImagePreview),
    })
  },
  enhanceApp({ app }) {
    app.component('MermaidToolbar', MermaidToolbar)
  }
} satisfies Theme
