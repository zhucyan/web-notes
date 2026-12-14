# webpack工程执行npm run dev发生了什么

> 从执行npm run dev开始，以一个Vue + Webpack + webpack-dev-server 工程为例，深入了解下webpack工程到底做了什么事情。

## 整体执行流程

<img src="./assets/02-1.png" alt="" style="width: 100%; height: auto;">

## 第一阶段：npm run dev 做了什么？

### 1. 查找 package.json 中的 scripts

假设项目结构如下：

```text
my-project/
├── node_modules/
├── public/
│   └── index.html
├── src/
│   ├── main.js
│   ├── App.vue
│   └── components/
├── package.json
└── webpack.config.js

```

package.json 中配置：

```text

{
  "scripts": {
    "dev": "webpack serve --mode development",
    "build": "webpack --mode production"
  }
}

```

当执行：

```bash
npm run dev
```

npm 会找到对应的 scripts.dev，然后通过 Shell 执行：

```bash
webpack serve --mode development
```

如果还定义了 predev 和 postdev，npm 会按照以下顺序执行：

```bash
predev → dev → postdev
```

### 2.为什么没有全局安装 Webpack，也能执行 webpack 命令？

因为 npm 在执行 scripts 时，会临时将项目中的：

```bash
node_modules/.bin
```

添加到当前脚本的 PATH 环境变量中。

因此，Webpack 不需要全局安装。

<img src="./assets/02-2.png" alt="" style="width: 100%; height: auto;">

Windows 下通常通过 webpack.cmd 等命令包装文件启动。  
**本质上，Webpack 是一个运行在 Node.js 环境中的 JavaScript 程序。**   
**npm 本身并不负责编译代码，它只是负责找到并执行相应的脚本。**

## 第二阶段：Webpack 初始化

### 1. 加载 webpack.config.js

Webpack CLI 启动后，会查找并加载 Webpack 配置文件。

以 Vue 3 工程为例：

```javascript
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { VueLoaderPlugin } = require('vue-loader');

module.exports = {
  mode: 'development',

  entry: './src/main.js',

  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
    publicPath: '/'
  },

  devtool: 'eval-cheap-module-source-map',

  module: {
    rules: [
      {
        test: /\.vue$/,
        loader: 'vue-loader'
      },
      {
        test: /\.js$/,
        exclude: /node_modules/,
        loader: 'babel-loader'
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },

  plugins: [
    new VueLoaderPlugin(),
    new HtmlWebpackPlugin({
      template: './public/index.html'
    })
  ],

  devServer: {
    port: 8080,
    hot: true,
    open: true,
    historyApiFallback: true
  }
};

```

Webpack 会根据配置确定以下内容：

|配置项|	作用|
| --- | --- |
|entry|	从哪个文件开始构建|
|output|	编译产物的输出规则|
|plugins|	如何扩展 Webpack 构建能力|
|resolve|	如何查找和解析模块|
|module.rules	|不同类型文件如何转换|
|optimization|	如何优化构建产物|
|devtool|	如何生成 Source Map|
|devServer|	如何提供本地开发服务|
|mode|	使用哪种构建模式及默认优化策略|

### 2. 创建 Compiler 对象

Webpack 内部有两个非常重要的核心对象：
- `Compiler`： 负责管理整个 Webpack 构建过程。
- `Compilation`： 负责管理某一次具体的编译过程。

<img src="./assets/02-3.png" alt="" style="width: 100%; height: auto;">

|对比项	| Compiler|	Compilation|
| --- | --- | --- |
|生命周期|	整个构建运行周期|	单次编译周期|
|创建次数|	通常一次	|每次重新编译创建|
|主要职责|	控制构建流程	|处理具体构建任务|
|管理内容|	配置、插件、文件监听|	模块、依赖、Chunk、Assets|
|典型 | Hooks|	compile、make、done	buildModule、seal、processAssets|

### 3. 初始化 Plugin

Webpack 使用 Tapable 实现了一套基于 Hooks 的插件机制。  
在创建 Compiler 的过程中，会调用配置中插件的 apply 方法，将插件逻辑注册到不同的生命周期钩子中。  
简化理解：   

```javaScript
const compiler = new Compiler(options);

options.plugins.forEach(plugin => {
  plugin.apply(compiler);
});
```

例如，我们自己实现一个简单的 Webpack 插件：

```javaScript

class BuildLogPlugin {
  apply(compiler) {
    compiler.hooks.compile.tap('BuildLogPlugin', () => {
      console.log('开始编译');
    });

    compiler.hooks.done.tap('BuildLogPlugin', () => {
      console.log('编译结束');
    });
  }
}

```

在配置文件中使用：

```javaScript

plugins: [
  new BuildLogPlugin()
]

```

之后每次编译时，Webpack 就会在对应的生命周期执行我们注册的方法。

Webpack 的很多内置功能同样是通过插件机制实现的。

## 第三阶段：Webpack 开始编译

这是整个 Webpack 最核心的部分。  
Webpack 本质上是一种`静态模块打包工具（Static Module Bundler）`，其核心工作就是分析模块之间的依赖关系，并将这些模块组织成浏览器可以加载执行的资源。

### **1. 从 Entry 入口开始**

假设入口文件为：  

```javaScript
// src/main.js

import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './styles/index.css';

createApp(App)
  .use(router)
  .mount('#app');
```

Webpack 首先处理` main.js`，通过模块解析找到它依赖的其他模块，然后继续递归处理这些模块的依赖。

<img src="./assets/02-4.svg" alt="" style="width: 100%; height: auto;">

Webpack 并不是简单地扫描 src 目录下的所有文件进行打包。   
例如，你在项目中创建了一个 test.js，但没有任何模块引用它，那么通常它不会进入最终的打包产物。

### **2. Resolve 模块路径解析**

当 Webpack 遇到：

```javaScript
import App from './App.vue';
import axios from 'axios';
import utils from '@/utils';

```

它需要先确定这些模块的真实文件位置。

Webpack 内部主要通过 enhanced-resolve 完成模块路径解析。

不同类型的模块有不同的解析方式：

|导入方式|	解析方式|
|--- | --- |
|./App.vue|	相对于当前文件查找|
|../utils.js	|向上一级目录查找|
|axios|	按模块解析规则查找 node_modules 等目录|
|@/utils	|根据 alias 别名解析|
|./utils|	根据 extensions 等规则补全路径|

例如：

```javascript
resolve: {
  extensions: ['.js', '.vue', '.json'],

  alias: {
    '@': path.resolve(__dirname, 'src')
  }
}
```

那么：  

```javascript
import utils from '@/utils';
```

就可能被解析为：   

```text
项目目录/src/utils.js
```

第三方 npm 包的入口解析，还涉及 package.json 中的 exports、main、module、browser 等字段，以及 Webpack 的解析配置。

### **3. Loader：转换源代码**


**Webpack 无法直接按照 JavaScript 模块的方式处理所有类型的源代码**，例如 Vue 单文件组件、TypeScript、Less、Sass 等。 

这就需要 Loader。

假设有这样一个 Vue 组件：

```vue
<template>
  <div class="title">{{ message }}</div>
</template>

<script>
export default {
  data() {
    return {
      message: 'Hello Webpack'
    };
  }
};
</script>

<style scoped>
.title {
  color: red;
}
</style>
```

Webpack 通过 `vue-loader` 对单文件组件进行拆分和转换，并为不同代码块生成相应的模块请求。

<img src="./assets/02-5.png" alt="" style="width: 100%; height: auto;">

常见 Loader 的职责：

|Loader|	作用|
| --- | --- |
|vue-loader	|处理 Vue 单文件组件|
|babel-loader	|JavaScript 语法转换|
|ts-loader|	TypeScript 转换|
|css-loader|	解析 CSS、@import、url() 等|
|style-loader|	在运行时将样式注入页面|
|less-loader|	Less 转换为 CSS|
|sass-loader	|Sass/SCSS 转换为 CSS|
|postcss-loader	|CSS 后处理，例如添加浏览器前缀|

**Loader 的执行顺序**

例如：

```javascript
{
  test: /\.less$/,
  use: [
    'style-loader',
    'css-loader',
    'postcss-loader',
    'less-loader'
  ]
}
```

普通 Loader 的转换阶段按照从右到左的顺序执行。

```text
index.less      原始 Less 文件
           ↓
less-loader     Less 转换为 CSS 
            ↓
postcss-loader  CSS 后处理
            ↓
css-loader      CSS 转换为模块
            ↓
style-loader    生成运行时样式注入代码

```

### **4. AST 抽象语法树分析**

Loader 完成相应的源代码转换后，对于 JavaScript 模块，Webpack 会进一步解析代码，生成 AST（Abstract Syntax Tree）。

例如：

```javascript
import { add } from './utils.js';

const result = add(1, 2);
```

生成的 AST 简化结构如下：

<img src="./assets/02-6.svg" alt="" style="width: 100%; height: auto;">


Webpack 主要通过 Acorn 等内部解析机制处理 JavaScript AST，并识别：
- ES Module 的 import、export。
- CommonJS 的 require()。
- 动态导入 import()。
- 模块使用了哪些导出。
- 模块之间的依赖关系。
- 可用于优化的静态信息。

这里需要区分 Babel 和 Webpack：

|工具|	AST 的主要用途|
|--- |--- |
|Babel|	分析和转换 JavaScript 语法|
|Webpack	|分析模块依赖、模块代码生成及优化|
|Vue Compiler|	将 Vue 模板转换为渲染函数|

**三者都可能涉及 AST，但解决的是不同的问题。**

### **5. 递归构建 ModuleGraph**

Webpack 不断重复以下过程：

```text
模块路径解析
    ↓
读取文件
    ↓
Loader 转换
    ↓
解析模块、收集依赖
    ↓
将依赖加入构建流程
    ↓
继续处理依赖模块

```

直到构建完成当前入口所需要的整个模块依赖图。


## 第四阶段：生成 Chunk 和 Bundle

当模块依赖分析完成后，Webpack 并不会直接将所有代码简单拼接成一个文件。

它还需要根据入口、动态导入、代码分割规则等组织模块，形成不同的 Chunk。

### 1. Module、Chunk、Bundle 的区别


<img src="./assets/02-7.png" alt="" style="width: 100%; height: auto;">

|**概念**|	**含义**|
| --- | --- |
|Module	Webpack |中的模块构建单元|
|ModuleGraph	|模块之间的依赖关系|
|Chunk|	为代码生成和加载而组织的一组模块|
|ChunkGraph	Chunk |与模块等对象的关联关系|
|Bundle	|最终生成的打包文件|
|Asset	|最终输出的资源，包括 JS、CSS、图片、HTML 等|

**一个 Chunk 可以生成多个 Asset，例如一个 JS 文件和一个提取后的 CSS 文件。**

### 2. 动态 import 为什么可以实现按需加载？

例如 Vue Router 中：

```javascript
const routes = [
  {
    path: '/home',
    component: () => import('./views/Home.vue')
  },
  {
    path: '/user',
    component: () => import('./views/User.vue')
  }
];
```

Webpack 在编译阶段识别到动态 import()，通常会创建异步 Chunk。

最终可能生成：

```text
main.js
home.js
user.js
```

浏览器首次进入页面时，不需要立即加载所有路由页面的代码。

只有访问相应路由时，Webpack Runtime 才会请求对应的异步资源。

需要注意：**按需加载不等于按需编译。** Webpack 默认仍然会在构建阶段处理这些可静态分析的异步模块，只是在浏览器运行阶段延迟加载它们。

### 3. Webpack 打包后的代码是什么样的？

假设我们有两个模块：

```javascript
// utils.js
export function add(a, b) {
  return a + b;
}
```

```javascript
// main.js
import { add } from './utils';

console.log(add(1, 2));
```

Webpack 打包后的代码可以简化理解为：

```javascript
// main.js
(function () {
  // 1. 模块集合
  const modules = {
    './src/utils.js': function (module, exports, require) {
      exports.add = function (a, b) {
        return a + b;
      };
    },

    './src/main.js': function (module, exports, require) {
      const { add } = require('./src/utils.js');

      console.log(add(1, 2));
    }
  };

  // 2. 模块缓存
  const cache = {};

  // 3. 实现模块加载器
  function __webpack_require__(moduleId) {
    if (cache[moduleId]) {
      return cache[moduleId].exports;
    }

    const module = {
      exports: {}
    };

    cache[moduleId] = module;

    modules[moduleId](
      module,
      module.exports,
      __webpack_require__
    );

    return module.exports;
  }

  // 4. 执行入口模块
  __webpack_require__('./src/main.js');
})();
```

以上是原理示例，并非真实 Webpack 5 的完整输出。实际 ESM 模块还涉及导出 getter、live bindings、Runtime Modules 等机制。

Webpack 实际上在打包产物中实现了一套模块运行机制：
- 模块定义。
- 模块加载。
- 模块缓存。
- 模块导入导出。
- 异步 Chunk 加载。
- 热更新机制。
这部分通常被称为 Webpack Runtime。

因此，Webpack 不只是代码转换和文件合并，还解决了模块在目标运行环境中如何组织、加载和执行的问题。

## 第五阶段：编译产物写入内存

正常执行生产环境打包：

```bash
npm run build
```

一般会在磁盘上生成：

```text
dist/
├── index.html
├── main.js
├── vendors.js
└── images/
```

但是执行：
```bash
npm run dev
```

你会发现，即使浏览器已经可以正常访问页面，项目下也不一定存在 dist 目录。为什么？

因为 webpack-dev-server 使用 webpack-dev-middleware，通常会将编译产物输出到内存文件系统中，而不是物理磁盘。Webpack 5 生态中通常使用 memfs 实现这一能力。

<img src="./assets/02-8.png" alt="" style="width: 100%; height: auto;">

这样做的好处是减少磁盘 I/O，并避免每次修改代码都在磁盘上产生大量临时文件。

如果希望开发环境也生成实际的磁盘文件，可以配置：

```javascript
devServer: {
  devMiddleware: {
    writeToDisk: true
  }
}
```

## 第六阶段：启动本地 HTTP 服务

### 1. webpack-dev-server 到底是什么？

需要区分以下几个工具的职责：

|工具	|核心职责|
| --- | --- |
|webpack	|模块编译、打包|
|webpack-cli	|命令行参数解析、配置加载|
|webpack-dev-server|	本地 HTTP 服务、热更新通信、代理等|
|webpack-dev-middleware	|管理开发环境编译及提供编译产物|
|memfs	|内存文件系统|

Webpack 本身主要负责构建代码，而 webpack-dev-server 则负责开发环境下的服务能力。

其内部使用 Node.js HTTP 服务及 Express 等相关机制组织中间件。

整体可以简化理解为：

```javascript
const webpack = require('webpack');
const WebpackDevServer = require('webpack-dev-server');
const config = require('./webpack.config.js');

// 创建 Webpack 编译器
const compiler = webpack(config);

// 创建开发服务器
const server = new WebpackDevServer(
  config.devServer,
  compiler
);

// 启动服务
server.start();
```

### 2. 浏览器如何获取内存中的文件？

当浏览器访问：`http://localhost:8080`

会发生如下过程：

<img src="./assets/02-9.svg" alt="" style="width: 100%; height: auto;">

### 3. devServer.proxy 为什么可以解决开发环境跨域？

例如：

```javascript
devServer: {
  proxy: [
    {
      context: ['/api'],
      target: 'https://api.example.com',
      changeOrigin: true
    }
  ]
}
```

前端发起请求：

```javascript
axios.get('/api/user');
```

<img src="./assets/02-10.png" alt="" style="width: 100%; height: auto;">

浏览器实际请求的是同源的 localhost:8080，然后由 Node.js 服务将请求转发至后端。

由于浏览器的同源策略不会限制普通服务端之间的 HTTP 请求，因此可以避免开发环境中的浏览器跨域问题。

它与生产环境 Nginx 反向代理的基本思想类似。

### 4. historyApiFallback 的作用是什么？

Vue Router 使用 History 模式时，例如：`http://localhost:8080/user/list`

如果直接刷新，浏览器会向开发服务器请求 /user/list。  
但服务器并不存在这个实际文件，所以可能返回 404。  
配置：

```javascript
devServer: {
  historyApiFallback: true
}
```
开发服务器会按照回退规则，将符合条件的页面导航请求交给 index.html，然后由 Vue Router 接管路由。

这也是生产环境部署 Vue History 模式时，通常需要在 Nginx 中配置以下内容的原因：


```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

## 第七阶段：浏览器运行 Vue 应用

当浏览器拿到 HTML、JS 等资源后，Webpack 的首次编译工作已经基本完成。

接下来进入浏览器运行阶段。

```html
<!DOCTYPE html>
<html>
  <head>
    <title>Vue App</title>
  </head>
  <body>
    <div id="app"></div>
    <script defer src="/bundle.js"></script>
  </body>
</html>

```

浏览器执行过程：

<img src="./assets/02-11.png" alt="" style="width: 100%; height: auto;">


## 第八阶段：Watch 文件监听与热更新 HMR

这是 npm run dev 与 npm run build 最大的区别之一。执行 npm run dev 后，Node.js 进程并不会退出，而是持续运行开发服务器，并监听相关文件的变化。

Webpack 内部使用 Watchpack 等机制进行文件监听，并利用操作系统的文件监听能力或轮询方式检测变化。

例如修改：

```text
src/components/Header.vue
```

Webpack 检测到文件变化后，会使当前构建失效，创建新的 Compilation，并结合缓存和文件依赖信息重新构建。

通常会复用没有失效的模块构建结果，而不是重新转换所有文件。

但是增量构建不代表只有一个文件参与后续所有处理，Chunk 分析、代码生成、资源输出等阶段仍可能重新执行。

```text
修改 Header.vue,开发者保存组件源代码
        ↓
Watch 检测变化,Webpack 感知相关文件变化
        ↓
     增量编译
        ↓
生成热更新资源,hot-update.json 和 hot-update.js
        ↓
WebSocket 通知(开发服务器通知浏览器新编译已完成)
        ↓
HTTP 请求热更新文件
        ↓
  替换旧模块
        ↓
Vue HMR 机制更新相应组件
```



