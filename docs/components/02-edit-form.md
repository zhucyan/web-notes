# 配置编辑表单设计
  随着业务系统的发展，旧的系统逐渐暴漏出一些问题，第一个是相似的页面越来越多，但是业务逻辑却大不相同，开发总是拿一个类似的页面改造，会出现旧的逻辑删除不完全，新的逻辑混乱，缺陷率较高。第二个是新员工较多的情况下，上手难度较高，公司鼓励前后端一起做，后端人员常常缺乏前端基础知识，特别是样式相关的，一个是开发质量差，一个是页面规范难以保证，常常两个页面展示不一致。基于以上问题我们慢慢沉淀出了这一套配置生成页面的逻辑，将展示和业务完全分开，前端的展示和交互逻辑沉淀到组件内部，开发仅用编写配置项和业务逻辑即可。对代码质量和开发效率有显著的提高，特别是随着AI时代的降临，AI写一个完整的页面可能会出现各种各样的问题，但是写配置项却是很擅长，且因为有组件本身的约束限制，不容易出现不可预测的问题。


  ## 先分析页面结构
  常规的编辑表单有以下三种方式：
  - 如下图所属，以新页面的形式打开，包含顶部的页面名称，左侧的侧边导航，右侧的折叠面板和表单区域，以及底部的操作按钮区域
  - 以弹框的形式打开，内容区域一致
  - 内容区域的展示不同，如不需要左侧导航，不需要底部按钮等。

  同时包含各种表单内部的逻辑，如修改时展示修改前，表单的校验同后台元数据的校验等等。
![alt text](./assets/02-1.png)

## 你希望开发做哪些事情

  封装组件之前，首先要清楚以下这些事：
  1. 哪些事情是组件内部需要做的，哪些事情是开发需要做的
  2. 你希望开发怎么样来使用组件，表单的数据结构是怎样的
  3. 组件应该留有哪些方法，哪些插槽来实现扩展使用

  想清楚以上这些事情之后，就可以设计组件的API

## 组件API设计

  ### 基本用法

  将页面级别控制放到组件props上，将表单配置统一放到items属性上，**表单项单独采用JSON Schema规范，配置驱动生成。**

  ```vue
<template>
  <t-edit-form
    v-model="formData"
    :items="formItems"
    :form-config="formConfig"
    :session-name="'userForm'"
    page-title="用户编辑"
    :show-button="true"
    url="/api/user/save"
    @submitForm="handleSubmit"
    @returnPage="handleReturn"
  />
</template>

<script>
export default {
  data() {
    return {
      formData: {
        username: '',
        email: '',
        status: '1'
      },
      formItems: [
        // 用户名称
        {
          type: 'hFormItem',
          props: {
            required: true,
            label: this.$t('m.bs.userName'),
            prop: 'userName'
          },
          children: {
            type: 'hInput',
            props: {
              disabled: this.editType === 'modify'
            },
          }
        },
        // 用户性别
        {
          type: 'hFormItem',
          props: {
            required: true,
            label: this.$t('m.bs.sex'),
            prop: 'sex'
          },
          children: {
            type: 'mDictSelect',
            props: {
              dictName: 'G00001',
              disabled: this.editType === 'modify'
            },
          }
        }
      ],
      formConfig: {
        cols: 2,
        labelWidth: 140,
        rules: {}
      }
    }
  }
}
</script>
```
## Props 属性

### 表单数据

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `value` | `Object` | `{}` | 表单数据对象，v-model 绑定 |
| `modifyDataShow` | `Object` | `{}` | 修改前的数据，用于展示数据变更对比 |
| `items` | `Array` | `[]` | 表单项配置数组，核心配置 |
| `formConfig` | `Object` | `{ rules: {} }` | 表单配置对象 |

### 页面配置

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `sessionName` | `String` | `''` | 缓存唯一标识，用于权限控制和元数据校验 |
| `pageTitle` | `String` | `''` | 页面标题 |

### 提交配置

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `url` | `String` | `''` | 表单提交接口地址 |
| `submitTips` | `String` | `''` | 提交前确认提示信息 |
| `msgTitle` | `String` | `''` | 提交成功后的提示信息 |
| `showButton` | `Boolean` | `true` | 是否显示提交按钮 |
| `showButtonBox` | `Boolean` | `true` | 是否显示整个按钮区域 |
| `openWithPage` | `Boolean` | `true` | 是否使用新页面打开 |

### 分组与导航

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `showNavBar` | `Boolean` | `true` | 是否展示侧边导航（仅分组面板时有效） |
| `showModify` | `Boolean` | `true` | 是否展示修改前数据对比 |

### 步骤条配置

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `stepConfig` | `Array` | `-` | 步骤条配置数组 |
| `stepActive` | `String` | `-` | 当前选中的步骤 |
| `showPreStep` | `Boolean` | `true` | 是否显示上一步按钮 |
| `preStepText` | `String` | `'上一步'` | 上一步按钮文本 |
| `showNextStep` | `Boolean` | `true` | 是否显示下一步按钮 |
| `nextStepText` | `String` | `'下一步'` | 下一步按钮文本 |

### 其他配置

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `loading` | `Boolean` | `false` | 加载状态 |
| `isResetButton` | `Boolean` | `false` | 是否显示重置按钮 |
| `dicts` | `Object` | `{}` | 字典数据对象 |

---

## Events 事件

| 事件名 | 说明 | 参数 |
|--------|------|------|
| `submitForm` | 表单提交事件（未传 url 时触发） | `(valid, errList)` |
| `returnPage` | 返回上一页 | - |
| `preStep` | 上一步点击 | - |
| `nextStep` | 下一步点击 | - |
| `resetForm` | 重置表单（支持自定义重置逻辑） | - |

---

## Methods 方法

通过 `ref` 调用组件方法：

```javascript
this.$refs.editFormRef.validate(callback)          // 校验表单
this.$refs.editFormRef.resetFields()               // 重置表单
this.$refs.editFormRef.validateField(str, cb)      // 校验单个字段
this.$refs.editFormRef.resetValidateField(str)     // 清除单个字段校验
this.$refs.editFormRef.setSubmitFlag(flag)         // 设置提交状态
this.$refs.editFormRef.setData(prop, type)        // 获取配置数据
```

---

## Slots 插槽

| 插槽名 | 说明 |
|--------|------|
| `submitButton` | 自定义提交按钮区域 |
| `stepButton` | 自定义步骤条按钮区域 |
| `prop` | 自定义表单项，prop 为配置中的字段名 |

---

## items 配置详解

### 基本配置项


```javascript
{
  prop: 'username',           // 字段名
  type: 'hInput',            // 组件类型，支持所有组件和基础标签div等
  props: {                   // 组件属性，支持对应的type类型组件的所有属性
    label: '用户名',
    placeholder: '请输入用户名',
    clearable: true,
    maxlength: 50,
    isDisabled: () => {return true} // 特殊属性，动态支持是否禁用
  },
  children: [{}],            // 下级组件配置，配置项同理
  on: {                      // 组件事件，支持对应的type类型组件的所有事件
    change: (val) => { console.log(val) }
  },
  style: {},                 // 自定义样式
  class: {},                 // 自定义 class
  attrs: {},                 // 组件原始html属性
  key: '',                   // 组件key
  ref: "",                   // 组件ref
  isShow: true,              // 是否显示（支持布尔值或函数）
  showModify: true,          // 是否显示修改前数据
  showModifyProp: 'userNo',  // 修改前展示的字段
  showModifyValue: 'orgName' // 修改前展示的值来源字段
}
```

### hFormItem 特殊属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `label` | `String` | 标签文本 |
| `prop` | `String` | 字段名 |
| `required` | `Boolean` | 是否必填 |
| `isRequired` | `Function` | 动态必填判断 |
| `isDisabled` | `Function` | 动态禁用判断 |
| `isShow` | `Boolean/Function` | 动态显示控制 |
| `showModify` | `Boolean` | 是否显示修改前对比 |
| `showModifyProp` | `String` | 修改前展示的字段名 |
| `showModifyValue` | `String` | 修改前展示的值来源字段 |
| `labelWrap` | `Boolean` | label 是否换行 |
| `labelWidth` | `Number` | label 宽度 |
| `tooltip` | `Object` | 气泡提示配置 |
| `validRules` | `Array` | 自定义校验 |


---

## 使用示例

### 基础表单

```javascript
formItems: [
  // 用户名称
  {
    type: 'hFormItem',
    props: {
      required: true,
      label: this.$t('m.bs.userName'),
      prop: 'userName'
    },
    children: {
      type: 'hInput',
      props: {
        disabled: this.editType === 'modify'
      },
    }
  },
  // 用户性别
  {
    type: 'hFormItem',
    props: {
      required: true,
      label: this.$t('m.bs.sex'),
      prop: 'sex'
    },
    children: {
      type: 'mDictSelect',
      props: {
        dictName: 'G00001',
        disabled: this.editType === 'modify'
      },
    }
  }
],
```
### 分组面板 + 侧边导航

```javascript
[
  {
    type: 'tCollapse',
    props: {
      name: '基本信息'
    },
    children: []
  },
  {
    type: 'tCollapse',
    props: {
      name: '其他信息'
    },
    children: []
  }
]
```

### 可编辑表格

```javascript
 {
  type: 'tCollapse',
  props: {
    name: '授权用户'
  },
  isShow: !isOperator && this.editType !== 'modify',
  children: [
    {
      type: 'tEditTable',
      addTitle: '新增授权用户',
      props: {
        // minWidth: 250,
        dataProp: 'dtos',
        allowDelete: true, // 是否允许删除最后一行,默认不允许
        itemData: { // 新增时对象结构
          custNo: this.logins.headCustNo,
          organizationNo: this.logins.organizationNo,
          organizationName: this.logins.organizationName,
          userId: '',
          userNo: '',
          userName: '',
          authBitlist: [],
          authFlag: ''
        }
      },
      children: [
        {
          type: 'hFormItem',
          props: {
            prop: 'organizationNo',
            label: '企业',
            required: true
          },
          children: {
            type: 'uOrganizationSelectTree',
            props: {
              canClear: false,
              widthAdaption: true,
              url: '/tbsp/corp-getCustForBankAccount',
              params: {}
            },
            on: {
              'on-change': (index) => {
                return (obj) => {
                  this.getOrganizationUser(obj, index)
                }
              }
            }
          }
        },
        {
          type: 'hFormItem',
          props: {
            prop: 'userNo',
            required: true,
            label: '用户'
          },
          children: {
            type: 'mDictSelect',
            props: {
              dictList: (index, scope) => {
                return this.userMap[scope.row.organizationNo]
              },
              transfer: true
            },
            on: {
              'on-change': (index) => {
                return (obj) => {
                  if (obj) {
                    this.addForm.dtos[index].userId = obj.userId
                    this.addForm.dtos[index].userName = obj.userName
                  }
                }
              }
            }
          }
        },
        {
          type: 'hFormItem',
          colWidth: 300,
          props: {
            prop: 'authBitlist',
            required: true,
            label: '权限',
            validRules: validataAuthBitlist
          },
          children: {
            type: 'tSelectGroup',
            props: {
              dictList: [
                { dictKey: '01', dictValue: '信息查询' },
                { dictKey: '04', dictValue: '资金交易' },
                { dictKey: '05', dictValue: '复核审批' }
              ]
            },
            on: {
              'on-change': (index) => {
                return (val, arr, showData) => {
                  // 勾选资金交易, 默认勾选信息查询
                  if (val && val.includes('04') && !val.includes('01')) {
                    showData.push('01')
                  }
                  // 数组转为bit位
                  let bits = '00000000000000000000000000000000'
                  if (arr && Array.isArray(arr) && arr.length > 0) {
                    this.addForm.dtos[index].authFlag = arrayBit(bits, showData)
                  }
                }
              }
            }
          }
        }
      ]
    }
  ]
},
```

### 带气泡提示

```javascript
{
  prop: 'rate',
  type: 'nPercentInput',
  props: { label: '利率' },
  tooltip: {
    content: '年化利率范围：0.01%-99.99%'
  }
}
```

### 自定义提交按钮

```vue
<template>
  <t-edit-form v-model="formData" :items="formItems">
    <template #submitButton>
      <h-button type="primary" @click="customSubmit">保存</h-button>
      <h-button @click="customCancel">取消</h-button>
    </template>
  </t-edit-form>
</template>
```

### 自定义表单项插槽

```vue
<template>
  <t-edit-form v-model="formData" :items="formItems">
    <template #customField="{ formData }">
      <div class="custom-component">
        <span>自定义内容: {{ formData.name }}</span>
      </div>
    </template>
  </t-edit-form>
</template>

<script>
formItems: [
  {
    prop: 'customField',  // 插槽名称
    // 不设置 type，默认为插槽模式
  }
]
</script>
```

## 修改前数据展示

组件支持展示修改前的数据，通过以下方式配置：

| 配置项 | 说明 |
|--------|------|
| `showModify` | 是否显示修改前对比 |
| `showModifyProp` | 修改前展示的字段（如组织名称） |
| `showModifyValue` | 修改前值来源字段 |

支持的类型自动格式化：
- 字典类型：显示对应中文名称
- 日期类型：格式化展示
- 金额类型：中文大写金额
- 利率类型：百分比展示
- 时间类型：HH:mm:ss 格式

## 代码源码
<details>
  <summary>点击展开查看代码</summary>

```vue
<script>
// 定义二级标题组件
const secondTitle = {
  name: 'secondTitle',
  props: ['text'],
  render(h) {
    const { text } = this
    const sClass = 'c-second-title-modal'
    const obj = {
      class: sClass
    }
    return <div {...obj}>{{ text }}</div>
  }
}
// 定义气泡提示组件
const getTooltip = function (h, item) {
  return h('hTooltip', {
    props: {
      customTransferClassName: 'edit-form-tooltip',
      placement: 'top',
      transfer: true,
      autoPlacement: true,
      ...item
    },
    style: {
      position: 'absolute',
      right: '-18px',
      zIndex: '5'
    }
  }, [
    h('hIcon', {
      props: {
        name: 't-b-Warning',
        color: '#F2B044'
      }
    })
  ])
}
// 定义纯文本展示
const tText = {
  name: 'tText',
  props: ['text'],
  render(h) {
    const { text } = this
    const sClass = 't-title-show'
    const obj = {
      class: sClass
    }
    return <span {...obj}>{{ text }}</span>
  }
}
function isPlainObject(obj) {
  return (
    typeof obj === 'object' &&
    Object.prototype.toString.call(obj) === '[object Object]'
  )
}

function cloneObj(obj) {
  let str, newobj = obj.constructor === Array ? [] : {}
  if (typeof obj !== 'object') {
    return
  } else if (window.JSON) {
    str = JSON.stringify(obj) // 系列化对象
    newobj = JSON.parse(str) // 还原
  } else {
    for (let i in obj) {
      newobj[i] = typeof obj[i] === 'object' ? cloneObj(obj[i]) : obj[i]
    }
  }
  return newobj
};
/*
* items配置,不配置type默认为插槽,插槽名称为prop字段
* {
  type:"", // 组件名称
  props: {}, // 组件入参
  on: {},  // 组件事件
  class: ""||{}, // 组件class
  style: ""||{}, // 组件属性
  attrs: {}, // 组件原始html属性
  key: '', // 组件key
  ref: "", // 组件ref
  slot: "", // 插槽名
  children: []||{} // 下级组件
}
* */
import storage from '@utils/storageUtil'
import { numberToAmount, accMul } from '@utils/transferUtils'
import { formatPercent } from '@utils/arrayUtils'
export default {
  name: 'SEditForm',
  components: {
    secondTitle: secondTitle,
    tText: tText
  },
  inject: {
    dictProvider: { default: () => ({ loading: false }) }
  },
  data() {
    return {
      activeName: this.stepActive,
      itemsData: this.items,
      formConfigData: this.formConfig,
      uploading: false,
      isProgrammaticScroll: false,
      navList: [],
      submitFlag: false,
      formatMap: {}
    }
  },
  props: {
    // 接受v-modal绑定的值
    value: {
      type: Object,
      default() {
        return {}
      }
    },
    // 修改前数据
    modifyDataShow: {
      type: Object,
      default() {
        return {}
      }
    },
    // 列配置
    items: {
      type: Array,
      default() {
        return []
      }
    },
    // form配置
    formConfig: {
      type: Object,
      default() {
        return {
          rules: {}
        }
      }
    },
    // 作为缓存唯一id和权限控制
    sessionName: {
      type: String,
      default() {
        return ''
      }
    },
    pageTitle: {
      type: String,
      default() {
        return ''
      }
    },
    dicts: {
      type: Object,
      default() {
        return {}
      }
    },
    // 请求url,直接组件内部调用接口提交表单,showButton为true时生效
    url: {
      type: String,
      default() {
        return ''
      }
    },
    // 提交前提示信息, 需要先弹框确认后再提交表单
    submitTips: {
      type: String,
      default() {
        return ''
      }
    },
    // 提交成功后提示信息
    msgTitle: {
      type: String,
      default() {
        return ''
      }
    },
    // 默认使用组件内提交按钮,如果是false,需要在页面以插槽形式重写提交按钮
    showButton: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 直接隐藏整个按钮展示区域, 插槽会失效
    showButtonBox: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 使用分组面板时,是否展示侧边导航
    showNavBar: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 是否展示修改前数据
    showModify: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 加载效果, 详情时使用
    loading: {
      type: Boolean,
      default() {
        return false
      }
    },
    // 是否使用新页面打开,重定义提交方法需要手动传入
    openWithPage: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 步骤条配置
    stepConfig: {
      type: Array
    },
    // 当前选中的步骤
    stepActive: {
      type: String
    },
    // 是否展示上一步按钮
    showPreStep: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 上一步按钮名称
    preStepText: {
      type: String,
      default() {
        return '上一步'
      }
    },
    // 是否展示下一步按钮
    showNextStep: {
      type: Boolean,
      default() {
        return true
      }
    },
    // 下一步按钮名称
    nextStepText: {
      type: String,
      default() {
        return '下一步'
      }
    },
    // 是否展示为重置按钮
    isResetButton: {
      type: Boolean,
      default() {
        return false
      }
    },
  },
  computed: {
    openSidebar () {
      return this.$store && this.$store.getters["root/openSidebar"]
    },
    dictLoadingFlag() {
      return this.dictProvider.loading;
    },
  },
  watch: {
    value(val) {
      this.params = val
    },
    stepActive(val) {
      this.activeName = val
    },
  },
  methods: {
    // 传入type匹配到hFormItem这一层
    // 不传type匹配到输入框这一层
    setData(prop, type) {
      let item = {}
      function getPropsData(children) {
        if (children && isPlainObject(children) && Object.keys(children).length) {
          // children可以是对象格式
          if (children.children && isPlainObject(children.children) && Object.keys(children.children).length) {
            getPropsData(children.children)
          }
          // children可以是数组格式
          if (children.children && Array.isArray(children.children) && children.children.length > 0) {
            for (let i = 0; i < children.children.length; i++) {
              getPropsData(children.children[i])
            }
          }
          // 传了type匹配到h-form-item这一层
          if(type && children.props && children.props.prop === prop) {
            item = children
            return
          }
          // 不传type匹配到输入框一层
          if(!type && children.modelProp && children.modelProp === prop) {
            item = children
            return
          }
        }
      }

      for (let i = 0; i < this.itemsData.length; i++) {
        getPropsData(this.itemsData[i])
      }
      return item;
    },
    // 重写提交方法时,更改submitFlag状态
    setSubmitFlag(flag) {
      this.submitFlag = flag
    },
    submitFormConfirm() {
      if(this.submitTips) {
        this.$tMsgbox.confirm({
          contentTitle: this.submitTips,
          contentBody: '',
          onEnsure: () => {
            this.validate()
          }
        })
      } else {
        this.validate()
      }
    },
    // 暴漏validate方法
    validate(callback) {
      // 展开所有折叠面板,防止有必填项未校验看不到
      this.openCollaspe()
      if (this.uploading) {
        this.$tMsgbox.failed({
          contentTitle: '请等待文件上传完毕，再进行提交',
          contentBody: ''
        })
      } else {
        this.$refs.editForm.validate((valid, errList) => {
          if (valid) {
            // 同时传入url和showButton使用组件内提交
            if (this.url && this.showButton) {
              this.submitForm()
              // 传入showButton未传入url,使用组件提交按钮和外部提交事件
            } else if (!this.url && this.showButton) {
              this.$emit('submitForm')
            } else {
              // 外面重写提交按钮和时间
              callback(valid, errList)
            }
          } else {
            // 自动定位到第一个报错的输入框
            const timer = setTimeout(() => {
              let error = document.getElementsByClassName('h-form-item-error')
              const input = error[0].querySelector('input')
              // 修复h-radio会被默认勾选第一个值的问题, 排除掉h-radio的情况
              const radio = error[0].querySelector('.h-radio-input')
              // 普通输入框直接聚焦
              if (input && !radio) {
                input.focus()
              } else {
                // 下拉框等非输入框滚动到对应的位置
                error[0].querySelector('.h-form-item-content').scrollIntoView({ behavior: 'smooth' })
              }
              clearTimeout(timer)
            }, 100)
          }
        })
      }
    },
    // 关闭弹框
    handleClose() {
      // 支持重写重置方法
      if (this.$listeners.hasOwnProperty('resetForm')) {
        this.$emit('resetForm')
        if(!this.isResetButton) {
          this.returnPage()
        }
      } else {
        if(this.isResetButton) {
          this.$refs.editForm.resetFields()
        } else {
          this.returnPage()
        }
      }
      // 业务弹框
      this.$parent.$emit('handleAction', '')
      // 工作流弹框
      this.$parent.$emit('handleClose')
    },
    // 将所有面板展开
    openCollaspe() {
      let { navList } = this
      navList.length > 0 && navList.forEach(item => {
        // 点击锚点时,同步展开右侧面板
        if(((typeof item.isShow === 'boolean'&&item.isShow)||(typeof item.isShow === 'function'&&item.isShow())) && !this.$refs[item.boxId].isShowSubContent) {
          this.$refs[item.boxId].toggleSubContent()
        }
      })
    },
    // 提交表单
    submitForm() {
      // 请求前处理,如果返回了false则中断请求
      if (this.$parent.handleRequestBefore && !this.$parent.handleRequestBefore()) {
        return
      }
      if(this.submitFlag) return
      this.submitFlag = true
      let msg = ''
      if(this.msgTitle) {
        msg = this.msgTitle
      } else {
        msg = this.pageTitle + '成功'
      }
      // 工作流发起人-重新发起
      if (this.$parent.workFlag) {
        this.params.headReqSerialNo = this.$parent.modifyData.origSerialNo
        this.params.reqDate = this.$parent.modifyData.reqDate
      }
      let obj = cloneObj(this.params)
      let temp = this.$parent.handleRequestBefore ? this.$parent.handleRequestBefore() : {}
      obj = Object.assign(obj,temp)
      obj.mirrorContext = ''
      // 发起工作流-添加镜像数据用以在任务中心审核时可查看业务详情
      obj.mirrorContext = JSON.stringify({
        data: Object.assign({}, obj, {modifyDataShow: this.modifyDataShow}), // 业务数据
        editType: this.$parent.editType, // 当前业务状态，新增，修改，查看
        modalPath: this.$parent.modalPath, // 业务弹框路径
        modalWidth: this.$parent.modalWidth || window.LOCAL_CONFIG.detailModalWidth, // 业务弹框宽度
        modalPathView: this.$parent.modalPathView || (this.$parent.modalPath + '_view'), // 业务工作流详情
        openWithPage: this.openWithPage,
        modalHeight: this.$parent.modalHeight || window.LOCAL_CONFIG.maxModalHeight// 业务弹框高度
      })
      this.$http.post(this.url, obj).then(res => {
        this.submitFlag = false
        if (res) {
          if (this.$parent.handleRequestAfter) {
            this.$parent.handleRequestAfter(res)
          } else {
            let data = res.data
            // 发起工作流-调用保存工单镜像接口用以在任务中心审核时可查看业务详情
            if (data.respType === 'W') {
              msg = this.$t('m.i.common.startWorkflow')
            }
            if (data.respType === 'P') {
              msg = '交易处理中'
            }
            if (data.respType === 'L') {
              msg = '交易落地'
            }
            // 普通与发起工作流的成功弹框
            if (data.respType === 'S' || data.respType === 'W' || data.respType === 'P' || data.respType === 'L') {
              this.$tMsgbox.success({
                contentTitle: msg,
                contentBody: '交易结果:' + data.respMsg + '\n交易流水号:' + data.headSerialNo,
                onEnsure: () => {
                  this.handleClose()
                  this.Bus.$emit('handleSearch', obj)
                  this.returnPage()
                }
              })
            }
          }
        }
      })
    },
    // 暴漏 resetFields 方法
    resetFields() {
      this.$refs.editForm.resetFields()
    },
    // 暴漏 validateField 方法
    validateField(str, callback) {
      this.$refs.editForm.validateField(str, callback)
    },
    // 暴漏 resetValidateField 方法
    resetValidateField(str) {
      this.$refs.editForm.resetValidateField(str)
    },
    // 初始化h-form属性
    initFormConfig() {
      this.formConfigData.closeRuleChangeValidate = true
      this.formConfigData.cols = this.formConfigData.cols
        ? Number(this.formConfigData.cols)
        : (this.showNavBar ? 2 : 3)
      this.formConfigData.labelWidth = this.formConfigData.labelWidth
        ? Number(this.formConfigData.labelWidth)
        : 140
      // 是否有高级搜索
      if (this.items.length > this.formConfigData.cols) {
        this.hasQueryBtn = true
      }
    },
    // 转换组件名称,驼峰格式转-
    getKebabCase(str) {
      return str.replace(/[A-Z]/g, function (i) {
        return '-' + i.toLowerCase()
      })
    },
    // 收集修改前 数据格式化规则
    getItemFormat(item) {
      /*
      * 比对和展示都以此值为基准
      * 适用于完全用一个别名展示和比对的情况,相当于完全个性化
      * */
      if(item.showModifyProp) {
        this.formatMap[item.modelProp] = {
          type: 'showPropName',
          showModifyValue: item.showModifyProp
        }
        /*
        * 对比用原始prop, 仅展示用showModifyValue的值
        * 适用于组织/账号等, 实际操作都是no,修改前展示的名称
        * */
      } else if(item.showModifyValue) {
        /*
        * 组织选择等,或者手动自处理展示数据
        * 直接展示showModifyValue的值
        * */
        this.formatMap[item.modelProp] = {
          type: 'showName',
          showModifyValue: item.showModifyValue
        }
        /*
        * 字典类型
        * 1. 传了syncList, 根据DICT获取名称,此时无需遍历
        * 2. 传了dictName, 调用字典接口获取名称
        * 3. 传了dataList, 根据传入的dictList获取名称
        * 4. 多选时, 用逗号分隔
        * */
      } else if (item.type === 'mDictSelect' || item.type === 'tRadioSelect' || item.type === 'tSelectGroup') {
        this.formatMap[item.modelProp] = {
          type: 'dict',
          syncList: item.props.syncList,
          dictName: item.props.dictName,
          dictList: item.props.dictList,
          multiple: item.props.multiple
        }
      } else if(item.type === 'mDatePicker' || item.type === 'hDatePicker') {
        /*
        * 日期类型
        * 日期,时间,日期范围
        * */
        // fix- hui内部格式化为yyyy-MM-dd,moment格式化为YYYY-MM-DD
        let formatType = (item.props && item.props.format) ? item.props.format.replace(/yyyy|dd/g, match => match === 'yyyy' ? 'YYYY' : 'DD') : 'YYYY/MM/DD'
        this.formatMap[item.modelProp] = {
          type: (item.props && item.props.type) || 'date',
          format: formatType,
          formatValue: item.formatValue
        }
      }else if(item.type === 'mTypefield' || item.type === 'hTypefield') {
        /*
        * 金额
        * 关注小数位数
        * 区分单个金额和金额范围
        * */
        this.formatMap[item.modelProp] = {
          type: 'money',
          suffixNum: (item.props && item.props.suffixNum) || 2,
          formatValue: item.props && item.props.formatValue
        }
      }else if(item.type === 'nPercentInput') {
        /*
        * 利率
        * 关注小数位数
        * */
        this.formatMap[item.modelProp] = {
          type: 'rate',
          precision: (item.props && item.props.precision) || 3
        }
      }else if(item.type === 'hTimePicker') {
        /*
        * 时间
        * 格式化展示
        * */
        this.formatMap[item.modelProp] = {
          type: 'time',
          format: (item.props && item.props.format) || 'HH:mm:ss'
        }
      } else {
        /*
       * 普通输入框
       * 关注小数位数
       * */
        this.formatMap[item.modelProp] = {
          type: 'input'
        }
      }
    },
    // 预处理数据,从配置数据中获取元数据查询入参,转换表单配置兼容旧模式, 组装导航数据
    // 拼接修改前的数据格式化规则
    handleItemConfig() {
      const { itemsData } = this
      // 判断参数不为undefined null 并且是数组
      if (itemsData && Array.isArray(itemsData) && itemsData.length > 0) {
        let _this = this
        let fieldIds = []
        _this.navList = []
        let getFieldIds = function (children) {
          if (children && isPlainObject(children) && Object.keys(children).length) {
            // 兼容旧表单配置,转换配置格式,可以合并h-form-item配置和表单组件为一层
            // 特殊处理secondTitle
            if (children.type && children.type === 'secondTitle' && children.config) {
              children.props = children.config.props
              // 存在config属性,或者同时存在prop和type
            } else if (children.config || (children.prop && children.type)) {
              const { config, type, props, on, ...formItemProps } = children
              delete children.config
              children.type = 'hFormItem'
              children.props = { ...formItemProps }
              children.children = {
                type: type,
                modelProp: children.prop,
                formatValue: children.formatValue,
                tooltip: children.tooltip,
                ...config,
                children: children.children
              }
              // 如果是children.props而不是children.config.props
              if (props) {
                children.children.props = props
              }
              if (on) {
                children.children.on = on
              }
            }
            /*
            * 特殊处理tEditTable
            * tEditTable下的prop不纳入修改前统计, 防止prop重复
            * */
            if (children.type && children.type === 'tEditTable') {
              if (children.children && Array.isArray(children.children)) {
                children.children.forEach(item => {
                  item.parent = {
                    type: 'tEditTable'
                  }
                })
              }
            }
            if (children.children && isPlainObject(children.children) && Object.keys(children.children).length) {
              getFieldIds(children.children)
            }
            if (children.children && Array.isArray(children.children) && children.children.length > 0) {
              for (let i = 0; i < children.children.length; i++) {
                getFieldIds(children.children[i])
              }
            }
            // 是hFormItem标签
            if (children.type && (children.type === 'hFormItem' || children.type === 'HFormItem')) {
              // 优化, 给所有h-form-item标签一个key
              if (!children.hasOwnProperty('key')) {
                children.key = 't-form-item-' + children.props.prop
              }
              // 提取元数据信息
              fieldIds.push(children.props.prop)
              // 标记父元素标签类型,后面校验赋值使用
              if (children.children && isPlainObject(children.children)) {
                // 上级表单为hFormItem,下级组件绑定值默认为prop
                children.children.modelProp = children.children.modelProp || children.props.prop
                children.children.parent = {
                  type: 'hFormItem',
                  prop: children.props.prop
                }
                // 如果是tEditTable下面的组件,则不纳入修改规则统计
                if(!children.parent || children.parent.type !== 'tEditTable') {
                  // 收集修改前 格式化规则
                  _this.getItemFormat(children.children)
                }
              }
              if (children.children && Array.isArray(children.children)) {
                children.children.forEach(item => {
                  item.modelProp = item.modelProp || children.props.prop
                  item.parent = {
                    type: 'hFormItem',
                    prop: children.props.prop
                  }
                  // 如果是tEditTable下面的组件,则不纳入修改规则统计
                  if(!children.parent || children.parent.type !== 'tEditTable') {
                    // 收集修改前 格式化规则
                    _this.getItemFormat(item)
                  }
                })
              }

            }
            // 插槽形式
            if (!children.type) {
              fieldIds.push(children.prop)
              children.parent = {
                type: 'hFormItem',
                prop: children.prop
              }
            }
            // 此处预处理一下带有导航侧边栏的数据
            if (
              _this.showNavBar &&
              children.type &&
              children.type === 'tCollapse'
            ) {
              // 给组件增加一个id
              if (children.hasOwnProperty('attrs')) {
                children.attrs.id = 'sub-title-' + _this.navList.length
              } else {
                children.attrs = {
                  id: 'sub-title-' + _this.navList.length
                }
              }
              // 给组件增加一个ref,点击左侧锚点同步展开右侧面板
              children.ref = 'sub-title-' + _this.navList.length
              _this.navList.push({
                subTitle: children.props.name,
                isActive: !_this.navList.length,
                boxId: 'sub-title-' + _this.navList.length,
                isShow: children.hasOwnProperty('isShow') ? children.isShow : true
              })
            }
            // 给所有默认没有传props的组件一个初始的空对象
            // 解决没有传props时, isShow条件展示, 从未展示状态到展示状态 placeholder没有拼接上的问题
            if (children.type && children.props === undefined) {
              children.props = {}
            }
          }
        }
        for (let i = 0; i < itemsData.length; i++) {
          getFieldIds(itemsData[i])
        }
        return fieldIds
      }
    },
    // 调用后台,获取label和校验规则
    async createDataT(pageName, type, fieldIds) {
      let itemsConfig = this.itemsData
      let sessionKey = pageName + type// 根据页面及表单model确定session的唯一Key值
      let sessionValue = sessionStorage.getItem(sessionKey)// 取session值
      let _this = this
      // 判断参数不为undefined null 并且是数组
      if (itemsConfig && Array.isArray(itemsConfig) && itemsConfig.length > 0) {
        // 调用接口获取元数据信息
        let getValidateApi = (res) => {
          return this.$http.post('/tbsp/tbsp-getValidate', Object.assign({}, res, { pager: false }))
        }

        let f2branch = (res) => {
          if (res.data) { // 判断接口是否返回值
            let data = res.data.dtos
            // 将数据存储到session
            if (data) {
              // 将数组转换为map形式,便于使用
              const obj = {}
              data.forEach((item) => {
                obj[item.fieldId] = item
              })
              // 将转换后的数据存缓存
              sessionStorage.setItem(sessionKey, JSON.stringify(obj))
              return obj
            }

          } else {
            return false
          }
        }
        // 取缓存数据
        let f3 = () => {
          return JSON.parse(sessionValue)
        }
        // 前后端整合数据
        let f4 = (backFieldRules={}) => {
          let rule = {} // form :rule
          // 根据元数据校验,拼接校验规则
          const setPropsData = function (children) {
            if (children && isPlainObject(children) && Object.keys(children).length) {

              // 节点是hFormItem标签,进行label赋值(先序,放到这里先赋值label,防止校验时拿不到label)
              if (children.type && (children.type === 'hFormItem' || children.type === 'HFormItem')) {
                let validObj = backFieldRules[children.props.prop]
                if (validObj) {
                  // label赋值
                  children.props.label = children.props.label || validObj.fieldName
                }
                // 处理label过长默认换行
                if (children.props.label && children.props.label.length > 9 && !children.props.hasOwnProperty('labelWrap')) {
                  children.props.labelWrap = true
                }
                // 标记父元素标签类型,后面校验赋值使用
                if (children.children && isPlainObject(children.children)) {
                  children.children.parent.label = children.props.label
                }
                if (children.children && Array.isArray(children.children)) {
                  children.children.forEach(item => {
                    item.parent.label = children.props.label
                  })
                }
              }
              // children可以是对象格式
              if (children.children && isPlainObject(children.children) && Object.keys(children.children).length) {
                setPropsData(children.children)
              }
              // children可以是数组格式
              if (children.children && Array.isArray(children.children) && children.children.length > 0) {
                for (let i = 0; i < children.children.length; i++) {
                  setPropsData(children.children[i])
                }
              }
              // 父节点是hFormItem标签,收集校验信息
              if (children.parent && children.parent.type === 'hFormItem') {
                let validObj = backFieldRules[children.parent.prop]
                // 处理默认的placeholder,默认请输入+label
                if (children.type && children.type !=='slot' && children.props && !children.props.placeholder) {
                  _this.$set(children.props, 'placeholder', '请输入' + children.parent.label)
                }
                // validRegex!=false,且是input标签进行长度校验和非法字符校验
                if ((children.validRegex === undefined || children.validRegex === true) && children.type === 'hInput') {
                  if (validObj) {
                    // 长度校验
                    if (children.props && !children.props.hasOwnProperty('maxlength')) {
                      _this.$set(children.props, 'maxlength', validObj.fieldMax)
                    }
                    let chartLength = {
                      min: validObj.fieldMin,
                      max: validObj.fieldMax,
                      message: children.parent.label + '长度要求在' + validObj.fieldMin + '-' + validObj.fieldMax + '之间',
                      trigger: 'blur'
                    }
                    if (rule.hasOwnProperty(children.parent.prop)) {
                      rule[children.parent.prop].push(chartLength)
                    } else {
                      _this.$set(rule, children.parent.prop, [])
                      rule[children.parent.prop].push(chartLength)
                    }
                  }
                  // 非法字符校验
                  let regexObj = {
                    // type:fieldType,
                    pattern: validObj&&validObj.fieldRegex || '^[^%_<>]+$',
                    message: '请勿输入非法字符',
                    trigger: 'blur'
                  }
                  if (rule.hasOwnProperty(children.parent.prop)) {
                    rule[children.parent.prop].push(regexObj)
                  } else {
                    rule[children.parent.prop] = []
                    rule[children.parent.prop].push(regexObj)
                  }
                }
                // 没有设置type时, 插槽的形式默认给个非法字符的校验
                if (validObj && (children.validRegex === undefined || children.validRegex == true) && !children.type) {
                  let regexObj = {
                    pattern: '^[^%_<>]+$',
                    message: '请勿输入非法字符',
                    trigger: 'blur'
                  }
                  if (rule.hasOwnProperty(children.parent.prop)) {
                    rule[children.parent.prop].push(regexObj)
                  } else {
                    rule[children.parent.prop] = []
                    rule[children.parent.prop].push(regexObj)
                  }

                  // 类型为String时, 给个长度校验
                  if (validObj.fieldType && validObj.fieldType === 'String') {
                    let chartLength = {
                      // type:fieldType,
                      min: validObj.fieldMin,
                      max: validObj.fieldMax,
                      message: (children.label || validObj.fieldName) + '长度要求在' + validObj.fieldMin + '-' + validObj.fieldMax + '之间',
                      trigger: 'blur'
                    }
                    if (rule.hasOwnProperty(children.parent.prop)) {
                      rule[children.parent.prop].push(chartLength)
                    } else {
                      rule[children.parent.prop] = []
                      rule[children.parent.prop].push(chartLength)
                    }

                  }
                }
              }
              // 自定义校验
              if (children.validator && children.validator.length > 0) {
                children.validator.forEach((items) => {
                  let validatorObj = {
                    validator: items.test,
                    trigger: items.trigger
                  }
                  if (children.parent && rule.hasOwnProperty(children.parent.prop)) {
                    // 插槽和正常情况
                    rule[children.prop || children.props.prop].push(validatorObj)
                  } else {
                    rule[children.prop || children.props.prop] = []
                    rule[children.prop || children.props.prop].push(validatorObj)
                  }
                })
              }
            }
          }
          for (let i = 0; i < itemsConfig.length; i++) {
            setPropsData(itemsConfig[i])
          }
          if (this.formConfigData.rules) {
            this.formConfigData.rules = Object.assign(rule, this.formConfigData.rules)
          } else {
            this.$set(this.formConfigData, 'rules', rule)
          }

          return { items: itemsConfig, rules: rule }
        }
        let res4 = []
        if (!sessionValue) { // 第一次取接口值
          let res2 = await getValidateApi({ fieldIds: fieldIds })
          let res2branch = await f2branch(res2)
          res4 = await f4(res2branch)
        } else { // 取session
          let res3 = await f3()
          res4 = await f4(res3)
        }
        return res4
      } else {
        return false
      }
    },
    // 组件的props处理
    convertComponentProps(item) {
      // 组件名称由驼峰转换为分隔符展示
      item.tag = item.type ? this.getKebabCase(item.type) : ''
      item.props = item.props || {}
      item.on = item.on || {}
      // 各个组件的默认值处理
      const defaultProps = {
        hInput: {
          clearable: item.props.hasOwnProperty('clearable')
            ? item.props.clearable
            : true,
          lengthByByte: item.props.hasOwnProperty('lengthByByte')
            ? item.props.lengthByByte
            : true,
          byteNum: item.props.hasOwnProperty('byteNum')
            ? item.props.byteNum
            : window.LOCAL_CONFIG.inputByte
        },
        hTypefield: {
          integerNum: item.props.hasOwnProperty('integerNum')
            ? item.props.integerNum
            : 12, // 整数位
          suffixNum: item.props.hasOwnProperty('suffixNum')
            ? item.props.suffixNum
            : 2, // 小数位
          bigTips: item.props.hasOwnProperty('bigTips')
            ? item.props.bigTips
            : true, // 默认开启大写
          divided: item.props.hasOwnProperty('divided')
            ? item.props.divided
            : true // 默认开启分隔符展示
        },
        mTypefield: {
          integerNum: item.props.hasOwnProperty('integerNum')
              ? item.props.integerNum
              : 12, // 整数位
          suffixNum: item.props.hasOwnProperty('suffixNum')
              ? item.props.suffixNum
              : 2, // 小数位
          bigTips: item.props.hasOwnProperty('bigTips')
              ? item.props.bigTips
              : true, // 默认开启大写
          divided: item.props.hasOwnProperty('divided')
              ? item.props.divided
              : true // 默认开启分隔符展示
        },
        mDictSelect: item.props.syncList
          ? {
            dictList: this.dicts && this.dicts[item.props.syncList]
          }
          : {},
        tRadioSelect: item.props.syncList ? {
              dictList: this.dicts && this.dicts[item.props.syncList]
            }
            : {},
        'tSelectGroup': item.props.syncList ? {
          dictList: this.dicts && this.dicts[item.props.syncList]
        } : {}
      }
      // 将默认值合并到组件props
      item.props = Object.assign(
        item.props,
        defaultProps[item.type] || {}
      )
      // 日期范围数据格式化
      if (
        item.type === 'mDatePicker' &&
        item.formatValue &&
        item.props.type === 'daterange'
      ) {
        let keys = item.formatValue && item.formatValue.split(',')
        // 利用format-value方法格式化数据
        const dateRangeFormat = {
          'format-value': (val) => {
            if (val && val.length > 0) {
              this.params[keys[0]] =
                (val[0] && val[0].replace(/\//g, '').replace(/-/g, '')) || ''
              this.params[keys[1]] =
                (val[1] && val[1].replace(/\//g, '').replace(/-/g, '')) || ''
            } else {
              this.params[keys[0]] = ''
              this.params[keys[1]] = ''
            }
          }
        }
        // 将默认事件合并到组件on
        item.on = Object.assign(item.on, dateRangeFormat)
        // 处理初始赋值
        if (this.params[keys[0]] && this.params[keys[1]]) {
          this.params[item.prop] = [this.params[keys[0]], this.params[keys[1]]]
        }
      }

      // 金额范围数据格式化
      if (item.type === 'mTypefieldRange' && item.formatValue) {
        let keys = item.formatValue && item.formatValue.split(',')
        // 利用format-value方法格式化数据
        const moneyRangeFormat = {
          'format-value': (val) => {
            if (val && val.length > 0) {
              this.params[keys[0]] = val[0]
              this.params[keys[1]] = val[1]
            } else {
              this.params[keys[0]] = ''
              this.params[keys[1]] = ''
            }
          }
        }
        // 将默认事件合并到组件on
        item.on = Object.assign(item.on, moneyRangeFormat)
        // 处理初始赋值
        if (this.params[keys[0]] && this.params[keys[1]]) {
          this.params[item.prop] = [this.params[keys[0]], this.params[keys[1]]]
        }
      }
      // 文件上传中,禁止提交
      if (item.type === 'tUpload') {
        const selfOn = {
          uploading: (val) => {
            this.uploading = val
          }
        }
        // 将默认事件合并到组件on
        item.on = Object.assign(item.on, selfOn)
      }
      // fix hui日期组件格式化为yyyy-MM-dd moment格式化为'YYYY-MM-DD',需要做转换
      if(item.type === 'mDatePicker' && item.props && item.props.format) {
        item.props.format = item.props.format.replace(/YYYY|DD/g, match => match === 'YYYY' ? 'yyyy' : 'dd')
      }

      // 详情通过formConfig.disabled统一控制disabled属性
      if (this.formConfig.disabled) {
        item.props.disabled = true
      }
      if (item.type === 'hFormItem') {
        this.$set(item.props, 'label', item.props.label || '')
        // 处理 isRequried
        if(item.props.hasOwnProperty('isRequired')) {
          this.$set(item.props, 'required', item.props.isRequired())
        }
      }
      // 处理isDisabled
      if(item.props.hasOwnProperty('isDisabled')) {
        this.$set(item.props, 'disabled', item.props.isDisabled())
      }
      // 递归处理子节点
      // if (item.children && Object.keys(item.children).length) {
      //   this.convertComponentProps(item.children)
      // }
    },
    async getDicts(dictId) {
      const resoleData = {
        data: {}
      }
      if (storage.getItem(dictId)) {
        const arr = storage.getItem(dictId)
        resoleData.data.comDictDTOS = arr
        return resoleData
      } else {
        const res = await this.getSelectList({ dictIds: [dictId], pager: false })
        const arr = res.data.dtos || []
        arr.map((item) => {
          item.label = item.dictValue
          item.value = item.dictKey
          return item
        })
        storage.setItem({ name: dictId, value: arr })
        resoleData.data.comDictDTOS = arr
        return resoleData
      }
    },
    // 修改前数据格式化
    getShowModifyFormat(prop, showValue) {
      const formatObj = this.formatMap[prop] || {}
      // 特殊处理金额为数字0的情况
      if (showValue === 0) {
        showValue = '0'
      }
      if(!showValue) {
        return ''
      }
      if(formatObj.type === 'showPropName') {
        return showValue
      } else if(formatObj.type === 'showName') {
        return this.modifyDataShow[formatObj.showModifyValue]
      /*
       * 字典类型
       * 1. 传了syncList, 根据DICT获取名称,此时无需遍历
       * 2. 传了dictName, 调用字典接口获取名称
       * 3. 传了dataList, 根据传入的dictList获取名称
       * 4. 多选时, 用逗号分隔
       * */
      } else if(formatObj.type === 'dict') {
        // syncList时通过this.dicts.label获取名称,注意多选情况
        if(formatObj.syncList) {
          let values = []
          values = showValue.split(',')
          const labels = values.map((itemValue) => {
            return this.dicts.label[formatObj.syncList][itemValue]
          })
          return labels.join('，')
        }

        // dictName和dictList时通过数组遍历获取名称,注意多选情况
        let dictItems = []
        if(formatObj.dictName) {
          this.getDicts(formatObj.dictName).then((result) => {
            dictItems = result.data.comDictDTOS
            let values = []
            values = showValue.split(',')
            const labels = values.map((itemValue) => {
              const matchedItem = dictItems.find((item) => item.dictKey === itemValue)
              return matchedItem ? matchedItem.dictValue : itemValue
            })
            return labels.join('，')
          })
        }
        if(formatObj.dictList) {
          // 异步set时, 初始化dictList没有值
          if(formatObj.dictList.length > 0) {
            dictItems = formatObj.dictList
          } else {
            dictItems = this.setData(prop).props.dictList
          }
          let values = []
          values = showValue.split(',')
          const labels = values.map((itemValue) => {
            const matchedItem = dictItems.find((item) => item.dictKey === itemValue)
            return matchedItem ? matchedItem.dictValue : itemValue
          })
          return labels.join('，')
        }
      } else if(formatObj.type === 'date' || formatObj.type === 'datetime' || formatObj.type === 'daterange') {
          // datetime类型
          if(formatObj.type === 'datetime') {
            return this.moment(showValue, 'YYYYMMDDHHmmss').format('YYYY/MM/DD HH:mm:ss')
          } else {
            if (formatObj.formatValue) {
              const values = formatObj.formatValue.split(',')
              const labels = values.map((itemValue) => {
                return this.moment(this.modifyDataShow[itemValue]).format(formatObj.format)
              })
              return labels.join('，')
            } else {
              return this.moment(showValue).format(formatObj.format)
            }
          }
      } else if(formatObj.type === 'money') {
        if(formatObj.formatValue) {
          const values = formatObj.formatValue.split(',')
          const labels = values.map((itemValue) => {
            return numberToAmount(this.modifyDataShow[itemValue], formatObj.suffixNum)
          })
          return labels.join('，')
        } else {
          return numberToAmount(showValue, formatObj.suffixNum)
        }
      }else if(formatObj.type === 'rate') {
        let key = accMul(showValue, 100)
        if (key) {
          key = formatPercent(key, formatObj.precision) + '%'
        } else if (key === 0) {
          key = '0.000%'
        } else {
          key = ''
        }
        return key
      }else if(formatObj.type === 'time') {
        let key = showValue
        if(showValue) {
          const hours = key.substring(0, 2)
          const minutes = key.substring(2, 4)
          const seconds = key.substring(4, 6)
          key = `${hours}:${minutes}:${seconds}`
        }
        return key
      } else {
        return  showValue
      }
    },
    // 渲染修改前数据
    renderModifyValue(value, showValue, itemShowModify, itemProp, type) {
      const h = this.$createElement
      // 新增时不展示修改前
      // 特殊处理null,''和undefined,如果新旧值都是其中一个,则不展示修改前
      const isEmpty = function (val) {
        return val == null || val === '';
      }
      // 特殊处理hTypefield组件, 值会被组件格式化为带小数点,导致值不相等
      // 需转换为Number类型判断是否相等
      if(type === 'hTypefield' || type === 'mTypefield' || type === 'mBpInput') {
        value = !isEmpty(value) ? Number(value) : value
        showValue = !isEmpty(showValue) ? Number(showValue) : showValue
      }
      // 特殊处理hTimePicker,去掉格式化
      if(type === 'hTimePicker') {
        // hTimePicker type='timerange'时为数组类型,跳过处理
        value = (!isEmpty(value) && typeof value === "string") ? value.split(':').join('') : value
      }
      // 特殊处理hDatePicker,去掉格式化
      if(type === 'hDatePicker') {
        let item = this.formatMap[itemProp]
        if(item.type === 'datetime') {
          value = !isEmpty(value) ? this.moment(value).format("YYYYMMDDHHmmss") : value
        } else if(item.type === 'date') {
          value = !isEmpty(value) ? this.moment(value).format("YYYYMMDD") : value
        }
      }
      let formatItem = this.formatMap[itemProp]
      if(formatItem && formatItem.type === 'showPropName') {
        value = this.params[formatItem.showModifyValue]
        showValue = this.modifyDataShow[formatItem.showModifyValue]
      }
      // 利率类型一个Number类型,一个String类型, 转换为String比对
      if(formatItem && formatItem.type === 'rate') {
         value = value && value.toString()
      }
      if(value === showValue || (isEmpty(value) && isEmpty(showValue)) || this.$parent.editType === 'add' || !this.showModify || !itemShowModify) {
        return h('div', { class: 'form-item-value-modify' }, '')
      } else {
        // 修改前数据格式化展示
        const showData = this.getShowModifyFormat(itemProp,showValue)
        return h('div', { class: 'form-item-value-modify' }, "修改前："+(showData || ''))
      }
    },
    editTableAction(index, type, modelProp, addObj, allowDelete) {
      if (type === 'add') {
        let deepAddObj = cloneObj(addObj)
        this.params[modelProp].push(deepAddObj)
      } else if (type === 'del') {
        if (this.params[modelProp].length > 1) {
          this.params[modelProp].splice(index, 1)
          // 是否允许删除最后一行
        } else if(!allowDelete) {
          this.$hMessage.error('至少需要维护一条数据！')
        } else {
          this.params[modelProp].splice(index, 1)
        }
      }
    },
    renderEditTable(item) {
      const h = this.$createElement
      let childrenList = []
      const modelProp = item.props.dataProp
      const allowDelete = item.props.hasOwnProperty('allowDelete') ? item.props.allowDelete : false
      let hideAddButton = false
      if(item.props.hasOwnProperty('hideAddButton')) {
        if(typeof item.props.hideAddButton === "function") {
          hideAddButton = item.props.hideAddButton()
        } else if(typeof item.props.hideAddButton === "boolean") {
          hideAddButton = item.props.hideAddButton
        }
      }
      if(Array.isArray(item.children)) {
        for (let i=0; i<item.children.length; i++) {
          childrenList.push(h(
              't-edit-table-column',
              {
                props: {
                  prop: item.children[i].props.prop,
                  minWidth: item.props.minWidth || 150,
                  width: item.children[i].colWidth || '',
                  label: item.children[i].props.label
                },
                scopedSlots: {
                  default: (scope) => {
                    // 处理h-form-item的prop, 重新绑定prop值, 用于循环校验
                    const oldProp = item.children[i].props.prop
                    const nProp = modelProp + '['+scope.$index+'].'+ oldProp
                    let props = {...item.children[i].props}
                    props.prop = nProp
                    // label宽度设置为 0
                    props.labelWidth = 0
                    // h-form-item的校验绑定当前行的index
                    const validFunc = props.validRules
                    if(validFunc && typeof validFunc === 'function') {
                      props.validRules = validFunc(scope.$index, scope)
                    } else {
                      // 给可编辑表格单独添加校验
                      if(this.formConfigData.rules && !this.formConfigData.rules.hasOwnProperty(nProp) && (item.children[i].validRegex === undefined || item.children[i].validRegex === true)) {
                        this.formConfigData.rules[nProp] = this.formConfigData.rules[oldProp]
                      }
                    }
                    // 每一行增加一个默认序号,从1开始,默认名称rowNo,外部可传入
                    let rowKey = item.props.rowKey || 'rowNo'
                    scope.row[rowKey] = Number(scope.$index) + 1
                    // 手动实现v-model
                    let inputChildren = item.children[i].children
                    inputChildren.on = inputChildren.on || {}
                    inputChildren.props = inputChildren.props || {}
                    inputChildren.props.value = scope.row[oldProp]
                    inputChildren.on.input = val => scope.row[oldProp] = val
                    // 每个输入框添加唯一key
                    inputChildren.key = nProp
                    // 特殊处理hInput 默认添加lengthByByte
                    if(inputChildren.type === 'hInput') {
                      inputChildren.props.lengthByByte = inputChildren.props.hasOwnProperty('lengthByByte')
                        ? inputChildren.props.lengthByByte
                        : true
                      inputChildren.props.byteNum = inputChildren.props.hasOwnProperty('byteNum')
                        ? inputChildren.props.byteNum
                        : window.LOCAL_CONFIG.inputByte
                    }
                    /*
                    * 下级input输入框参数处理-- 特殊处理级联情况
                    * 如银行账户页面, 选了企业,需要动态切换用户的下拉数据
                    * 通过props设置为一个funciton,闭包保留index方法
                    * */
                    let propMap = {
                      props: {}
                    }
                    let propsKeys = Object.keys(inputChildren.props)
                    propsKeys.forEach(item => {
                      propMap.props[item] = inputChildren.props[item]
                      let arr = ['onChange','dictAsycList','onBlur','onSelectChange','onSelect','onCheckChange','onSelectChange']
                      if(!arr.includes(item) && inputChildren.props[item] && typeof inputChildren.props[item] === 'function') {
                        propMap.props[item] = propMap.props[item](scope.$index, scope)
                      }
                      // 可编辑表格配置isDisabled
                      if(item === 'isDisabled' && inputChildren.props[item] && typeof inputChildren.props[item] === 'function') {
                        propMap.props['disabled'] = inputChildren.props[item](scope.$index, scope)
                      }
                    })
                    // 处理子组件透传props时$attr没有值的问题
                    inputChildren.attrs = inputChildren.attrs ? {...inputChildren.attrs, ...propMap.props} : propMap.props
                    /*
                    * 所有的事件加一个闭包,保存当前行坐标
                    * */
                    let onKeys = Object.keys(inputChildren.on)
                    // 重新定义对象,防止二次渲染方法覆盖
                    let onMap = {
                      on: {}
                    }
                    onKeys.forEach(item => {
                      onMap.on[item] = inputChildren.on[item]
                      if(item!=='input' && inputChildren.on[item] && typeof inputChildren.on[item] === 'function') {
                        onMap.on[item] = onMap.on[item](scope.$index, scope)
                      }
                    })
                    //
                    return h(
                        'h-form-item',
                        {
                          props: props,
                          class: item.children[i].class || '',
                          on: item.children[i].on || {},
                          style: item.children[i].style || '',
                          attrs: item.children[i].attrs || {},
                          key: item.children[i].key ,
                          ref: item.children[i].ref
                        },
                        [h(
                            inputChildren.type,
                            {
                              ...inputChildren,
                              ...onMap,
                              ...propMap
                            }
                        )]
                    )
                  }
                }
              }
          ))
        }
      }
      // 处理操作列
      childrenList.push(h(
          't-edit-table-column',
          {
            props: {
              width: item.actionWidth || 80,
              label: '操作',
              fixed: "right"
            },
            scopedSlots: {
              default: (scope) => {
                let hideButton = () => {
                  return false
                }
                // 支持通过传入showDeleteButton控制是否隐藏删除按钮
                if(item.props.hideDeleteButton && typeof item.props.hideDeleteButton === 'function') {
                  hideButton = item.props.hideDeleteButton(scope,scope.$index)
                }
                // 删除事件
                return h(
                    'span', {
                      class:'c-grid-op-red',
                      style: {display: hideButton() ? 'none' : 'block'},
                      on: {
                        click: () => {
                          this.editTableAction(scope.$index, 'del', modelProp, {}, allowDelete)
                        }
                      }
                    },
                    '删除'
                )
              }
            }
          }
      ))
      // 处理el-table绑定数据
      item.props.data = this.params[item.props.dataProp]
      /*
      *  处理新增时的初始化数据,防止双向绑定失效
      *  1.考虑默认表格为空, 此时需要从外面单独传入一个初始对象, 以确保各个值的类型正确和保证双向绑定生效
      *  2. 默认展示了一条数据时, 此时以第一条数据结构为准
      * */
      let addObj = {}
      if(item.props.itemData) {
        addObj = cloneObj(item.props.itemData)
      } else {
        const objKeys = this.params[item.props.dataProp][0] && Object.keys(this.params[item.props.dataProp][0])
        objKeys.forEach(key => {
          addObj[key] = Array.isArray(this.params[item.props.dataProp][0][key]) ? [] : ''
        })
      }
      // 新增时的初始数据,根据初始值的所有key生成空对象
      const tableNode =  h(
          't-edit-table',
          {
            props: Object.assign({emptyText: '暂无数据'},item.props),
            class: 't-edit-table',
            on: item.on|| {},
            style: item.style || '',
            attrs: item.attrs ? {...item.attrs, ...item.props} : item.props,
            key: item.key || 'editTable',
            ref: item.ref || 'editTable'
          },
          childrenList,
      )
      const addNode = h('div',{
        class: 'edit-table-add-box',
      },[h('h-button',
          {
            on: {
              click: () => {
                this.editTableAction(0, 'add', modelProp, addObj)
              }
            }
          },
          item.addTitle || '新增'
      )])
      return h('div',{
        class: 'edit-table-box'
      },[!hideAddButton && addNode,tableNode])
    },
    // 生成表单子节点
    getChildrenElement(h, children) {
      if (children && isPlainObject(children) && Object.keys(children).length) {
        let subList = []
        // 递归子节点的子节点,children是对象的情况
        if (children.children && typeof isPlainObject(children.children) && Object.keys(children.children).length) {
          // subList.push(this.getChildrenElement(h, children.children))
          // isShow的v-if实现方式
          if (!children.children.hasOwnProperty('isShow') ||
            (children.children.hasOwnProperty('isShow') && typeof children.children.isShow === 'boolean' && children.children.isShow === true) ||
            (children.children.hasOwnProperty('isShow') && typeof children.children.isShow === 'function' && children.children.isShow())
          ) {
            // 可编辑表格
            if(children.children.type === 'tEditTable') {
              subList.push(this.renderEditTable(children.children))
            } else {
              subList.push(this.getChildrenElement(h, children.children))
              // 气泡组件配置
              if (children.children.tooltip && children.children.tooltip.content) {
                subList.push(getTooltip(h, children.children.tooltip))
              }
            }
          }
        }
        // 递归子节点的子节点,children是数组的情况
        if (children.children && Array.isArray(children.children) && children.children.length > 0) {
          for (let i = 0; i < children.children.length; i++) {
            // subList.push(this.getChildrenElement(h, children.children[i]))
            // isShow的v-if实现方式
            if (!children.children[i].hasOwnProperty('isShow') ||
              (children.children[i].hasOwnProperty('isShow') && typeof children.children[i].isShow === 'boolean' && children.children[i].isShow === true) ||
              (children.children[i].hasOwnProperty('isShow') && typeof children.children[i].isShow === 'function' && children.children[i].isShow())
            ) {
              if(children.children[i].type === 'tEditTable') {
                subList.push(this.renderEditTable(children.children[i]))
              } else {
                subList.push(this.getChildrenElement(h, children.children[i]))
                // 气泡组件配置
                if (children.children[i].tooltip && children.children[i].tooltip.content) {
                  subList.push(getTooltip(h, children.children[i].tooltip))
                }
              }
            }
          }
        }
        // 如果没有定义type,默认为插槽直接返回
        if (!children.type && this.$scopedSlots[children.prop]) {
          return this.$scopedSlots[children.prop]({ formData: this.params })
        }
        // 如果type='slot'默认为插槽, 适用于保留h-form-item仅把输入框使用插槽重写
        if (children.type && children.type==='slot') {
          return this.$scopedSlots[children.modelProp]({ formData: this.params })
        }
        // 预处理组件props
        if (children.type) {
          this.convertComponentProps(children)
        }
        //优化--标记下是否包含折叠面板,不包含时默认不展示侧边导航
        if(children.type && children.type === 'tCollapse') {
          this.hasCollapse= true
        }
        // children属性
        let attrs = {
          props: children.props || {},
          on: children.on || {},
          style: children.style || {},
          class: children.class || {},
          attrs: children.attrs ? {...children.attrs, ...children.props} : children.props,
          key: children.key,
          ref: children.ref
        }
        // 插槽
        if (children.slot) {
          attrs.slot = children.slot
        }
        // 手动处理表单绑定值
        if (children.modelProp) {
          attrs.props.value = this.params[children.modelProp]
          attrs.on.input = val => this.params[children.modelProp] = val
        }
        // isShow 的v-show实现方式(校验会有问题,改为v-if模式)
        // if ((children.hasOwnProperty('isShow') && children.isShow === false) ||
        //   (children.hasOwnProperty('isShow') && !children.isShow())
        // ) {
        //   attrs.style.display = 'none'
        // }
        // 展示修改前数据, 放到h-form-item下面
        if((children.type === 'hFormItem' || children.type === 'HFormItem')) {
          // h-form-item层级配置是否展示修改前
          let showModify =  children.hasOwnProperty('showModify') ? children.showModify : true
         /*
         * 比较旧值和新值, 特殊处理null,'',undefined; 如果旧值为''新值为null默认相等
         * 参数-showModifyProp,用于修改前展示数据,如输入框展示No,修改前需要展示名称
         * */
          const type = Array.isArray(children.children) ? children.children[0].type : children.children.type
          subList.push(this.renderModifyValue(this.params[children.props.prop], this.modifyDataShow[children.props.prop], showModify, children.props.prop, type))
        }
        let cType = children.type
        // 父组件引入的内部组件,需要通过父组件调用, 兼容驼峰和下划线分隔
        if(this.$parent.$options.components) {
          if(Object.keys(this.$parent.$options.components).includes(cType)) {
            cType = this.$parent.$options.components[cType]
          }
          if(Object.keys(this.$parent.$options.components).includes(children.tag)) {
            cType = this.$parent.$options.components[children.tag]
          }
        }
        return h(
          cType,
          attrs,
          subList
        )
      }
    },
    // 表单渲染函数
    renderForm(h) {
      const { params, formConfigData, itemsData } = this
      let childrenElement = []
      for (let i = 0; i < itemsData.length; i++) {
        // 第一级没有type默认使用插槽
        if (itemsData[i] && !itemsData[i].type && this.$scopedSlots[itemsData[i].prop]) {
          childrenElement.push(this.$scopedSlots[itemsData[i].prop]({ formData: params }))
        } else {
          // childrenElement.push(this.getChildrenElement(h, itemsData[i]))
          // isShow 的v-if实现方式
          if (!itemsData[i].hasOwnProperty('isShow') ||
            (itemsData[i].hasOwnProperty('isShow') && typeof itemsData[i].isShow === 'boolean' && itemsData[i].isShow === true) ||
            (itemsData[i].hasOwnProperty('isShow') && typeof itemsData[i].isShow === 'function' && itemsData[i].isShow())
          ) {
            childrenElement.push(this.getChildrenElement(h, itemsData[i]))
          }
          if (itemsData[i]&&itemsData[i].type === 'tCollapse' && itemsData[i].hasOwnProperty('isShow')) {
            // 当isShow是tCollapse分组的时候, 需要处理侧边导航
            this.$nextTick(() => {
              this.observeSubTitle()
            })

          }
        }
      }
      const formNode = h('h-form', {
        ref: 'editForm',
        props: {
          model: params,
          // errorFocus: true,
          ...formConfigData
        }
      }, childrenElement)
      // 没有折叠面板时单独加一个背景样式
      const noCollapseNode = h('div', { class: 'form-warp-box' }, [formNode])
      const showFormNode = this.hasCollapse ? formNode : noCollapseNode
      // 加上样式和提交按钮
      const pageButtonNode = this.renderPageButton()
      // 上一步/下一步
      const stepButtonNode = this.renderStepButton()
      // form表单loading效果, 查询详情时使用
      const loadingNode =  h('h-spin', {
        props: {fix: true},
        class: 'loading-tree'
      },[
        h('h-icon', {
          props: {name:'load-c', size: 18},
          class: 'demo-spin-icon-load'
        }),
        h('div',{},'加载中...')
      ])
      /*
      * 1、有分组面板时按钮固定到底部 -- edit-from-collapse-sub-button
      *   1.1、有分组面板时，还需要监听左侧菜单是否收缩，以适应页面宽度
      * 2、没有分组面板时跟随内容-- edit-from-sub-button
      * */
      return h('div', { class: {'warp-box': true, 'warp-box-step': this.stepConfig} }, [
        (this.loading || this.dictLoadingFlag) ? loadingNode : null,
        (!this.loading && !this.dictLoadingFlag) ? showFormNode : null,
        this.showButtonBox && !this.stepConfig ? h('div', { class: {'edit-from-sub-button': !this.hasCollapse, 'edit-from-collapse-sub-button': this.hasCollapse, 'edit-from-collapse-sub-button-menu': this.hasCollapse && !this.openSidebar && !this.$parent.workFlag} }, [
          this.$scopedSlots['submitButton'] ? this.$scopedSlots['submitButton']() : (this.showButton && pageButtonNode)
        ]) : null,
        this.stepConfig && (this.showPreStep || this.showNextStep) ? h('div', {
          class: {
            'edit-from-sub-button-step': true,
            'edit-from-sub-button-step-menu': !this.openSidebar && !this.$parent.workFlag
          }
        }, [
          this.$scopedSlots['stepButton'] ? this.$scopedSlots['stepButton']() : stepButtonNode
        ]) : null,
      ])
    },
    // 侧边导航渲染函数
    renderNavBar(h) {
      const { navList } = this
      const formNode = this.renderForm(h)
      const navNode = h('div', { class: 'nav-wrap' }, [
        h('div', { class: 'nav-item-wrap' }, [
          navList.map((item, index) => {
            // 分组被隐藏时,同步隐藏侧边导航
            if ((typeof item.isShow === 'boolean' && item.isShow === true) || (typeof item.isShow === 'function' && item.isShow())) {
              return h('div', { class: 'nav-item' }, [
                h('div', {
                  class: 'nav-item-label ' + (item.isActive ? 'nav-item-label-active' : ''),
                  on: {
                    click: this.changeNav(item.boxId)
                  }
                }, item.subTitle)
              ])
            }
          })
        ])
      ])
      return h('div', { class: {'nav-scroll': true, 'nav-scroll-step': this.stepConfig} }, [
        h('div', { class: 'edit-form-content-flex' }, [
          navNode,
          formNode
        ])
      ])
    },
    // 返回上一页包含步骤条
    renderTitle(h) {
      const titleNode = h('div', { class: 'title-wrap' }, [
        h('div', { class: 'title' }, this.pageTitle),
        h('div', { class: 'return', on: { click: this.returnPage } }, [
          h('hIcon', { props: { name: 'undo' } }),
          h('span', '返回')
        ])
      ])
      const stepNode = h('div', { class: 't-edit-form-step' }, [
        h('tStepBar', {
          props: {
            value: this.activeName,
            config: this.stepConfig
          },
        })
      ])
      return h('div', { class: 'title-box',style: {top: this.pageTitle ? '8px' : '0'} }, [
        this.pageTitle && titleNode,
        this.stepConfig && stepNode
      ])
    },
    // 弹框中的确认取消按钮
    renderModalButton() {
      const h = this.$createElement
      return h('div', { class: 'pageFooter modal-button-group' }, [
        h('div', { class: 'pageFooter-buttongroup' }, [
          !this.$parent.workFlag && h('hButton', { props: { type: 'ghost' }, on: { click: this.handleClose } }, '取消'),
          this.submitFlag && h('hButton', { props: { type: 'primary', disabled: true } }, '正提交，请稍后...'),
          !this.submitFlag && h('hButton', {
            props: { type: 'primary' },
            on: { click: this.submitFormConfirm }
          }, this.$parent.workFlag ? '重新发起' : '确定')
        ])
      ])
    },
    // 页面中的确认取消按钮
    renderPageButton() {
      const h = this.$createElement
      // 新页面打开时, 工作流重新发起
      if(this.$parent.workFlag) {
        return h('div', { class: 'pageFooter page-button-group' }, [
          h('div', { class: 'pageFooter-buttongroup' }, [
            h('hButton', { props: { type: 'ghost' }, on: { click: () => {this.$parent.$emit('handleClose')} } }, '取消'),
            this.submitFlag && h('hButton', { props: { type: 'primary', disabled: true } }, '正提交，请稍后...'),
            !this.submitFlag && h('hButton', { props: { type: 'primary' }, on: { click: this.submitFormConfirm } }, '重新发起')
          ])
        ])
      } else {
        // 新页面打开时, 页面提交
        return h('div', { class: 'pageFooter page-button-group' }, [
          h('div', { class: 'pageFooter-buttongroup' }, [
            h('hButton', { props: { type: 'ghost' }, on: { click: this.handleClose } }, this.isResetButton ? '重置' : '取消'),
            this.submitFlag && h('hButton', { props: { type: 'primary', disabled: true } }, '正提交，请稍后...'),
            !this.submitFlag && h('hButton', { props: { type: 'primary' }, on: { click: this.submitFormConfirm } }, '确定')
          ])
        ])
      }

    },
    // 上一步/下一步按钮
    renderStepButton() {
      const h = this.$createElement
      // 新页面打开时, 页面提交
      return h('div', { class: 'pageFooter page-button-group' }, [
        h('div', { class: 'pageFooter-buttongroup' }, [
          this.showPreStep && h('hButton', { class: 'c-btn-secondary', on: { click: this.preStepClick } }, this.preStepText),
          this.submitFlag && this.showNextStep && h('hButton', {  class: 'c-btn-primary' }, '正提交，请稍后...'),
          !this.submitFlag && this.showNextStep && h('hButton', { class: 'c-btn-primary', on: { click: this.nextStepClick } }, this.nextStepText)
        ])
      ])
    },
    // 弹框标题
    renderModalTitle() {
      const h = this.$createElement
      return h('div', { class: 'h-modal-header-wrapper' }, [
        h('div', { class: 'h-modal-header-title' }, [
          h('span', this.pageTitle)
        ])
      ])
    },
    returnPage() {
      if(this.$parent.workFlag) {
        this.$parent.$emit('handleClose')
      }else if (this.$listeners.hasOwnProperty('returnPage')) {
        this.$emit('returnPage')
      } else if(this.$parent.$listeners.hasOwnProperty('switchPage')) {
        this.$parent.$emit('switchPage', {
          mode: 'query',
          modifyData: {}
        })
      }
    },
    changeNav(boxId) {
      let { navList } = this
      let _this = this
      return function () {
        // 高亮导航
        navList.forEach(item => {
          item.isActive = item.boxId === boxId
        })
        // 点击锚点时,同步展开右侧面板
        if(!_this.$refs[boxId].isShowSubContent) {
          _this.$refs[boxId].toggleSubContent()
        }
        // 标记为程序化滚动
        _this.isProgrammaticScroll = true
        // 滚动到可视区域顶部
        document.querySelector('#' + boxId).scrollIntoView({
          behavior: 'smooth',
          block: 'start',
          inline: 'nearest'
        })
        // 估计滚动动画的时间，然后恢复滚动事件监听器
        setTimeout(() => {
          _this.isProgrammaticScroll = false
        }, 1000) // 根据实际滚动时间进行调整
      }
    },
    // 使用scroll事件高亮导航
    observeSubTitle() {
      if (!this.showNavBar) {
        return
      }
      const container = document.querySelector('.nav-scroll') // 获取滚动容器
      if (container) {
        const subTitleList = document.querySelectorAll('.sub-title') // 获取所有的sub-title
        const subTitlePositions = [] // 存储每个sub-title的位置和高度
        // 获取每个sub-title相对于容器顶部的位置和高度
        subTitleList.forEach((subTitle, index) => {
          const subTitleRect = subTitle.getBoundingClientRect()
          const containerRect = container.getBoundingClientRect()
          const subTitlePosition =
            subTitleRect.top - containerRect.top + container.scrollTop
          const subTitleHeight = subTitleRect.height
          subTitlePositions.push({
            index: index,
            position: subTitlePosition,
            height: subTitleHeight
          })
        })
        // 添加滚动事件监听器
        container.addEventListener('scroll', () => {
          if (this.isProgrammaticScroll) {
            // 如果是程序化滚动，忽略滚动事件
            return
          }
          if (this.scrollTimer !== null) {
            clearTimeout(this.scrollTimer)
          }
          // 使用防抖，在滚动停止后再执行
          this.scrollTimer = setTimeout(() => {
            const scrollTop = container.scrollTop
            const containerHeight = container.clientHeight
            let foundActive = false // 标记是否找到第一个可见的sub-title
            // 过滤被隐藏的分组
            const list = this.navList.filter(item => (typeof item.isShow === 'boolean' && item.isShow === true) || (typeof item.isShow === 'function' && item.isShow()))
            list.forEach((item, i) => {
              const subTitlePos = subTitlePositions[i]
              // 判断sub-title是否部分或完全在可视区域内
              const isVisible = subTitlePos &&
                subTitlePos.position + subTitlePos.height > scrollTop &&
                subTitlePos.position < scrollTop + containerHeight
              if (isVisible && !foundActive) {
                // 如果第一个可见的sub-title还没有被找到，标记为active
                item.isActive = true
                foundActive = true
              } else {
                // 如果不在可视区域内，确保取消active状态
                item.isActive = false
              }
            })
          }, 100) // 根据需要调整延迟时间
        })
      }
    },
    // 步骤条上一步
    preStepClick() {
      if(this.$listeners.hasOwnProperty('preStep')) {
        this.$emit('preStep')
      } else {
        this.$parent.$emit('preStepPage')
      }
    },
    // 步骤条下一步
    nextStepClick() {
      if (this.$listeners.hasOwnProperty('nextStep')) {
        this.$emit('nextStep')
      }
    }
  },
  created() {
    this.params = this.value
    // 初始化h-form的props属性
    this.initFormConfig()
    // 预处理,处理校验规则, 配置转换兼容旧配置,
    const fieldIds = this.handleItemConfig()
    // 调用接口处理元数据校验
    this.createDataT(this.sessionName, 'list', fieldIds)
  },
  mounted() {
    this.$nextTick(() => {
      // 修复获取不到锚点class导致滚动条失效
      this.oberTimer = setTimeout(()=>{
        this.observeSubTitle()
      },1000)

    })
  },
  beforeDestroy() {
    // 清除监听
    if (this.scrollTimer) {
      clearTimeout(this.scrollTimer)
    }
    this.oberTimer = null
  },
  render(h) {

    const formNode = this.renderForm(h)
    // 标题和返回上一页-工作流时隐藏
    const titleNode = (this.pageTitle || this.stepConfig) && this.renderTitle(h)
    // 如果需要侧边锚点导航
    const modalButton = this.renderModalButton()
    const modalTitle = this.renderModalTitle()
    if (this.showNavBar && this.hasCollapse) {
      const navNode = this.renderNavBar(h)
      return h('div', { class: 'h-modal-dialog-body s-edit-form-page' }, [
        modalTitle,
        h('div', {
          class: {
            'edit-page-warp': true,
            'edit-page-warp-title-nav': this.pageTitle,
            'edit-page-warp-no-title-nav': !this.pageTitle,
            'edit-page-warp-collapse': this.hasCollapse
          }
        }, [ titleNode, navNode]),
        this.showButton && modalButton
      ])
    } else {
      // 有分组面板但是没有侧边导航时,多增加一个class
      return h('div', { class: 'h-modal-dialog-body s-edit-form-page' }, [
        modalTitle,
        h('div', {
          class: {
            'edit-page-warp': true,
            'edit-page-warp-title': this.pageTitle,
            'edit-page-warp-no-title': !this.pageTitle,
            'edit-page-warp-collapse-no-Nar': this.hasCollapse
          }
        }, [titleNode, formNode]),
        this.showButton && modalButton
      ])
    }

  }
}
</script>
<style lang="scss" scoped>
.edit-page-warp {
  padding: 0 8px;
  background: #FFFFFF;
  .title-box {
    position: sticky;
    z-index: 3;
    width: 100%;
    top: 0;
  }
  .title-wrap {
    display: flex;
    width: 100%;
    justify-content: space-between;
    height: 40px;
    line-height: 40px;
    background-color: #f2f4ff;
    border-bottom: 1px solid #e8e8e8;

    .title {
      font-size: 18px;
      font-weight: 500;
      color: rgba(0, 0, 0, 0.85);
      padding-left: 16px;
    }

    .return {
      cursor: pointer;
      color: #2e58ff;
      display: flex;
      padding-right: 16px;
      align-items: center;

      &:hover {
        color: rgba(46, 88, 255, 0.8);
      }

      .h-icon {
        margin-right: 5px;
      }

      span {
        font-size: 14px;
      }
    }
  }

  .nav-scroll {
    height: calc(100vh - 130px);
    overflow-y: scroll;
    overflow-x: hidden;
    position: relative;
    background: #FFFFFF;
  }

  .nav-wrap {
    width: 130px;
    border-right: 1px solid rgb(221, 221, 221);
    //height: 100vh;
    position: relative;

    .nav-item-wrap {
      width: 130px;
      position: fixed;
      padding-top: 16px;
    }

    .nav-item {
      position: relative;
      cursor: pointer;
      line-height: 36px;
      text-align: right;
      color: rgba(0, 0, 0, 0.65);
      font-size: 14px;

      &:hover {
        color: #2e58ff;
      }

      .nav-item-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding: 0 10px;
      }

      .nav-item-label-active {
        color: #2e58ff;
        background-color: #f0f6ff;
        font-weight: 650;
        border-right: 2px solid #2e58ff;
      }
    }
  }

  .warp-box {
    width: 100%;
    background: #FFFFFF;
    flex: 1;
    min-width: 0;
    ::v-deep.h-form {
      display: flex;
      flex-wrap: wrap;
    }
    ::v-deep.h-form-item-content {
      display: flex;
      flex-direction: column;
    }
    ::v-deep.h-form-item {
      margin-bottom: unset;
      height: auto;
    }
    ::v-deep.h-form-item-label {
      background: #FFFFFF;
    }
    ::v-deep.sub-content .h-form-item-label {
      background: #f5f6fa;
    }
    ::v-deep.h-form-item-labelWrap .h-form-item-label {
      line-height: 14px !important;
      height: 28px;
      padding-left: 12px;
    }
    .form-item-value-modify {
      line-height: 16px;
      min-height: 16px;
      color: rgba(0, 0, 0, 0.45);
      font-size: 12px;
      word-break: break-all;
    }
  }
  .c-app-main .form-warp-box {
    margin: 16px 8px;
    padding-right: 16px;
    background-color: #f5f6fa;
    border: 1px solid #f0f0f0;
    ::v-deep.h-form-item-label {
      background: unset;
    }
  }
  // 报错信息位置固定 覆盖修改前数据
  ::v-deep.h-form-item .h-select-dropdown {
    top: 32px!important;
  }
}

.h-modal-body .nav-scroll {
  max-height: 490px;
}

// 带有标题和不代标题滚动条容器不同
.c-app-main .edit-page-warp-title {
  .warp-box {
    height: calc(100vh - 152px);
    overflow: auto;
  }
  .warp-box-step {
    height: calc(100vh - 212px);
    padding-bottom: 60px;
    padding-top: 8px;
    .h-form {
      padding-top: 0;
    }
  }
}

.c-app-main .edit-page-warp-title-nav {
  .nav-scroll {
    height: calc(100vh - 152px);
  }
  .nav-scroll-step {
    height: calc(100vh - 212px);
  }
  .edit-from-sub-button-step {
    width: calc(100% - 140px);
    margin-left: 0;
  }
}
// 不带标题高度不同
.c-app-main .edit-page-warp-no-title-nav {
  height: calc(100vh - 112px);
}
.c-app-main .edit-page-warp-no-title {
  height: calc(100vh - 112px);
  overflow: auto;
  padding: 0;
  .warp-box-step {
    padding: 0 8px 50px 8px;
    .h-form {
      padding-top: 0;
    }
  }
}
.sub-content .h-form-item-label {
  background: unset;
}

.edit-form-content-flex {
  display: flex;
  min-height: 100%; // 保证分割线完整
}

// 提示宽度根据文字自适应
.edit-form-tooltip {
  .h-tooltip-inner {
    max-width: max-content !important;
    width: max-content !important;
    white-space: pre-wrap !important;
    font-size: 12px;
  }
}
// 没有分组面板, 底部按钮跟随
.edit-from-sub-button {
  position: sticky;
  bottom: 0;
  height: 56px;
  z-index: 99;
  background: #FFFFFF;
  text-align: center;
  //box-shadow: 0px -1px 4px 0px rgba(0, 0, 0, 0.15);
  .pageFooter {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;

    button:first-child {
      margin-right: 12px;
    }
  }
}
// 步骤条时不跟随, 直接固定到底部
.edit-from-sub-button-step {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: 56px;
  box-shadow: 0px -1px 4px 0px rgba(0, 0, 0, 0.15);
  background: #FFFFFF;
  z-index: 99;
  margin-left: -8px;
  .pageFooter {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;

    button:first-child {
      margin-right: 12px;
    }
  }
}
// 有分组面板, 底部按钮固定
.edit-from-collapse-sub-button {
  position: fixed;
  bottom: 0;
  width: calc(100% - 140px);
  height: 56px;
  box-shadow: 0px -1px 4px 0px rgba(0, 0, 0, 0.15);
  background: #FFFFFF;
  z-index: 99;
  .pageFooter {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;

    button:first-child {
      margin-right: 12px;
    }
  }
}
.edit-page-warp-collapse {
  .nav-scroll {
    padding-bottom: 50px;
  }
}
// 有分组面板没有侧边导航
.edit-page-warp-collapse-no-Nar {
  .warp-box {
    padding-bottom: 64px;
  }
  // 无侧边导航底部宽度
  .edit-from-collapse-sub-button {
    width: 100%;
    margin-left: -8px;
  }
}
.edit-page-warp-no-title {
  .edit-from-collapse-sub-button {
    margin-left: 0;
  }
}
// 在弹框中打开时隐藏页面title和页面button组
.h-modal-body {
  .title-wrap {
    display: none;
  }
  .edit-from-sub-button,.edit-from-collapse-sub-button {
    display: none;
  }
  .warp-box .h-form {
    padding-top: 0;
  }
  .edit-page-warp-title-nav {
    .nav-scroll {
      height: auto;
    }
  }
}

// 在新标签页打开时, 隐藏弹框title
.c-app-main {
  .s-edit-form-page {
    // 新页面打开时, 将整个表单脱离文档流, 按钮使用position:fixed;定位时可以相对父元素
    transform: translateX(0%) translateZ(0px);
  }
  .h-modal-header-wrapper {
    display: none;
  }
  .modal-button-group {
    display: none;
  }
  .h-modal-dialog-body {
    min-height: auto;
    height: auto;
  }
}

// 解决没有收缩面板时,顶部样式问题
.warp-box .h-form {
  padding-top: 16px;
  word-break: break-all;
}
.warp-box .content-box:first-child{
  margin-top: -16px;
}
// 可编辑表格样式调整
.edit-table-box {
  width: 100%;
  margin-bottom: 16px;
  ::v-deep.el-table__empty-block {
    min-height: 40px;
  }
  ::v-deep.el-table__empty-text {
    line-height: 40px;
  }
}
.edit-table-add-box {
  margin-top: -6px;
  padding-bottom: 8px;
}
.t-edit-table {
  ::v-deep .h-form-item {
    width: 100%;
  }
  ::v-deep .h-form-item-content {
    min-width: 130px;
    margin-left: 0!important;
    height: 28px;
    line-height: 28px;
    .u-selector,.u-selector-selection, .u-selector-head,
    .u-selector-selected-text,.h-select-selection,.h-input-type, .h-input,.h-select,.h-typefield,.h-typefield input {
      height: 28px;
      line-height: 28px;
    }
    .h-select-placeholder {
      height: 26px;
      line-height: 26px;
    }
    .u-selector {
     min-width: 130px;
    }
    .u-selector-head {
      width: 100%;
    }
    .h-date-picker-rel .h-input {
      padding-right: 20px;
    }
  }
  // 重新定位必输样式
  ::v-deep .h-form-item-required {
    .u-selector-selection::before, .h-select-selection::before, .h-input::before,.h-typefield::before,.h-checkbox-group::before{
      color: #f5222d;
      content: "*";
      font-family: SimSun, Helvetica Neue, Helvetica, PingFang SC, Hiragino Sans GB, Microsoft YaHei, 微软雅黑, Arial, sans-serif;
      font-size: 12px;
      line-height: 0;
      position: absolute;
      left: 10px;
      top: 14px;
    }
    .u-selector-selection,.h-select-selection{
      padding-left: 12px;
    }
    .h-input,.h-typefield input, .h-checkbox-group {
      padding-left: 22px;
    }
  }
  // 隐藏原本的必输图标
  ::v-deep .h-form-item-requiredIcon {
    display: none;
  }
  ::v-deep .h-form-item-label {
    display: none;
  }
  ::v-deep .el-table__cell {
    padding-top: 4px;
    padding-bottom: 12px;
  }
  ::v-deep .is-leaf {
    padding-top: 0!important;
    padding-bottom: 0!important;
    padding-left: 12px;
    height: 32px;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.85);
    background: #e5e7f0;
    font-weight: 500;
  }
}
// 步骤条样式
.t-edit-form-step {
  background: #FFFFFF;
  ::v-deep .c-steps {
    width: 80%;
    margin: 0 auto;
    ul {
      display: flex;
    }
    li {
      display: flex;
      height: 60px;
      line-height: 60px;
      flex-grow: 1
    }
    .c-step-tail {
      flex-grow: 1;
      margin-top: 30px;
    }
  }
}
</style>


```
</details>

