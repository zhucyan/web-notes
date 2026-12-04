# UKEY加签设计
ukey加签是银行交易系统的一种基本安全方式，通过ukey来核对操作人身份和进行报文加签，以实现报文防篡改和防抵赖的作用。

## 了解UKEY
U盾主要用于身份认证和数据签名。其中存储了证书具有电子身份证的效应，银行发放的U盾一般是集成了企业信息给到具体的企业，也有直接分发给个人的存储的是个人信息。数据签名是U盾中内置了秘钥算法，可以对数据进行加密解密，防止数据被篡改。

桌面级应用是可以借助操作系统直接读取U盾信息和调用相关方法的，由于我们是网页，需要借助中间应用来实现对U盾的操作，也就是签名控件。我们所谓的UKEY开发，即集成签名控件，借助签名控件实现数据读取和报文加密。

## 读懂demo

一般签名控件厂商会提供一个可运行的demo和一个说明文档，我们需要先用demo验证，验证后再做代码集成。运行demo时需要安装UKEY驱动和签名控件两个应用。

demo工程一般有三种:

1. 直接html文件, 可以直接在浏览器运行

2. 需要容器的web服务, 需要安装一个tomcat作为容器, 部分还需要支持https协议, 可自行百度tomcat配置https协议,选择免费版本的安装下;这里需要注意还需配置JDK

3. 将demo工程放置到tomcat安装目录的webapps目录下

4. tomcat安装目录的bin下面, 点击startup.bat启动服务

5. 浏览器访问(注意需要https的方式, 默认是http)https:localhost:8080/webapps下面的文件夹目录

6. 根据demo调试能否成功

7. 还有密码控件等一般demo是个web工程,前端一般会用jsp后台用sevlet; 这里需要将整个工程作为web工程启动

## 开发设计

**ukey开发的核心需求如下：**
- 支持部分交易的部分字段加签
- 集成ukey控件的加签方法到工程中
- 将加签交易和加签字段转换为xml或者其他支持的格式，后台也需要同样的操作，生成对应的xml文件
- 前端将原始报文和加签后的结果送给后台，后台根据原始报文组装同样的加签报文和加签结果一起做比较来实现放篡改

**代码实现思路如下：**

- 前端将整个ukey的逻辑封装起来作为一个vue 扩展添加到工程中, 以实现和业务逻辑剥离;

- 在拦截器中拦截请求url,通过菜单码menuCode匹配, 如果和签名配置匹配则走加签方法

- 通过一个配置文件PERM_MENU_SIGN.json实现对每个交易加签字段和屏显字段的配置

### 代码实现

**拦截器实现**

```JavaScript
// axios请求拦截器中统一调用
  return new Promise((resolve, reject) => {
    if(window.LOCAL_CONFIG[LOCAL_CONFIG.BANK_ENV].ukey) {
      ukeySign({trData: config.data, trType: config.url}).then(signData => {
        config.data = Object.assign(config.data, signData)
        resolve(config)
      }).catch(() => {
        reject(new Error('ukey加签失败'))
      })
    } else {
      resolve(config)
    }
  })
```

### ukeyBox实现

<details>
  <summary>点击展开查看代码</summary>

```vue
<template>
  <div id="ukeyBox">
    <!-- ukey签名 -->
    <div id="ukeySignature"></div>
  </div>
</template>
<script>
  import storage from '@/utils/storageUtil'
  import errorCode from "./errorCode";
  import axios from 'axios'
  export default {
    data() {
      return {
        option: {
          menuCode: '',
          trData: null,
          onlyRead: false,
        },
        certInfo: {
          SN: null,
          DN: null,
          CN: null,
          certValue: null,
          CertSubject: null,
        }, // 证书DN号+SN号
        FTCtrl: null, //ukey驱动
        signx: null, //签名控件
        certInfoData: '',
      }
    },
    created() {
    },
    mounted() {
      this.$nextTick(() => {
        this.doSignProgress()
      })
    },
    methods: {
      // 执行加签流程
      async doSignProgress() {
        // 加载签名控件
        await this.loadSignature()
        // 检测是否安装签名控件
        await this.checkSign()
        // 检测ukey是否插入
        await this.checkUkeyIn()
        // 获取证书相关嘻嘻
        await this.setUserInfo()
        // 检测Ukey与当前登录用户是否一致
        await this.checkUser()
        if (this.option.onlyRead) {
          // 仅仅读取UKEY信息
          this.readUkey()
        } else {
          // ukey加签
          this.doSign()
        }
      },
      // IE初始化签名控件
      loadSignature() {
        let Sys = {}, s;
        let ua = navigator.userAgent.toLowerCase();
        (s = ua.match(/msie ([\d]+)/)) ? Sys.ie = s[1] :
          (s = ua.match(/firefox\/(\d+)\./)) ? Sys.firefox = s[1] :
            (s = ua.match(/chrome\/(\d+)\./)) ? Sys.chrome = s[1] : 0;
        (s = ua.match(/edge\/(\d+)\./)) ? Sys.edge = s[1] : 0;

        if ((navigator.userAgent.indexOf("MSIE") > -1) || ((navigator.userAgent.indexOf("rv:11") > -1 && navigator.userAgent.indexOf("Firefox") <= -1))) {
          if ((navigator.platform == "Win32")) {
            //alert("32 bit IE");
            document.getElementById('ukeySignature').innerHTML = '<OBJECT id="signxIE" height=40 width=200 classid="CLSID:83F08AC4-6D3D-4250-94F2-432FAE8BB795"  VIEWASTEXT></OBJECT>'
          } else if (navigator.platform == "Win64") {
            document.getElementById('ukeySignature').innerHTML = '<OBJECT id="signxIE" height=40 width=200 classid="CLSID:C2FA4109-C65E-4d89-B31B-BBA82B8BB631"   VIEWASTEXT></OBJECT>'
          }
          this.signx = signxIE;
        }else if((navigator.userAgent.indexOf("Edge") > -1) || (navigator.userAgent.indexOf("Chrome") > -1)){
          this.signx = new SignPlugin();
          this.signx.Kii_StartServer();
        }else{
          if((navigator.userAgent.indexOf("Firefox") > -1)){
            if(Sys.firefox && Sys.firefox <= 49){
              document.write('<embed id="signxOther" type="application/koal3.0-signer-plugin" hidden="true"/></OBJECT>');
              this.signx = signxOther;
            } else if(Sys.firefox && Sys.firefox > 49){
              this.signx = new SignPlugin();
              this.signx.Kii_StartServer();
            }
          } else {
            document.write('<embed id="signxOther" type="application/koal3.0-signer-plugin" hidden="true"/></OBJECT>');
            this.signx = signxOther;
          }
        }
      },
      // 判断IE浏览器
      isIE() {
        let browserName = navigator.appName
        let browserNum = parseInt(navigator.appVersion)
        let _this = this
        if (
          (browserName === 'Microsoft Internet Explorer' && browserNum >= 4) ||
          navigator.userAgent.indexOf('Trident') >= 0
        ) {
          return true
        } else {
          return false
        }
      },
      // 检测是否安装签名控件
      checkSign() {
        let href = ''
        let name = ''
        let address = window.location.origin + '/frame-layout'
        if (this.isIE()) {
          href = address + '/static/ukey/signx_ie.exe'
          name = '签名控件.exe'
        } else {
          href = address + '/static/ukey/signx_server.exe'
          name = '签名服务.exe'
        }
        let _this = this
        return new Promise(function (resolve, reject) {
          try {
            let version = _this.signx.Kii_GetVersion() //签名控件版本
            console.log('签名控件版本', version)
            if (version) {
              resolve(1)
            } else {

              _this.$tMsgbox.confirm({
                contentTitle: '签名控件未安装',
                contentBody: '系统检测到您未安装签名控件，请先安装签名控件！',
                okText: '去下载',
                cancelText: '关闭',
                onEnsure: ()=> {
                  let a = document.createElement('a')
                  a.setAttribute('href', href)
                  a.setAttribute('download', name)
                  document.body.appendChild(a)
                  a.click()
                  document.body.removeChild(a)
                  _this.close()
                },
                onCancel: ()=> {
                  _this.close()
                }
              });
              reject()
            }
          } catch (err) {
            _this.$tMsgbox.confirm({
              contentTitle: '签名控件未安装',
              contentBody: '系统检测到您未安装签名控件，请先安装签名控件！',
              okText: '去下载',
              cancelText: '关闭',
              onEnsure: ()=> {
                let a = document.createElement('a')
                a.setAttribute('href', href)
                a.setAttribute('download', name)
                document.body.appendChild(a)
                a.click()
                document.body.removeChild(a)
                _this.close()
              },
              onCancel: ()=> {
                _this.close()
              }
            });
            reject()
          }
        })
      },
      // 检测ukey是否插入
      checkUkeyIn() {
        let _this = this
        return new Promise(function (resolve, reject) {
          // _this.certInfoData = _this.signx.Kii_SelectCertByDn('CN', 'JSBANK')
          // 根据DN选择指定SM2证书（如果没有则RSA，如果再没有再普通读）
          let certDN = 'TZBANK'
          _this.certInfoData = _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) ? _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) : (_this.signx.Kii_SelectRSACertByRdn("CN",certDN) ?  _this.signx.Kii_SelectRSACertByRdn("CN",certDN) :  _this.signx.Kii_SelectCertByRdn("CN",certDN));
          // 兼容YZBANK证书
          if (!_this.certInfoData) {
            let certDN = 'YZBANK'
            _this.certInfoData = _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) ? _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) : (_this.signx.Kii_SelectRSACertByRdn("CN",certDN) ?  _this.signx.Kii_SelectRSACertByRdn("CN",certDN) :  _this.signx.Kii_SelectCertByRdn("CN",certDN));
          }
          // 兼容041证书
          if (!_this.certInfoData) {
            let certDN = '041'
            _this.certInfoData = _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) ? _this.signx.Kii_SelectSM2CertByRdn("CN",certDN) : (_this.signx.Kii_SelectRSACertByRdn("CN",certDN) ?  _this.signx.Kii_SelectRSACertByRdn("CN",certDN) :  _this.signx.Kii_SelectCertByRdn("CN",certDN));
          }
          console.log('证书信息', _this.certInfoData, '----')
          if (!_this.certInfoData) {
            _this.$tMsgbox.confirm({
              contentTitle: '未检测到USB Key',
              contentBody: '请确认已经插入USBKEY，若已插入，请更新驱动！',
              okText: '确定',
              cancelText: '关闭',
              onEnsure: ()=> {
                _this.close()
              },
              onCancel: ()=> {
                _this.close()
              }
            });
            reject()
          } else {
            resolve()
          }
        })
      },
      // 获取证书相关信息
      setUserInfo() {
        let _this = this
        let certdata = _this.certInfoData
        let DN = _this.signx.Kii_GetCertSubject(certdata)
        let SN = _this.signx.Kii_GetCertSubjectInfo(certdata, 'CN')
        _this.certInfo.SN = SN
        _this.certInfo.DN = DN
        // _this.certInfo.certValue = certValue
        _this.certInfo.certdata = certdata
      },
      // 检测Ukey与当前登录用户是否一致
      checkUser() {
        let _this = this;
        if (_this.option.onlyRead || _this.option.menuCode == "crop/ukey/login") {
          return new Promise(function (resolve, reject) {
            resolve()
          })
        } else {
          let login_userNo = storage.getItem("logins").ukeyPlus || '';
          return new Promise(function (resolve, reject) {
            if (!login_userNo || login_userNo !== _this.certInfo.SN) {
              _this.$tMsgbox.failed({
                contentTitle: '非法操作',
                contentBody: "用户未绑定UKEY或当前用户与UKEY不匹配",
                onEnsure: ()=> {
                  _this.close()
                },
                onCancel: ()=> {
                  _this.close()
                }
              });
              reject();
            } else {
              resolve();
            }
          });
        }

      },
      //读取ukey
      readUkey() {
        console.log('获取ukey签名')
        let _this = this
        this.ok(_this.certInfo)
      },
      getXmlJSON(menuCode, aux) {
        if (!this.option.onlyRead && this.option.menuCode !== "crop/ukey/login") {
          aux.userNo = storage.getItem("logins").userId || ''
          aux.userName = storage.getItem("logins").userName || ''
        }
        // 数据转换函数
        let cls = {
          joinStr: function (val) { // 将数组形式的数据转为为字符串逗号分隔
            return val && val.join()
          },
          getDictName: function (val, dictId) { // 根据字典值获取中文名称
            let arr = storage.getItem(dictId)
            let name = "";
            arr &&arr.forEach((obj) => {
              if(obj.dictKey === val) {
                name = obj.dictValue;
              }
            });
            return name;
          }
        }
        return new Promise((resolve, reject) => {
          axios({url: window.location.origin+'/frame-layout/static/ukey/PERM_MENU_SIGN.json',method: 'get', responseType: 'json'}).then(res => {
            let item = res.data.find((item) => item.MENU_CODE === menuCode)
            // 兼容低版本浏览器, 将?.替换为.
            let orgXml = item['SIGN_CONTENT'].replace(/\?\./g,'.')
            let str = eval('`'+ orgXml + '`')
            // 将所有undefined和null替换为空字符串, 兼容后台的原文拼接
            let reg = new RegExp('null|undefined', 'g')
            resolve(str.replace(reg, ''))
          })
        })

      },
      // 签名
      async doSign() {
        let _this = this
        let originalXml = await this.getXmlJSON(_this.option.menuCode, _this.option.trData)
        //签名
        let algs = _this.signx.Kii_SetAlgType("0"); //0-SHA1,1-SHA256,2-MD5
        console.log("签名原文", originalXml);
        let sign = _this.signx.Kii_P7_Sign(originalXml, 1) //1代表detached类型，0代表attached类型；
        console.log('签名0-成功', sign)
        if (sign || sign === 0) {
          let result = _this.signx.Kii_GetSignData()
          // 判断点击了取消的情况
          if (result) {
            // 加签原文需由后台自己拼接, 前端不允许送给后台
            _this.ok(
              Object.assign({}, {
                signature: result,
                ukeyPlus: _this.certInfo.SN,
                uekyDN: _this.certInfo.DN,
              })
            )
          } else {
            _this.close()
          }
          console.log('签名结果', result)
        } else {
          let errMsg = 'UKey签名失败'
          if (sign) {
            errMsg = errorCode[sign] || 'UKey签名失败'
          }
          _this.$tMsgbox.failed({
            contentTitle: 'UKEY报错',
            contentBody: errMsg,
            okText: '去下载',
            cancelText: '关闭',
            onEnsure: ()=> {
              _this.close()
            },
            onCancel: ()=> {
              _this.close()
            }
          });
        }
      },
      close() {
        console.log('关闭')
      },
      ok() {
        console.log('确定ok')
      },
    },
  }
</script>


```
</details>

### 扩展入口

<details>
  <summary>点击展开查看代码</summary>

```javascript
import Vue from 'vue';
import ukeyBox from './ukeyBox.vue';
import axios from 'axios'

let ukeyBoxConstructor = Vue.extend(ukeyBox);
let theUkeyBox = function (option) {
  return new Promise(async (res, rej) => {
    // 第一次读取配置文件取到所有需要走ukey加签的menuCode并存储下来,后续直接读取
    if (!window.signUkeyList) {
      const permMenuConfig = await axios({
        url: window.location.origin + '/frame-layout/static/ukey/PERM_MENU_SIGN.json',
        method: 'get',
        responseType: 'json'
      })
      window.signUkeyList = permMenuConfig.data.map((item) => item.MENU_CODE)
    }
    // 特殊情况,如工作流审批,在perm_menu_sign中配置了加签信息,但是部分交易不需要走ukey加签
    // 通过传入notSignUKey 为 true , 强制跳过ukey加签
    if(option.trData && option.trData.notSignUKey) {
      res({});
      return;
    }
    // 请求url的最后一段为菜单码
    const menuCode = option.onlyRead ? '' : option.trType.split('/').pop()
    // 菜单码在配置中的走ukey加签逻辑,登录接口单独判断,如果是onlyRead直接调用
    if (option.onlyRead || window.signUkeyList.includes(menuCode) ||
      (option.trType.indexOf('crop/ukey/login') > -1 && window.signUkeyList.includes('crop/ukey/login'))
    ) {
      if (!option.onlyRead) {
        option.menuCode = option.trType.indexOf('crop/ukey/login') > -1 ? 'crop/ukey/login' : menuCode
      }
      let ukeyBoxDom = new ukeyBoxConstructor({
        el: document.createElement('div')
      })
      document.body.appendChild(ukeyBoxDom.$el);
      ukeyBoxDom.option = option;
      ukeyBoxDom.ok = function (val) {
        res(val)
        document.body.removeChild(ukeyBoxDom.$el);
      }
      ukeyBoxDom.close = function (err) {
        rej(err)
        document.body.removeChild(ukeyBoxDom.$el);
      }
    } else {
      res({})
    }
  })
}
export default theUkeyBox;

```
</details>

### 配置文件

```json
[
  {
    "TENANT_ID": "000",
    "MENU_CODE": "corp-xxxxxxx",
    "SIGN_FLAG": "1",
    "SIGN_CONTENT": "<?xml version=\"1.0\" encoding=\"UTF-8\"?><T><D><M><k>交易名称：</k><v>${aux?.doType}</v></M><M><k>总金额：</k><v>${aux?.totalAmount}</v></M><M><k>总笔数：</k><v>${aux?.totalCount}</v></M></D><E><M><k>paySlipNos：</k><v>${aux?.paySlipNos}</v></M><M><k>totalAmount：</k><v>${aux?.totalAmount}</v></M><M><k>totalCount：</k><v>${aux?.totalCount}</v></M></E></T>",
    "TR_CODE": "02620100B0149"
  },
]

```

## 其他说明

**整体流程**

加签方式有多种，我们目前是使用的带原文的加签方式。
1. 前端把入参的JSON报文，根据规则生成需要签名的xml数据，即签名原文
2. 调用签名签名控件方法将原文加签，拿到加签结果，即密文
3. 前端将密文作为入参的一个字段送给后台
4. 后台也根据相同的规则将入参的JSON数据组装为签名原文，然后将原文和前端送的密文，送给验签平台得到结果，以此判断JSON报文是否被篡改

**签名报文组装**

签名原文格式一般有两种
第一种：里面为屏显内容,里面为加签但是不屏显的内容

```XML
<?xml version='1.0' encoding='utf-8'?><T><D><M><k>用户号:</k><v>QL0706499999960</v></M></D><E><M><k>password</k><v>1234566</v></M></E></T>
```

第二种:fields里面包裹签名数据，为json的首字母大写驼峰规则，有name属性的为屏显字段，没有name属性为加签但是不屏显字段

```XML
<?xml version="1.0" encoding="UTF-8"?><SignData><Fields><LoginId name="企业网银用户名：">4458779113</LoginId></Fields></SignData>
```

**证书存储区问题**

目前大部分国密证书都是注册在一个特定的存储区下面的,这个是ukey驱动做的事情
通过证书管理器查看。打开cmd命令窗口，输入certmgr.msc查看

![](./assets/04-1.png)
![](./assets/04-2.png)

关于证书注册一般是两种方式:

第一种是ukey厂商将证书导入到特定的路径下， 签名控件厂商会去这个路径取证书(SHXIBANK)，如果找不到就去个人下面拿，这种方式对于国密证书和rsa证书可能会有区分
第二种是签名控件直接掉ukey的服务去枚举获取证书

**浏览器区分**

部分谷歌是通过CNG来实现服务通讯，IE是通过浏览器ActiveX控件来实现和签名控件通讯。

IE上常见问题有:

1、需要将域名加入到受信任站点

2、需要关掉保护模式, 同时设置ActiveX控件要开启

![](./assets/04-3.png)