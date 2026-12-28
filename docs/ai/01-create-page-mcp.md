# Frontend AI MCP + Skill 系统架构与流程说明

> 适用范围：Vue2 `t-query-table` 查询页生成、菜单增量更新、内部组件配置修改  
> 文档依据：当前仓库中的 Claude Code Rules/Skills、`frontend-knowledge` MCP 源码、知识库、Schema 与确定性 Codegen

## 1. 整体说明

### 1.1 建设目标

将“需求文档中的输入/输出描述”稳定地转换为公司 Vue2 查询页面初始骨架，同时复用内部组件、历史字段和字典知识，避免大模型凭经验猜测企业私有协议。

### 1.2 核心思路

> **LLM 负责理解，Skill 负责流程，MCP 负责查证，PageSpec 负责约束，Codegen 负责稳定产码，开发者负责业务逻辑。**

### 1.3 业务价值

| 价值 | 说明 |
| --- | --- |
| 提升交付效率 | 自动生成查询条件、表格列、字典、标准菜单和路由配置的初始骨架 |
| 统一研发规范 | 生成结果遵循公司 `t-query-table`、`formItem`、`itemsConfig`、`columns`、`dicts` 模式 |
| 降低 AI 幻觉 | 字段名、内部组件和字典必须由历史代码或元数据提供证据 |
| 保证结果稳定 | 最终 Vue 代码由 Schema + 模板/AST 确定性生成，不由 LLM 自由拼接 |
| 控制变更风险 | 使用文件范围、覆盖授权、大小限制、Schema/结构检查和补丁事务语义保护业务源码；组件配置修改另有 SHA-256 并发保护 |
| 形成知识闭环 | 开发者 Review 结果可反哺知识库和评测集，持续提升覆盖率与准确率 |

### 1.4 自动化边界

**自动处理：**

- 需求中的输入项、输出项和标准按钮识别；
- 历史字段、组件、字典与相似页面查证；
- `formItem`、`itemsConfig`、`columns`、`dicts` 基础骨架；
- `query`、`export`、`add`、`batchImport`、`del` 标准菜单；
- Vue 查询页生成、菜单增量补充、静态组件 props/events 修改；
- 首次生成后的标准路由配置；
- 未确认事项、业务 TODO 和生成报告。

**保留给开发者：**

- API 与参数协议转换；
- 权限、操作列、非标准按钮；
- 特殊 render、复杂联动和业务校验；
- 无历史证据的字段、枚举 value、组件协议；
- 新增事件处理器的具体业务逻辑。

---

## 2. 系统总体架构图

```mermaid
flowchart TB
    U["Claude Code 用户<br/>输入需求文件、内联描述或修改指令"]

    subgraph CLIENT["业务工程 / 开发者电脑"]
        CC["Claude Code<br/>LLM 理解与任务编排"]
        RULES["CLAUDE.md + Rules<br/>项目级约束"]

        subgraph SKILLS["Claude Code Skills"]
            GSK["/generate-query-page<br/>查询页生成与按钮增量"]
            MSK["/modify-component-config<br/>组件配置安全修改"]
        end

        LOCAL["业务工程本地文件<br/>需求文件 / package.json / Vue / 路由"]
        REVIEW["开发者 Review<br/>补充业务逻辑"]
    end

    subgraph NETWORK["受信任内网"]
        HTTP["Streamable HTTP<br/>POST /mcp<br/>GET /health"]

        subgraph MCP["frontend-knowledge MCP Server"]
            DISCOVERY["知识查询工具<br/>resolve_field<br/>search_component<br/>resolve_dict<br/>search_page_examples"]
            TRANSFORM["确定性转换工具<br/>generate_query_page<br/>update_query_page_menu<br/>update_component_config"]
            VALIDATE["Zod + JSON Schema<br/>参数、大小、路径与结构校验"]
            STORE["KnowledgeStore + ComponentRegistry<br/>证据检索与组件定义"]
            CODEGEN["RemoteCodegenService<br/>EJS 模板 + AST 转换"]
        end

        subgraph DATA["企业前端知识资产"]
            KB["knowledge.json<br/>历史字段与页面证据"]
            META["COM_METADATA.json<br/>字段元数据兜底"]
            COMP["componentsExport.json<br/>+ components/*.json"]
            SCHEMA["PageSpec / MenuPatch /<br/>ComponentPatch Schema"]
            TEMPLATE["query-table.vue.ejs<br/>标准查询页模板"]
        end
    end

    U --> CC
    RULES -.约束.-> CC
    CC --> GSK
    CC --> MSK
    GSK <--> LOCAL
    MSK <--> LOCAL
    GSK <-->|"MCP 工具调用"| HTTP
    MSK <-->|"MCP 工具调用"| HTTP
    HTTP --> VALIDATE
    VALIDATE --> DISCOVERY
    VALIDATE --> TRANSFORM
    DISCOVERY --> STORE
    TRANSFORM --> CODEGEN
    STORE --> KB
    STORE --> META
    STORE --> COMP
    CODEGEN --> SCHEMA
    CODEGEN --> TEMPLATE
    CODEGEN --> COMP
    LOCAL --> REVIEW
    REVIEW -.修正知识与案例.-> KB

    classDef actor fill:#e8f3ff,stroke:#1677ff,color:#102a43;
    classDef skill fill:#f6ffed,stroke:#52c41a,color:#274916;
    classDef service fill:#fff7e6,stroke:#fa8c16,color:#613400;
    classDef data fill:#f9f0ff,stroke:#722ed1,color:#3c1361;
    class U,CC,REVIEW actor;
    class GSK,MSK skill;
    class HTTP,DISCOVERY,TRANSFORM,VALIDATE,STORE,CODEGEN service;
    class KB,META,COMP,SCHEMA,TEMPLATE data;
```

### 架构解读

1. 用户始终从 Claude Code 发起任务，不直接操作 MCP 服务。
2. Rules 规定“什么不能猜”，Skill 规定“任务按什么 SOP 执行”。
3. MCP 通过 Streamable HTTP 提供企业知识查询和确定性转换能力。
4. MCP 不访问开发者电脑文件系统；Skill 负责本地读取、写入、路由更新和并发保护。
5. PageSpec 是自然语言与 Vue 代码之间的稳定协议，隔离 LLM 的不确定性。
6. Codegen 使用模板与 AST 转换生成结果，确保相同输入得到稳定输出。

---

## 3. 职责分层图

```mermaid
flowchart LR
    A["用户需求<br/>自然语言"] --> B["Claude Code / LLM<br/>理解语义"]
    B --> C["Rules<br/>项目红线"]
    B --> D["Skill<br/>任务 SOP 与安全落盘"]
    D --> E["MCP<br/>企业知识查证"]
    D --> F["PageSpec / PatchSpec<br/>结构化协议"]
    F --> G["确定性 Codegen<br/>模板或 AST 转换"]
    G --> H["Vue + 路由 + 报告<br/>可 Review 产物"]
    H --> I["开发者<br/>补业务逻辑并验收"]

    C -.约束.-> D
    E -.证据.-> F
    I -.反馈.-> E
```

| 层次 | 回答的问题 | 主要内容 |
| --- | --- | --- |
| Rules | 这个项目写代码必须遵守什么？ | Vue2 规范、禁止猜字段/组件、低置信度保留 TODO |
| Skill | 这类任务应该按什么步骤做？ | 输入解析、MCP 调用、PageSpec 构建、本地落盘、结构验证与报告 |
| MCP | 公司内部字段、组件、字典和历史页面是什么？ | 7 个标准工具、企业知识检索、确定性转换 |
| PageSpec/PatchSpec | LLM 与生成器如何稳定交接？ | JSON Schema 约束的中间协议 |
| Codegen | 如何得到一致、可审查的代码？ | EJS 模板生成与 AST 精确修改 |
| Developer Review | 哪些仍需人工负责？ | API、权限、联动、特殊渲染及业务逻辑 |

---

## 4. 查询页首次生成主流程

### 4.1 端到端流程图

```mermaid
flowchart TD
    START(["用户在 Claude Code 输入生成请求"])
    MODE{"输入模式？"}
    FILE["文件模式<br/>读取需求文件中的输入/输出描述"]
    INLINE["内联模式<br/>解析描述与唯一 .vue 目标路径"]
    CHECK["Skill 校验目标路径、工程根目录、文件状态<br/>已存在文件需取得覆盖许可"]
    SPEC0["构建 PageSpec v0<br/>未知 field/component/dict/value 保持 null"]

    subgraph EVIDENCE["调用 frontend-knowledge MCP 获取证据"]
        RFQ["每个输入字段<br/>resolve_field usage=query"]
        RFC["每个输出字段<br/>resolve_field usage=column"]
        SC["控件发现<br/>search_component detail=summary"]
        RD["枚举/下拉/字典<br/>resolve_dict"]
        SP["字段集合<br/>search_page_examples"]
    end

    CONF{"关键字段置信度<br/>是否 ≥ 0.75？"}
    ACCEPT["写入字段、组件、字典、静态配置<br/>保留 evidence 与 confidence"]
    TODO["保持 unresolved / null<br/>写入 businessTodos"]
    SPEC1["形成 PageSpec v1<br/>识别标准 menuActions"]
    GEN["调用 generate_query_page<br/>PageSpec + 文件名 + projectName + viewPath"]

    subgraph SERVER["MCP 服务端确定性生成"]
        SV["大小、路径和 JSON Schema 校验"]
        MC["解析 menuContext / modalPath"]
        EJS["EJS 模板渲染 Vue2 查询页"]
        RESULT["返回 content、report、unresolved、businessTodos<br/>及 content/report SHA-256"]
    end

    WRITE["原样写入 Vue<br/>不格式化、不改变换行"]
    ROUTE["首次生成后配置 routes.js<br/>与 pageRoutes.js"]
    REPORT["向用户报告字段证据、TODO、菜单、路由<br/>与写后结构校验结果"]
    STOP(["停止并报告原因<br/>不得自由生成或覆盖兜底"])
    END(["开发者 Review 并补充业务逻辑"])

    START --> MODE
    MODE -->|需求文件| FILE
    MODE -->|消息内联| INLINE
    FILE --> CHECK
    INLINE --> CHECK
    CHECK --> SPEC0
    SPEC0 --> RFQ
    SPEC0 --> RFC
    SPEC0 --> SC
    SPEC0 --> RD
    SPEC0 --> SP
    RFQ --> CONF
    RFC --> CONF
    SC --> CONF
    RD --> CONF
    SP --> CONF
    CONF -->|是| ACCEPT
    CONF -->|否| TODO
    ACCEPT --> SPEC1
    TODO --> SPEC1
    SPEC1 --> GEN
    GEN --> SV --> MC --> EJS --> RESULT
    RESULT --> WRITE
    WRITE --> ROUTE
    ROUTE --> REPORT --> END
```

### 4.2 关键时序图

```mermaid
sequenceDiagram
    autonumber
    actor User as Claude Code 用户
    participant CC as Claude Code
    participant Skill as generate-query-page Skill
    participant FS as 业务工程文件系统
    participant MCP as frontend-knowledge MCP
    participant KB as KnowledgeStore
    participant CG as RemoteCodegenService

    User->>CC: 输入需求文件或内联输入/输出描述
    CC->>Skill: 启动 /generate-query-page
    Skill->>FS: 读取需求、package.json、目标与路由文件状态
    Skill->>Skill: 构建 PageSpec v0（未知项保持 null）

    loop 每个输入/输出字段
        Skill->>MCP: resolve_field(label, usage)
        MCP->>KB: 查询历史字段与元数据兜底
        KB-->>MCP: candidates + evidence + confidence
        MCP-->>Skill: 字段与静态配置证据
    end

    Skill->>MCP: search_component / resolve_dict / search_page_examples
    MCP->>KB: 查询组件、字典和相似页面
    KB-->>Skill: 企业知识证据
    Skill->>Skill: 形成 PageSpec v1，低置信度项转 TODO

    Skill->>MCP: generate_query_page(PageSpec, context)
    MCP->>CG: Schema 校验 + 确定性模板渲染
    CG-->>Skill: content + report + 协议保留的 SHA-256 字段
    Skill->>FS: 原样写入 Vue
    Skill->>FS: 预检后更新两个路由文件并验证结构
    Skill-->>CC: 返回证据、TODO、菜单、路由与校验报告
    CC-->>User: 展示结果并提示人工补充业务逻辑
```

### 4.3 置信度决策

| 置信度 | 处理策略 |
| --- | --- |
| `confidence >= 0.90` | 可自动采用 |
| `0.75 <= confidence < 0.90` | 可采用，但在生成报告中提示人工检查 |
| `confidence < 0.75` | 不自动创建关键字段，保留 `null`、TODO 或 unresolved |

历史证据优先级：

```text
同业务模块历史页面 > 公司标准示例 > 组件文档 > 组件源码 > LLM 推断
```

LLM 推断不能替代关键字段、内部组件和字典的企业证据。

---

## 5. 已有页面按钮增量更新流程

```mermaid
flowchart TD
    A(["用户要求为刚生成的页面补充按钮"])
    B["Skill 从会话确定唯一 Vue 文件"]
    C{"目标是否唯一且文件存在？"}
    D["读取完整 Vue 源码并计算 sourceSha256"]
    E["识别操作并构建内存 MenuPatchSpec<br/>默认 query；支持 export/add/batchImport/del"]
    F["调用 update_query_page_menu"]
    G["服务端校验源码哈希、大小与 Patch Schema"]
    H["AST/结构化转换<br/>只添加缺失菜单、方法和 TODO"]
    I["返回完整 content、report、changed<br/>contentSha256 与 menuContext"]
    K["原样写回返回的完整 content"]
    L["报告新增/已存在按钮、modalPath 与 TODO"]
    X(["停止，不覆盖本地文件"])

    A --> B --> C
    C -->|否| X
    C -->|是| D --> E --> F --> G --> H --> I --> K --> L
```

增量模式的关键特点：

- 不重新生成整个页面；
- 不触发首次生成的路由配置；
- 已有同名配置、事件和方法不覆盖；
- 未识别操作进入 `businessTodos`；
- `add`/`del` 的 `modalPath` 无法确认时继续生成骨架，但明确输出 TODO。

---

## 6. 已有页面组件配置修改流程

```mermaid
flowchart TD
    A(["用户指定 Vue 文件与组件配置修改要求"])
    B["modify-component-config Skill<br/>校验文件在项目内且唯一存在"]
    C["读取静态 data().itemsConfig"]
    D{"能否用 prop + type<br/>可选 label 唯一定位？"}
    E["调用 search_component<br/>detail=full + 精确组件名"]
    F{"是否取得精确组件 definition？"}
    G["根据 props/events 定义映射请求<br/>构建内存 ComponentConfigPatchSpec"]
    H{"类型、枚举与关联数据形态<br/>是否全部兼容？"}
    I["计算 sourceSha256<br/>调用 update_component_config"]
    J["服务端执行 Schema、组件定义和源码校验"]
    K["AST 事务式转换 itemsConfig<br/>props=set，events=ensure"]
    L["返回完整 content + contentSha256"]
    M{"响应哈希正确且<br/>本地源文件未并发变化？"}
    N["原样写入并复核目标结构与 SHA-256"]
    O["报告修改项、保留/新增事件、定义来源和哈希"]
    X(["停止并报告未解决项<br/>不做部分写入或文本替换"])

    A --> B --> C --> D
    D -->|否| X
    D -->|是| E --> F
    F -->|否| X
    F -->|是| G --> H
    H -->|否| X
    H -->|是| I --> J --> K --> L --> M
    M -->|否| X
    M -->|是| N --> O
```

组件修改的安全语义：

- props 只接受 JSON 字面量；
- `set` 用于设置 props，`ensure` 用于确保事件存在；
- 事件参数根据组件定义推导，新增处理器只能是空箭头函数；
- 已有事件处理器必须保留；
- 动态 `itemsConfig`、展开语法、运行时 `push` 等不进入自动修改范围；
- 任一修改项无效时整次事务不写文件；
- 重复执行必须保持幂等。

---

## 7. MCP 服务内部架构

```mermaid
flowchart TB
    CLIENT["Claude Code MCP Client"]
    ENDPOINT["Node.js HTTP Server<br/>/mcp + /health"]
    ADAPTER["MCP Streamable HTTP Handler"]
    REGISTRY["McpServer Tool Registry<br/>Zod 输入约束"]

    subgraph QUERY["知识查询链路"]
        QTOOLS["4 个查询工具"]
        KSTORE["KnowledgeStore"]
        CREG["ComponentRegistry"]
        HISTORY["knowledge.json"]
        METADATA["COM_METADATA.json"]
        DEFINITIONS["componentsExport.json<br/>components/*.json"]
    end

    subgraph TRANSFORM["确定性转换链路"]
        TTOOLS["3 个转换工具"]
        SERVICE["RemoteCodegenService"]
        AJV["AJV 2020 JSON Schema"]
        PAGE["PageSpec → EJS 模板"]
        MENU["MenuPatch → AST 菜单更新"]
        COMPONENT["ComponentPatch → AST 配置更新"]
        DIGEST["SHA-256 摘要生成"]
    end

    CLIENT --> ENDPOINT --> ADAPTER --> REGISTRY
    REGISTRY --> QTOOLS --> KSTORE
    KSTORE --> HISTORY
    KSTORE --> METADATA
    KSTORE --> CREG --> DEFINITIONS
    REGISTRY --> TTOOLS --> SERVICE
    SERVICE --> AJV
    SERVICE --> PAGE
    SERVICE --> MENU
    SERVICE --> COMPONENT
    PAGE --> DIGEST
    MENU --> DIGEST
    COMPONENT --> DIGEST
```

### 7.1 十一个 MCP 工具

| 类型 | 工具 | 主要输入 | 主要输出/作用 |
| --- | --- | --- | --- |
| 知识查询 | `resolve_field` | `label`、`usage=query/column`、可选 `domain` | 字段候选、置信度、出现次数、组件/字典及属性级证据 |
| 知识查询 | `resolve_edit_field` | `label`、`scope=main/list`、可选 `listName/domain` | 编辑字段出现次数胜出结果、alternatives、List 配置证据；并列时 unresolved |
| 知识查询 | `resolve_detail_field` | `label`、可选 `sectionName/domain` | 详情字段出现次数胜出结果、基础展示配置和 alternatives；并列时 unresolved |
| 知识查询 | `search_component` | `keyword`、`detail=summary/full` | 组件发现；精确匹配时返回完整 props/events 定义 |
| 知识查询 | `resolve_dict` | 中文 `label` | 历史字典编号、出现次数和来源 |
| 知识查询 | `search_page_examples` | 字段 `labels`、少量 `limit` | 最相似历史查询页及匹配分数 |
| 确定性转换 | `generate_query_page` | PageSpec、目标文件名、工程与视图上下文 | 完整 Vue、生成报告、TODO、菜单上下文及 SHA-256 |
| 确定性转换 | `generate_edit_page` | EditPageSpec、目标文件名、工程与视图上下文 | 完整 `s-edit-form` Vue、占位/TODO、报告及 SHA-256 |
| 确定性转换 | `generate_detail_page` | DetailPageSpec、目标文件名、工程与视图上下文 | 完整 `t-detail` Vue、占位/TODO、报告及 SHA-256 |
| 确定性转换 | `update_query_page_menu` | 完整 Vue、源码哈希、MenuPatch | 增量更新后的完整 Vue、报告、变更状态及 SHA-256 |
| 确定性转换 | `update_component_config` | 完整 Vue、源码哈希、ComponentPatch | 校验组件定义后精确更新 `itemsConfig`，返回完整 Vue 与 SHA-256 |

### 7.2 四个 Claude Code Skill

| Skill | 适用场景 | 调用的 MCP 工具 | 本地职责 |
| --- | --- | --- | --- |
| `/generate-query-page` | 首次生成查询页、会话内补充标准按钮 | 首次生成：4 个查询工具 + `generate_query_page`；按钮增量：`update_query_page_menu` | 解析需求、构建 PageSpec/Patch、置信度决策、校验路径与结构、写 Vue、首次配置路由、输出报告 |
| `/generate-edit-page` | 生成新增/修改形态的编辑页 | `resolve_edit_field`、`search_component(detail=full)`、`resolve_dict(context=edit)`、`generate_edit_page` | 构建内存 EditPageSpec、汇总字段/List 证据、写入 Vue，并在写入成功后安全更新 `pageRoutes.js`；不搜索页面示例 |
| `/generate-detail-page` | 生成详情只读页 | `resolve_detail_field`、`search_component(detail=full)`、`resolve_dict(context=detail)`、`generate_detail_page` | 构建内存 DetailPageSpec，安全写 `_view.vue` 并更新路由；不搜索页面示例 |
| `/modify-component-config` | 修改查询页或编辑页静态 `itemsConfig` | `search_component(detail=full)` + `update_component_config` | 查询页修改 `config.props/on`；编辑页修改 `hFormItem.props` 与 `children.props/on`；执行唯一定位、类型校验、并发校验和安全写回 |

---

## 8. 知识库构建与持续改进闭环

```mermaid
flowchart LR
    A["挑选 20～50 个<br/>高质量标准查询页"] --> B["Knowledge Builder<br/>AST/静态扫描"]
    L["locale/**/zh-CN.js<br/>静态中文映射"] --> B
    C["组件清单与完整定义<br/>componentsExport + components/*.json"] --> D["ComponentRegistry"]
    B --> E["knowledge/query-pages.json + edit-pages.json + detail-pages.json<br/>查询、编辑与详情字段证据"]
    M["COM_METADATA.json"] --> F["KnowledgeStore<br/>无历史候选时字段兜底"]
    E --> F
    D --> F
    F --> G["MCP 查询与生成"]
    G --> H["开发者 Review"]
    H --> I{"发现哪类问题？"}
    I -->|字段/组件/字典证据错误| J["修正数据源或扫描器"]
    I -->|生成规则缺陷| K["修正 Schema、模板或转换器"]
    I -->|新业务案例| N["补充 eval case"]
    J --> B
    K --> G
    N --> G
```

知识库不是一次性文档，而是由高质量历史页面、组件定义、元数据和评测案例共同维护的工程资产。问题应优先进入数据源、扫描器或 eval，而不是只在 Prompt 中打补丁。

---

## 9. 部署拓扑图

```mermaid
flowchart LR
    subgraph DEV["开发者电脑 / 业务仓库"]
        USER["开发者"]
        CLAUDE["Claude Code<br/>Rules + Skills"]
        CONFIG[".mcp.json<br/>远程 MCP URL"]
        PROJECT["Vue2 业务源码"]
        USER --> CLAUDE
        CONFIG --> CLAUDE
        CLAUDE <--> PROJECT
    end

    subgraph INTRANET["受信任内网"]
        FW["防火墙 / 安全组 / ACL<br/>仅允许可信网段"]
        NGINX["可选 Nginx HTTPS<br/>关闭代理缓冲"]
        APP["Node.js 20+ MCP 服务<br/>systemd 托管<br/>/mcp + /health"]
        ASSET["部署资产<br/>dist / data / schemas / templates"]
        FW --> NGINX --> APP
        ASSET --> APP
    end

    CLAUDE -->|"Streamable HTTP<br/>内网或 HTTPS"| FW
    APP -."只处理请求内容<br/>不能访问开发者本地路径".-> CLAUDE
```

### 部署要点

- 默认地址：`http://127.0.0.1:3000/mcp`；
- 团队部署时由 `.mcp.json` 指向内网 IP 或 HTTPS 域名；
- MCP 已切换为 Streamable HTTP，不依赖业务工程本地安装 `tools/frontend-ai`；
- 服务端需要 Node.js 20+，可由 systemd 管理；
- 当前服务没有 Token 或账号鉴权，**不得直接开放公网**；
- 推荐使用防火墙/安全组限制来源，或通过 Nginx 在内网提供 HTTPS；
- `update_query_page_menu` 和 `update_component_config` 会向可信内网服务发送完整 Vue 源码，单文件上限为 1 MiB。

---

## 10. 安全与稳定性控制

```mermaid
flowchart LR
    INPUT["用户输入 / 本地源码"] --> P1["路径与工程边界校验"]
    P1 --> P2["Zod 参数校验"]
    P2 --> P3["请求大小限制"]
    P3 --> P4["JSON Schema 校验"]
    P4 --> P5["组件定义或历史证据校验"]
    P5 --> P6["确定性模板/AST 转换"]
    P6 --> P7["服务端返回完整结果"]
    P7 --> P8["原样写入"]
    P8 --> P9["写后语法与结构复核"]
```

| 控制点 | 机制 | 防范风险 |
| --- | --- | --- |
| 项目边界 | 目标绝对路径必须位于当前项目根目录内 | 越权写文件、路径穿越 |
| 文件名约束 | MCP 只接受无目录分隔符的普通 `.vue` 文件名 | 服务端路径注入 |
| 输入大小 | Vue ≤ 1 MiB、PageSpec ≤ 512 KiB、Patch ≤ 128 KiB | 超大请求与资源滥用 |
| 协议校验 | Zod + AJV JSON Schema | 字段缺失、类型错误、非预期结构 |
| 证据阈值 | 低于 0.75 的关键字段不自动采用 | AI 幻觉与错误字段映射 |
| 定义校验 | 组件修改必须精确取得完整 definition | 使用不存在的 prop/event |
| 组件修改源码完整性 | `/modify-component-config` 请求携带 `sourceSha256`，服务端复核 | 组件补丁输入内容不一致 |
| 组件修改响应完整性 | `/modify-component-config` 复算服务端 `contentSha256` | 组件补丁响应损坏或内容不完整 |
| 组件修改并发保护 | `/modify-component-config` 写前比较原始哈希 | 覆盖开发者并发修改 |
| 写后验证 | 页面生成检查语法与目标结构；组件修改另复核哈希 | 落盘异常或非预期转换 |
| 事务语义 | 补丁任一项无效则不写；两个路由先整体预检 | 部分更新造成源码不一致 |
| 幂等性 | 已有菜单、配置和事件不重复添加 | 重复执行破坏代码 |
| 网络边界 | 仅可信内网访问，禁止公网暴露 | 未鉴权服务被非授权调用 |

---

## 11. 异常处理原则

系统遵循“可停止、可解释、不猜测、不静默覆盖”的策略：

| 异常场景 | 系统行为 |
| --- | --- |
| MCP 不可用 | 停止生成，不允许绕过证据流程自由产码 |
| 字段或组件无可靠证据 | 保留 `null`、TODO 或 unresolved |
| 目标路径不唯一或越界 | 停止并要求用户明确目标 |
| 目标文件已存在 | 首次生成前必须取得覆盖许可 |
| 生成目标在远程调用期间由不存在变为已创建 | 停止写入并报告目标状态变化 |
| 组件修改期间源码或响应哈希不一致 | `/modify-component-config` 停止，不写本地文件 |
| 组件请求中存在未知/不兼容项 | 整个补丁不写入，不做部分成功 |
| 路由更新失败 | 保留已经生成的 Vue，并明确报告路由失败原因 |
| 非标准按钮或复杂业务逻辑 | 写入 `businessTodos`，交由开发者实现 |

---

## 12. 总结


### 12.1 目标

> 这套方案不是让 AI 自由编写公司业务代码，而是把 AI 放进一条受约束的工程流水线。Claude Code 负责理解用户意图，Skill 负责按标准流程执行，MCP 提供内部字段、组件、字典和历史页面证据，PageSpec 把自然语言转成可校验协议，最后由模板和 AST 转换器稳定产码。任何低置信度或涉及业务决策的内容都会保留为 TODO，并通过路径、大小、Schema、结构检查和补丁事务语义控制风险；组件配置修改另保留 SHA-256 并发保护。

### 12.2 总结

该架构实现了三个关键平衡：

- **效率与准确性的平衡：** 标准骨架自动生成，关键映射必须有证据；
- **智能与确定性的平衡：** LLM 做理解，确定性程序做最终转换；
- **自动化与安全性的平衡：** 自动写入前后均验证，业务复杂度留给开发者。

当前阶段聚焦 Vue2 查询页，待查询页达到稳定可用后，再基于同一架构扩展表单页、详情页和弹窗场景。

---

## 13. 源码与配置索引

| 内容 | 仓库位置 |
| --- | --- |
| 查询页生成 Skill | `.claude/skills/generate-query-page/SKILL.md` |
| 组件配置修改 Skill | `.claude/skills/modify-component-config/SKILL.md` |
| Vue2 查询页 Rules | `.claude/rules/query-page.md` |
| MCP 客户端示例 | `.mcp.json.example` |
| MCP HTTP 入口 | `tools/frontend-ai/src/mcp/index.ts` |
| MCP 工具注册 | `tools/frontend-ai/src/mcp/server.ts` |
| 知识库读取与检索 | `tools/frontend-ai/src/mcp/store.ts` |
| 组件注册表 | `tools/frontend-ai/src/mcp/component-registry.ts` |
| 远程确定性转换服务 | `tools/frontend-ai/src/mcp/codegen-tools.ts` |
| 查询页模板生成 | `tools/frontend-ai/src/codegen/generate.ts` |
| 菜单增量转换 | `tools/frontend-ai/src/codegen/update-menu.ts` |
| 组件配置转换 | `tools/frontend-ai/src/codegen/component-config-editor.ts` |
| PageSpec Schema | `tools/frontend-ai/schemas/query-page.schema.json` |
| 菜单 Patch Schema | `tools/frontend-ai/schemas/menu-patch.schema.json` |
| 组件 Patch Schema | `tools/frontend-ai/schemas/component-config-patch.schema.json` |
| 标准 Vue 模板 | `tools/frontend-ai/templates/query-table.vue.ejs` |
| 知识库与组件数据 | `tools/frontend-ai/data/` |

## 使用效果

![alt text](./assets/01-1.png)

<img src="./assets/01-2.png" alt="" style="width: 100%; height: auto;">