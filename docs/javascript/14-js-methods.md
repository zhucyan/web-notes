# JavaScript工具方法


## 数组转树结构

<details open>
  <summary>点击展开查看代码</summary>

```javascript
function arrayToTree(list, id = 'id', pid = 'pid') {
  const map = new Map();
  const result = [];

  for (const item of list) {
    map.set(item[id], { ...item, children: [] });
  }

  for (const node of map.values()) {
    const parent = map.get(node[pid]);
    //  // 第一级父元素
    if (!parent || node === parent) {
      result.push(node);
    } else {
      parent.children.push(node);
    }
  }

  return result;
}
```
</details> 


## 数字转金额格式化展示

<details open>
  <summary>点击展开查看代码</summary>

```javascript
function formatMoney(value, decimals = 2) {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    !Number.isFinite(Number(value))
  ) {
    return '--';
  }

  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: true
  }).format(Number(value));
}
```
</details> 


## 数字转金额大写展示

<details open>
  <summary>点击展开查看代码</summary>

```javascript
function numToCy(money, symbol = '') {
  // 汉字的数字
  const cnNums = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
  // 基本单位
  const cnIntRadice = ['', '拾', '佰', '仟']
  // 对应整数部分扩展单位
  const cnIntUnits = ['', '万', '亿', '兆']
  // 对应小数部分单位
  const cnDecUnits = ['角', '分', '毫', '厘']
  // 整数金额时后面跟的字符
  const cnInteger = '整'
  // 整型完以后的单位
  const cnIntLast = '元'
  // 金额整数部分
  let integerNum
  // 金额小数部分
  let decimalNum
  // 输出的中文金额字符串
  let chineseStr = ''
  // eslint-disable-next-line
  if ([0, 0.0, 0.00, 0.000, 0.0000, '0', '0.0', '0.00', '0.000', '0.0000'].indexOf(money) > -1) {
    chineseStr = cnNums[0] + cnIntLast + cnInteger
    return symbol || chineseStr
  }
  if (!money) return symbol || money
  if (money.toString().match(/-{0,1}[\d.]/g)) { // 满足数字格式
    const head = money.toString().match(/^-/) ? '欠' : ''
    head && (money = money.toString().substring(1, money.toString().length))
    money = money.toString().replace(/^0+(?!\.)/, '').replace(/(\-)0+(?!\.)/, '-')

    if (money.indexOf('.') === -1) {
      integerNum = money
      decimalNum = ''
    } else {
      integerNum = money.split('.')[0]
      decimalNum = money.split('.')[1].substr(0, 4)
    }

    if (integerNum >= 999999999999999.9999) {
      return ''
    }

    // 获取整型部分转换

    if (integerNum > 0) {
      let zeroCount = 0
      const IntLen = integerNum.length
      for (let i = 0; i < IntLen; i++) {
        const n = integerNum.substr(i, 1)
        const p = IntLen - i - 1
        const q = p / 4
        const m = p % 4
        if (n === '0') {
          zeroCount++
        } else {
          if (zeroCount > 0) {
            chineseStr += cnNums[0]
          }
          // 归零
          zeroCount = 0
          chineseStr += cnNums[+n] + cnIntRadice[m]
        }

        if (m === 0 && zeroCount < 4) {
          chineseStr += cnIntUnits[q]
        }
      }
      chineseStr += cnIntLast
    }

    // 小数部分的处理

    let decimalNumStr = ''
    if (decimalNum) {
      for (let i = 0; i < decimalNum.length; i++) {
        const n = decimalNum.substr(i, 1)
        if (n !== '0') {
          chineseStr += cnNums[+n] + cnDecUnits[i]
          decimalNumStr += cnNums[+n] + cnDecUnits[i]
        } else {
          if (decimalNum.substr(i + 1, 1) !== '0' && i < (decimalNum.length - 2)) {
            chineseStr += cnNums[0]
            decimalNumStr += cnNums[0]
          }
        }
      }
    }

    // 大写字符的判断

    if (!chineseStr) {
      chineseStr += cnNums[0] + cnIntLast + cnInteger
    } else if (chineseStr && !decimalNumStr) {
      chineseStr += cnInteger
    }
    return head + chineseStr
  } // 非数字格式
  return money
}
```
</details> 


## 数字转百分比展示（利率展示）

<details open>
  <summary>点击展开查看代码</summary>

```javascript
function  formatPercent  (value, precision) {
    let point = 0
    if (!isNaN(Number(value)) && value != '' && value != null && value != undefined) {
      //保持原来数值小数位数,否则默认小数位数为传入的数值
      point = precision
    }
    let powVal = Math.pow(10, point)
    //value-不存在的情况下
    if (!value) {
      return ''
    }

    //value-存在的情况下
    let val = Math.round(parseFloat(value) * powVal) / powVal
    if (isNaN(val)) return ''
    const xsd = val.toString().split('.')

    if (xsd.length === 1) {
      if (point == 0) {
        value = val.toString()
      } else {
        value = val.toString() + '.' + '0'.repeat(point)
      }
    }
    if (xsd.length > 1) {
      for (let i = 0; i < point; i++) {
        if (xsd[1].length + i == point) {
          value = val.toString() + '0'.repeat(i)
          break
        }
      }
    }
    return value
  }
```
</details> 

## HTML生成为PDF上传后台

整体思路是将HTML通过html2canvas生成图片,再将图片通过jsPDF生成pdf文件

1. 如果是直接保存本地pdf的话,可以通过PDF.save(name)方法或者获取到blob再转换为url
2. 如果直接上传则获取到blob数据,通过formData提交文件

<details open>
  <summary>点击展开代码</summary>

```javascript
function savePdf (pdfTitle, pdfSelector, pageContentH) {
      var title = pdfTitle; // 导出的pdf文件名
      html2Canvas(document.querySelector(pdfSelector), { //导出的html元素
        allowTaint: true
      }).then(function (canvas) {
        let contentWidth = canvas.width; //pdfSelector的宽
        let contentHeight = canvas.height; //pdfSelector的高
        //pageHeight/canvas.width = 未生成pdf的html页面高度
        let pageHeight = contentWidth / 595.28 * 841.89; //1页pdf可以显示的最大html内容高度，这样写的目的在于保持宽高比例一致
        let leftHeight = contentHeight; //赋值为pdfSelector的高度
        let position = 2;
        //console.log(contentWidth, contentHeight, pageHeight, pageContentH);
        //a4纸的尺寸为[595.28, 841.89],单位像素
        //html生成的canvas在pdf中图片的宽高
        let imgWidth = 595.28;
        let imgHeight = 595.28 / contentWidth * contentHeight;
        let positionStep = 841.89;
        if (pageHeight > pageContentH) {
          positionStep = Math.ceil(595.28 / contentWidth * pageContentH); //pageContentH高的html生成的canvas在pdf中图片的高
          pageHeight = pageContentH; //此时pageHeight表示一页pdf要显示的html高度
        }
        let pageData = canvas.toDataURL('image/jpeg', 1.0);
        let PDF = new jsPDF('', 'pt', 'a4');
        //内容未超过pdf一页显示的范围，无需分页
        if (leftHeight < pageHeight) {
          PDF.addImage(pageData, 'JPEG', 0, 0, imgWidth, imgHeight);
        } else {
          let i = 0;
          while (leftHeight > 0) {
            PDF.addImage(pageData, 'JPEG', 0, position, imgWidth, imgHeight);
            leftHeight -= pageHeight;
            position -= positionStep;
            if (leftHeight > 0) {
              PDF.addPage();
            }
          }
        }
        // 通过save方法直接保存为pdf文件
        // PDF.save(title + '.pdf');
        const pdfBlob = PDF.output('blob');
        // 通过blob转换为url下载为文件
        // downloadBlobAsPdf(pdfBlob, 'my.pdf')
        // 创建FormData对象上传文件到后台
        uploadFile(pdfBlob)
      })
    }
function downloadBlobAsPdf(blob, filename) {
  // 创建一个指向Blob对象的URL
  const url = URL.createObjectURL(blob);
  // 创建一个隐藏的<a>元素
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename || 'document.pdf';  // 设置默认文件名
  // 将<a>元素添加到DOM中
  document.body.appendChild(a);
  // 模拟点击事件以开始下载
  a.click();
  // 下载完成后移除<a>元素并释放URL对象
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 0);
}
function uploadFile(pdfBlob) {
  const formData = new FormData();
  formData.append('files', pdfBlob, 'document.pdf'); // 'document.pdf' 是上传文件的名字
  // 使用Axios上传文件
  axios.post('/tbsp/uploadFiles', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
  }
  }).then(response => {
      console.log('文件上传成功:', response.data);
  }).catch(error => {
      console.error('文件上传失败:', error);
  });
}

```
</details> 


