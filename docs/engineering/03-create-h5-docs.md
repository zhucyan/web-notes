# 基于VitePress从零搭建一个可预览的H5组件网站

**项目背景：** 现有基于uni-app + vue3 + vite的跨端工程，同时支持H5和微信小程序，存在大量的业务组件。  
**需求：** 基于vitepress搭建一个组件说明文档，支持组件效果预览，方便开发人员快速查阅

## 架构设计

**核心难点：** 常规vue3组件库可以直接在 VitePress 的 Markdown 中引入 Vue 组件。但是当前工程使用的是 uni-app，组件内部可能存在大量uni-app的标签和api的调用，如：`view`、`text`标签，`uni.showToast`API等，依赖uni-app的编译及运行环境，无法做到在VitePress种直接预览。

**因此核心设计为让`VitePress`展示组件说明文档，同时通过`iframe`预览组件，让`uni-app`负责组件的真实运行环境。**

### 整体架构图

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

本地开发时启动两个服务。

| **工程**	| **地址示例** |
| --- | --- |
|VitePress|	`http://localhost:5173`|
|uni-app H5|	`http://localhost:5174`|

例如，打开 Button 组件文档时：

```text
http://localhost:5173/components/button
```

右侧手机预览器自动加载：

```text
http://localhost:5174/preview/#/pages/button/index
```

**VitPress工程负责文档展示，通过iframe嵌入效果展示，uni-app工程负责组件运行。**修改原有 uni-app 组件后，H5 自身的热更新机制会更新预览效果。

### 工程目录结构

<div style="max-height: 500px; overflow: auto">

```text
h5-docs/
├── docs/                          # VitePress 文档工程
│   ├── .vitepress/
│   │   ├── config.mjs             # 文档配置
│   │   └── Phone.vue              # 手机预览组件
│   │
│   ├── components/
│   │   ├── button.md              # 按钮说明
│   │   └── tag.md                 # 标签说明
│   │
│   └── index.md                   # 文档首页
│
├── demo/                          # 内置 uni-app 工程
│   ├── src/
│   │   ├── components/            # 组件源码
│   │   │   └── HButton.vue
│   │   │
│   │   ├── pages/                 # 组件使用示例
│   │   │   ├── button/
│   │   │   │   └── index.vue
│   │   │   └── tag/
│   │   │       └── index.vue
│   │   │
│   │   ├── App.vue
│   │   ├── main.js
│   │   ├── manifest.json
│   │   ├── pages.json
│   │   └── uni.scss
│   │
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── pnpm-lock.yaml
│
├── scripts/
│   └── merge.mjs                  # 合并构建产物
│
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── .gitignore
└── README.md
```

</div>

这里有三个比较重要的目录。

| **目录** | **作用** |
|---|---|
| `docs/components` | 编写组件说明文档 |
| `demo/src/components` | 存放实际组件源码 |
| `demo/src/pages` | 编写组件使用示例 |

例如后续你开发了一个日期选择组件 HDatePicker，主要增加以下三个文件。

```text
docs/components/date-picker.md
demo/src/components/HDatePicker.vue
demo/src/pages/date-picker/index.vue
```

再注册一下页面路由和菜单即可。

```text
docs/.vitepress/config.mjs
demo/src/pages.json

```

## 如何从零搭建工程

### 创建VitePress工程

#### 1、环境检查

Windows PowerShell 执行。

``` powershell
node -v
npm -v
pnpm -v
```
建议使用 Node.js 24。

如果没有安装 pnpm，可以执行。

``` powershell
npm install -g pnpm
```

#### 2、初始化项目

``` powershell
mkdir h5-docs
cd h5-docs
pnpm init
```

#### 3、安装VitePress

安装vitePress,vue和多服务启动工具concurrently

``` powershell
pnpm add -D vitepress@1.6.4 vue@3.5.30
pnpm add -D concurrently@9.2.1
```
#### 4、初始化VitePress

``` powershell
pnpm exec vitepress init
```

VitePress 官方提供了初始化向导，可以自动生成基本工程结构。VitePress

推荐配置如下。
| 配置项 | 选择 |
|---|---|
| 初始化目录 | `./docs` |
| 网站标题 | H5 组件库 |
| 网站描述 | H5 公共组件开发文档 |
| 主题 | Default Theme |
| TypeScript | 根据需要选择 |
| 添加 package.json scripts | Yes |

#### 5、配置根目录 package.json
将根目录 package.json 配置为以下内容。

```json
{
  "name": "h5-docs",
  "private": true,
  "scripts": {
    "setup": "pnpm install && pnpm --dir demo install",
    "dev": "concurrently -k -n H5,DOCS \"pnpm run dev:h5\" \"pnpm run dev:docs\"",
    "dev:h5": "pnpm --dir demo run dev:h5",
    "dev:docs": "vitepress dev docs --port 5173",
    "build": "pnpm --dir demo run build:h5 && vitepress build docs && node scripts/merge.mjs",
    "preview": "vitepress preview docs --port 4173"
  },
  "devDependencies": {
    "vitepress": "1.6.4",
    "vue": "3.5.30",
    "concurrently": "9.2.1"
  }
}
```

这里的核心是`concurrently`,当执行`pnpm dev`会同时启动两个服务

```mermaid
flowchart TD
    A["pnpm dev"] --> B["concurrently"]
    B --> C["pnpm run dev:docs"]
    B --> D["pnpm run dev:h5"]
    C --> E["VitePress · 5173"]
    D --> F["uni-app · 5174"]
    F --> G["浏览器组件文档"]
    E --> H["iframe 组件预览"]
    H --> G
```

#### 6、配置菜单文档

文件 `docs/.vitepress/config.mjs。`

```javascript
import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',

  title: 'H5 组件库',

  description: 'H5 公共组件开发文档',

  vite: {
    server: {
      strictPort: true
    }
  },

  themeConfig: {
    search: {
      provider: 'local'
    },

    sidebar: [
      {
        text: '基础组件',
        items: [
          {
            text: 'Button 按钮',
            link: '/components/button'
          },
          {
            text: 'Tag 标签',
            link: '/components/tag'
          }
        ]
      }
    ]
  }
})
```

### 创建内置uni-app工程

#### 1、创建示例工程目录

示例工程的依赖、样式、方法等都要和原始的uni-app工程保持一致，以确保组件运行效果，这里仅做了页面这部分的改动，每个页面作为一个组件的示例

```powershell
mkdir demo
cd demo
pnpm init
```
创建基础目录。
```powershell
mkdir src
mkdir src/components
mkdir src/pages
mkdir src/pages/button
mkdir src/pages/tag
```
#### 2、配置 demo/package.json

这里的配置同原始的uni-app配置，参考配置如下:

其余`main.js` `vite.config.js` `App.vue`等与原uni-app工程保持一致，引用的方法，静态资源等全部迁移过来。

```javascript
{
  "name": "h5-demo",
  "version": "0.0.1",
  "scripts": {
    "dev:h5": "uni",
    "build:h5": "uni build"
  },
  "dependencies": {
    "@dcloudio/uni-app": "3.0.0-5000720260410001",
    "@dcloudio/uni-components": "3.0.0-5000720260410001",
    "@dcloudio/uni-h5": "3.0.0-5000720260410001",
    "@dcloudio/uni-ui": "1.5.12",
    "base64-js": "1.5.1",
    "dayjs": "1.11.10",
    "echarts": "5.6.0",
    "jsbn": "1.1.0",
    "pinia": "3.0.4",
    "pinia-plugin-persistedstate": "4.7.1",
    "vue": "3.5.30",
    "vue-i18n": "9.1.9"
  },
  "devDependencies": {
    "@dcloudio/types": "3.4.28",
    "@dcloudio/uni-cli-shared": "3.0.0-5000720260410001",
    "@dcloudio/uni-stacktracey": "3.0.0-5000720260410001",
    "@dcloudio/vite-plugin-uni": "3.0.0-5000720260410001",
    "@vue/runtime-core": "3.5.30",
    "sass": "1.99.0",
    "vite": "5.2.8"
  },
  "private": true
}
```

#### 3、配置 pnpm

这里采用两个独立安装环境，便于隔离 VitePress 和 uni-app 的构建依赖。

配置 `demo/pnpm-workspace.yaml`

```YAML
nodeLinker: hoisted

allowBuilds:
  '@parcel/watcher': false
  core-js: false
  core-js-pure: false
  esbuild: true
```

根目录的 `pnpm-workspace.yaml` 配置如下
```YAML
allowBuilds:
  esbuild: true
```
#### 4、配置 manifest.json

文件 `demo/src/manifest.json`

```json
{
  "name": "h5-demo",
  "appid": "",
  "versionName": "1.0.0",
  "versionCode": "100",
  "vueVersion": "3",
  "h5": {
    "router": {
      "mode": "hash",
      "base": "/preview/"
    }
  }
}
```

这里采用 `hash`路由，方便后续静态部署。

#### 5、配置 pages.json

文件 `demo/src/pages.json`页面配置仅配置组件示例文件，一个组件对应一个示例文件。

```json
{
  "pages": [
    {
      "path": "pages/button/index",
      "style": {
        "navigationBarTitleText": "Button 按钮"
      }
    },
    {
      "path": "pages/tag/index",
      "style": {
        "navigationBarTitleText": "Tag 标签"
      }
    }
  ]
}
```

### 封装VitePress手机预览组件

经过以上步骤，已经有一个完整的VitePress工程和一个H5组件示例的demo工程，还需要在VitePress工程中封装一个预览组件，来作为连接，展示组件效果。

首先创建文件：

```text
docs/.vitepress/Phone.vue
```

Phone.vue封装如下：

<div style="max-height: 500px; overflow: auto">


````vue
<template>
  <section v-if="base" class="preview">

    <div class="tools">
      <a
        :href="url"
        target="_blank"
        rel="noopener"
      >
        独立打开 ↗
      </a>

      <button @click="count++">
        重新加载
      </button>
    </div>

    <iframe
      :key="url + count"
      :src="url"
      :title="page + ' 组件预览'"
    />

  </section>
</template>

<script setup>
import {
  computed,
  ref,
  onMounted
} from 'vue'

const props = defineProps({
  page: {
    type: String,
    required: true
  }
})

const base = ref('')
const count = ref(0)

onMounted(() => {
  base.value = import.meta.env.DEV
    ? `http://${location.hostname}:5174/preview/`
    : '/preview/'
})

const url = computed(() => {
  return `${base.value}#/pages/${props.page}/index`
})
</script>

<style scoped>
.preview {
  width: 100%;
  max-width: 391px;
  margin: 24px auto;
}

.tools {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  margin: 12px 8px;
}

iframe {
  display: block;
  width: 100%;
  height: 580px;
  border: 8px solid #202634;
  border-radius: 28px;
  background: #fff;
  box-sizing: border-box;
}
</style>

````

</div>

#### 核心原理

当文档中使用：

```vue
<Phone page="button" />
```

实际生成的iframe地址就是：

```html
<iframe
  src="http://localhost:5174/preview/#/pages/button/index"
></iframe>
```

使用不同组件时，仅需要修改 page 参数。

```vue
<Phone page="button" />

<Phone page="TDatePicker" />

<Phone page="TMoneyRange" />

<Phone page="TSeletor" />
```

### 编写Markdown说明文档

创建文件：

```text
docs/components/button.md
```
button.md建议格式如下：

<div style="max-height: 500px; overflow: auto">

````Markdown

<script setup>
import Phone from '../.vitepress/Phone.vue'
</script>

# Button 按钮

用于触发一个操作或事件。

## 交互预览

<Phone page="button" />

## 基础用法

```vue
<HButton @click="submit">
  确认提交
</HButton>
```

## 禁用状态

```vue
<HButton disabled>
  暂不可用
</HButton>
```

## Props

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| disabled | 是否禁用 | Boolean | false |

## Events

| 事件名 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击按钮时触发 | 无 |

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 按钮内容 |

## 完整示例

<<< ../../demo/src/pages/button/index.vue

````

</div>


## 生产环境打包部署

虽然开发环境启动了两个服务，但生产环境完全可以只部署一个静态网站。

### 1. 分别打包两个工程

uni-app 默认 H5 构建产物：

```text
demo/dist/build/h5/
```

VitePress 构建产物：

```text
docs/.vitepress/dist/
```

需要将 uni-app 构建产物复制到 VitePress 的 preview 目录中。

###  2. 创建自动合并脚本

文件 `scripts/merge.mjs`

```javascript
import {
  cpSync,
  accessSync
} from 'node:fs'

const source = 'demo/dist/build/h5'

const target = 'docs/.vitepress/dist/preview'

accessSync(`${source}/index.html`)

cpSync(source, target, {
  recursive: true
})

console.log('组件预览工程合并完成')
```

根目录已经配置了构建命令。

```json
{
  "scripts": {
    "build": "pnpm --dir demo run build:h5 && vitepress build docs && node scripts/merge.mjs"
  }
}
```

执行

```powershell
pnpm build
```

网站打包流程如下：

```mermaid
flowchart TD
    A["pnpm build"]
    A --> B["uni-app H5 构建"]
    B --> C["demo/dist/build/h5"]
    C --> D["VitePress 构建"]
    D --> E["docs/.vitepress/dist"]
    E --> F["执行 merge.mjs"]
    F --> G["将 H5 产物复制到 preview"]
    G --> H["最终静态网站"]
    H --> I["Nginx 部署"]
```

最终输出目录如下。

```text
docs/.vitepress/dist/
├── index.html
├── assets/
├── components/
│   ├── button.html
│   └── tag.html
├── preview/
│   ├── index.html
│   └── assets/
└── 404.html
```

### 3、Nginx 部署

使用try_files模式分别找到对应的index.html

```nginx
server {
    listen 8000;


    root /data/www/h5-docs;

    index index.html;

    location / {
        try_files $uri $uri.html $uri/ =404;
    }

    location /preview/ {
        try_files $uri $uri/ /preview/index.html;
    }
}
```

将 docs/.vitepress/dist 目录中的所有内容上传至：
```text
/data/www/h5-docs/
```

最终访问效果如下：

| 页面 | 地址 |
|---|---|
| 文档首页 | `https://docs.example.com/` |
| 按钮说明 | `https://docs.example.com/components/button` |
| 按钮预览 | `https://docs.example.com/preview/#/pages/button/index` |
| 标签预览 | `https://docs.example.com/preview/#/pages/tag/index` |

## 如何新增一个组件

假设你现在开发了一个步骤条组件 HSteps。
只需要完成以下五步。

### 1. 放入组件源码

```text
demo/src/components/HSteps.vue
```

### 2. 创建示例页面

```text
demo/src/pages/steps/index.vue
```

### 3. 注册 pages.json

在 pages 数组中增加：

```json
{
  "path": "pages/steps/index",
  "style": {
    "navigationBarTitleText": "Steps 步骤条"
  }
}
```

### 4. 编写组件文档

增加组件说明文档`docs/components/steps.md`

### 5. 注册菜单

在 config.mjs 中增加：

```
{
  text: 'Steps 步骤条',
  link: '/components/steps'
}
```

## 运行效果图

<img src="./assets/03-01.png" alt="" style="width: 100%; height: auto;">