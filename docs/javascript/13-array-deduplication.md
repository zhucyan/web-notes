# 数据去重的常用方法


## set去重

利用set特性，成员值唯一的特点

``` javascript
const arr = [1, 2, 2, 3, 4, 4, 5];

const result = [...new Set(arr)];

console.log(result);
// [1, 2, 3, 4, 5]
```

**优点**
- 代码简洁，可读性强
- 平均时间复杂度：O(n)，空间复杂度：O(n)
- 可以正确处理 NaN

**缺点**
- 无法对内容相同但引用不同的对象进行去重，一般数组元素为对象时无法使用

## filter + indexOf 去重

利用 indexOf 返回元素第一次出现的位置，只保留第一次出现的元素。

``` javascript
const arr = [1, 2, 2, 3, 4, 4, 5];

const result = arr.filter((item, index) => {
    return arr.indexOf(item) === index;
});

console.log(result);
// [1, 2, 3, 4, 5]
```

**优点**
- 代码简洁，可读性强
- 兼容性好
- 返回新数组

**缺点**
- 无法对内容相同但引用不同的对象进行去重，一般数组元素为对象时无法使用
- 平均时间复杂度：O(n²)，空间复杂度：O(n)，复杂度较高
- 不能识别NaN

## 通过遍历 + includes 去重

```javascript
const arr = [1, 2, 2, 3, 4, 4, 5];
const result = [];

arr.forEach(item => {
    if (!result.includes(item)) {
        result.push(item);
    }
});

console.log(result);
// [1, 2, 3, 4, 5]
```

- 时间复杂度：最坏 O(n²)。
- 空间复杂度：O(n)。
- 保留原数组顺序。
- 与 indexOf相比，includes 可以正确判断 NaN。

# 适用于对象数组的去重方法

## 使用 Map 根据指定属性去重

```javascript
const arr = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
    { id: 1, name: '王五' },
    { id: 3, name: '赵六' }
];
const result = [
    ...new Map(arr.map(item => [item.id, item])).values()
];
console.log(result);
// [
//     { id: 1, name: '王五' },
//     { id: 2, name: '李四' },
//     { id: 3, name: '赵六' }
// ]
```

## 使用 Set + filter 保留首次出现的数据

```javascript
const arr = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
    { id: 1, name: '王五' },
    { id: 3, name: '赵六' }
];

const set = new Set();
const result = arr.filter(item => {
    if (set.has(item.id)) {
        return false;
    }
    set.add(item.id);
    return true;
});

console.log(result);
// [
//     { id: 1, name: '张三' },
//     { id: 2, name: '李四' },
//     { id: 3, name: '赵六' }
// ]
```

## 使用 filter + findIndex

```javascript
const arr = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
    { id: 1, name: '王五' },
    { id: 3, name: '赵六' }
];

const result = arr.filter((item, index) => {
    return arr.findIndex(v => v.id === item.id) === index;
});

console.log(result);
// [
//     { id: 1, name: '张三' },
//     { id: 2, name: '李四' },
//     { id: 3, name: '赵六' }
// ]
```

此种方式时间复杂度为O(n²)，相比map的时间复杂度 O(n)，一般不推荐使用

