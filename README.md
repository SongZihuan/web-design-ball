# Web Design Ball

这是一个「前端开发」工具，通过导入脚本，他会在前端显示一个「悬浮球」。点击打开悬浮球，有一个菜单提供若干功能：

- 打开或关闭 design 模式（`document.designMode`）
- 阻止页面跳转和刷新事件
- 阻止 DOM 元素的更新，但不影响 design 模式下的正常编辑 **（规划中，暂未实现）**
- 复制 / 下载当前页面 HTML（包含设计模式下的修改，自动剔除悬浮球自身）
- 点击关闭可在页面上完全彻底移除该悬浮球，并停止已有的 JS 监听等副作用处理。

## 设计背景与目的

在 Agent 开发完网页后，一键打开设计模式可快速编辑网页，网页可保存后给 Agent
看改动。

但存在若干问题：

- 需要使用 JS 代码在开发控制台开启设计模式，有点麻烦。
- 不慎跳转页面导致修改丢失。
- 页面更新导致修改丢失。

## 使用方式

### 前端项目（Vue / React 等）

```bash
npm i -D web-design-ball
```

建议只在开发环境引入：

```js
// main.ts / main.tsx
if (import.meta.env.DEV) {
  import('web-design-ball/auto'); // 引入即挂载
}
```

或者手动控制：

```js
import { mount, unmount } from 'web-design-ball';

const ball = mount({ designMode: false, navigationGuard: false });
ball.setDesignMode(true);
ball.setNavigationGuard(true);
ball.getHtml(); // 当前页面 HTML 字符串
ball.destroy(); // 等同于 unmount()
```

预发布版（每次合入 `main` 自动发布）在 GitHub Packages，包名为
`@songzihuan/web-design-ball`，dist-tag 为 `next`。安装前需要在 `.npmrc` 配置
`@songzihuan:registry=https://npm.pkg.github.com` 和 GitHub token。

### 直接在 HTML 中引入

```html
<script src="https://unpkg.com/web-design-ball/dist/web-design-ball.iife.js"></script>
```

加载即挂载，并暴露全局变量 `WebDesignBall`（含 `mount` / `unmount` /
`getInstance` / `serializeDocument`）。

## 功能说明

| 功能                 | 行为                                                                                                                                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 设计模式             | 切换 `document.designMode`；悬浮球置于 Shadow DOM 且 `contenteditable="false"`，不会被编辑；开启时悬浮球变绿。                                                                                                                                                                                                     |
| 阻止跳转和刷新       | 拦截会离开当前页面的链接点击（含 Vue Router / React Router 的 `<Link>`）、表单提交、F5 / Cmd(Ctrl)+R；Chromium 下静默取消 `location.href = ...` 等脚本跳转；其余情况（如地址栏输入、浏览器刷新按钮）通过 `beforeunload` 弹出浏览器原生确认框。新标签页打开、下载链接、页内锚点不拦截。开启时悬浮球右上角显示黄点。 |
| 复制 / 下载页面 HTML | 序列化 `document.documentElement`（含 doctype），剔除悬浮球。非 https 环境下复制会退回 `execCommand('copy')`。                                                                                                                                                                                                     |
| 关闭悬浮球           | 移除所有事件监听、恢复 `designMode` 原值、移除 DOM，不留任何副作用。                                                                                                                                                                                                                                               |

其他：悬浮球可拖动，松手后贴边并记住位置（`localStorage`）；按 `Esc` 关闭菜单。

### 已知限制

- 代码中直接调用 `router.push()` 等编程式 SPA 路由跳转无法拦截。
- 阻止 DOM 更新尚未实现：框架重新渲染仍可能覆盖手动修改，建议编辑完成后尽快导出
  HTML。
- 导出的 HTML 保留了页面原有的
  `<script>`：在浏览器中重新打开时应用会重新渲染并覆盖修改；交给 Agent
  阅读源码不受影响。

## 开发

需要 Node.js >= 24 与 pnpm。

```bash
pnpm install
pnpm dev          # 打开示例页 examples/index.html
pnpm build        # 输出 dist/：ESM（index.js / auto.js）+ IIFE + 类型声明
pnpm check        # Biome 检查 + 类型检查（pnpm biome:fix 自动修复格式）
pnpm test         # 单元测试 + 端到端测试
pnpm test:unit    # 单元测试（Vitest + jsdom）
pnpm test:e2e     # 端到端测试（Playwright + Chromium，会自动先 build）
pnpm test-all     # check + test + build，提交前跑一遍
```
