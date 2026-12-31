# 快速生成mock工程

   项目背景为应客户要求，要将工程做一个离线的mock演示版本，方便客户经理可以离线给客户演示功能和使用效果，本着最小化改造原则，本文介绍一种借助谷歌浏览器开发者工具，快速生成mock工程的方法。

## 快速生成mock数据

### 1、收集网络需求

在测试环境提前用真实用户造好数据，在登录页面打开控制台, 开始操作页面，把所有页面交易都点击一遍，会看到控制台网络里面会有很多请求交易，点击下载，可以将这些数据全部到保存到本地

![](./assets/05-1.png)

如果页面过多，可以分模块操作，每次操作之前先点击“清除”把历史数据清掉，操作完一个模块点击下载，把这个模块的数据保存到本地

![](./assets/05-2.png)

### 2、借助python处理数据

将下载到本地的文件重命名为“data.har“，放到和index.py同一个目录，并建一个空的文件夹命名为“json”

![](./assets/05-3.png)

运行index.py，json文件夹下就会生成各个交易的json文件

![](./assets/05-4.png)

### python脚本代码

<details open>
  <summary>点击展开查看代码</summary>

```python
#coding=utf-8
import json
 
# 读取HAR文件并解析JSON内容
with open('data.har', 'r') as har_file:
    har_data = json.load(har_file)
# 访问HAR数据结构中的请求信息
arr = []
for entry in har_data['log']['entries']:
    request = entry['request']
    index = request['url'].find('/tbsp')
    if  index> 0:
         separators = r"/tbsp"
         name = request['url'][index+6:].replace('/', '_')
         print(name)
         arr.append({'name': name,'text': entry['response']['content']['text']})
# 生成json文件
for item in arr:
    # print(item['text'])
    with open('json/' +item['name']+'.json', 'w') as f:
        f.write(item['text'].encode('utf-8'))
```
</details>

## 工程改造

**1、引入mockjs**

```javaScript
npm i mockjs
```

**2、工程中建立mock文件夹**

common目录放公共的请求，json目录放交易请求，并建立mockServer.js处理逻辑

![alt text](./assets/05-5.png)

**3、工程入口引入mockServer.js**

```javaScript
import './mock/mockServer.js'
```

**4、mockServer.js逻辑处理分为以下几步**

- 动态加载json目录的所有文件，安装交易规则拼装路径并创建mock
- 将公共的如新增修改值提示交易成功的统一走公共的mock接口


<details open>
  <summary>点击展开查看代码</summary>

```javaScript
import mockJS from 'mockjs'
// 特殊json数据
import successful from './common/successful.json'
import uploadFiles from './common/uploadFiles.json'

let apiUrl = []
// 遍历加载所有mock文件
const files = require.context('./json', true, /\.json$/)
// 代理前缀
let proxyExtend = ''
if (process.env.NODE_ENV === 'production') {
  proxyExtend = window.LOCAL_CONFIG[window.LOCAL_CONFIG.BANK_ENV].proxyExtend
}
files.keys().forEach((key) => {
  apiUrl.push({
    url: proxyExtend + '/tbsp' + key.split('.')[1].replace(/\_/g, '/'),
    dataPath: key
  })
})
// 根据文件名称生成mock规则
apiUrl.forEach((item) => {
  console.log('------url-----', item.url)
  mockJS.mock(item.url, {code: 200, data: files(item.dataPath)})
})
mockJS.mock(proxyExtend + '/tbsp/uploadFiles', {code: 200, data: uploadFiles, dtos: uploadFiles.dtos})
// 定义全局规则：所有未匹配到的URL都返回这个模拟数据,如新增修改交易成功只提示成功
mockJS.mock(/\/.*/, {code: 200, data: successful})


```
</details>