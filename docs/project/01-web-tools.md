# WebTools

>Vue 3、TypeScript、Vite、Naive UI、UnoCSS、Pinia、VueUse 和 Vue Router 构建的纯前端工具箱。输入仅在页面内存中处理，切换工具后会重置。

## 📚 在线使用

[web-tools在线地址](https://zhucyan.github.io/web-tools/#/)

[github仓库地址](https://github.com/zhucyan/web-tools/tree/main)

**包含工具**
- JSON格式化
- 代码编辑器
- 文本对比
- JSON转TypeScript
- 图片转base64
- Base64编码
- URL编码转换
- 图片压缩
- UUID生成器
- 身份证号码生成器
- 二维码生成器
- 颜色转换

## 开发和部署

推荐 Node.js 22.12+ 和 pnpm 10。运行 `pnpm install` 安装依赖，`pnpm dev` 启动开发服务器。运行 `pnpm build` 做类型检查并构建，`pnpm preview` 预览产物。将 dist 目录内容部署到静态站点即可。Hash 路由无需配置服务器回退。

## 路由与工具排序

`src/router/index.ts` 定义首页、工具路由和未知地址的回退规则。移动 `src/router/tools.ts` 中的路由对象即可同步调整侧栏与首页卡片顺序。保持 path 和 name 不变可保留已有链接。

## 新增工具

1. 创建 `src/tools/text-count/index.vue`，将工具专用依赖放在页面内。
2. 在 `src/router/tools.ts` 从 `@lucide/vue` 引入 `Type`，在 `toolRoutes` 的目标位置插入以下路由。

```ts
{
  path: '/tools/text-count',
  name: 'text-count',
  component: () => import('../tools/text-count/index.vue'),
  meta: {
    title: '文本统计',
    description: '统计文本长度',
    icon: Type,
  },
},
```

3. 访问 `/#/tools/text-count` 检查页面，部署前运行 `pnpm build`。

主题通过 src/stores/theme.ts 管理。默认使用深色主题，手动切换由 VueUse 在本地保存。全局样式见 src/style.css，Naive UI 主题配置见 src/App.vue。

## 运行效果图

<img src="./assets/01-01.png" alt="" style="width: 100%; height: auto;">