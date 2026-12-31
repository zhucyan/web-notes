# TypeScript 学习
> TypeScript（简称 TS）是 JavaScript 的超集，由微软开发并开源。简单来说，TypeScript 就是 “带类型的 JavaScript”，它在 JavaScript 的基础上添加了静态类型系统，让代码更加健壮和易于维护。  
> 本文主要记录ts和js的核心差异点，面向具备JavaScript开发能力的人员。

## 学习资料

- [TypeScript官方文档(中文版)](https://www.typescriptlang.org/zh/docs/)
- [阮一峰 TypeScript教程](https://wangdoc.com/typescript/intro)
- [TypeScript Playground 在线练习](https://www.typescriptlang.org/play/)


## TypeScript和JavaScript的差异

可以简单理解为：`TypeScript = JavaScript + 静态类型系统 + 部分扩展语法`。  
TypeScript 保留了 JavaScript 的大部分语法和运行时行为，并增加了静态类型检查能力。

### TypeScript的基本用法

TypeScript 代码最明显的特征，就是为 JavaScript 变量加上了类型声明。

```typescript

let foo:string;

function toString(num:number):string {
  return String(num);
}

```


上面示例中，变量foo的后面使用冒号，声明了它的类型为string。 

函数toString()的参数num的类型是number。参数列表的圆括号后面，声明了返回值的类型是string。
```typescript
// 报错
let foo:string = 123;

```
注意，变量的值应该与声明的类型一致，如果不一致，TypeScript 就会报错。上面示例中，变量foo的类型是字符串，但是赋值为数值123，TypeScript 就报错了。

### TypeScript的执行过程

```mermaid
flowchart TD
    A["编写 TypeScript 源代码"] --> B["类型检查"]
    A --> C["语法转换与类型擦除"]
    B --> D["发现类型错误并提供提示"]
    C --> E["生成 JavaScript"]
    E --> F["浏览器或 Node.js 执行"]
```

**TypeScript 的大部分类型信息在运行时都会被擦除。**

例如：
```TypeScript
interface User {
  name: string
  age: number
}

const user: User = {
  name: '张三',
  age: 20
}
```

转换为JavaScript后

```JavaScript
const user = {
  name: '张三',
  age: 20
}
```

interface User 和 : User 都消失了。**实际最后运行的依旧是js的代码,ts仅仅负责编译时的类型检查。 **

### TypeScript 的编译

JavaScript 的运行环境（浏览器和 Node.js）不认识 TypeScript 代码。所以，TypeScript 项目要想运行，必须先转为 JavaScript 代码，这个代码转换的过程就叫做“编译”（compile）。

TypeScript 官方提供的编译器叫做 tsc，可以将 TypeScript 脚本编译成 JavaScript 脚本。本机想要编译 TypeScript 代码，必须安装 tsc。

```
npm install -g typescript
tsc -v
tsc app.ts
```
上面命令会在当前目录下，生成一个app.js脚本文件，这个脚本就完全是编译后生成的 JavaScript 代码。

## TypeScript 基础类型

### 类型注解

基本格式：`let 变量名: 类型 = 值`

JavaScript的8中基本数据类型对应 TypeScript 的基本类型

例如：
```typescript
// boolean类型
const x:boolean = true;
// string 类型
const x:string = 'hello';
// number 类型
const x:number = 123;
// bigint 类型
const x:bigint = 123n;
// symbol 类型
const x:symbol = Symbol();
// object 类型
const x:object = { foo: 123 };
const y:object = [1, 2, 3];
// undefined 类型
let x:undefined = undefined;
// null 类型
const x:null = null;

```
一旦声明了类型，就无法随意赋值其他类型。

```typescript
let age: number = 18

age = 20       // 正确
age = '20'     // 报错
```
### 常见数据类型

| 类型 | 示例 | 说明 |
|---|---|---|
| string | `'hello'` | 字符串 |
| number | `123` | 数字 |
| boolean | `true` | 布尔值 |
| bigint | `123n` | 大整数 |
| symbol | `Symbol()` | 唯一标识 |
| null | `null` | 空值 |
| undefined | `undefined` | 未定义 |
| object | `{}` | 非原始类型 |
| any | 任意值 | 放弃大部分类型检查 |
| unknown | 任意值 | 使用前需要确认类型 |
| void | 无有意义的返回值 | 常用于函数 |
| never | 不可能出现的值 | 永不正常返回等场景 |

### 类型推导（Type Inference）

TypeScript具备自动类型推导能力，很多场景都需要我们显式定义。

例如：
```
let userName = '张三'
let age = 18
let flag = true

age = '20' // 报错

onst user = {
  name: '张三',
  age: 18
}

// 自动推导为
// {
//   name: string
//   age: number
// }
```
### 什么时候应该主动声明类型

| 场景 | 建议 |
|---|---|
| 普通字符串、数字变量 | 自动推导 |
| 普通局部变量 | 自动推导 |
| `函数参数` | 主动声明，除非上下文已提供类型 |
| `公共函数返回值` | 建议声明 |
| `后端接口数据结构` | 主动声明 |
| 空数组 | 建议声明 |
| 初始值为 null | 通常需要声明 |
| `组件 Props` | 主动声明 |
| `公共组件配置` | 主动声明 |


## 数组和元组

### 数组

**JavaScript**
```javascript
const list = [1, 2, 3]

list.push('hello')
```
**TypeScript**有两种常用写法

```typescript
const list: number[] = [1, 2, 3]
const list: Array<number> = [1, 2, 3]

list.push(4)        // 正确
list.push('hello')  // 报错
```

**对象数组**

```typescript
interface User {
  id: number
  name: string
  age: number
}

const users: User[] = [
  {
    id: 1,
    name: '张三',
    age: 18
  }
]
```

此时遍历数组会自动获得类型提示。
```typescript
users.forEach(user => {
  console.log(user.name)
  console.log(user.age)
  console.log(user.phone) // 报错
})
```

**多类型数组**
```typescript
const list: (string | number)[] = [
  1,
  'hello',
  2
]
// 也可以写成
const list: ReadonlyArray<number> = [1, 2, 3]
```

**只读数组**
```typescript
const list: readonly number[] = [1, 2, 3]

list.push(4) // 报错
```
### 元组 Tuple

元组可以约束数组中每一个位置对应的数据类型。

```TypeScript
const user: [number, string] = [1, '张三']
```

下面的情况会报错。
```TypeScript
const user: [number, string] = ['张三', 1]

const user: [number, string] = [1, '张三', 18]
```

**实际应用场景**

日期范围：

```TypeScript
type DateRange = [string, string]

const range: DateRange = [
  '2026-01-01',
  '2026-12-31'
]
```


## 对象类型、interface 和 type

### 对象类型声明

当用JavaScript定义一个对象

```javascript
const user = {
  id: 1,
  name: '张三',
  age: 18
}
```
**TypeScript**

```javascript
const user: {
  id: number
  name: string
  age: number
} = {
  id: 1,
  name: '张三',
  age: 18
}
```

这种写法存在一个问题，当多个地方需要使用相同的数据结构时，类型声明会重复。

因此可以使用 interface 和 type。

### interface 接口

用来描述对象需要具备的结构。

```javascript
interface User {
  id: number
  name: string
  age: number
}
```
使用

```javascript
const user: User = {
  id: 1,
  name: '张三',
  age: 18
}
```

### 可选属性 ?

假设后端返回的数据并不一定包含手机号。此时user对象中可以包含phone或者不包含
```typescript
interface User {
  id: number
  name: string
  phone?: string
}
```
读取可选属性时需要考虑 undefined。
```typescript
function showPhone(user: User) {
  console.log(user.phone?.slice(0, 3))
}
```

### 只读属性 readonly
```typescript
interface User {
  id: number
  name: string
  phone?: string
}
```
读取可选属性时需要考虑 undefined。
```typescript
interface User {
  readonly id: number
  name: string
}

const user: User = {
  id: 1,
  name: '张三'
}

user.name = '李四' // 正确
user.id = 2       // 报错
```

### type 类型别名
使用方式和interface基本相同
```typescript
type User = {
  id: number
  name: string
  age: number
}
const user: User = {
  id: 1,
  name: '张三',
  age: 18
}
```
但 type 还能定义其他类型。
```typescript
// 基础类型别名
type ID = string

// 联合类型
type UserID = string | number

// 元组
type Position = [number, number]

// 函数
type Add = (a: number, b: number) => number

// 字面量联合类型
type Status = 'success' | 'error' | 'loading'
```

### interface 与 type 的区别

| 功能 | interface | type |
|---|---|---|
| 定义对象 | 支持 | 支持 |
| 定义函数类型 | 支持 | 支持 |
| 定义基础类型别名 | 不支持 | 支持 |
| 定义联合类型 | 不直接支持 | 支持 |
| 定义元组别名 | 不直接支持 | 支持 |
| 泛型 | 支持 | 支持 |
| 扩展 | extends | & |
| 同名声明合并 | 支持 | 不支持 |
| 映射类型 | 不能直接定义 | 支持 |
| 条件类型 | 不能直接定义 | 支持 |

二者的建议使用场景

| 业务场景 | 推荐 |
|---|---|
| 后端接口响应结构 | interface |
| Vue 组件 Props | interface 或 type |
| 业务实体对象 | interface |
| 公共配置对象 | interface |
| 联合类型 | type |
| 函数类型 | type |
| 高级类型计算 | type |
| 类型组合 | type |

## 函数类型

### 普通函数

```javascript
function sum(a, b) {
  return a + b
}
```
TypeScript
```typescript
function sum(a: number, b: number): number {
  return a + b
}
```
### 箭头函数
```typescript
const sum = (a: number, b: number): number => {
  return a + b
}
```
也可以先声明函数类型。
```typescript
type Sum = (a: number, b: number) => number

const sum: Sum = (a, b) => {
  return a + b
}
```

### 可选参数

```typescript
function getUser(id: number, name?: string) {
  console.log(id, name)
}

getUser(1)
getUser(1, '张三')
```

### 异步函数

JavaScript

```javascript
async function getUser() {
  return {
    id: 1,
    name: '张三'
  }
}

```
TypeScript
```typescript
interface User {
  id: number
  name: string
}

async function getUser(): Promise<User> {
  return {
    id: 1,
    name: '张三'
  }
}
```

## 联合类型、交叉类型、字面量类型

### 联合类型 `|`

表示一个值可以是多个类型中的一种。

```typescript
let id: string | number

id = 1001
id = '1001'
id = true // 报错
```
实际场景：
```typescript
interface User {
  id: string | number
  name: string
}
```

### 交叉类型 `&`

要求同时满足多个类型的约束。
```typescript
type User = {
  id: number
  name: string
}

type Permission = {
  roles: string[]
}

type Admin = User & Permission

// 使用

const admin: Admin = {
  id: 1,
  name: '张三',
  roles: ['admin']
}
```
### 字面量类型 Literal Types
JS 中通常这样设计组件。
```javascript
function createButton(type) {
  // type 只能是 primary、success、danger
}

createButton('abc')
```
TS 可以直接限制具体值。

```typescript
type ButtonType = 'primary' | 'success' | 'danger'

function createButton(type: ButtonType) {
  console.log(type)
}

createButton('primary') // 正确
createButton('abc')     // 报错
```

这在组件库开发中非常常用。

```typescript
interface ButtonProps {
  type?: 'primary' | 'success' | 'warning' | 'danger'
  size?: 'small' | 'medium' | 'large'
  loading?: boolean
  disabled?: boolean
}
```

### 可辨识联合类型

假设你需要设计一个接口响应结构。普通写法：

```typescript
interface ApiResult {
  success: boolean
  data?: User
  message?: string
}
```
这个定义允许出现一些不合理的状态。虽然成功了，但是没有数据，TS 依然允许。  
更合理的设计：
```typescript
type ApiResult =
  | {
      success: true
      data: User
    }
  | {
      success: false
      message: string
    }
```

## any、unknown、void、never

### any
表示放弃大部分类型检查。
```typescript
let value: any = 123

value = 'hello'
value = true
value = {}
value.test()
value.a.b.c()
```
`滥用 any 会让 TS 的价值大幅降低。`

### unknown

表示当前不知道具体是什么类型。
```typescript
let value: unknown = 'hello'

value = 123
value = true
value = {}
```
**它也可以接收任意类型的值。但使用时需要先确定类型。**

```typescript
function print(value: unknown) {
  console.log(value.toUpperCase()) // 报错
}
```
正确写法：
```typescript
function print(value: unknown) {
  if (typeof value === 'string') {
    console.log(value.toUpperCase())
  }
}
```
### any 与 unknown 对比
| 对比 | any | unknown |
|---|---|---|
| 接收任意类型 | 可以 | 可以 |
| 直接访问属性 | 可以 | 不可以 |
| 直接调用方法 | 可以 | 不可以 |
| 直接赋值给 string | 可以 | 不可以 |
| 使用前需要类型检查 | 不需要 | 通常需要 |
| 类型安全性 | 低 | 高 |

### void
通常表示函数没有需要使用的返回值。

```typescript
function log(message: string): void {
  console.log(message)
}
```
常见于事件和回调。
```typescript
type ClickHandler = (event: MouseEvent) => void
```
### never

表示永远不会产生的值。

### 场景一：抛出异常
```typescript
function throwError(message: string): never {
  throw new Error(message)
}
```

### 场景二：无限循环

```typescript
function loop(): never {
  while (true) {
    // 持续执行
  }
}
```
### 四种类型总结

| 类型 | 通俗理解 |
|---|---|
| any | 我不希望检查这个值 |
| unknown | 我暂时不知道这个值是什么 |
| void | 我不关心函数返回了什么 |
| never | 这个值不应该存在，或者函数不会正常返回 |

## 泛型 Generics

### 为什么需要泛型
假设有一个 JS 方法，传入什么就返回什么。
```javascript
function identity(value) {
  return value
}
```
如果使用 TS：

```typescript
function identity(value: string): string {
  return value
}
```
这样只能传入字符串。

如果改为any，虽然可以传入任意类型，但是丢失了类型信息。

使用泛型：

```typescript
function identity<T>(value: T): T {
  return value
}
```
调用：

```typescript
const a = identity<string>('hello')
const b = identity<number>(123)
const c = identity<boolean>(true)
```
也可以自动推导。

```typescript
const a = identity('hello')
const b = identity(123)
const c = identity(true)
```
返回值类型与传入值类型保持关联。

**泛型可以理解为类型层面的参数。**

| 普通参数 | 泛型参数 |
|---|---|
| 传递具体的值 | 传递具体的类型 |
| `function fn(value)` | `function fn<T>()` |
| 运行时使用 | 类型检查时使用 |
| 复用执行逻辑 | 复用类型逻辑 |

**泛型的核心价值是描述多个输入和输出之间的类型关系。**

### 泛型函数

获取数组第一项。

```typescript
function getFirst<T>(list: T[]): T | undefined {
  return list[0]
}
```

```typescript
const a = getFirst([1, 2, 3])
// number | undefined

const b = getFirst(['a', 'b'])
// string | undefined

const c = getFirst([
  { id: 1, name: '张三' }
])
// { id: number, name: string } | undefined
```

### 多个泛型参数

```typescript
function createPair<K, V>(
  key: K,
  value: V
): [K, V] {
  return [key, value]
}

const result = createPair('age', 18)

// [string, number]
```

常见的泛型命名（这些只是命名习惯，可以使用其他名称）

| 泛型 | 通常表示 |
|---|---|
| T | Type，通用类型 |
| K | Key，键 |
| V | Value，值 |
| E | Element，元素 |
| R | Result，返回结果 |
| P | Props、Params |
| U | 另一个通用类型 |

### 泛型接口

```typescript
interface ApiResponse<T> {
  code: number
  message: string
  data: T
}
```

用户接口：
```typescript
interface User {
  id: number
  name: string
}

type UserResponse = ApiResponse<User>
```

相当于：

```typescript
interface UserResponse {
  code: number
  message: string
  data: User
}
```
其他接口复用：

```typescript
interface Order {
  orderNo: string
  amount: number
}

type OrderResponse = ApiResponse<Order>
```
### 泛型嵌套

分页接口：
```typescript
interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
```
结合上面的接口：

```typescript
type UserListResponse = ApiResponse<PageResult<User>>
```

实际对应：
```typescript
{
  code: number
  message: string
  data: {
    list: User[]
    total: number
    page: number
    pageSize: number
  }
}
```

## TypeScript 类型操作符

### keyof

获取一个类型的所有属性名称，组成联合类型。
```typescript
interface User {
  id: number
  name: string
  age: number
}

type UserKeys = keyof User
```

等价于：

```typescript
type UserKeys = 'id' | 'name' | 'age'
```

使用：

```typescript
let key: keyof User

key = 'name'  // 正确
key = 'age'   // 正确
key = 'phone' // 报错
```

### typeof

JavaScript 本身已经存在 `typeof`。
```javascript
typeof 'hello' // 'string'
```

TypeScript 又增加了类型上下文中的 `typeof`。
```typescript
const user = {
  id: 1,
  name: '张三',
  age: 18
}

type User = typeof user
```
相当于：

```typescript
type User = {
  id: number
  name: string
  age: number
}
```

### keyof typeof

两个操作符经常组合使用。
```typescript
const OrderStatus = {
  Pending: 0,
  Success: 1,
  Failed: 2
} as const
```
获取所有 key：

```typescript
type StatusKey = keyof typeof OrderStatus

// 'Pending' | 'Success' | 'Failed'
```

获取所有 value：

```typescript
type StatusValue =
  (typeof OrderStatus)[keyof typeof OrderStatus]

// 0 | 1 | 2
```

## 内置工具类型

以下面这个对象为例
```typescript
interface User {
  id: number
  name: string
  age: number
  phone?: string
}
```
### Partial

将所有属性变成可选。

```typescript
type UpdateUser = Partial<User>
```

等价于：
```typescript
type UpdateUser = {
  id?: number
  name?: string
  age?: number
  phone?: string
}
```
### Required

将所有可选属性变成必填。
```typescript
type FullUser = Required<User>
```
### Readonly
将所有属性变成只读。
```typescript
type ReadonlyUser = Readonly<User>
```
### Pick

选取部分属性。

```typescript
type UserInfo = Pick<User, 'id' | 'name'>
```

等价于：
```typescript
type UserInfo = {
  id: number
  name: string
}
```
### Omit

排除部分属性。

```typescript
type CreateUser = Omit<User, 'id'>
```
### Record

生成指定 key 和 value 类型的对象。

```typescript
type Status = 'pending' | 'success' | 'error'

const statusMap: Record<Status, string> = {
  pending: '处理中',
  success: '成功',
  error: '失败'
}
```
如果遗漏其中一个状态，TS 就会提示错误。

### Exclude

```typescript
type A = 'a' | 'b' | 'c'

type B = Exclude<A, 'a'>

// 'b' | 'c'
```

### Extract

从联合类型中提取符合条件的类型。
```typescript
type A = string | number | boolean

type B = Extract<A, string | number>

// string | number
```

### NonNullable
排除 null 和 undefined。

```typescript
type A = string | null | undefined

type B = NonNullable<A>

// string
```

### ReturnType

获取函数返回值类型。

```typescript
function getUser() {
  return {
    id: 1,
    name: '张三'
  }
}

type User = ReturnType<typeof getUser>
```
### Parameters
获取函数参数组成的元组类型。
```typescript
function add(a: number, b: number) {
  return a + b
}

type Params = Parameters<typeof add>

// [a: number, b: number]
```
### Awaited
获取 Promise 最终解析出来的类型

```typescript
async function getUser() {
  return {
    id: 1,
    name: '张三'
  }
}

type User = Awaited<ReturnType<typeof getUser>>
```
结果：
```typescript
type User = {
  id: number
  name: string
}
```

### 工具类型速查表

| 工具类型 | 作用 | 常见场景 |
|---|---|---|
| `Partial<T>` | 全部可选 | 修改表单 |
| `Required<T>` | 全部必填 | 完整参数 |
| `Readonly<T>` | 全部只读 | 配置对象 |
| `Pick<T,K>` | 选取属性 | 用户摘要 |
| `Omit<T,K>` | 排除属性 | 新增表单 |
| `Record<K,V>` | 构造映射对象 | 字典、缓存 |
| `Exclude<T,U>` | 排除联合类型成员 | 状态过滤 |
| `Extract<T,U>` | 提取联合类型成员 | 类型筛选 |
| `NonNullable<T>` | 排除空值 | 数据处理 |
| `ReturnType<T>` | 获取返回值类型 | 函数封装 |
| `Parameters<T>` | 获取参数类型 | 高阶函数 |
| `Awaited<T>` | 获取异步解析结果 | 请求封装 |
| `InstanceType<T>` | 获取构造函数实例类型 | 组件实例 |
| `ConstructorParameters<T>` | 获取构造函数参数类型 | 类封装 |
| `Uppercase<T>` | 字符串类型转大写 | 类型编程 |
| `Lowercase<T>` | 字符串类型转小写 | 类型编程 |
| `Capitalize<T>` | 首字母大写 | 事件名称生成 |
| `Uncapitalize<T>` | 首字母小写 | 属性名称转换 |


## TypeScript 工程化配置

### tsconfig.json

示例：
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],

    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,

    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,

    "allowJs": true,
    "checkJs": false,

    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",

    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

**常用配置详解**
| 配置 | 作用 |
|---|---|
| target | 指定目标 JS 语法版本 |
| module | 指定模块输出形式 |
| moduleResolution | 模块路径解析策略 |
| lib | 引入运行环境相关类型声明 |
| strict | 开启一组严格类型检查 |
| noImplicitAny | 禁止隐式 any |
| strictNullChecks | 严格检查 null 和 undefined |
| noUncheckedIndexedAccess | 索引读取时考虑 undefined |
| exactOptionalPropertyTypes | 更严格地区分可选属性和 undefined |
| noUnusedLocals | 检查未使用的局部变量 |
| noUnusedParameters | 检查未使用的参数 |
| allowJs | 允许项目包含 JS 文件 |
| checkJs | 对 JS 文件进行类型检查 |
| isolatedModules | 确保代码适合逐文件转换 |
| verbatimModuleSyntax | 更明确地区分类型导入和值导入 |
| skipLibCheck | 跳过声明文件自身的类型检查 |
| noEmit | 不输出编译文件 |
| declaration | 生成 `.d.ts` 声明文件 |
| outDir | 输出目录 |
| paths | 指定类型检查时的路径映射 |
| include | 指定纳入工程的文件 |
| exclude | 排除匹配文件 |


## Vue3 + TypeScript 实际开发

### 创建 Vue3 + TS 工程
```bash
pnpm create vite vue-ts-demo --template vue-ts

cd vue-ts-demo

pnpm install

pnpm dev
```

### script setup
JavaScript：
```vue
<script setup>
import { ref } from 'vue'

const count = ref(0)
</script>
```

TypeScript：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>
```
此时 count 已经能够自动推导为数字类型的 Ref。
```typescript
count.value = '123' // 报错
```
### ref
```typescript
interface User {
  id: number
  name: string
}
```

普通变量：
```typescript
const count = ref(0)
const loading = ref(false)
const keyword = ref('')
```
对象：

```typescript
const user = ref<User | null>(null)
```
数组：
```typescript
const userList = ref<User[]>([])
```
DOM：

```typescript
const inputRef = ref<HTMLInputElement | null>(null)

inputRef.value?.focus()
```
组件实例：
```typescript
import UserDialog from './UserDialog.vue'

const dialogRef = ref<InstanceType<typeof UserDialog> | null>(null)
```

### reactive
```typescript
interface SearchForm {
  name: string
  age?: number
  status: number | null
}

const form: SearchForm = reactive({
  name: '',
  status: null
})
```
### defineProps

Javascript
```vue
<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  loading: {
    type: Boolean,
    default: false
  }
})
</script>
```
TypeScript

```vue
<script setup lang="ts">
interface Props {
  title: string
  loading?: boolean
  size?: 'small' | 'medium' | 'large'
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  size: 'medium'
})
</script>
```
### defineEmits

```typescript
const emit = defineEmits<{
  change: [value: string]
  delete: [id: number]
  submit: [user: User]
}>()
```
使用：
```typescript
emit('change', 'hello') // 正确

emit('delete', 1)       // 正确

emit('delete', '1')     // 报错

emit('close')           // 报错
```
