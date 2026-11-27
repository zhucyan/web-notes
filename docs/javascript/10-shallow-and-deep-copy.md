# JavaScript 深拷贝与浅拷贝：从引用共享到方法选择

修改一份表单草稿，却意外改动了原始数据；复制数组后，里面的对象仍一起变化。这类问题通常不是“赋值失效”，而是多个变量仍指向同一个对象。理解引用如何共享，再决定复制到哪一层，比记住某个“万能深拷贝函数”更有用。

本文先从实际问题出发，区分赋值、浅拷贝和深拷贝，再比较几种常用做法及其边界。

## 为什么会出现深浅拷贝问题

JavaScript 中，数字、字符串、布尔值等原始值在赋值时传递值；对象和数组在赋值时，两个变量会引用同一个对象。

```javascript
const original = {
  name: "Ada",
  settings: { theme: "light" },
};

const draft = original;
draft.settings.theme = "dark";

console.log(original.settings.theme); // "dark"
console.log(draft === original); // true
```

这里没有发生对象拷贝。`original` 与 `draft` 是两条指向同一对象的引用：

```text
original ─┐
          ├──→ { name: "Ada", settings: ──→ { theme: "light" } }
draft ────┘
```

如果产品需要“编辑草稿，点保存后才更新原数据”，直接赋值就会让草稿和原数据互相牵连。解决这个问题，需要先明确要隔离哪一层对象。

> `const` 只限制变量不能重新赋值，不会冻结变量指向的对象。因此 `const draft = original` 不会阻止 `draft.settings.theme = "dark"`。

## 浅拷贝：新建外层，内层仍可共享

浅拷贝会创建新的外层对象或数组，但其中的嵌套对象仍沿用原来的引用。

```javascript
const original = {
  name: "Ada",
  settings: { theme: "light" },
};

const copy = { ...original };

console.log(copy === original); // false：外层已分开
console.log(copy.settings === original.settings); // true：内层仍共享

copy.name = "Grace";
console.log(original.name); // "Ada"

copy.settings.theme = "dark";
console.log(original.settings.theme); // "dark"
```

也可以这样观察两种拷贝的差异：

```text
浅拷贝：original ─→ 外层 A ─┐
                           ├─→ 同一个 settings 对象
          copy ─────→ 外层 B ─┘

深拷贝：original ─→ 外层 A ─→ settings A
          copy ─────→ 外层 B ─→ settings B
```

常见的浅拷贝写法包括：

| 数据 | 常见写法 | 说明 |
| --- | --- | --- |
| 对象 | `{ ...obj }`、`Object.assign({}, obj)` | 复制外层的可枚举自有属性的值；嵌套对象仍共享 |
| 数组 | `[...arr]`、`arr.slice()`、`Array.from(arr)` | 创建新数组；数组元素如果是对象，仍共享该对象 |

```javascript
const rows = [{ id: 1, done: false }];
const copiedRows = [...rows];

copiedRows[0].done = true;
console.log(rows[0].done); // true
```

浅拷贝并不意味着“做错了”。如果只修改第一层，或有意让未修改的子对象继续共享，浅拷贝通常更直接，也避免无谓地复制整棵对象树。

## 深拷贝：让可变的嵌套数据也分开

深拷贝的目标是复制对象图中的嵌套可变数据，使修改副本不会意外影响原对象。对于普通嵌套对象，至少应满足：

```javascript
const original = { settings: { theme: "light" } };
const copy = structuredClone(original);

console.log(copy === original); // false
console.log(copy.settings === original.settings); // false
```

**深拷贝不等于所有内容都能原样复制。** 函数、DOM 节点、类实例、属性描述符、循环引用和共享引用，都会影响具体方法的结果。选方法前，先看输入实际包含什么，以及输出要保留哪些行为。

### 方法一：`structuredClone()`

对普通对象、数组，以及需要保留 `Date`、`Map`、`Set`、循环引用等结构的数据，原生 `structuredClone()` 通常是首选。

```javascript
const original = {
  createdAt: new Date("2024-01-01T00:00:00Z"),
  tags: new Set(["js", "copy"]),
};
original.self = original;

const copy = structuredClone(original);

console.log(copy.createdAt instanceof Date); // true
console.log(copy.tags instanceof Set); // true
console.log(copy.self === copy); // true：循环关系保留下来
console.log(copy.tags === original.tags); // false
```

它基于结构化克隆算法，并不是任意 JavaScript 值的通用复制器：函数和 DOM 节点无法这样克隆，通常会抛出 `DataCloneError`；自定义类实例的原型链、getter/setter、属性描述符等也不能指望原样保留。需要保留类的行为时，应使用该类自己的构造或复制逻辑。

::: tip 可转移对象是另一种需求
`structuredClone(value, { transfer: [...] })` 可以把 `ArrayBuffer` 等可转移资源移交给副本，原资源随后会被分离。只想保留两份可用数据时，不要传 `transfer`。
:::

### 方法二：`JSON.parse(JSON.stringify(value))`

如果数据本来就是要发送给接口的 JSON 数据，序列化再解析是一种简单做法：

```javascript
const original = { user: { name: "Ada" }, scores: [1, 2] };
const copy = JSON.parse(JSON.stringify(original));

copy.user.name = "Grace";
console.log(original.user.name); // "Ada"
```

它适合**确认可用 JSON 表示**的数据，不适合把任意运行时对象当作输入。典型边界如下：

| 输入 | 序列化后的结果 |
| --- | --- |
| `Date` | 通常变成时间字符串，不再是 `Date` 实例 |
| `Map`、`Set` | 默认通常变成 `{}`，集合内容丢失 |
| 对象属性中的 `undefined`、函数、Symbol 值 | 对应属性会被省略 |
| 数组元素中的 `undefined` 等不支持的值 | 通常变成 `null` |
| `NaN`、`Infinity` | 变成 `null` |
| `BigInt` 或循环引用 | 默认会抛出错误 |

例如：

```javascript
const value = { date: new Date("2024-01-01T00:00:00Z"), missing: undefined };
const copy = JSON.parse(JSON.stringify(value));

console.log(typeof copy.date); // "string"
console.log("missing" in copy); // false
```

这里发生的是 **JSON 转换**，复制只是其结果之一。若输入超出了 JSON 数据模型，优先考虑其他方法。

### 方法三：按需求写递归拷贝

当数据范围明确，例如“只处理普通对象、数组和原始值”，可以编写一个有边界的递归函数。下面用 `WeakMap` 记录已复制的对象，既避免循环引用导致无限递归，也保留多处引用同一个子对象的关系。

```javascript
function clonePlain(value, seen = new WeakMap()) {
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);

  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError("仅支持普通对象和数组");
  }

  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy); // 先记录，再递归，才能处理循环引用

  for (const key of Object.keys(value)) {
    copy[key] = clonePlain(value[key], seen);
  }

  return copy;
}

const shared = { count: 1 };
const original = { left: shared, right: shared };
original.self = original;

const copy = clonePlain(original);
console.log(copy.self === copy); // true
console.log(copy.left === copy.right); // true
console.log(copy.left === shared); // false
```

这段实现**只复制可枚举的字符串键**，不会完整保留 Symbol 键、不可枚举属性、getter/setter 的定义或类实例行为；读取 getter 时还会执行它。`Date`、`Map`、`Set` 等对象会被明确拒绝。要支持它们，需要逐一写出复制规则，并为边界情况做验证，而不是仅仅递归遍历属性。

### 方法四：使用现成工具库

项目已经使用 Lodash，且需要比手写递归更广的数据类型处理时，可以考虑 [`_.cloneDeep`](https://lodash.com/docs/#cloneDeep)：

```javascript
import cloneDeep from "lodash/cloneDeep";

const copy = cloneDeep(original);
```

工具库也有自己的支持范围。若输入包含 DOM 节点、类实例或特殊宿主对象，应核对库文档并针对实际数据测试；Lodash 还提供 `cloneDeepWith` 让调用方自定义某些值的复制方式。为了一个简单的 JSON 对象额外引入依赖，通常没有必要。

## 如何选择：先看数据，再看是否真的要复制全部

| 场景 | 优先考虑 | 原因 |
| --- | --- | --- |
| 只改外层字段 | 展开语法、`Object.assign()`、数组展开等浅拷贝 | 简单、保留未改动部分的引用 |
| 普通嵌套数据、`Date`、`Map`、`Set` 或循环引用 | `structuredClone()` | 原生支持这些常见结构 |
| 明确只处理 JSON 数据 | JSON 序列化与解析 | 写法简单，但会发生 JSON 类型转换 |
| 数据结构固定、需要自定义复制规则 | 专用递归函数或领域对象的复制方法 | 可明确规定哪些属性和行为要保留 |
| 项目已有 Lodash，且数据类型较复杂 | `cloneDeep()`，必要时 `cloneDeepWith()` | 复用已有工具并按需定制 |

有时只需要更新某条路径，不必深拷贝整棵状态树：

```javascript
const next = {
  ...original,
  settings: {
    ...original.settings,
    theme: "dark",
  },
};
```

这里外层对象和将要修改的 `settings` 都被复制；其他未修改的子对象可以继续共享。对于状态更新，这往往比全量深拷贝更贴合意图。无论用哪种方法，判断是否真正隔离，要看**修改的那条路径上是否仍共享同一个可变对象**。

## 总结

赋值对象只会共享引用；浅拷贝新建外层，嵌套对象仍可能共享；深拷贝则尝试把需要隔离的嵌套数据也复制出来。方法选择取决于数据类型和需要保留的结构：普通运行时数据先看 `structuredClone()`，纯 JSON 数据可用序列化，特殊对象则写清复制规则或使用合适的工具库。

## 参考资料

- [MDN：Shallow copy](https://developer.mozilla.org/en-US/docs/Glossary/Shallow_copy)
- [MDN：Deep copy](https://developer.mozilla.org/en-US/docs/Glossary/Deep_copy)
- [MDN：structuredClone()](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)
- [MDN：结构化克隆算法](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm)
- [MDN：JSON.stringify()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify)
- [Lodash：cloneDeep()](https://lodash.com/docs/#cloneDeep)
