# 二次开发组件扩展方式

在开发过程中，会存在组件库个别组件无法实现需求，需要二次开发，或者是需要扩展组件来实现某个全局的组件改动。这种业务场景可以通过重写组件来实现，以下是两种重写组件的方法。

## 通过继承组件实现方法覆盖

第一种方法借助js的继承机制，通过继承源组件，以实现方法和属性的重写和扩展，**此方法仅能扩展属性方法，无法修改template内容，一旦修改template就会覆盖全部的节点。**

### 重写props

```javascirpt

import hui from "@/api/huiImport";

const hDatePicker = {
  extends: hui.DatePicker, //继承组件
  props: {
    autoPlacement: {
      type: Boolean,
      default: true
    },
    unlinkPanels: {
      type: Boolean,
      default: false
    }
  }
};

export default hDatePicker

```

### 重写method

重写后通过重新注册同名公共组件，即可实现覆盖。

```javascirpt
import hui from "@/api/huiImport";
const _startPost = hui.hUpload.methods.startPost;
let hUpload = {
  extends: hui.hUpload, //继承组件
  methods: {
    async startPost(file) {
      // doSomeing
      _startPost.call(this, file)
    }
  }
};

export default hUpload;

```

## 通过高阶组件修改组件默认属性

例如，公司内部需要统一第三方组件库的默认配置，包括输入框默认可清空、日期组件默认格式、弹窗默认宽度等。

```javascript
// withDefaultProps.js

export function withDefaultProps(Component, defaults = {}) {
  return {
    inheritAttrs: false,

    render(h) {
      return h(Component, {
        attrs: {
          ...defaults,
          ...this.$attrs
        },

        on: this.$listeners,

        scopedSlots: this.$scopedSlots
      })
    }
  }
}
```

统一扩展组件

```javascript
import hui from '@/api/huiImport'
import { withDefaultProps } from './withDefaultProps'

const MInput = withDefaultProps(hui.Input, {
  clearable: true
})

const MDatePicker = withDefaultProps(hui.DatePicker, {
  format: 'yyyy/MM/dd',
  autoPlacement: true
})

const MModal = withDefaultProps(hui.Modal, {
  width: 800,
  maskClosable: false
})

```


## 重写组件透传属性方法

这种方法是完全重写组件，通过 v-bind="$attrs"实现属性的透传以实现对源组件的复用和扩展

```vue

<template>
  <div>
    <h-date-picker
      @on-change.self="valChange"
      v-model="showDate"
      v-bind="$attrs"
      v-on="$listeners"
      :type="type"
      :format="format"
      :defaultValue="defaultValue"
      ></h-date-picker>
  </div>
</template>
<script>
  /**
 * des:用于格式化日期数据提交后台
 * */
  export default {
    name: 'mDatePicker',
    props: {
      value: {//接受v-modal绑定的值
        required: false,
        default: ''
      },
      type: {
        required: false,
        default: 'date'
      },
      format: {
        required: false,
        default: 'yyyy/MM/dd'
      },
      defaultValue: {
        default() {
          let logins = JSON.parse(sessionStorage.getItem('logins'))
          return (logins&&logins.dayTime) || ''
        }
      }
    },
    data() {
      return {
        showDate: '',//日期输入框的实际数据
      }
    },

    watch: {
      value(val) {
        if(this.type === 'daterange') {
          if(val && val.length > 0) {
            let formatType = this.format === 'yyyy/MM/dd' ? 'YYYY/MM/DD' : 'YYYY-MM-DD'
            let startDate = val[0] && this.moment(val[0]).format(formatType)
            let endDate =  val[1] && this.moment(val[1]).format(formatType)
            this.showDate = [startDate, endDate]
          } else {
            this.showDate = []
          }
        } else {
          this.showDate = val
        }
      }
    },
    methods: {
      valChange(val) {
        this.handleDate()
        this.$emit('on-change', val)
        // 自定义格式化
        if (this.$listeners.hasOwnProperty('format-value')) {
          this.$emit('format-value',val)
        }
      },
      handleDate() {
        if (this.type === 'date') {
          let date = this.showDate && this.moment(this.showDate).format('YYYYMMDD') || ''
          this.$emit('input', date)
        } else {
          this.$emit('input', this.showDate)
        }
      }
    },
    created() {
      let val = this.value
      if(this.type === 'daterange') {
        if(val && val.length > 0) {
          let formatType = this.format === 'yyyy/MM/dd' ? 'YYYY/MM/DD' : 'YYYY-MM-DD'
          let startDate = val[0] && this.moment(val[0]).format(formatType)
          let endDate =  val[1] && this.moment(val[1]).format(formatType)
          this.showDate = [startDate, endDate]
        } else {
          this.showDate = []
        }
      } else {
        this.showDate = val
      }
    }
  }
</script>

```