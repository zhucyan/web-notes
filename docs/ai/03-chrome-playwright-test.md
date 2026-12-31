# playwright浏览器自动化测试

> 使用codex + palywirght mcp + playwright test实现自动化编写测试用例和自动化测试

## 总体架构

```mermaid
flowchart TD
    A[Codex 分析业务源码] --> B[Playwright MCP]
    B --> C[打开 Chrome 探索页面]
    C --> D[识别按钮、表单、交互流程]
    D --> E[Codex 编写自动化测试用例]
    E --> F[Playwright Test 执行测试]
    F --> G{是否通过}
    G -->|失败| H[MCP 检查页面和异常]
    H --> I[Codex 修复问题]
    I --> F
    G -->|通过| J[保存测试脚本和测试报告]
```

## 一、使用playwright test搭建自动化测试

`playwright test`负责执行测试用例脚本，自动打开chrome浏览器并模拟用户点击，自动生成测试报告并生成对应的视频和图片记录测试问题

### 1、安装测试框架

```bash
npm install -D @playwright/test
```

### 2、新增测试配置

项目根目录增加`playwright.config.js`配置文件

```javascript
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',

  reporter: 'html',

  use: {
    baseURL: 'http://localhost:5173',

    // 使用本机 Google Chrome
    channel: 'chrome',

    // 显示浏览器窗口
    headless: false,

    // 模拟手机屏幕
    viewport: {
      width: 390,
      height: 844
    },
    isMobile: true,
    hasTouch: true,

    // 测试失败时保留证据
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure'
  },

  webServer: {
    command: 'npm run mock',
    url: 'http://localhost:5173',
    reuseExistingServer: false
  }
})
```
通过 `channel: 'chrome'` 可以指定使用本机安装的 Google Chrome。[Playwright 官方配置](https://playwright.dev/docs/test-use-options)

### 3、生成测试用例

以登录功能为例，可以增加`tests/e2e/login.spec.js`

```javascript
import { test, expect } from '@playwright/test'

test.describe('登录页面测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('登录页面正常展示', async ({ page }) => {
    await expect(
      page.getByText('用户登录')
    ).toBeVisible()
  })

  test('未输入用户号时禁止登录', async ({ page }) => {
    const button = page.locator('.login-button')

    await expect(button).toHaveClass(/button-disabled/)
  })

  test('输入用户号后允许登录', async ({ page }) => {
    await page.locator('.input-field input').fill('10001')

    await expect(
      page.locator('.login-button')
    ).not.toHaveClass(/button-disabled/)
  })

  test('点击登录后进入首页', async ({ page }) => {
    await page.locator('.input-field input').fill('10001')

    await page.locator('.login-button').click()

    await expect(page).toHaveURL(/pages\/home\/index/)
  })
})
```

**这部分可以直接交由codex根据源码生成，人工核对补充即可。**

### 4、执行自动化测试

```bash
npx playwright test --headed
```
你就可以看到 Chrome 自动打开、输入用户号、点击登录和跳转页面。
交互式测试界面：
```bash
npx playwright test --ui
```

### 5、查看报告

执行完测试会自动生成`playwright-report`和`test-results`两个结果目录。

playwright-report：可视化测试报告，主要给人查看。  
test-results：测试执行产生的原始文件，主要用于问题排查和自动化分析。  

#### playwright-report 目录

执行以下命令查看：
```bash
npx playwright show-report
```
可以在浏览器中查看：
- 测试成功、失败数量
- 每个测试用例的执行时间
- 每一步操作的执行情况
- 失败原因及对应代码行
- 失败截图和录像
- Trace 操作回放

<img src="./assets/03-1.png" alt="" style="width: 100%; height: auto;">

#### test-results 目录

记录的执行测试过程中的原始信息可以逐步查看点击前后的页面变化、接口请求、控制台信息等。

执行以下命令查看：
```bash
npx playwright show-trace <trace.zip文件路径>
```
<img src="./assets/03-2.png" alt="" style="width: 100%; height: auto;">

### 6、常用命令

| 命令 | 使用场景 |
|---|---|
| `npx playwright test` | 日常自动化测试 |
| `npx playwright test --headed` | 观看浏览器执行 |
| `npx playwright test --debug` | 手动逐步验证 |
| `npx playwright test --ui` | 可视化测试管理和步骤回看 |
| `npx playwright show-report` | 查看测试报告 |


## 二、使用playwright mcp辅助codex生成测试用例

首先需要明确一点`playwright mcp`可以打开页面，让codex操作浏览器，来更好的编写测试用例。  
实际上在有源码的情况下，仅分析源码就可以写出不错的测试用例，这里可以按需觉得是否使用。

### 1、安装 MCP 服务

在 Windows PowerShell 中执行：

```powershell
codex mcp add playwright -- npx -y @playwright/mcp@latest --browser chrome
```
检查是否配置成功：
```powershell
codex mcp list
```
也可以直接编辑 Codex 配置文件：
```text
C:\Users\user\.codex\config.toml
```
添加：
```text
[mcp_servers.playwright]
command = "npx"
args = [
    "-y",
    "@playwright/mcp@latest",
    "--browser",
    "chrome"
]
```

**重新启动 Codex 或新建会话，使配置生效。**

### 2、连接已经打开的 Chrome 浏览器

通常我们采用独立的 Chrome 测试，来减少其他影响。如果你想要让codex直接操作你已经打开的、已经登录业务系统的 Chrome 页面，可以使用 Playwright MCP Bridge 浏览器扩展。

配置改为：

```text
[mcp_servers.playwright]
command = "npx"
args = [
    "-y",
    "@playwright/mcp@latest",
    "--extension"
]
```

然后按照[官方扩展安装说明](https://github.com/microsoft/playwright/tree/main/packages/extension)安装扩展并授权连接。

### 3、让codex编写测试用例

这里比较考验提示词的编写能力，需要根据实际的业务来动态调整提示词让codex生成完善的测试用例。

**如果工程化比较完善，建议封装为codex skills作为一个固定的流程**

以下是一个简单的示例：

```markdown
请使用 Playwright MCP + Playwright Test 对指定功能执行自动化测试。

【测试目标】
企业选择组件 TOrganizationChoice

【操作路径】
登录 → 首页 → 组件示例 → 企业选择

【测试环境】
npm run mock
http://localhost:5173
用户号：10001

【执行要求】
1. 阅读相关组件源码、调用方源码和 Mock 数据。
2. 使用 Playwright MCP 真实操作浏览器，探索全部交互功能。
3. 根据实际页面和业务逻辑设计正常、异常、边界测试用例。
4. 生成可重复执行的 Playwright Test 自动化测试代码。
5. 包含独立功能测试和一条完整连续业务流程测试。
6. 使用中文 test.step 和明确的业务断言。
7. 使用 headed 模式执行，保留 Trace、录像和截图。
8. 自动修复测试脚本问题并重新执行。
9. 业务 Bug 只记录，不擅自修改。
10. 输出测试报告、覆盖范围、失败原因和修复建议。

请直接执行，必须实际调用 Playwright MCP 探索页面，
并实际运行生成的自动化测试脚本。
```