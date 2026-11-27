# JavaScript 防抖与节流：连续事件该如何处理

用户输入、滚动、窗口缩放时，浏览器可能在很短时间内触发大量事件。如果每次都发起请求或做复杂计算，页面会重复做功，甚至出现结果闪烁。**防抖（debounce）**和**节流（throttle）**都能控制回调执行频率，但它们回答的是不同的问题：是等操作停下来再处理，还是操作期间定期处理？

## 防抖和节流的核心区别

- **防抖（Debounce）：** 事件连续触发时不断重新计时，直到停止触发一段时间后，才执行函数。
- **节流（Throttle）：** 事件连续触发时，在规定的时间间隔内最多执行一次函数。

<img src="./assets/11-01.svg" alt="" style="width: 100%; height: auto;">

可以通过一个电梯的例子来理解：
- **防抖：** 电梯等待乘客进入，每进来一个乘客，就重新等待5秒，直到没人进入才关门。
- **节流：** 电梯每隔5秒最多发车一次，不会因为乘客持续到来而一直等待。


## 防抖（Debounce）：等连续触发停下来

防抖的规则是：每次触发都重新开始等待；**只有最后一次触发后，安静了指定时长，才执行回调**。默认这种“停下来再执行”的方式称为末次执行（trailing）。

### 实现一个末次执行的防抖函数

```javascript
/**
 *防抖函数
 *定义: 在事件被触发n秒后再执行回调，如果在这n秒内又被触发，则重新计时。
 *
 */
function debounce(fn, delay = 500){
	let timmer = null;
	return function (...args) {
		console.log("我会在"+(delay/1000)+'秒后执行[多次触发我重新开始计时]');
		if(timmer) clearTimeout(timmer); 

		timmer = setTimeout(() => {
			fn.apply(this, args);
		}, delay);
	}
}
```

使用方式

```javascript
const search = debounce(function (keyword) {
  console.log('发送搜索请求：', keyword);
}, 500);

search('v');
search('vu');
search('vue');
```

假设以上三次调用连续发生，最终只会在最后一次调用的500ms后输出： 发送搜索请求：vue

**立即执行版防抖**

基础版本需要等待用户停止操作后才执行，但某些场景需要第一次触发时立即执行，后续连续触发不再执行，直到冷却结束。

```javascript
function debounce(fn, delay = 300, immediate = false) {
  let timer = null;

  return function (...args) {
    const callNow = immediate && timer === null;

    clearTimeout(timer);

    timer = setTimeout(() => {
      timer = null;

      if (!immediate) {
        fn.apply(this, args);
      }
    }, delay);

    if (callNow) {
      fn.apply(this, args);
    }
  };
}
```

**防抖的应用场景**

| 场景 |	使用目的 |
| :--- | :---: |
| 搜索框输入联想 |	输入结束后再发送请求 |
| 表单校验 |	避免每输入一个字符都校验 |
| 浏览器 resize	| 窗口调整结束后重新计算布局 |
| 表单自动保存 | 	用户停止编辑后保存 |
| 按钮连续点击 | 	抑制短时间内的重复操作 |
| 富文本编辑器 |	减少内容同步和保存次数 |


## 节流：连续触发期间保持更新

节流的规则是：连续事件发生时，**每隔一段时间至多执行一次**。它适合滚动位置、拖拽位置和高频交互反馈，因为用户操作还没结束时也需要看到更新。


** 代码实现 **

```javascript
function throttle(fn, delay = 300) {
  let timer = null;

  return function (...args) {
    if (timer !== null) return;

    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, delay);
  };
}
```
使用方式

```javascript
const search = throttle(function (keyword) {
  console.log('发送搜索请求：', keyword);
}, 500);

search('v');
search('vu');
search('vue');
```

假设以上三次调用连续发生，最终只会在第一次调用后500ms输出：发送搜索请求：v


**节流的应用场景**


|场景	| 使用目的 |
| :---: | :---: |
|scroll 滚动监听 |	减少滚动过程中的计算|
|mousemove 鼠标移动 |	降低高频事件处理开销|
|元素拖拽	| 控制位置计算频率|
|页面滚动加载 |	控制触底判断频率|
|实时图表更新	| 限制图表刷新频率|
|resize 实时布局 |	调整窗口期间持续更新布局|
|高频数据上报	| 控制接口调用频率|



## 总结

需要“停下来再做”时选防抖；需要“操作过程中定期更新”时选节流。实现时除了等待时长，还要想清楚首次是否立即执行、末次是否必须处理、停止监听时如何取消待执行任务。对异步请求，频率控制与请求取消、结果先后顺序是不同问题，应分别处理。
