# 前端AI助手（组件检索/问题库维护）

> 借助Rag检索和大模型能力，实现组件的快速查阅和示例生成，同时支持维护问题库，可快速查询问题库。支持web端和vscode侧边插件两种访问方式。

## 1. 架构概览

Frontend AI Copilot 为前端开发者提供组件用法、工程规范和故障排查问答。Web 工作台还承担 FAQ 维护、知识同步和评测。VS Code 侧边栏让开发者在编辑器内提问。两端使用相同的问答协议，实际访问哪个知识库由后端地址决定。

系统采用**检索增强生成（RAG）**。FastAPI 进程先从本地知识库检索证据，再用规则组织答案，按配置调用 DeepSeek。即使没有模型密钥，系统也能返回带引用的答案。

| 本次本地验证 | 结果 | 解读 |
| --- | ---: | --- |
| Markdown 文档 | 131 篇 | 组件等文档 125 篇，FAQ 6 篇 |
| 内存知识块 / Chroma 记录 | 1,668 / 1,668 | 本次重建后数量一致 |
| 内置用例通过数 | 0 / 4 | 四条均未满足预期引用，详见第 6 节 |

### 图 1　系统边界与依赖

```mermaid
flowchart TB
    Web["Vue 3 Web 工作台"] -->|"问答、知识管理、评测"| API
    View["VS Code Webview"] -->|"消息"| Host["扩展宿主"]
    Host -->|"问答"| API
    subgraph Server["FastAPI 服务进程"]
        API["路由与请求校验"] --> QA["问答编排"]
        API --> FAQ["FAQ 管理"]
        API --> Eval["评测服务"]
        Eval --> QA
        API -->|"手动同步"| KB["知识库加载与重建"]
        FAQ -->|"写入后重载"| KB
        KB --> Memory["内存文档与知识块"]
        QA --> Search["混合检索"]
        Search --> Memory
    end
    FAQ -->|"读写"| Files[("faq/")]
    Files --> KB
    Docs[("doc/ 与可选代码目录")] --> KB
    KB -->|"重建"| DB[("本地 Chroma")]
    Search -->|"查询"| DB
    QA -.->|"在线问答可选"| Model["DeepSeek 接口"]
```

图中各服务模块在同一个 Python 进程中协作。文件保存原始知识，内存保存可直接使用的正文和元数据，Chroma 保存可重建的向量索引。评测复用问答函数，但调用时不传模型客户端。

## 2. 两个入口如何访问同一套接口

### 图 2　请求路径与开发环境配置

```mermaid
flowchart TD
    Web["Web 工作台"] --> Base{"设置了非空 VITE_API_BASE？"}
    Base -->|"是"| Direct["向指定地址发送 API 请求"]
    Base -->|"否，开发环境"| Vite["Vite 代理 /api 和 /assets"]
    Vite --> Remote["当前目标 127.0.0.0:8002"]
    VS["VS Code 侧边栏"] -->|"ask 消息携带 id 和 question"| Ext["扩展宿主"]
    Ext --> Setting["读取 frontendAiCopilot.apiBase"]
    Setting --> Local["默认 127.0.0.1:8000"]
    Direct --> Contract["POST /api/chat"]
    Remote --> Contract
    Local --> Contract
```

**联调时先核对地址。** 本地 `npm run backend:dev` 监听 8000 端口。按当前 [Vite 配置](vite.config.ts) 启动 Web，默认请求会发往内网 8002 端口。若 Web 修改了 FAQ 而侧边栏查不到，应先确认两个客户端连接到同一实例，并对照 `GET /api/health` 返回的 `docRoot`、`stats` 和 `llmEnabled`。

### 图 3　一次侧边栏问答

```mermaid
sequenceDiagram
    participant V as Vue 侧边栏
    participant H as 扩展宿主
    participant A as FastAPI
    participant Q as 问答编排
    V->>H: ask(id, question)
    alt 问题为空
        H-->>V: error(id)
    else 有效问题
        H->>A: POST /api/chat，提交 question
        A->>Q: 传入问题、知识块、索引和模型客户端
        Q-->>A: ChatResponse
        alt HTTP 请求成功
            A-->>H: JSON 响应
            H-->>V: answer(id, payload)
        else 请求失败
            H-->>V: error(id)
        end
    end
```

请求 ID 用于侧边栏匹配消息。后端 `ChatRequest` 只接收 `question`，当前调用不会自动携带聊天历史、编辑器选区或工作区源码。Web 通过 [src/api.ts](src/api.ts) 直接发起 HTTP 请求，扩展通过 [messageHandler.js](extension/src/messageHandler.js) 转发。

## 3. 知识如何进入索引

### 图 4　从文件到可引用的知识块

```mermaid
flowchart TB
    Doc["doc/ 下的 Markdown"] --> Parse["提取标题、路径和组件名"]
    FAQ["faq/ 下的 Markdown"] -->|"保留 faq/ 前缀"| Parse
    Parse --> Catalog["KnowledgeDocument 文档清单"]
    Parse --> Split["按二级及更深标题切分，跳过代码围栏内的标题"]
    Split --> Text["提取段落类型、关键词和代码标记"]
    Code["可选业务代码目录"] --> Tags{"找到组件标签？"}
    Tags -->|"是"| Snip["提取组件片段"]
    Tags -->|"否"| Import["尝试按组件导入提取片段"]
    Import -->|"匹配成功"| Snip
    Snip --> Chunk["KnowledgeChunk 知识块"]
    Text --> Chunk
    Chunk --> Cache["内存 chunks"]
    Chunk --> Hash["384 维本地哈希向量"]
    Hash --> DB[(".chroma / frontend_knowledge")]
    Catalog --> List["知识清单与统计"]
```

- **引用定位**依赖路径和标题。文档路径相对 `doc/`，例如 `tbsp/tUpload.md`。FAQ 路径保留 `faq/`。Markdown 块 ID 由路径、标题和段落序号生成，调整章节顺序可能改变 ID。
- **代码接入**只扫描仓库根目录下的 `components/`、`examples/`、`business-code/`、`projects/`，支持 Vue、TS、TSX、JS、JSX。当前工作区没有这四个目录，应用自身的 `src/` 不参与索引。代码片段只计入知识块。
- **代码切分**由 `CODE_CHUNK_MODE` 控制。`retrieval` 尽量保留成对标签，片段上限 5,000 字符。`llm` 采用较短的上下文。`auto` 根据模型开关和密钥选择策略。切分过程本身在本地执行。

### 图 5　知识更新与生效时机

```mermaid
flowchart LR
    Boot["服务启动"] --> Reload["KnowledgeBase.reload"]
    Manual["直接修改文件"] --> Sync["POST /api/knowledge/sync"]
    Sync --> Reload
    Edit["FAQ 增删改"] --> Write["写入或删除 Markdown"]
    Write --> Reload
    Reload --> Read["全量读取并更新内存"]
    Read --> Clear["尝试删除旧向量记录"]
    Clear --> Upsert["批量写入当前知识块"]
    Upsert --> Ready["后续请求使用新索引"]
```

FAQ 接口同步等待重建完成。直接编辑文件后需要手动同步或重启。当前实现按顺序更新文件、进程内存和索引，缺少原子切换。若写入后重建失败，应核对原文件和统计，再重新同步。多进程部署还需处理其他进程的内存刷新。

## 4. 如何找出回答所需的证据

### 图 6　混合检索与排序

```mermaid
flowchart TD
    Q["用户问题"] --> Terms["组件名归一化、分词、能力词扩展"]
    Terms --> Lex["遍历内存知识块，计算关键词与规则分"]
    Lex --> Top["保留最多 5 条关键词候选"]
    Top --> Has{"传入向量索引？"}
    Has -->|"否"| Result["返回最多 5 条检索结果"]
    Has -->|"是"| Vec["用原问题查询 Chroma，最多取 10 条"]
    Vec --> Map["依据块 ID 取回内存正文"]
    Map --> Merge["与关键词候选按块 ID 去重并合并分数"]
    Merge --> Sort["按总分降序，同分保留原先顺序"]
    Sort --> Result
```

问答入口指定 `limit=5`。关键词通道奖励组件名精确匹配、正文包含完整问题、代码示例和排障段落等信号。向量通道使用本地哈希特征与余弦距离，无需调用外部嵌入模型。两路得分按下式合并，未命中的通道记 0 分。

| 计算项 | 当前实现 |
| --- | --- |
| 向量分 | `max(0.05, 10 × max(0, 1 − 余弦距离))` |
| 合并分 | `关键词分 + 0.85 × 向量分` |
| 有结果时的置信度 | 首位合并分除以 18，限制在 0.35 至 0.95，保留两位小数 |

**置信度是排序分的映射，不能解释为答案正确率。** 向量候选有最低分，且当前没有最低相关性门槛。知识库缺少目标文章时，系统仍可能给出引用。第 6 节的 IE 兼容问题就命中了 IPv6 配置文章。

## 5. 如何生成答案并追溯来源

### 图 7　意图判定、证据选择与模型回退

```mermaid
flowchart TD
    R["原始检索结果"] --> Intent["结合问题措辞和前三条结果判定意图"]
    Intent --> Any{"有检索结果？"}
    Any -->|"否"| Empty["提示补充信息，置信度 0.1，引用和轨迹为空"]
    Any -->|"是"| Props{"要求列出组件属性？"}
    Props -->|"是"| Extra["从全库补充属性文档候选"]
    Props -->|"否"| Select["按意图与组件筛选证据"]
    Extra --> Select
    Select --> Template["生成规则模板答案"]
    Template --> Call{"非属性清单且已启用模型？"}
    Call -->|"否"| Local["采用模板答案"]
    Call -->|"是"| LLM["向 DeepSeek 提交问题、意图、模板和证据"]
    LLM --> Valid{"返回非空答案？"}
    Valid -->|"异常或空白"| Local
    Valid -->|"是"| Generated["采用模型答案"]
    Local --> Output["组装答案、意图、置信度、引用与检索轨迹"]
    Generated --> Output
```

意图包括组件用法 `component_usage`、规范咨询 `standard_question` 和问题排查 `troubleshooting`。排障优先聚焦相关 FAQ，组件问题按组件和文档聚焦。属性清单直接保留规则生成的表格，避免模型改写时遗漏字段。

开启 `LLM_ENABLED` 并设置 `DEEPSEEK_API_KEY` 后，服务启动时创建模型客户端。模型请求包含规则答案和最多 5 条证据，单条正文清理时设定 1,800 字符上限。接入内部资料前应核对 `DEEPSEEK_BASE_URL` 和数据外发范围。模型异常回退仅覆盖生成阶段。

### 图 8　为什么引用和检索轨迹可能不同

```mermaid
flowchart LR
    Hits["原始排序，最多 5 条"] --> Trace["retrieval_trace 展示分数与命中词"]
    Hits --> Score["confidence 取首位分数计算"]
    Hits --> Pick["按意图筛选回答证据"]
    More["属性清单额外候选"] --> Pick
    Pick --> Cite["citations 最多引用 3 条证据"]
    Pick --> Answer["answer 使用所选证据组织正文"]
```

排查时先看 `retrieval_trace` 中是否出现目标章节，再用 `citations` 的 `path`、`heading` 和 `chunk_id` 核对证据。若目标已召回却没有被引用，重点检查证据筛选。若引用正确但正文遗漏关键参数，再检查模板和模型输出。

## 6. 评测结果与改进顺序

### 图 9　自动评测与人工复核

```mermaid
flowchart TD
    Cases["evaluation/cases.json"] --> Run["POST /api/evaluation/run"]
    Run --> Ask["逐题调用 answer_question，使用当前索引和规则模板"]
    Ask --> Checks["检查意图、引用路径、关键词、答案章节"]
    Checks --> Pass{"四项全部通过？"}
    Pass -->|"是"| OK["计入通过数"]
    Pass -->|"否"| Fail["记录缺失项和答案预览"]
    OK --> Report["汇总通过率和平均分"]
    Fail --> Report
    Report -.-> Review["人工核对预期路径、语料和排序"]
    Review -.->|"修正后复测"| Run
```

本次在临时目录创建 Chroma 索引，使用当前仓库文件调用 `EvaluationService.run`。每题四项等权，单项内部要求全部满足。**平均分为 0.56，通过率为 0%。** 下面是本地规则链路的结果，未测试线上实例或 DeepSeek 输出。

| 用例 | 得分 | 观测结果 | 优先处理 |
| --- | ---: | --- | --- |
| Upload 大小与类型 | 0.50 | 引用均为 `hui/upload.md`，缺少 `accept` 和 `format-array` | 明确题目指向的组件库，核对 `tbsp/tUpload.md` 后再调整排序 |
| 组织树多选 | 0.75 | 已引用 `tbsp/uOrganizationSelectTree.md`，预期只写了文件名 | 将预期改为完整相对路径后复测 |
| IE 兼容 | 0.50 | 预期的 `faq/fe-ie-compat-001.md` 缺失，实际引用 IPv6 配置 | 补充经验证的兼容方案，或更新失效用例 |
| 开发服务器启动报错 | 0.50 | 预期的 `faq/fe-dev-server-crypto-001.md` 缺失，引用了表单、表格和树组件文档 | 恢复对应 FAQ，增加缺少依据时的测试 |

**建议先修正评测基线，再调整检索。** 两道组件题的预期路径均缺少目录前缀，两道排障题所需的 FAQ 均未出现在当前目录。仅调整向量权重无法解决这些问题。四条样本也不足以推断整体问答准确率。

| 优先级 | 建议 | 验收方式 |
| --- | --- | --- |
| P0 | 核对引用路径和知识覆盖，区分 HUI 与 TBSP 同类组件 | 每个预期来源都能定位到文件，复测时逐题记录引用和缺失项 |
| P1 | 加入无关问题与跨组件库对照题，校准证据不足时的响应 | 同时检查误答和错误拒答，单独记录模型开启后的结果 |
| P1 | 共享部署前补充访问控制，限制 FAQ 写入、同步和静态资料访问 | 验证未授权请求无法读写受限内容，核对外发证据范围 |
| P2 | 当重建耗时影响使用时，引入版本化索引和进程间刷新 | 重建失败仍能查询旧版本，多实例返回相同版本 |

## 7. 实现与接口索引

| 职责 | 接口或操作 | 关键源码 |
| --- | --- | --- |
| Web 工作台与侧边栏 | Web 构建到 `dist/`，Webview 构建到 `extension/dist-vscode/` | (App.vue)(src/App.vue) · `VscodeChat.vue`(src/VscodeChat.vue) · `扩展宿主`(extension/src/chatViewProvider.js) |
| 路由与静态文件 | `GET /api/health`、`/assets/doc`、`/assets/faq` | `main.py`(backend/app/main.py) |
| 知识清单与同步 | `GET /api/knowledge/documents`、`POST /api/knowledge/sync` | `知识库`(backend/app/knowledge_base.py) · (文档切分)(backend/app/ingestion.py) · `代码切分`(backend/app/code_ingestion.py) |
| 问答与检索 | `POST /api/chat` | (检索)(backend/app/retrieval.py) · `向量索引`(backend/app/vector_store.py) · `问答`(backend/app/assistant.py) · `模型`(backend/app/llm.py) |
| FAQ 管理 | `GET/POST /api/faq`、`GET/PUT/DELETE /api/faq/{entry_id}` | `FAQ 服务`(backend/app/faq_service.py) |
| 回归评测 | `GET /api/evaluation/cases`、`POST /api/evaluation/run` | `用例`(evaluation/cases.json) · `评测服务`(backend/app/evaluation_service.py) |

## 使用效果

组件查询

![alt text](./assets/02-1.png)

问题库维护

![alt text](./assets/02-2.png)

问题库查询

![alt text](./assets/02-3.png)