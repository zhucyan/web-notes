# ES Module、CommonJS 与 UMD 文章设计

## 目标

在 JavaScript 系列中发布第九篇文章，面向浏览器与构建工具中的前端实践，系统讲解 ES Module（ESM）、CommonJS（CJS）和 UMD 的定位、运行模型、互操作边界，以及循环依赖和 Tree Shaking。

## 读者与写作原则

- 面向已掌握 JavaScript 基础、正在使用 Vite、Webpack 或 npm 依赖的前端开发者。
- 以现代前端应用默认使用 ESM 为主线；CJS 用于解释 npm 生态和旧配置中的真实处境；UMD 明确为兼容多种旧运行环境的发布格式，而不是新项目的默认选择。
- 从浏览器加载和构建产物两种视角解释模块，避免把构建工具的转换行为误写为 JavaScript 语言规范本身。
- 循环依赖必须分别说明 ESM 的实时绑定与初始化时序、CJS 的同步执行与部分导出对象；示例要包含可观察的输出或错误原因。
- Tree Shaking 必须解释静态 `import`/`export` 与副作用分析的前提，说明 `sideEffects`、动态 `import()`、CJS 和顶层副作用会如何影响结果，避免承诺“用了 ESM 就必定零冗余”。

## 文章结构

1. **模块化解决什么问题**：从全局污染、依赖顺序和复用成本引出模块边界。
2. **ES Module：现代前端的默认模块系统**：介绍 `export`/`import`、具名与默认导出、静态模块结构、实时绑定、严格模式、浏览器中的 `type="module"` 和 `import()`。
3. **浏览器与构建工具中的 ESM**：解释浏览器原生 ESM 的模块请求、Vite 开发环境与生产构建的角色，区分源码模块和最终产物。
4. **Tree Shaking：为什么静态结构是前提**：给出可移除导出、顶层副作用、`sideEffects`、CJS 与动态访问的对照；说明需要以最终构建产物验证，而不能只凭语法判断。
5. **CommonJS：同步加载与生态兼容**：讲解 `require`、`module.exports`、`exports`、模块缓存和同步执行，说明它在浏览器项目中多通过构建工具处理。
6. **ESM 与 CJS 互操作**：解释默认导出、具名导出、`module.exports` 覆盖、依赖预构建/转换边界和常见导入失败；建议应用代码保持单一主模块格式。
7. **循环依赖：同一问题，两种观察结果**：以 ESM 和 CJS 的最小双文件示例对比执行顺序、实时绑定、暂时性死区和部分初始化导出；给出提取共享模块、反转依赖和延迟调用的解决策略。
8. **UMD：多环境兼容的历史产物**：拆解 AMD、CJS、全局变量三分支包装，说明面向 CDN script 标签或遗留宿主时的价值，以及新应用通常无需采用它的原因。
9. **选型表与工程清单**：从浏览器原生支持、加载模型、循环依赖、Tree Shaking、目标场景和发布方式对比 ESM、CJS、UMD；以新应用、新库、旧依赖、CDN 发布四类场景给出建议。

## 文件与边界

- 新建：`docs/javascript/09-esm-commonjs-and-umd.md`
- 更新：`.vitepress/config.mts`，在第八篇导航项后添加“ES Module、CommonJS 与 UMD”入口。
- 不修改既有文章；尊重当前 `.vitepress/config.mts` 中已有的未提交导航改动，只增加本次所需条目。
- 只使用 VitePress 标准 Markdown 和 JavaScript 代码块，不增加依赖或配置构建工具。

## 验证

- 核对 ESM、CJS、UMD 示例的语法和文字说明一致，特别是 `exports` 与 `module.exports` 的关系。
- 检查循环依赖的 ESM 示例不把实时绑定误写成值拷贝，也不把 CJS 的部分导出误写成完整初始化。
- 检查 Tree Shaking 章节明确“静态可分析且无副作用”是优化条件，并说明应检查最终构建产物。
- 确认导航链接与新文件名一致，并运行 `npm run docs:build`。
