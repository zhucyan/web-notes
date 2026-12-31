# 谷歌浏览器接口调试技巧

> 包含修改请求入参重新发送，修改返回数据，模拟弱网和断网，以及一个自定义接口调试插件

## 修改接口请求参数并重新发送

例如页面调用以下接口：
```javascript
axios.post('/api/user/list', {
  pageNum: 1,
  pageSize: 10,
  userName: '张三'
})
```

现在想尝试修改 `pageSize`，无需修改项目代码。

<h5>操作步骤：</h5>

1. 打开 Network。
2. 选择 Fetch/XHR。
3. 找到对应请求。
4. 右键请求。
5. 选择 Copy → Copy as fetch。
6. 将代码粘贴到 Console。
7. 修改参数后执行。

<img src="./assets/03-01.png" alt="" style="width: 100%; height: auto;">

复制出来的代码大致如下：

```javascript
fetch('/api/user/list', {
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    pageNum: 1,
    pageSize: 100,
    userName: '李四'
  }),
  method: 'POST'
})
  .then(res => res.json())
  .then(res => {
    console.log(res)
  })
```

<h5>可以修改：</h5>

- 请求地址
- 请求方式
- Query 参数
- Body 参数
- 请求 Headers
- 分页参数

`需要注意，重新执行 fetch 会发起一次独立请求，返回结果不会自动更新原有 Vue 页面的数据。对于新增、支付、删除等有副作用的接口，避免在生产环境重复执行。`

## 修改接口返回数据 Mock

前端自定义修改后台返回数据，来快速测试自己的页面逻辑。  


<h5>操作步骤：</h5>

1. 打开 Network。
2. 找到对应接口。
3. 右键选择 Override content。
4. 第一次使用时选择一个本地文件夹。
5. 允许 Chrome 访问该文件夹。
6. 修改打开的响应内容。
7. 按 Ctrl + S 保存。
8. 刷新页面或重新触发请求。

之后匹配的请求就可以使用本地响应内容，测试页面展示效果。


<h5>关闭方式</h5>

Sources
  → Overrides
  → 取消勾选 Enable Local Overrides

## 模拟弱网和断网

打开Network → 选择接口 → Throttle requests 可以选择预设网络环境或自定义限速。  

适用于测试：loading效果，重复点击提交等场景。

<img src="./assets/03-7.png" alt="" style="width: 100%; height: auto;"/>


## 分析接口到底慢在哪里

打开Network → 选择对应请求 → Timing

| 阶段 | 含义 |
|---|---|
| Queueing | 请求排队 |
| Stalled | 请求发送前等待 |
| DNS Lookup | DNS 解析 |
| Initial connection | 建立连接 |
| SSL | TLS 握手 |
| Request sent | 发送请求 |
| Waiting for server response | 等待首字节，TTFB |
| Content Download | 下载响应内容 |

<img src="./assets/03-8.png" alt="" style="width: 100%; height: auto;"/>


## 查找接口是在哪里调用

如果你接受的别人的代码，对页面逻辑不清楚，页面初始化调用了很多个接口，想知道其中一个接口在哪里调用的。  
例如：
```text
/api/order/queryOrderList
```

### 方法一：Initiator

打开Initiator->查看请求调用栈->点击对应的业务代码位置，即可跳转到 Sources

```text
Network → 对应接口详情 → Initiator
```
<img src="./assets/03-2.png" alt="" style="width: 100%; height: auto;"/>

### 方法二：XHR/fetch Breakpoints

打开：

```text
Sources
  → XHR/fetch Breakpoints
  → 点击 +
```

输入接口名称：
```text
queryOrderList
```
重新触发请求。

<img src="./assets/03-3.png" alt="" style="width: 100%; height: auto;"/>

当请求 URL 包含该字符串时，浏览器会自动暂停 JavaScript 执行。

此时可以查看：
- Call Stack 调用栈
- Scope 作用域
- 当前请求参数
- 上层业务函数
- 请求发起时机

<h5>关闭方式</h5>

双击，从输入框中删除接口名称即可取消（注意不同浏览器版本可能有差异）

<img src="./assets/03-4.png" alt="" style="width: 100%; height: auto;"/>

## 页面跳转后保留接口记录

<h5>Network</h5>

勾选Network → Preserve log可以保留network的记录，适用于登录跳转，页面重定向等场景

<img src="./assets/03-5.png" alt="" style="width: 100%; height: auto;"/>

<h5>Console</h5>

Console 中也可以开启 Preserve log，保留页面跳转前的日志。

<img src="./assets/03-6.png" alt="" style="width: 100%; height: auto;"/>

## Console技巧

### console.table 表格化展示数据

```javascript
const users = [
  { id: 1, name: '张三', age: 18 },
  { id: 2, name: '李四', age: 20 },
  { id: 3, name: '王五', age: 22 }
]

console.table(users)
```

### console.trace 查看函数调用链

例如一个方法被多次执行，但是不知道是谁调用的。

```javascript
function getUserInfo() {
  console.trace('getUserInfo 调用来源')

  // 业务代码
}
```

### console.time 统计代码执行时间

```javascript
console.time('数组处理')

const arr = Array.from(
  { length: 100000 },
  (_, index) => index
)

arr.filter(item => item % 2 === 0)

console.timeEnd('数组处理')
```

### 其他实用 Console 方法

| 方法 | 功能 |
|---|---|
| `console.log()` | 普通日志 |
| `console.warn()` | 警告日志 |
| `console.error()` | 错误日志 |
| `console.table()` | 表格化展示 |
| `console.trace()` | 调用栈 |
| `console.time()` | 开始计时 |
| `console.timeLog()` | 输出当前计时 |
| `console.timeEnd()` | 结束计时 |
| `console.count()` | 统计执行次数 |
| `console.countReset()` | 重置计数 |
| `console.group()` | 日志分组 |
| `console.groupCollapsed()` | 默认折叠分组 |
| `console.groupEnd()` | 结束分组 |
| `console.assert()` | 条件不成立时输出错误 |
| `console.dir()` | 查看对象属性 |
| `console.clear()` | 清空控制台 |

## Sources 源码与断点技巧

### 条件断点 Conditional breakpoint

假设有以下代码：
```javascript
for (let i = 0; i < 10000; i++) {
  const user = users[i]

  handleUser(user)
}
```
只想调试 id 为 888 的用户。

普通断点可能需要按几百次 F8。

可以在 handleUser(user) 所在行的行号上右键，选择：
```text
Add conditional breakpoint
```

输入：
```javascript
user.id === 888
```

只有满足条件时才会暂停。

## 油猴自定义调试工具

借助油猴脚本，实现当前ip的接口拦截，请求参数修改和返回参数修改等功能。

```javascript

// ==UserScript==
// @name         接口调试面板
// @namespace    local.debug
// @version      1.0.0
// @description  同源 Fetch / XHR 调试、暂停编辑、Mock 与导出。请添加自己的开发域名。
// @match        http://localhost/*
// @match        http://127.0.0.1/*
// @match        https://localhost/*
// @match        https://127.0.0.1/*
// @run-at       document-start
// @sandbox      raw
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict'

  const prefix = '/apache/tbsp/'
  const storage = 'tbsp.debug.rules.v1'
  const nativeFetch = window.fetch.bind(window)
  const proto = XMLHttpRequest.prototype
  const {open, send, setRequestHeader, abort} = proto
  const states = new WeakMap()
  const history = [], queue = []

  let rules = {}, selected, serial = 0, active = true

  try {
    rules = JSON.parse(localStorage.getItem(storage)) || {}
  } catch {}

  const host = document.createElement('div')
  const ui = host.attachShadow({mode:'open'})
  const $ = id => ui.getElementById(id)

  ui.innerHTML = `
  <style>
    :host{all:initial;font:14px/1.5 system-ui,sans-serif;color:#172e45}
    *{box-sizing:border-box} [hidden]{display:none!important}
    button,input,textarea,select{font:inherit;color:inherit;border:1px solid #ccd8e3;border-radius:7px;background:white;padding:6px 10px}
    button{cursor:pointer;white-space:nowrap} button:hover{border-color:#009789}
    button:disabled{opacity:.45;cursor:default}
    #badge,#box{position:fixed;z-index:2147483647;right:16px;bottom:24px;box-shadow:0 12px 48px #0c274533}
    #badge,.primary{background:#08786d;color:white;border-color:transparent}
    #badge{border-radius:24px;padding:10px 17px;font-weight:600}
    #box{background:white;border:1px solid #cedbe7;border-radius:14px;overflow:auto;width:min(930px,96vw);height:min(680px,93vh);display:flex;flex-direction:column}
    header,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    header{padding:12px 16px;background:#112c44;color:white}
    header button{background:#23425c;border:0} b{font-size:16px} .grow{flex:1}
    main{display:grid;grid-template-columns:29% 71%;flex:1;min-height:415px}
    aside{background:#f2f6fa;padding:12px;display:flex;flex-direction:column;gap:10px;min-height:0}
    #list{overflow:auto;flex:1} #list button{width:100%;text-align:left;display:block;margin-bottom:6px;overflow:hidden;text-overflow:ellipsis}
    small{display:block;color:#557188;font-size:12px}
    #list .chosen{border-color:#009789;background:#dcf6ef}
    article{padding:16px;overflow:auto;display:flex;flex-direction:column;gap:10px}
    textarea,#query{font:13px/1.6 Consolas,monospace;width:100%;resize:vertical}
    textarea{flex:1;min-height:150px;background:#f8fafc;tab-size:2}
    #path{overflow-wrap:anywhere;font-weight:600}
    #notice{padding:8px 14px;background:#eaf3fa;color:#355573;overflow-wrap:anywhere}
    #pending{background:#fff2d4;padding:10px;color:#854600}
    #local{max-width:100%;font-size:12px} .danger{color:#b83232}
    @media(max-width:650px){main{display:flex;flex-direction:column}aside{height:135px;flex-shrink:0}#box{right:2vw}article{min-height:300px}}
  </style>

  <button id="badge">API · 0</button>

  <section id="box" hidden>
    <header>
      <b>接口调试</b>
      <span class="grow" id="scope"></span>
      <button id="toggle">暂停记录与规则</button>
      <button id="clear">清空记录</button>
      <button id="close">收起</button>
    </header>

    <div id="pending" hidden class="row">
      <strong id="count" class="grow"></strong>
      <button id="jump">查看待处理</button>
      <button id="release">全部原样发送</button>
    </div>

    <main>
      <aside>
        <input id="filter" placeholder="搜索接口路径">
        <div id="list"></div>
      </aside>

      <article id="empty">
        请在页面触发一次查询，再从左侧选择接口。
        <small>
          按方法和路径匹配规则，忽略查询参数。
          Alt + Shift + D 可展开或收起。
        </small>
        <button id="reset">清除本站全部规则</button>
      </article>

      <article id="detail" hidden>
        <div id="path"></div>

        <div class="row">
          <select id="mode">
            <option value="off">仅记录</option>
            <option value="pause">发送前暂停</option>
            <option value="patch">自动合并 JSON 入参</option>
            <option value="mock">Mock 响应 · 不发请求</option>
          </select>

          <button id="save" class="primary">保存规则</button>
          <button id="forget">删除规则</button>
        </div>

        <small id="hint"></small>

        <div class="row">
          <button id="req">请求</button>
          <button id="res">响应</button>
          <button id="rule">规则内容</button>
          <span class="grow"></span>
          <button id="pretty">格式化</button>
          <button id="export">导出响应</button>
        </div>

        <label id="queryWrap">
          Query（不含 ?）
          <input id="query" autocomplete="off">
        </label>

        <strong id="label"></strong>

        <textarea id="editor" spellcheck="false"></textarea>

        <input
          id="local"
          type="file"
          accept=".json,application/json"
          hidden
        >

        <div class="row" id="actions">
          <button id="go" class="primary">修改后发送</button>
          <button id="original">原样发送</button>
          <button id="cancel" class="danger">取消请求</button>
        </div>

        <div class="row" id="again">
          <button id="replay">按编辑内容重发</button>
          <small>真实请求，绕过面板规则，结果仅在面板显示</small>
        </div>
      </article>
    </main>

    <div id="notice">
      记录仅保存在内存中，最多保留 100 条已完成请求。
      规则保存在本站 localStorage。
    </div>
  </section>`

  function mount(){
    if (document.documentElement) {
      document.documentElement.append(host)
    } else {
      const observer = new MutationObserver(() => {
        if(document.documentElement){
          observer.disconnect()
          mount()
        }
      })

      observer.observe(document,{childList:true})
    }
  }

  mount()

  $('scope').textContent = prefix

  const note = msg => $('notice').textContent = msg

  function show(on){
    $('box').hidden = !on
    $('badge').hidden = on
  }

  $('badge').onclick = () => show(true)
  $('close').onclick = () => show(false)

  document.addEventListener('keydown', e => {
    if(e.altKey && e.shiftKey && e.code==='KeyD') {
      show($('box').hidden)
    }
  })

  ui.addEventListener('keydown', e => {
    if(!e.altKey) e.stopPropagation()
  })

  function render(){
    $('badge').textContent = queue.length
      ? '待处理 · '+queue.length
      : 'API · '+history.length

    $('pending').hidden = !queue.length
    $('count').textContent = queue.length+' 个请求等待发送'

    const items = document.createDocumentFragment()

    for(const r of history){
      if(!r.key.toLowerCase().includes(
        $('filter').value.toLowerCase()
      )) continue

      const el = document.createElement('button')

      el.className = selected===r ? 'chosen' : ''
      el.title = r.key
      el.textContent = r.url.pathname.slice(prefix.length) || '/'

      const info = document.createElement('small')

      info.textContent =
        '#'+r.id+' '+r.method+' · '+r.status+' '+
        (r.ms ?? '')+(r.ms!=null?'ms':'')

      el.append(info)
      el.onclick = () => select(r)

      items.append(el)
    }

    $('list').replaceChildren(items)
  }

  $('filter').oninput = render

  function select(r){
    selected = r

    $('detail').hidden = !r
    $('empty').hidden = !!r

    if(r){
      $('path').textContent = r.kind+' · '+r.key
      $('query').value = r.url.search.slice(1)

      const rule = rules[r.key]

      $('mode').value = rule?.mode || 'off'

      r.draft = rule?.data || '{}'
      r.edit = r.body ?? ''

      $('actions').hidden = !r.wait
      $('again').hidden = !!r.wait
      $('replay').disabled = !r.done

      hint()
      tab('req')
    }

    render()
  }

  function hint(){
    $('hint').textContent = {
      off:'记录请求与响应。选择其他模式后点保存，下次调用生效。',
      pause:'下次调用时自动展开，可编辑 Query 和文本请求体。',
      patch:'规则内容填写 JSON 对象，仅覆盖请求体同名顶层字段。',
      mock:'规则内容为完整响应 JSON，可导入本地文件。返回 HTTP 200。'
    }[$('mode').value]
  }

  function tab(t){
    const r = selected

    r.tab = t

    $('queryWrap').hidden = t!=='req'
    $('local').hidden = t!=='rule' || $('mode').value!=='mock'

    $('label').textContent = {
      req:'Body · 原始文本',
      res:'响应 · '+r.status,
      rule:'规则内容 · JSON'
    }[t]

    $('editor').readOnly =
      t==='res' ||
      (t==='req' && /^(GET|HEAD)$/.test(r.method))

    $('editor').value = t==='req'
      ? r.edit
      : t==='res'
        ? r.response??'暂无文本响应'
        : r.draft

    for(const id of ['req','res','rule']) {
      $(id).classList.toggle('primary',id===t)
    }
  }

  for(const id of ['req','res','rule']) {
    $(id).onclick = () => tab(id)
  }

  $('editor').oninput = () => {
    if(selected.tab==='req') {
      selected.edit = $('editor').value
    }

    if(selected.tab==='rule') {
      selected.draft = $('editor').value
    }
  }

  $('mode').onchange = () => {
    hint()

    const m = $('mode').value

    if(m==='mock' || m==='patch'){
      selected.draft = rules[selected.key]?.mode===m
        ? rules[selected.key].data
        : m==='mock'
          ? selected.response??'{}'
          : '{}'

      tab('rule')
    } else {
      tab('req')
    }
  }

  $('local').onchange = async () => {
    const file = $('local').files[0]
    const r = selected

    $('local').value = ''

    if(!file) return

    try{
      const raw = await file.text()

      JSON.parse(raw)

      if(selected===r){
        r.draft = raw

        tab('rule')

        note('已导入，点击保存规则后生效')
      }
    }catch{
      note('无法读取有效 JSON')
    }
  }

  $('pretty').onclick = () => {
    try{
      $('editor').value = JSON.stringify(
        JSON.parse($('editor').value),
        null,
        2
      )

      $('editor').oninput()
    }catch{
      note('当前内容不是有效 JSON')
    }
  }

  function persist(next){
    try{
      localStorage.setItem(storage,JSON.stringify(next))

      rules = next

      note('规则已更新，下次调用生效。请勿持久保存敏感数据。')

      return true
    }catch{
      note('保存失败，请检查本站存储权限或剩余空间')
    }
  }

  const object = v =>
    v!==null &&
    typeof v==='object' &&
    !Array.isArray(v)

  $('save').onclick = () => {
    const mode = $('mode').value
    const data = selected.draft

    if(mode==='off') return $('forget').click()

    try{
      if(mode==='mock') JSON.parse(data)

      if(mode==='patch' && !object(JSON.parse(data))) {
        throw Error()
      }
    }catch{
      return note('规则 JSON 无效，自动合并需要一个对象')
    }

    persist({
      ...rules,
      [selected.key]:{
        mode,
        data:mode==='pause'?'':data
      }
    })
  }

  $('forget').onclick = () => {
    const next = {...rules}

    delete next[selected.key]

    if(persist(next)) select(selected)
  }

  $('reset').onclick = () => {
    if(confirm('清除本站所有调试规则？')) {
      persist({})
    }
  }

  $('clear').onclick = () => {
    for(let i=history.length-1;i>=0;i--) {
      if(history[i].done) history.splice(i,1)
    }

    select(queue[0])
  }

  $('toggle').onclick = () => {
    active = !active

    $('toggle').textContent = active
      ? '暂停记录与规则'
      : '恢复记录与规则'

    note(
      active
        ? '已恢复'
        : '新请求将直通，已有待处理请求仍需处理'
    )
  }

  $('export').onclick = () => {
    const r = selected

    try{
      JSON.parse(r.response)
    }catch{
      return note('没有可导出的 JSON 响应')
    }

    const a = document.createElement('a')

    a.download = (
      r.url.pathname
        .slice(prefix.length)
        .replace(/[\\/:*?"<>|]/g,'_') || 'data'
    )+'.json'

    a.href = URL.createObjectURL(
      new Blob([r.response],{
        type:'application/json'
      })
    )

    a.click()

    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }

  function match(input){
    if(!active) return

    try{
      const u = new URL(input, document.baseURI)

      if(
        u.origin===location.origin &&
        u.pathname.startsWith(prefix)
      ) {
        return u
      }
    }catch{}
  }

  function record(kind,url,method,body,retry){
    const r = {
      id:++serial,
      kind,
      url,
      method,
      body,
      retry,
      key:method+' '+url.pathname,
      status:'发送中',
      start:performance.now()
    }

    history.unshift(r)

    render()

    return r
  }

  function finish(r,status,response){
    if(r.done) return

    r.done = true
    r.status = String(status)
    r.ms = Math.round(performance.now()-r.start)
    r.response = response

    let n = 0

    for(const old of [...history]) {
      if(old.done && ++n>100) {
        history.splice(history.indexOf(old),1)
      }
    }

    if(selected===r){
      $('replay').disabled = false

      if(r.tab==='res') tab('res')
    }

    render()
  }

  function decide(r,run,cancel){
    const rule = rules[r.key]

    if(rule?.mode==='pause'){
      r.wait = {run,cancel}
      r.status = '待处理'

      queue.push(r)

      if(queue.length===1){
        select(r)
        show(true)
      } else {
        render()
      }

      return
    }

    if(rule?.mode==='patch'){
      try{
        const data = JSON.parse(r.body)

        if(!object(data)) throw Error()

        r.body = JSON.stringify({
          ...data,
          ...JSON.parse(rule.data)
        })
      }catch{
        note('自动合并仅支持 JSON 对象，本次已原样发送')
      }
    }

    run(rule?.mode==='mock'?rule.data:undefined)
  }

  function edited(r){
    const url = new URL(r.url)

    if($('query').value!==url.search.slice(1)) {
      url.search = $('query').value
    }

    const body = r.edit==='' && r.body==null
      ? r.body
      : r.edit

    if(
      body!==r.body &&
      /^\s*[\[{]/.test(r.body||'')
    ) {
      JSON.parse(body)
    }

    return {url,body}
  }

  function resolve(r,action){
    if(!r?.wait) return

    if(action==='edit'){
      try{
        Object.assign(r,edited(r))
      }catch{
        return note('请求体 JSON 无效，请修正后发送')
      }
    }

    const task = r.wait

    r.wait = null

    queue.splice(queue.indexOf(r),1)

    r.start = performance.now()
    r.status = '发送中'

    if(selected===r) {
      select(queue[0]||r)
    } else {
      render()
    }

    try{
      if(action==='cancel') {
        task.cancel()
      } else {
        task.run()
      }
    }catch(err){
      finish(r,'失败')
      note(String(err))
    }
  }

  $('jump').onclick = () => select(queue[0])

  $('release').onclick = () => {
    [...queue].forEach(r=>resolve(r,'original'))
  }

  $('go').onclick = () => resolve(selected,'edit')

  $('original').onclick = () => resolve(selected,'original')

  $('cancel').onclick = () => resolve(selected,'cancel')

  async function capture(r,res){
    const type = res.headers.get('content-type')||''

    if(
      type &&
      !/json|^text\/(?!event-stream)|xml/i.test(type)
    ) {
      return finish(r,res.status)
    }

    try{
      finish(r,res.status,await res.clone().text())
    }catch{
      finish(r,res.status)
    }
  }

  $('replay').onclick = async () => {
    const src = selected

    let values

    try{
      values = edited(src)
    }catch{
      return note('请求体 JSON 无效')
    }

    if(!confirm(
      '向后端真实重发 '+src.key+'？写操作可能重复提交。'
    )) return

    const r = record(
      '重发',
      values.url,
      src.method,
      values.body,
      src.retry
    )

    select(r)

    tab('res')

    try{
      await capture(
        r,
        await nativeFetch(r.url,{
          ...r.retry,
          method:r.method,
          body:r.body
        })
      )
    }catch(err){
      finish(r,'失败',String(err))
    }
  }

  window.fetch = function(input,init){
    const req = input instanceof Request ? input : null
    const url = match(req?req.url:input)
    const body = init?.body

    if(
      !url ||
      (req?.body && body==null) ||
      (body!=null && typeof body!=='string')
    ) {
      return nativeFetch(input,init)
    }

    const method = (
      init?.method ||
      req?.method ||
      'GET'
    ).toUpperCase()

    const headers = new Headers(
      init?.headers??req?.headers
    )

    const credentials = init?.credentials??req?.credentials
    const signal = init?.signal??req?.signal

    const r = record(
      'Fetch',
      url,
      method,
      body,
      {headers,credentials}
    )

    const initial = url.href

    return new Promise((ok,fail)=>{
      function cancel(){
        finish(r,'已取消')

        fail(
          signal?.reason ||
          new DOMException('已取消','AbortError')
        )
      }

      const stop = () => resolve(r,'cancel')

      if(signal?.aborted) return cancel()

      signal?.addEventListener('abort',stop,{once:true})

      decide(r,mock=>{
        signal?.removeEventListener('abort',stop)

        if(mock!==undefined){
          finish(r,'Mock 200',mock)

          return ok(
            new Response(mock,{
              headers:{
                'Content-Type':'application/json'
              }
            })
          )
        }

        let target = input
        let options = init

        if(r.url.href!==initial){
          target = r.url.href

          if(req) {
            options = {
              method,
              headers,
              credentials,
              signal,
              mode:req.mode,
              redirect:req.redirect,
              cache:req.cache,
              referrerPolicy:req.referrerPolicy,
              integrity:req.integrity,
              ...init
            }
          }
        }

        if(r.body!==body) {
          options = {
            ...options,
            body:r.body
          }
        }

        nativeFetch(target,options).then(
          res=>{
            capture(r,res)
            ok(res)
          },
          err=>{
            finish(r,'失败')
            fail(err)
          }
        )
      },()=>{
        signal?.removeEventListener('abort',stop)
        cancel()
      })
    })
  }

  // 模拟常用异步 XHR 的终态，让 Axios 的 onloadend 能读到本地响应。
  function synthetic(xhr,s,raw){
    const success = raw!==undefined

    const values = {
      readyState:4,

      status:success?200:0,

      statusText:success?'OK':'',

      responseURL:s.url.href,

      response:success
        ? (
          xhr.responseType==='json'
            ? JSON.parse(raw)
            : raw
        )
        : null,

      responseText:raw||'',

      getAllResponseHeaders:()=>success
        ? 'content-type: application/json\r\n'
        : '',

      getResponseHeader:name=>
        success && name.toLowerCase()==='content-type'
          ? 'application/json'
          : null
    }

    s.keys = Object.keys(values)

    for(const key of s.keys) {
      Object.defineProperty(xhr,key,{
        configurable:true,
        value:values[key]
      })
    }

    xhr.dispatchEvent(new Event('readystatechange'))

    xhr.dispatchEvent(
      new ProgressEvent(success?'load':'abort')
    )

    xhr.dispatchEvent(new ProgressEvent('loadend'))
  }

  proto.open = function(method,input,...args){
    const old = states.get(this)

    if(old?.r?.wait || old?.timer) {
      this.abort()
    }

    if(old?.keys) {
      for(const key of old.keys) {
        delete this[key]
      }
    }

    states.delete(this)

    const result = open.call(this,method,input,...args)

    const url = match(input)

    if(url && args[0]!==false && args.length<2) {
      states.set(this,{
        method:method.toUpperCase(),
        url,
        headers:[]
      })
    }

    return result
  }

  proto.setRequestHeader = function(k,v){
    setRequestHeader.call(this,k,v)

    states.get(this)?.headers.push([k,v])
  }

  proto.abort = function(){
    const s = states.get(this)

    if(s?.r?.wait) {
      return resolve(s.r,'cancel')
    }

    if(s?.timer){
      clearTimeout(s.timer)

      s.timer = null

      finish(s.r,'已取消')

      return synthetic(this,s)
    }

    return abort.call(this)
  }

  proto.send = function(body){
    const s = states.get(this)

    if(s?.r?.wait || s?.timer) {
      throw new DOMException(
        'Request pending',
        'InvalidStateError'
      )
    }

    if(
      !active ||
      !s ||
      s.r ||
      (body!=null && typeof body!=='string') ||
      !['','text','json'].includes(this.responseType)
    ) {
      return send.call(this,body)
    }

    const r = s.r = record(
      'XHR',
      s.url,
      s.method,
      body,
      {
        headers:s.headers,
        credentials:this.withCredentials
          ? 'include'
          : 'same-origin'
      }
    )

    decide(r,mock=>{
      if(mock!==undefined){
        s.timer = setTimeout(()=>{
          s.timer = null

          finish(r,'Mock 200',mock)

          synthetic(this,s,mock)
        },0)

        return
      }

      if(r.url.href!==s.url.href){
        const {
          timeout,
          responseType,
          withCredentials
        } = this

        open.call(this,s.method,r.url.href,true)

        Object.assign(this,{
          timeout,
          responseType,
          withCredentials
        })

        for(const pair of s.headers) {
          setRequestHeader.apply(this,pair)
        }
      }

      this.addEventListener('loadend',()=>{
        try{
          finish(
            r,
            this.status||'中断',
            this.responseType==='json'
              ? JSON.stringify(this.response)
              : this.responseText
          )
        }catch{
          finish(r,'读取失败')
        }
      },{once:true})

      try{
        send.call(this,r.body)
      }catch(e){
        finish(r,'失败')
        throw e
      }
    },()=>{
      finish(r,'已取消')

      synthetic(this,s)
    })
  }
})()

```



