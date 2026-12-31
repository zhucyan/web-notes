# uni-app示例工程

>采用 uni-app + Vue3 + uni-ui，同时支持 H5 和微信小程序。封装了常用组件。

## 📚 工程地址

[github仓库地址](https://github.com/zhucyan/uni-app-example)

## 项目运行

环境要求：Node 18+ 或 20+

### 启动开发服务

**H5 端（浏览器）**

```bash
npm run dev:h5
```

**微信小程序端**

```bash
npm run dev:mp-weixin
```

然后在微信开发者工具中导入 `dist/dev/mp-weixin` 目录即可预览。

### 生产构建

```bash
# H5 构建
npm run build:h5

# 微信小程序构建
npm run build:mp-weixin
```

### 小程序调试

执行npm run build:mp-weixin打包后，会出现dist/dev/mp-weixin打包目录，将mp-weixin作为工程，在微信开发者工具中导入，即可看到效果，同时代码更新后，会自动热更新。
注意：如果工程重启了，最好关闭微信小程序重新打开下。

### 工程目录结构

```
src/
├── App.vue
├── main.js
├── manifest.json
├── pages.json              # 路由 + 分包配置
├── uni.scss
│
├── api/                    # 接口层（按领域分组）
│   ├── request.js          # 请求封装
│   ├── user.js
│   └── workStage.js
│
├── composables/            # Vue3 组合式逻辑（全局共享）
│   ├── useUser.js
│   └── usePermission.js
│
├── stores/                 # 状态管理（Pinia/Vuex）
│   ├── user.js
│   └── app.js
│
├── utils/                  # 纯工具函数
│   ├── format.js
│   └── validate.js
│
├── components/             # 全局共享组件（只放跨域复用的）
│   ├── Header.vue
│   ├── PageTemplate.vue
│   └── MyECharts/
│
├── static/                 # 静态资源（tabBar图标等主包必需的）
│   └── image/
│
├── pages/                  # ★ 主包：仅保留 tabBar 页面
│   ├── index/
│   │   └── index.vue
│   ├── workStage/
│   │   └── index.vue
│   └── mine/
│       └── index.vue
│
└── subpackages/            # ★ 分包：按业务域划分
   ├── detail/             # 子包：详情
   │   ├── pages/
   │   │   └── orderDetail/
   │   │       └── index.vue
   │   ├── components/     # 只在此分包内使用的组件
   │   └── composables/    # 只在此分包内使用的逻辑
   │
   ├── order/              # 子包：订单
   │   ├── pages/
   │   │   ├── list/index.vue
   │   │   └── create/index.vue
   │   ├── components/
   │   └── composables/
   │
   └── user/               # 子包：用户
       ├── pages/
       │   ├── profile/index.vue
       │   └── settings/index.vue
       ├── components/
       └── composables/

```

### 代码格式化

推荐使用vscode安装eslint和prettier插件，同时开启"Format On Save"，就会自动读取工程中的格式化规则配置，实现保存即格式化。
如何开启保存时格式化、】】
1、打开设置：按 Ctrl + , (Windows) 或 Cmd + , (Mac)。
2、搜索配置：在顶部的搜索框输入 format on save。
3、勾选选项：找到 Editor: Format On Save 选项，勾选它。
4、设置默认格式化器：
5、继续在搜索框输入 default formatter。
6、找到 Editor: Default Formatter。
7、在下拉菜单中选择 Prettier - Code formatter (esbenp.prettier-vscode)。

### 样式规范

1、常规布局单位统一使用rpx(设计搞为375px时：代码中的 rpx=设计稿中的 px×2；设计稿为750px时 1rpx=1px)，边框border使用px(如： border: 1px solid #ccc;)

可以借助vscode插件px to rem & rpx & vw (cssrem)自动转换

### 其他

由于需要同时兼容H5和小程序，有以下注意点：
1、不可使用window,document等浏览器对象，不可操纵真实的DOM节点
2、不可使用localStroage、sessionStroge等浏览器存储对象

### API调用

统一调用封装号的Api方法

使用示例：

```js
import Api from '@/api/http.js'
Api.post('/tbsp/h5-getDict', { dictIds: ['G00001'], pager: false }).then((res) => {
  if (res.respType === 'S') {
    // do someing
  }
})
```

### 全局sysconfig配置

H5模式下支持在static/sysconfig.js中配置，微信小程序需要在src/config/default.js中默认配置，不支持打包后修改

项目上注意为了同时兼容H5和微信小程序，需要在两个地方同时修改

### 字典使用

字典模块统一提供接口调用、字典数据和中文名称查询方法，直接按需导入

```js
  import { getDicts, getDictName } from '@/composables/useDict.js'
  const currencyColumns = ref([])
  
  const dicts = await getDicts(['G00001'])
  currencyColumns.value = dicts.G00001
  let label = getDictName('01', 'G00001')

```
