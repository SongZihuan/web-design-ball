# AGENTS.md

本文件为 Agent 开发的工作约定，约束力仅次于用户的直接指令。

## 项目简介

`web-deisgn-ball`
是一个前端开发工具：页面引入脚本后显示一个悬浮球，菜单提供设计模式开关、阻止跳转和刷新、复制
/ 下载页面 HTML、关闭悬浮球。功能说明和使用方式见 [README.md](README.md)。

它运行在别人的页面里，所以：

- 不能影响宿主页面：样式放在 Shadow DOM 里，不污染全局。
- 不引入运行时依赖，`dependencies` 保持为空。
- 关闭悬浮球后不留任何副作用。

## 目录结构

- `src` 源码。
  - `index.ts` 对外 API（`mount`、`unmount` 等），组装各功能和 UI。
  - `auto.ts` 引入即挂载的入口；`iife.ts` 为 `<script>` 直接引入的入口。
  - `features` 各菜单功能，一个功能一个文件。
  - `ui` 悬浮球和菜单的 DOM 与样式。
  - `disposer.ts` 副作用登记与清理。
- `tests/unit` 单元测试（Vitest + jsdom）。
- `tests/e2e` 端到端测试（Playwright + Chromium）。
- `examples` 示例页，`pnpm dev` 打开，也是端到端测试的测试页。
- `.github/workflows` GitHub Actions 工作流。

## 代码原则

- 代码的可读性高于一切，易阅读、易理解优先于易编写。
- 用 Biome 和 tsc 检查问题，优先修复而不是用 `biome-ignore`
  压制；确需压制时报告用户。
- 新功能放到 `features` 下的新文件，再在 `src/index.ts`
  的菜单里接入，不让已有功能承担不属于它的工作。
- 所有副作用（事件监听、修改全局状态、DOM 节点）都必须通过 `Disposer`
  登记清理函数，保证「关闭悬浮球」能彻底还原页面。
- 悬浮球自身创建的元素都带 `HOST_ATTR`（`data-web-design-ball`）属性，导出 HTML
  和跳转拦截靠它识别并跳过悬浮球。
- `package.json` 的 `sideEffects`
  列出了有副作用的入口文件，新增此类入口时同步更新，否则自动挂载会被打包器摇树删掉。

## 测试原则

`biome` 和 `typescript` 的类型检查属于静态检查，不属于测试。

- 纯逻辑和 DOM
  结构用单元测试；依赖真实浏览器行为的（`designMode`、跳转、下载、剪贴板、拖拽）用端到端测试。
- 断言用户能观察到的结果（页面是否跳转、元素是否存在、导出内容），不锁内部实现。
- 只为新行为加测试，不为覆盖率补测试。
- 测试失败时先分清是功能坏了还是测试锁了无关细节；不为变绿放宽断言，测试挡住需求时停下来报告用户。

## 代码托管

- 代码由 `git` 管理，修改通过 PR 合入 `main`。
- PR 会触发 GitHub Actions 的「代码检查和测试」工作流。

## 提交前验收

代码在提交前通过质量检查、测试和构建：

```shell
# 质量检查（Biome + 类型检查），格式问题可用 pnpm biome:fix 修复
pnpm check

# 测试（单元测试 + 端到端测试，端到端测试前会自动构建）
pnpm test

# 构建
pnpm build
```

以上三步也可以用 `pnpm test-all` 一次执行。
