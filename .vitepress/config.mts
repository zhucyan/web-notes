import { withMermaid } from "vitepress-plugin-mermaid";

// https://vitepress.dev/reference/site-config
export default withMermaid({
  srcDir: "docs",
  base: "/web-notes/",

  title: "web-notes",
  description: "A VitePress Site",
  markdown: {
    config(md) {
      const renderFence = md.renderer.rules.fence!;
      md.renderer.rules.fence = (...args) => {
        const [tokens, index] = args;
        const token = tokens[index];
        const isMermaid = token.info.trim() === "mermaid";
        const rendered = renderFence(...args);

        if (!isMermaid) return rendered;

        const source = encodeURIComponent(token.content);
        return `<MermaidToolbar key="${source}" source="${source}">${rendered}</MermaidToolbar>\n`;
      };
    },
  },
  themeConfig: {
    outline: {
      level: [2, 3],
    },
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: "Home", link: "/" },
      { text: "javascrpt", link: "/javascript/01-var-let-const-and-data-types" },
      { text: "组件及业务架构", link: "/components/01-summary" },
      { text: "工程化", link: "/engineering/01-npm-pnpm" },
      { text: "vue相关", link: "/vue/01-reactivity-fundamentals" },
      { text: "AI赋能", link: "/ai/01-create-page-mcp" },
      { text: "浏览器相关", link: "/browser/01-analyze-application-performance" },
    ],

    sidebar: {
      "/javascript/": [
        {
          text: "javascrpt",
          items: [
            {
              text: "var/let/const和数据类型",
              link: "/javascript/01-var-let-const-and-data-types",
            },
            { text: "作用域与闭包原理", link: "/javascript/02-execution-context-scope-closure" },
            { text: "原型链与构造函数", link: "/javascript/03-prototype-chain" },
            { text: "原型与原型链", link: "/javascript/12-prototype-chain-01" },
            { text: "call、apply 与 bind", link: "/javascript/04-call-apply-bind" },
            {
              text: "Event Loop、宏任务与微任务",
              link: "/javascript/05-event-loop-macrotask-microtask",
            },
            { text: "promise对象", link: "/javascript/06-promise" },
            { text: "async函数", link: "/javascript/07-async" },
            {
              text: "垃圾回收、可达性分析与内存泄漏定位",
              link: "/javascript/08-garbage-collection-reachability-and-memory-leaks",
            },
            { text: "ES Module、CommonJS 与 UMD", link: "/javascript/09-esm-commonjs-and-umd" },
            { text: "深拷贝与浅拷贝", link: "/javascript/10-shallow-and-deep-copy" },
            { text: "防抖与节流", link: "/javascript/11-debounce-and-throttle" },
            { text: "数组去重的常用方法", link: "/javascript/13-array-deduplication" },
            { text: "js常用方法", link: "/javascript/14-js-methods" },
          ],
        },
      ],
      "/browser/": [
        {
          text: "browser",
          items: [
            { text: "如何分析应用性能", link: "/browser/01-analyze-application-performance" },
            { text: "如何分析应用内存", link: "/browser/02-analyze-application-memory" },
          ],
        },
      ],
      "/components/": [
        {
          text: "components",
          items: [
            { text: "一些思考", link: "/components/01-summary" },
            { text: "配置表单设计", link: "/components/02-edit-form" },
            { text: "字典加载设计", link: "/components/03-dict" },
            { text: "ukey加签设计", link: "/components/04-ukey-sign" },
            { text: "快速生成mock工程", link: "/components/05-mock-data" },
            { text: "二次开发组件扩展方式", link: "/components/06-component-extend" },
          ],
        },
      ],
      "/engineering/": [
        {
          text: "engineering",
          items: [
            { text: "npm和pnpm", link: "/engineering/01-npm-pnpm" },
            {
              text: "webpack工程执行npm run dev发生了什么",
              link: "/engineering/02-when-npm-run-dev-webpack",
            },
            { text: "从零搭建一个可预览的H5组件网站", link: "/engineering/03-create-h5-docs" },
          ],
        },
      ],
      "/vue/": [
        {
          text: "vue",
          items: [{ text: "从vue第一次提交探索响应式", link: "/vue/01-reactivity-fundamentals" }],
        },
      ],
      "/ai/": [
        {
          text: "ai",
          items: [
            { text: "辅助页面生成MCP", link: "/ai/01-create-page-mcp" },
            { text: "组件Rag检索和问题库查询", link: "/ai/02-frontend-ai-copilot" },
          ],
        },
      ],
    },

    socialLinks: [{ icon: "github", link: "https://github.com/zhucyan/web-notes" }],
  },
});
