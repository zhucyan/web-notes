# Vue 响应式原理

## 从 Vue 的第一次提交探索响应式原理

下面这段 HTML 里有 5 个段落，前 3 个都写着<span v-pre>{{msg}}</span>。运行后，前 3 个段落都会显示 `hello`，后两个段落暂时为空。

试着在浏览器控制台执行 `app.data.msg = '你好'`。我们只给一个属性赋了值，页面上却有 3 处文字一起变化。**代码怎么知道该更新哪 3 个位置？又是怎么在赋值时触发更新的？**

先保留完整代码，方便复制到本地 HTML 文件中运行。阅读时可以从最后的 `new Element('test', { msg: 'hello' })` 往回看。

```html
<!DOCTYPE html>
<html>
	<head>
		<title>ideal</title>
		<meta charset="utf-8">
	</head>
	<body>
		<div id="test">
			<p>{{msg}}</p>
			<p>{{msg}}</p>
			<p>{{msg}}</p>
			<p>{{what}}</p>
			<p>{{hey}}</p>
		</div>
		<script>
			var bindingMark = 'data-element-binding'
			function Element (id, initData) {

				var self	 = this,
					el 		 = self.el = document.getElementById(id)
					bindings = {} // the internal copy
					data 	 = self.data = {} // the external interface
					content  = el.innerHTML.replace(/\{\{(.*)\}\}/g, markToken)

				el.innerHTML = content

				for (var variable in bindings) {
					bind(variable)
				}

				if (initData) {
					for (var variable in initData) {
						data[variable] = initData[variable]
					}
				}

				function markToken (match, variable) {
					bindings[variable] = {}
					return '<span ' + bindingMark + '="' + variable +'"></span>'
				}

				function bind (variable) {
					bindings[variable].els = el.querySelectorAll('[' + bindingMark + '="' + variable + '"]')
				    ;[].forEach.call(bindings[variable].els, function (e) {
				        e.removeAttribute(bindingMark)
				    })
					Object.defineProperty(data, variable, {
						set: function (newVal) {
						    [].forEach.call(bindings[variable].els, function (e) {
						        bindings[variable].value = e.textContent = newVal
						    })
						},
						get: function () {
						    return bindings[variable].value
						}
					})
				}
			}
			
			var app = new Element('test', {
				msg: 'hello'
			})

		</script>
	</body>
</html>
```

### 1. 给模板中的每个插值留一个位置

`new Element('test', ...)` 先找到 `#test`，再用正则匹配它的 `innerHTML`。每匹配到一个插值，`replace` 就调用一次 `markToken`。

以第一个 `{{msg}}` 为例，`match` 是完整的 <span v-pre>{{msg}}</span>，`variable` 是括号里捕获的 `'msg'`。`markToken` 在 `bindings` 中记下这个名字，并返回一个带临时标记的空 `span`。执行完 `el.innerHTML = content` 后，容器里就变成了这样：

```html
<p><span data-element-binding="msg"></span></p>
<p><span data-element-binding="msg"></span></p>
<p><span data-element-binding="msg"></span></p>
<p><span data-element-binding="what"></span></p>
<p><span data-element-binding="hey"></span></p>
```

这里有个容易看漏的细节。每次匹配到 <span v-pre>{{msg}}</span> 都会执行 `bindings.msg = {}`，前两次创建的对象确实被覆盖了。那前两个位置会丢吗？

不会。此时 `bindings` 只记录了 `msg`、`what`、`hey` 这 3 个名字，3 个 `msg` 的位置都还留在刚写入页面的 `span` 上。下一步才会收集节点。

### 2. 把同一个属性对应的节点收集起来

`for...in` 遍历 `bindings`，每个属性名只调用一次 `bind`。把 `'msg'` 代入 `bind(variable)`，查询节点的那一行就相当于：

```js
bindings.msg.els = el.querySelectorAll('[data-element-binding="msg"]')
```

这一次查询就找到了前 3 个 `span`。接下来，代码会移除它们的 `data-element-binding` 属性。`querySelectorAll` 返回的是静态节点列表，移除标记后，`els` 里依然保留着这些节点的引用。

| 属性 | 保存的节点 | 赋值时更新的位置 |
| --- | --- | --- |
| `msg` | `bindings.msg.els` | 第 1、2、3 个段落里的 `span` |
| `what` | `bindings.what.els` | 第 4 个段落里的 `span` |
| `hey` | `bindings.hey.els` | 第 5 个段落里的 `span` |

到这里，第一个问题就有了答案。模板解析时已经建立了**属性名与 DOM 节点的对应关系**。以后修改 `msg`，直接遍历 `bindings.msg.els` 就能找到这 3 个位置。

### 3. 让一次赋值触发页面更新

`bind` 还做了另一件事。它通过 `Object.defineProperty` 给 `data` 上的属性定义了读写行为。仍以 `msg` 为例，把原代码中的变量名代入，并拆开连续赋值，就能看清读写分别做了什么：

```js
Object.defineProperty(data, 'msg', {
  get() {
    return bindings.msg.value
  },
  set(newVal) {
    bindings.msg.els.forEach((node) => {
      node.textContent = newVal
      bindings.msg.value = newVal
    })
  }
})
```

构造函数里的 `data` 和外部的 `app.data` 指向同一个对象。所以执行 `app.data.msg = '你好'` 时，JavaScript 会调用上面的 setter，把 `'你好'` 作为 `newVal` 传进去。setter 逐个修改 3 个 `span` 的 `textContent`，同时把值保存在 `bindings.msg.value` 中。随后读取 `app.data.msg`，getter 就会返回保存的值。

这里的 getter 只负责取值。哪些节点依赖 `msg`，在解析模板时就已经确定了。即使从未读取过 `app.data.msg`，第一次给它赋值也能更新页面。

### 4. 第一次显示 hello，也走同一个 setter

再看构造函数里的两个循环，注意它们的先后顺序：

```js
for (var variable in bindings) {
  bind(variable)
}

if (initData) {
  for (var variable in initData) {
    data[variable] = initData[variable]
  }
}
```

第一个循环已经为 3 个属性装好了 getter 和 setter。第二个循环拿到 `{ msg: 'hello' }`，执行的就是 `data.msg = 'hello'`。这次赋值触发 setter，于是前 3 个段落一起显示了 `hello`。

那没有传初始值的 `what` 和 `hey` 呢？在控制台里依次执行下面几行，观察每一步的结果：

```js
app.data.what            // undefined，尚未赋值
app.data.what = '第四段' // 只有第 4 个段落显示新文字
app.data.msg = '你好'    // 前 3 个段落一起更新，第 4 个段落保持不变
app.data.extra = '新增'   // 可以读写这个属性，页面没有变化
```

`what` 和 `extra` 都没有初始值，为什么只有 `what` 能更新页面？因为第一个循环遍历的是从模板里提取出的 `bindings`。`what` 出现在模板中，早就有了对应的节点和 setter。`extra` 没有出现在模板中，赋值时只会新增一个普通属性。

### 这段代码实现了什么？

回到开头的两个问题，`markToken` 和 `bind` 负责找到**更新哪里**，`Object.defineProperty` 定义的 setter 负责决定**何时更新**。两者合起来，就让一次普通的属性赋值同步更新了页面。

这段示例实现的是从数据到视图的单向更新。可以在浏览器的「元素」面板里手动修改第一个 `span` 的文字，再读取 `app.data.msg`。你会发现数据仍是上次赋的值，另外两个 `span` 也没有变化。因为手动修改 DOM 没有经过 `app.data.msg` 的 setter，自然不会触发这一轮更新。
