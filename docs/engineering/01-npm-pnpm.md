# npm和pnpm

## npm 

npm（Node Package Manager）是 Node.js 生态中默认的包管理工具，通常随 Node.js 一起安装。

npm 主要包含三个部分：
- Registry：软件包仓库。
- CLI：命令行工具。
- Website：软件包查询、发布及管理平台。

### npm 的依赖管理机制

早期 npm（npm 2）采用嵌套式依赖管理。 假设项目依赖 A 和 B，而 A 和 B 都依赖 C。

<img src="./assets/01-1.svg" alt="" style="width: 100%; height: auto;">

这种方式存在几个问题：重复安装、磁盘空间浪费、依赖嵌套层级过深，以及 Windows 文件路径过长等。

从 npm 3 开始，引入了依赖扁平化和提升（Hoisting）机制。

<img src="./assets/01-2.svg" alt="" style="width: 100%; height: auto;">

当依赖版本兼容时，将子依赖尽可能提升至顶层 node_modules，减少重复安装。版本冲突时，仍然可能产生嵌套依赖。  
但是这种机制又引入了一个问题：幽灵依赖（Phantom Dependencies）。

**什么是幽灵依赖**

假设你的项目只安装了 A：

```json
{
  "dependencies": {
    "package-a": "1.0.0"
  }
}
```

而 A 又依赖 B，npm 经过扁平化之后，目录可能变成：

```

node_modules/
├── package-a/
└── package-b/

```

此时，即使你没有在 package.json 中声明 B，也可能直接在代码中使用：

```javaScript

import B from 'package-b'

```

这段代码可以正常运行，但存在潜在风险。  
如果未来 A 升级后移除了对 B 的依赖，你的项目就可能出现模块找不到的错误。  
这种没有显式声明，却能够直接使用的依赖，就称为幽灵依赖。

## pnpm 

pnpm（Performant npm）是一种高性能的 Node.js 包管理工具，可以作为 npm 的替代品。

它主要解决 npm 传统依赖管理机制中的几个问题：不同项目之间重复安装依赖、磁盘空间占用过大、幽灵依赖，以及大型项目的依赖管理效率。

pnpm 的核心设计主要包括：
- 内容寻址存储（Content-addressable Store）
- 硬链接（Hard Link）
- 符号链接（Symbolic Link）
- 更严格的依赖隔离
- Workspace 工作空间管理

### pnpm 的核心原理


**① 内容寻址存储**  

假设我们有三个 Vue 项目，每个项目都依赖相同版本的 Vue、Axios、Element Plus。  

npm 虽然有下载缓存，但通常每个项目的 node_modules 都会保存各自的依赖文件。  

pnpm 则通过共享的内容寻址存储复用相同的文件内容。   

<img src="./assets/01-3.svg" alt="" style="width: 100%; height: auto;">

内容寻址存储的核心是**根据文件内容的哈希值进行存储，而不是单纯根据包名和版本存储**。因此，即使同一个包的两个版本只有一个文件发生变化，其余相同的文件内容仍然可以复用。

可以通过下面的命令查看 store 目录：

```bash
pnpm store path
```

**② 硬链接和符号链接**

这是理解 pnpm 原理时最重要的两个概念。

|对比项|	硬链接 Hard Link|	符号链接 Symbolic Link|
| --- | --- | --- |
|本质|	同一文件数据的多个目录入口|	指向其他文件或目录路径的链接|
|是否复制文件内容|	否|	否|
|是否可以跨文件系统	|通常不可以	|可以|
|删除原文件入口|	其他硬链接仍可使用	|可能失效|
|pnpm 中的用途	|复用 Store 中的文件|	构建依赖关系|

<img src="./assets/01-4.svg" alt="" style="width: 100%; height: auto;">

pnpm 通常使用硬链接或写时复制等机制复用文件内容，再通过符号链接构建依赖关系。具体文件导入方式取决于文件系统及 pnpm 配置，不能创建硬链接时也可能退回普通复制。

**③ pnpm 的 node_modules 结构**

假设项目依赖 A，A 依赖 B，B 又依赖 C。

以 pnpm 常见的项目级隔离存储结构为例：

```text
node_modules/
├── package-a -> .pnpm/package-a@1.0.0/node_modules/package-a
│
└── .pnpm/
    ├── package-a@1.0.0/
    │   └── node_modules/
    │       ├── package-a/
    │       └── package-b -> 对应的 package-b 目录
    │
    ├── package-b@1.0.0/
    │   └── node_modules/
    │       ├── package-b/
    │       └── package-c -> 对应的 package-c 目录
    │
    └── package-c@1.0.0/
        └── node_modules/
            └── package-c/
```

其中：
|目录	|作用|
| --- | --- |
|Store|	共享的文件内容存储|
|node_modules/.pnpm	|项目级虚拟存储目录|
|node_modules/package-a	|指向直接依赖的符号链接|
|A 内部的 B 链接	|建立 A 对 B 的依赖关系

<img src="./assets/01-5.svg" alt="" style="width: 100%; height: auto;">

这种结构既保留了依赖之间的关系，又避免了早期 npm 多层嵌套的问题。不同 pnpm 版本及配置下虚拟存储的具体位置可能有所不同。

## 常用命令

| 操作 | npm | pnpm |
|:---|:---|:---|
| 初始化项目 | `npm init` | `pnpm init` |
| 安装所有依赖 | `npm install` | `pnpm install` |
| 安装生产依赖 | `npm install axios` | `pnpm add axios` |
| 安装开发依赖 | `npm install vite -D` | `pnpm add vite -D` |
| 全局安装 | `npm install -g vite` | `pnpm add -g vite` |
| 卸载依赖 | `npm uninstall axios` | `pnpm remove axios` |
| 更新依赖 | `npm update` | `pnpm update` |
| 运行脚本 | `npm run dev` | `pnpm run dev` |
| 严格按锁文件安装 | `npm ci` | `pnpm install --frozen-lockfile` |
| 发布包 | `npm publish` | `pnpm publish` |
| 查看依赖树 | `npm ls` | `pnpm list` |
| 查询依赖来源 | `npm explain axios` | `pnpm why axios` |

