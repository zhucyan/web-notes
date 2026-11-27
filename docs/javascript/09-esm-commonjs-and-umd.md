# ES Module、CommonJS 与 UMD：前端模块化从原理到工程实践

现在的前端项目几乎都会写 `import`，但依赖安装后仍可能看到 `require`、`module.exports`，发布库时还会遇到 UMD。它们不是同一种语法的不同写法，而是产生于不同运行环境、加载模型和工程目标的模块方案。

本文以浏览器与构建工具中的前端实践为主线：以 ES Module（ESM）为默认选择，理解 CommonJS（CJS）为什么仍在生态中存在，最后把 UMD 放回它擅长的兼容发布场景。循环依赖与 Tree Shaking 会贯穿其中。

::: tip 先记住这张选型地图
写现代前端应用或库源码，优先使用 **ESM**；维护 Node 配置或消费旧包时会遇到 **CJS**；需要让同一份库兼容 AMD、CJS 和传统 `<script>` 全局变量时，再考虑 **UMD**。UMD 是发布包装形式，不能与 ESM、CJS 的加载机制直接画等号。
:::

![ESM、CommonJS 与 UMD 的使用场景对照图](./assets/module-formats.svg)

## 模块化解决什么问题

在没有模块的时代，多个 `<script>` 共享同一个全局作用域；脚本顺序决定依赖是否存在，变量名也容易互相覆盖。

```html
<script src="user.js"></script>
<script src="app.js"></script>
```

如果 `app.js` 依赖 `user.js`，顺序不能反；两个文件都声明 `const config` 也会冲突。模块化将代码拆成具有明确边界的单元：模块内部的声明默认私有，需要共享时显式导出；依赖关系由 `import`、`require` 或构建配置表达。

模块化主要解决三件事：

- **隔离**：避免把每个变量都放进全局对象；
- **依赖管理**：让运行时或构建工具知道“谁依赖谁”；
- **复用与拆分**：按功能组织代码，并在需要时按模块或代码块加载。

模块不是天然等同于“一个文件”。文件是最常见的承载方式；真正的模块是带有导入、导出、加载、链接和执行规则的单元。

理解后文时，可以始终追问三个问题：**依赖何时确定？模块何时执行？导入方拿到的是绑定，还是导出对象？** 这三个问题能解释大多数互操作、循环依赖和构建优化现象。

## ES Module：现代前端的默认模块系统

ESM 是 JavaScript 语言标准中的模块系统。浏览器可原生理解它，现代打包工具也能基于它做静态分析，因此新前端应用与新库通常应优先使用 ESM。

### 导出与导入

具名导出适合一个模块提供多个明确能力；默认导出适合模块只有一个主要值。两种形式可以共存，但团队应保持清晰、稳定的导出约定。

```javascript
// format.js
export function upper(value) {
  return String(value).toUpperCase();
}

export const locale = "zh-CN";

export default function formatName(name) {
  return upper(name.trim());
}
```

```javascript
// app.js
import formatName, { locale, upper as toUpper } from "./format.js";

console.log(formatName(" ada "));
console.log(locale, toUpper("web notes"));
```

导入的名字必须与具名导出的名字匹配，除非使用 `as` 改名；默认导入的本地变量名可以自行决定。

> **阅读提示**：上面的两个代码块代表两个文件。浏览器原生运行时，请用 `type="module"` 加载入口 `app.js`，并确保相对导入路径指向实际文件。

### 静态结构、实时绑定与严格模式

ESM 的静态 `import` 和 `export` 只能出现在模块顶层，并要求可静态分析的模块标识符。引擎或构建工具可以在执行用户代码前先发现模块依赖图、建立导出绑定，再按规则执行模块。

导入的不是“当时值的拷贝”，而是**只读的实时绑定（live binding）**：导出模块更新绑定后，导入方可以观察到新值；导入方不能为该名字重新赋值。

```javascript
// counter.js
export let count = 0;

export function increment() {
  count += 1;
}
```

```javascript
// app.js
import { count, increment } from "./counter.js";

increment();
console.log(count); // 1
```

如果随后再次调用 `increment()`，同一处 `count` 会读到 `2`。这里变化的是导出模块中的绑定；导入方执行 `count = 10` 会报错。**实时绑定不意味着对象被冻结**：若导出的是对象，导入方仍可能修改其属性。

模块也天然处于严格模式，并有独立的模块作用域；顶层 `this` 不再等同于传统脚本中的 `window`。这些差异是从经典 `<script>` 迁移到模块时需要特别留意的行为变化。

::: warning “静态”说的是依赖声明，不是下载一定同步
静态 `import` 让工具在执行前知道依赖关系；浏览器获取模块文件仍通过网络进行。动态 `import()` 则把“何时发起这段依赖的加载”交给运行中的代码决定。
:::

### 浏览器原生 ESM 与动态 `import()`

在 HTML 中，把入口脚本标记为模块：

```html
<script type="module" src="/src/main.js"></script>
```

浏览器会从入口出发解析并请求静态依赖形成的模块图。模块脚本默认延后执行，无需再额外添加 `defer`；同一环境内，同一模块通常只执行一次。

静态导入适合初始依赖；当某段功能只在用户触发后需要时，使用返回 Promise 的动态 `import()`：

```javascript
async function openChart() {
  const { renderChart } = await import("./chart.js");
  renderChart();
}
```

动态导入是运行到该表达式时才开始的异步加载入口，因此常用于路由级或功能级代码分割。它并不会自动让所有代码变小：能否分块、分块大小以及是否复用，仍取决于依赖图和构建配置。

> 在浏览器中直接使用 ESM 时，相对路径通常需要写出文件扩展名，例如 `./chart.js`；裸模块标识符如 `"lodash"` 则需要 import map 或构建工具参与解析。

## 浏览器与构建工具中的 ESM

“项目源码使用 ESM”与“最终部署给浏览器的文件保持一模一样”是两件事。

开发阶段，Vite 会以 ESM 为中心向浏览器提供源码模块，并对 npm 依赖进行处理；其依赖预构建可将 CommonJS 或 UMD 依赖转换为 ESM 形式。生产阶段，构建器会根据模块图做转换、压缩、代码分割和依赖优化，产物可能是一个或多个带 hash 的 chunk。

因此调试模块问题时要先分层判断：

| 层次 | 应关注的问题 |
| --- | --- |
| 浏览器原生 ESM | `type="module"`、URL、CORS、模块路径、import map |
| 源码与开发服务器 | 别名、依赖预构建、插件转换、HMR |
| 生产构建产物 | chunk 划分、压缩、Tree Shaking、目标浏览器兼容性 |

不要把 Vite 的 `import.meta.glob`、路径别名或自动转换 CJS 的结果当成 JavaScript 标准的一部分；它们是构建工具提供的工程能力。

例如 `import { useState } from "react"` 在 Vite 开发服务器中可工作，不能据此推断浏览器直接打开同一源码文件也能解析 `"react"`。两者之间还有 npm 包解析和依赖预构建这层工具能力。

## Tree Shaking：为什么静态结构是前提

Tree Shaking 指构建阶段通过模块依赖图移除确定不会被使用、且移除后不会改变可观察行为的代码。它不是一个“运行时自动清理器”，也不是只要使用 ESM 就必然生效。

### 可以被移除的导出

下面的 `app.js` 只使用 `add`。在生产优化开启、且构建器确认没有副作用的条件下，`debugMath` 通常可以不进入最终产物。

```javascript
// math.js
export function add(a, b) {
  return a + b;
}

export function debugMath(value) {
  console.debug("math", value);
}
```

```javascript
// app.js
import { add } from "./math.js";

console.log(add(1, 2));
```

这是 ESM 的优势：`import { add }` 和 `export function debugMath` 在构建前就具有稳定的语法结构，工具可以直接建立“使用了什么”的图，而不必真的执行模块。

```text
入口 app.js → 使用 math.js 的 add → 保留 add
                         └→ 未使用 debugMath → 满足安全条件时移除
```

这里的“安全条件”很重要：如果删除代码会改变模块初始化、全局状态或其他可观察行为，构建器就不能只凭“没有导入这个名字”作决定。

### 顶层副作用与 `sideEffects`

只要模块顶层存在可观察副作用，工具就必须谨慎保留模块执行。下面模块即使没有使用 `track`，导入它也会输出日志；真实项目中的副作用还可能是注册 polyfill、注入 CSS、修改全局配置或注册自定义元素。

```javascript
// analytics.js
console.log("analytics initialized");

export function track(name) {
  navigator.sendBeacon("/events", name);
}
```

库可以在 `package.json` 中声明哪些文件有副作用，帮助构建器判断“整个未使用模块能否删除”：

```json
{
  "sideEffects": ["./src/polyfills.js", "*.css"]
}
```

`"sideEffects": false` 不是性能魔法，而是一项承诺：未使用的文件可以安全丢弃。若把实际有副作用的 polyfill 或 CSS 标成无副作用，功能可能在生产环境被错误移除。

### 动态导入和 CommonJS 的优化边界

`import()` 是显式的异步边界，构建工具通常会将其创建为可延迟加载的 chunk；它更适合“何时加载”的优化。静态导入更容易做“是否使用”的分析。

CommonJS 则允许运行时计算依赖和修改导出对象：

```javascript
const name = getPluginName();
const plugin = require(`./plugins/${name}`);
```

这里的真实依赖集合直到执行时才确定。构建器可能需要保守地包含更多文件，或根本无法完整分析；即使某些工具能转换简单 CJS，也不应把它当成与 ESM 同等可靠的 Tree Shaking 前提。最终是否移除了代码，应检查生产构建的 chunk 和分析报告，而不是只看源码写了 `export`。

## CommonJS：同步加载与生态兼容

CommonJS 最初为服务器端 JavaScript（尤其 Node.js）设计。它以同步的 `require()` 取得模块导出，并用 `module.exports` 描述最终导出值。

### `require`、`module.exports` 与 `exports`

```javascript
// user.cjs
const prefix = "user";

exports.getName = () => "Ada";
module.exports.version = 1;
```

在模块执行开始时，`exports` 只是 `module.exports` 的一个局部别名。给 `exports.x` 添加属性，等同于给当前导出对象添加属性；但给 `exports` 整体重新赋值，只是改变本地变量，并不会替换最终导出。

可以把初始关系记作 `exports ──→ {}` 与 `module.exports ──→ {}`，两条引用指向同一个对象。执行 `module.exports = newValue` 后，只有后者改指向新值。

```javascript
// user.cjs
exports.getName = () => "Ada";
module.exports.version = 1;

// 覆盖 module.exports 后，exports 不再指向最终导出对象。
module.exports = { getName: () => "Grace" };
```

因此上例最终只有 `{ getName }`；先前写入旧对象的 `version` 不再被导出。若要整体替换导出，请直接赋值给 `module.exports`。

`require()` 第一次加载模块时会执行模块并缓存结果；后续对相同已解析模块的加载通常复用缓存。这既减少重复工作，也解释了为什么模块级可变状态会在多个调用方之间共享。

### 缓存与浏览器中的 CJS

CJS 的同步加载模型很适合本地文件系统，但浏览器加载依赖通常涉及网络请求。浏览器并不能原生执行 `require()` 并解析 `node_modules`；在前端项目中遇到 CJS 依赖时，通常由 Vite、Webpack、Rollup 插件等在开发或构建阶段转换、预构建或打包。

所以，下面的代码能否在浏览器项目中工作，不取决于浏览器“支持 CJS”，而取决于所用工具链是否处理了它：

```javascript
const legacyPackage = require("legacy-package");
legacyPackage.run();
```

应用源码优先 ESM；仅在 Node 配置、旧依赖或明确要求 CJS 的宿主中使用 CJS，能减少模块系统混用带来的歧义。

## ESM 与 CJS 的互操作

现实项目常需要从 ESM 导入 CJS 包。Node.js 中 CJS 的 `module.exports` 会作为默认导出提供；一些常见的命名导出模式还可能被静态分析为具名导出，但这不是所有运行时和构建转换都必须提供的保证。

下例假定 `legacy-package` 的 `module.exports` 是带有 `run` 方法的对象：

```javascript
import legacyPackage from "legacy-package";

legacyPackage.run();
```

对于第三方 CJS 包，优先按该包文档和实际类型定义选择导入方式；不要仅因为某个构建环境支持 `import { run } from "legacy-package"`，就假设在 Node、测试工具和另一套打包器中都等价。

还要留意两条边界：

- ESM 中没有天然的 `require`、`exports` 和 `module.exports`；必要时应使用运行时提供的兼容 API，而不是混写语法。
- 由工具将 CJS 转成 ESM 后，具名导出可能是推断结果；CJS 后续给 `module.exports` 添加的属性也未必能表现为 ESM 的实时具名绑定。

互操作是过渡手段，不是项目内部长期随意混用两套模块系统的理由。

## 循环依赖：同一问题，两种观察结果

当 A 依赖 B、B 又依赖 A 时，就形成循环依赖。它不是语法错误；关键在于模块执行期间是否读取了对方尚未初始化的值。ESM 和 CJS 都能遇到循环，但暴露出的行为不同。

![ESM 与 CommonJS 循环依赖时的读取结果对照图](./assets/circular-dependencies.svg)

### ESM：绑定先建立，读取仍受初始化时序约束

ESM 会先为整张依赖图建立导入导出绑定，再开始执行模块。下面是一个安全循环：`b.mjs` 只定义函数，不在初始化时读取 `a`；`a.mjs` 初始化 `a` 后才调用 `getB()`。

```javascript
// a.mjs
import { getB } from "./b.mjs";

export const a = "A";
console.log(getB()); // "B can read A"
```

```javascript
// b.mjs
import { a } from "./a.mjs";

export function getB() {
  return `B can read ${a}`;
}
```

但“绑定已建立”不等于“值已初始化”。若 `b.mjs` 在顶层立即读取 `a`，而 `a.mjs` 尚未执行到 `export const a = "A"`，会触发暂时性死区（TDZ）错误：

```javascript
// b.mjs：不要这样做
import { a } from "./a.mjs";
console.log(a); // 可能抛出 ReferenceError：a 尚未初始化
```

因此 ESM 循环依赖需要关注初始化顺序和顶层副作用，而不是把导入当作值复制。

在这个例子中，以 `a.mjs` 为入口时，会先执行它的依赖 `b.mjs`；`b.mjs` 顶层读取 `a` 便会触发错误。入口和依赖路径可能影响执行顺序，所以排查时要从实际入口沿模块图推演。

### CommonJS：可能拿到部分导出对象

CJS 在执行 `require()` 时同步运行目标模块。若目标模块又 `require()` 回来，为避免无限递归，运行时会把当前模块**当时已有的导出对象**交给对方；它可能只包含一部分属性，甚至是空对象。

```javascript
// a.cjs
exports.a = "A";
const b = require("./b.cjs");
exports.b = b.b;
```

```javascript
// b.cjs
const a = require("./a.cjs");
console.log(a); // { a: "A" }，此时 a.cjs 尚未完成
exports.b = "B";
```

若 `a.cjs` 在设置 `exports.a` 前就先 `require("./b.cjs")`，`b.cjs` 可能拿到 `{}`。因此 CJS 循环的 bug 常表现为 `undefined` 属性、初始化顺序意外或在开发环境偶现的状态差异。

### 如何消除或控制循环依赖

循环并不一定要立即消灭，但它常提示模块职责耦合过紧。优先考虑以下方式：

1. **提取第三个共享模块**：把类型、常量、纯函数放到 `shared.js`，让 A、B 单向依赖它。
2. **反转依赖**：由上层组合 A 和 B，通过参数、回调或接口注入协作对象，而不是让底层模块互相导入。
3. **推迟读取**：把对另一模块值的读取放在函数调用、事件处理或显式初始化阶段，并确保两边已经完成初始化。

如果循环只存在于类型层或纯函数层，通常容易拆开；若模块必须共享可变单例状态，更应先重新审视状态归属。

## UMD：多环境兼容的历史产物

UMD（Universal Module Definition）不是语言标准模块系统，而是一种包装约定：同一份库在 AMD、CJS 或没有模块加载器的全局环境中都能使用。

```javascript
(function (root, factory) {
  if (typeof define === "function" && define.amd) {
    define([], factory); // AMD，例如 RequireJS
  } else if (typeof module === "object" && module.exports) {
    module.exports = factory(); // CommonJS
  } else {
    root.LegacyWidget = factory(); // <script> 全局变量
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  return { mount() {} };
});
```

它解决的是“同一个库要兼容多种旧宿主”的发布问题。今天如果库的用户只能通过 CDN 的传统 `<script>` 标签使用全局变量，UMD 仍可能有价值；但现代应用源码通常不应手写 UMD，也不应为了“万能”而优先发布它。ESM 的静态结构、原生浏览器支持和优化空间更适合作为现代默认产物。

例如以传统脚本方式加载该产物后，可以通过 `globalThis.LegacyWidget.mount()` 调用；在 CJS 环境中，调用方则得到 `module.exports`。这两个入口来自同一份包装代码，但遵循各自宿主的加载规则。

## ESM、CJS、UMD 选型对照

| 维度 | ESM | CJS | UMD |
| --- | --- | --- | --- |
| 核心语法 | `import` / `export` | `require` / `module.exports` | 包装函数，按环境分支 |
| 加载模型 | 静态依赖图；动态 `import()` 可异步扩展 | `require()` 同步执行 | 取决于 AMD、CJS 或全局分支 |
| 浏览器原生使用 | 支持 `type="module"` | 不支持，通常需要工具转换 | 可作为传统 `<script>` 全局包使用 |
| Tree Shaking | 静态分析基础最好 | 通常受动态导出/加载限制 | 通常不适合作为现代源码优化边界 |
| 循环依赖 | 实时绑定，受初始化时序与 TDZ 约束 | 可能返回部分导出对象 | 取决于实际进入的加载器分支 |
| 推荐前端用途 | 新应用与新库的首选 | 兼容旧 npm 生态、Node 配置 | 明确要求兼容传统 CDN/旧宿主时发布 |

## 前端工程实践清单

- 新应用和组件库源码优先使用 ESM，建立稳定的公共导出入口。
- 不要为了“方便”在一个功能目录中同时随意混用 `import` 和 `require`；先明确运行时与构建边界。
- 对只在交互后需要的重模块使用 `import()`，并为加载态、失败态和预加载策略做产品级设计。
- 把模块顶层副作用降到最少；维护库时准确声明 `sideEffects`，但不要误标 CSS、polyfill 或注册模块。
- 用生产构建产物、bundle analyzer 和真实性能指标验证 Tree Shaking，不把源码形态当作结论。
- 将循环依赖视为架构信号：先检查共享状态和职责边界，再决定是否可以安全延迟读取。
- 发布库时根据真实消费环境提供 ESM、必要的 CJS 兼容或 UMD；不要让旧格式拖累所有现代用户。

## 总结

ESM 是浏览器与现代前端工具链共同支持的默认模块系统：静态结构让依赖管理、代码分割与 Tree Shaking 更可靠。CJS 仍是 npm 与 Node 生态的重要历史资产，但在浏览器项目中主要由工具链兼容。UMD 则服务于 AMD、CJS 和传统全局脚本并存的发布场景。

无论选择哪种格式，都应回到模块图本身：谁依赖谁、何时执行、是否有副作用、循环中读取的是不是已初始化的值。把这些问题想清楚，才能既避免模块互操作陷阱，也让构建优化真正发生。

## 参考资料

- [MDN：JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
- [MDN：import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import)
- [Vite：Features](https://vite.dev/guide/features)
- [Vite：Dependency Pre-Bundling](https://vite.dev/guide/dep-pre-bundling)
- [Webpack：Tree Shaking](https://webpack.js.org/guides/tree-shaking/)
- [Node.js：CommonJS modules](https://nodejs.org/api/modules.html)
- [Node.js：ECMAScript modules](https://nodejs.org/api/esm.html)
- [UMD 项目：通用模块定义模式](https://github.com/umdjs/umd)
