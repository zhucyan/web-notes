# 字典调用加载

  字典加载是很多业务系统经常使用的功能，相比常规的方法封装，以下提供了一种比较优雅的加载方式。
## vue2混入方式实现
旧的项目采用的字典加载方式是在登陆时一次性请求所有的数据字典并存储到sessionStorage中，随着数据量的增加此种方式慢慢暴漏出了弊端，会阻塞登录和造成性能浪费（许多数据页面根本用不到也被加载了），基于这个问题现将字典加载放到了每个业务页面中， 每个页面请求一次接口，加载此页面用到的数据字典并存到会话缓存中，重复使用不再调用接口。利用vue2的全局混入，直接定义即可使用字典。

### 设计思路

**1、使用方法设计**

首先明确的是以每个页面为维度调用字典，基于此初步想法是借助Vue的全局混入，可以直接接受一个数组传入字典名称，将返回数据直接绑定到当前Vue实例上直接使用，如下：

![](./assets/03-1.png)

由于获取字典数据需要调用接口，数据是异步加载的，为了保证数据完整性，需要暴漏出一个方法，确保能拿到字典数据，以解决部分异步加载的问题，此处通过emit来传递数据

![](./assets/03-2.png)

增加一个dictLoading标识, 优化异步问题，页面可根据标识判断返回前不展示

![alt text](./assets/03-3.png)

**2、数据结构设计**

页面上使用字典的场景有如下几个：
- 第一种用于表单下拉选择数据；
- 第二种用于中文名称的数据转换
- 第三种用于字典贯标

针对以上用的场景，我们可以把数据结构提前转换好，减少页面处理逻辑，减少开发使用成本。

例如原始数据结构为：

[{dictId: 'G00001', dictKey: '01', dictValue: '人民币', enumKey: 'CNY'}]

我们可以转换为如下方法直接使用：

1、数组形式用于组件下拉选择

'G00001'：[{dictKey: '01', dictValue: '人民币', enumKey: 'CNY'}]

2、名称用于表格等中文名称展示

label: {'G00001': {'01': '人民币','02': '美元'}}

3、别名用于字典贯标

enumKey: {'G00001': {'CNY': '01'}}


```javascript
// 如在Vue页面定义了 dicts:["G00025", "G00028"]
// 则实际挂载到Vue实例上的数据如下:

this.dict = {
    "G00025": [
        {dictId: "G00025",dictKey: "01",dictValue: "管理员",enumKey: "DICT_REGISTER",relKey: null,remark: "用户类别",scene: "10000000",sortNo: "999",label: "管理员",value: "1"},
        {dictId: "G00025",dictKey: "02",dictValue: "操作员",enumKey: "DICT_OPERATION",relKey: null,remark: "用户类别",scene: "10000000",sortNo: "999",label: "操作员",value: "2"},
    ],
    "G00028": [...],
    "label": {
    	  "G00025": {"1": '管理员', '2': '操作员'},
      	"G00028": {...}
    },
    "enumKey": {
      	"G00025": {"DICT_ADMIN": '1', 'DICT_OPERATION': '2'},
      	"G00028": {...}
    },

}

```

**3、总体设计**

其实比较常规的方式是封装一个方法，按照以上逻辑处理，接受一个数组，把字典数据返回到页面，但是实际页面使用字典时，依旧需要对数据做各种处理，且像字典贯标和根据key找中文名称展示中文名称等使用频率很高，所以才考虑直接封装好数据结构，且项目实际用时还封装了字典下拉组件等结合使用。

### 代码实现

```javascript
import Dict from './Dict';
export default  {
  data() {
    if (this.$options.dicts instanceof Array) {
      let dict = {
        enumKey: {},
        label: {},
      };
      // 关键：先定义响应式对象
      const dictProvider = { loading: true };

      return {
        // 增加一个字典接口是否返回的标记
        dictLoading: true,
        dict,
        providedDictProvider: dictProvider
      };
    }
    return {
      dictLoading: false,
      providedDictProvider: {
        loading: false,
      }
    };
  },
  provide() {
    if (this.$options.dicts instanceof Array) {
      return {
        // 提供一个响应式对象，而不是原始值
        dictProvider: this.providedDictProvider
      };
    }
    return  {}
  },
  methods: {
    getDictByEnum(dictName, enumKey) {
      try {
        let dictList = JSON.parse(sessionStorage.getItem(dictName)) || []
        const obj = dictList.find(item => item.enumKey === enumKey) || {}
        return obj.dictKey
      } catch (e) {
        console.log('获取字典失败',e)
      }
    }
  },
  created() {
    if (this.$options.dicts instanceof Array) {
      this.$options.dicts.forEach((name) => {
        this.$set(this.dict, name, [])
      })
      new Dict(this.dict).init(this.$options.dicts, () => {
        this.dictLoading = false
        this.$set(this.providedDictProvider, 'loading', false);
        this.$emit('dictReady');
      }, this);
    }
  },
}

```

```javascript
import storage from '@utils/storageUtil'

function getDictArray(dictId, _this, callback = new Function()) {
  return new Promise((resolve, reject) => {
    let arr = [].concat(dictId)
    dictId.map((item, index) => {
      // 处理中文映射
      _this.$set(_this.dict.label, item, {});
      // 处理贯标映射
      _this.$set(_this.dict.enumKey, item, {});
      _this.$set(_this.dict, item, []);
      // 如果有缓存则从缓存读取
      if (storage.getItem(item)) {
        let list = storage.getItem(item)
        _this.dict[item] = list
        list.forEach((item) => {
          // 处理中文映射
          _this.dict.label[item.dictId][item.dictKey] = item.dictValue
          // 处理贯标映射
          _this.dict.enumKey[item.dictId][item.enumKey] = item.dictKey
        })
        let _index = arr.findIndex(data => data === item)
        arr.splice(_index, 1)
      }
    });
    // 无缓存掉接口查询字典
    if (arr && arr.length) {
      window._HVue.$http && window._HVue.$http.post('/tbsp/tbsp-getDict', {dictIds: arr, pager: false}).then(res => {
        let data = res.data.dtos || []
        let obj = {}
        let _arr = []

        data.map((val, key) => {
          val.label = val.dictValue
          val.value = val.dictKey
          _arr = obj[val.dictId] ? [...obj[val.dictId]] : [];
          _arr.push(val);
          obj[val.dictId] = _arr
          // 处理中文转换map
          if (!_this.dict.label[val.dictId].hasOwnProperty(val.dictKey)) {
            // _this.$set(_this.dict.label[val.dictId], val.dictKey, val.dictValue)
            _this.dict.label[val.dictId][val.dictKey] = val.dictValue
          }
          // 处理贯标映射
          if (!_this.dict.enumKey[val.dictId].hasOwnProperty(val.enumKey)) {
            // _this.$set(_this.dict.label[val.dictId], val.dictKey, val.dictValue)
            _this.dict.enumKey[val.dictId][val.enumKey] = val.dictKey
          }
          return obj
        })
        Object.keys(obj).forEach(function (key) {
          _this.$set(_this.dict, key, []);
          _this.dict[key] = obj[key]
          storage.setItem({name: key, value: obj[key]});
        });
        resolve()
      }).catch(reject)
    } else {
      resolve()
    }
  });
}

export default class Dict {
  constructor(dict) {
    this.dict = dict;
  }

  init(names, completeCallback, _this) {
    if (names === undefined || names === null) {
      throw new Error('need Dict names');
    }
    getDictArray(names, _this).then(() => { // dictDetail为请求后端数据的接口
      completeCallback()
    }).catch((error) => {
      console.error('获取字典失败', error)
      // 请求失败也要结束 loading，避免后代组件永久等待
      completeCallback(error)
    })
  }
}

```


## vue3组合方式实现

### 设计思路

利用组合式组件的优势，封装字典模块统一提供接口调用、字典数据和中文名称查询方法，直接按需导入

**使用方式**

```js
  import { getDicts, getDictName } from '@/composables/useDict.js'
  const currencyColumns = ref([])
  
  const dicts = await getDicts(['G00001'])
  currencyColumns.value = dicts.G00001
  let label = getDictName('01', 'G00001')

```

### 代码实现

```javascript
import { ref } from 'vue'
import Api from '@/api/http.js'

export const dictMap = {}
export const dictNameMap = ref({})
export const dictLoading = ref(false)

function normalizeDictIds(dictIds) {
  const ids = Array.isArray(dictIds) ? dictIds : [dictIds]
  return [...new Set(ids.filter(Boolean).map((id) => String(id)))]
}

export function normalizeDictOptions(list = []) {
  return (list || []).map((item, index) => {
    return {
      ...item,
      text: item?.dictValue ?? '',
      value: item?.dictKey ?? '',
      index
    }
  })
}

export function groupDictOptions(list = []) {
  return (list || []).reduce((map, item) => {
    const dictId = item?.dictId
    if (!dictId) return map

    const key = String(dictId)
    if (!map[key]) map[key] = []
    map[key].push(item)

    return map
  }, {})
}

function createDictNameMap(options = []) {
  return (options || []).reduce((map, item) => {
    if (item.value === undefined || item.value === null || item.value === '') return map
    map[String(item.value)] = item.text ?? ''
    return map
  }, {})
}

function setDictOptions(dictId, options = []) {
  const key = String(dictId)
  dictMap[key] = options
  dictNameMap.value = {
    ...dictNameMap.value,
    [key]: createDictNameMap(options)
  }
}

export function getDictOptions(dictId) {
  return dictMap[String(dictId)] || []
}

export function getDictNameMap(dictId) {
  return dictNameMap.value[String(dictId)] || {}
}

export function getDictName(value, dictId, fallback = '') {
  const nameMap = getDictNameMap(dictId)
  const key = String(value)
  return Object.prototype.hasOwnProperty.call(nameMap, key) ? nameMap[key] : fallback
}

export async function getDicts(dictIds, options = {}) {
  const ids = normalizeDictIds(dictIds)
  const requestIds = options.force ? ids : ids.filter((id) => !dictMap[id])

  if (requestIds.length) {
    dictLoading.value = true

    try {
      const res = await Api.post('/tbsp/h5-getDict', {
        dictIds: requestIds,
        pager: false,
        ...(options.params || {})
      })
      if (res.respType === 'S') {
        const grouped = groupDictOptions(res.dtos || [])
        requestIds.forEach((dictId) => {
          setDictOptions(dictId, normalizeDictOptions(grouped[dictId] || []))
        })
      }
    } finally {
      dictLoading.value = false
    }
  }

  return ids.reduce((map, dictId) => {
    map[dictId] = getDictOptions(dictId)
    return map
  }, {})
}

```