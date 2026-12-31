# H5 组件说明站

>基于vitepress + uni-app搭建的组件说明网站。

## 📚 工程地址

[github仓库地址](https://github.com/zhucyan/h5-docs)

## 整体架构

**VitPress工程负责文档展示，通过iframe嵌入效果展示，uni-app工程负责组件运行。**修改原有 uni-app 组件后，H5 自身的热更新机制会更新预览效果。

```mermaid
flowchart TD
    A["h5-docs 组件文档工程"]
    A --> B["VitePress 文档工程"]
    A --> C["uni-app 示例工程"]
    B --> D["Markdown 组件说明"]
    B --> E["Phone.vue 手机预览容器"]
    B --> F["组件 API 和源码展示"]
    C --> G["components 组件源码"]
    C --> H["pages 组件示例页面"]
    C --> I["uni-app H5 编译器"]
    G --> H
    H --> I
    I --> J["H5 预览页面"]
    E -->|"iframe 加载"| J
    H -->|"自动读取示例源码"| F
```
## 运行效果图

<img src="./assets/04-01.png" alt="" style="width: 100%; height: auto;">

## 本地运行
使用 Node 24 和 pnpm 11.25.0。在解压后的 h5-docs 目录执行。

```powershell
pnpm run setup
pnpm run dev
```

打开 `http://localhost:5173/components/button`，等待 H5 就绪。按钮点击后次数增加并显示提示。若先打开文档导致预览空白，点重新加载。单独调试可访问 `http://localhost:5174/preview/#/pages/tag/index`。

根目录和 demo 各自安装、锁定依赖。根目录用 VitePress，demo 使用 uni-app H5。两者各自的 pnpm-workspace.yaml 用于配置安装策略。请保留两份锁文件。无需启动业务系统。

## 新增组件

1. 将组件及其依赖放入 demo/src/components，如 HCard.vue。保留相对路径。@ 指向 demo/src。
2. 新建 demo/src/pages/card/index.vue，引入组件并设置示例数据。可复制 button 示例修改。
3. 在 demo/src/pages.json 的 pages 数组末尾增加 {"path":"pages/card/index","style":{"navigationBarTitleText":"Card 卡片"}}。
4. 复制 docs/components/button.md 为 card.md。修改标题、Phone 的 page 为 card、示例和源码引用路径、API 表。
5. 在 docs/.vitepress/config.mjs 侧栏增加 { text: 'Card 卡片', link: '/components/card' }。
6. 如需要，在 demo/src/main.js 注册 Pinia、i18n 等插件。新增包用 pnpm --dir demo add 包名。示例使用模拟数据，不要复制业务凭据和登录流程。被 Markdown 引用的源码会公开展示。

## 生产预览

```powershell
pnpm run build
pnpm run preview
```

访问 `http://localhost:4173/`。
发布 docs/.vitepress/dist 的全部内容到域名根目录，需支持目录首页与无后缀 URL 到 .html 的匹配。
示例 Nginx 规则为 try_files $uri $uri.html $uri/ =404; 。
预览位于 /preview/，使用 hash 路由。若发布到子路径，需同步调整 VitePress base、demo/src/manifest.json 的 h5.router.base、Phone.vue 中的预览路径。不要用 file:// 打开。
