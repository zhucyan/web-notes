# QuickPaste

>tauri + Vue3构建的Windows 桌面文本管理和粘贴工具。  

## 使用流程
双击 QuickPaste.exe 打开管理界面，关闭窗口后仍在系统托盘运行。单击托盘图标重新打开，右键选择退出。需要 Microsoft Edge WebView2 运行时。

- 点击分类栏的加号新建分类，右侧铅笔和垃圾桶操作当前分类。拖动标签可排序。
- 点击新增文本录入内容，点击条目编辑。未搜索时可在分类内拖动排序。
- 在其他应用的输入位置按 Ctrl+Alt+V 呼出浮窗。左右切换分类，上下选择，Enter 或鼠标单击粘贴。数字 1–9 直接选择前九条。
- Ctrl+F 跨分类搜索。搜索框中数字和左右键用于编辑；Esc 退出搜索，再按关闭。
- 设置中可录制新的组合键并保存。登录自启开关立即生效，移动 EXE 后请重新设置。

配置保存在 `%LOCALAPPDATA%\local.quickpaste.app\quickpaste.json`。JSON 为明文，请勿保存密码。导出只包含分类和文本。导入会先在同目录生成 backup-*.json，再替换全部分类。

粘贴会替换系统剪贴板，模拟 Ctrl+V，不额外发送回车。请注意多行文本中的换行可能执行命令。目标应用不支持 Ctrl+V 或权限较高时可能需要手动粘贴。

## 📥 下载安装

[⬇️ 下载 QuickPaste Windows 最新版](https://github.com/zhucyan/quick-paste/releases/latest/download/QuickPaste.exe)

- Windows 免安装版本
- 下载后双击即可运行
- 需要 WebView2 运行时

## 使用效果

**维护标签与文本**

![维护标签与文本](./assets/02-01.png)

**粘贴面板**

![粘贴面板](./assets/02-02.png)

## 开发与构建

Windows 需要 Node.js、Rust MSVC 工具链、Visual Studio C++ 构建工具和 Windows SDK。开发或测试前先退出正在运行的实例。

```powershell
npm ci
npm run tauri dev
npm run tauri build -- --no-bundle
```

正式构建产物：`src-tauri\target\release\quickpaste.exe`。不要直接运行纯前端预览代替 Tauri 桌面应用。