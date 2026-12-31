# 06 技术方案

更新：2026-12-31　状态：已定

## 选型

### 会进到成品里的

| 用途 | 选择 | 原因 |
|---|---|---|
| 界面 | React 19 | 生态成熟 |
| 组件库 | React Aria Components | 自带弹窗、日历、日期选择、开关、单选等的操作逻辑，键盘和读屏都支持；不带样式，能完全按自己的三套主题来 |
| 日期 | @internationalized/date | 组件库的日历本来就用它，日期计算也用同一套 |
| 图标 | lucide-react | 统一的线条图标，粗细设 1.5 |
| 本地数据库 | idb | IndexedDB 的轻量封装 |
| 加密 | Web Crypto | 浏览器自带，不引入外部加密库 |
| 样式 | CSS Modules + CSS 变量 | Vite 自带；类名不会互相影响，换主题只换变量 |
| 图表 | 自己用 SVG 画 | 种类少：折线、柱状、排行共用，周期长短图随主题变 |
| 页面切换和状态 | React 自带 | 只有四个主页面 |

### 只在开发时用的

| 用途 | 选择 |
|---|---|
| 语言 | TypeScript 6.0，严格模式 |
| 开发和打包 | Vite 8、vite-plugin-pwa（离线和安装；更新提示用到的 workbox-window 会进成品） |
| 代码检查 | ESLint 10、typescript-eslint、react-hooks、react-refresh |
| 样式检查 | Stylelint、stylelint-config-standard |
| 格式 | Prettier |
| 提交前检查 | Husky、lint-staged |
| 规则测试 | Vitest、fake-indexeddb |
| 页面和无障碍测试 | Playwright、@axe-core/playwright |

**版本限制**（2026-12-31 核对）
- TypeScript 用 6.0，不用 7：typescript-eslint 目前只支持 6.1 以下，等它支持后再升。
- 不装 eslint-plugin-jsx-a11y：它还不支持 ESLint 10。无障碍由组件库和 axe 检查保证。

### 组件怎么用

- 页面只用 `src/components/` 里的组件，**不直接引用组件库**。以后换库只改这一层，主题也在这里统一处理。
- 组件库有的就包一层，不重复造：按钮、弹窗、底部弹出、日历、日期时间选择、开关、单选、多选标签、输入框、提示。
- 自己写：图表、首页顶部图形、日期标记、藕粉的扇形入口。
- 组件库的 `Radio`、`Switch` 已弃用，用 `RadioField` + `RadioButton`、`SwitchField` + `SwitchButton`。
- 组件里不写颜色值，只用主题变量；也不判断当前是哪套主题，差别都写在主题里，见 [10 主题与扩展](10-themes.md)。

新增依赖前先想三件事：能不能用现有的做到，会不会联网，许可证能不能用。

## 兼容范围

iPhone 和 iPad 的 Safari 16.4 以上，Chrome 和 Edge 111 以上，Firefox 113 以上。微信内置浏览器不能安装，提示用系统浏览器打开。

加密功能要求 HTTPS（本机调试的 localhost 除外），所以用局域网 IP 在手机上调试也要配 HTTPS。

## 目录

```
docs/            文档
src/themes/      每套主题一个文件夹，config.ts 登记
src/records/     每种记录类型一个文件夹，登记后各页面自动支持
src/settings/    设置项登记：默认值、校验、是否导出
src/lib/         周期计算、加密、合并、备份、查询、统计（不依赖界面）
src/state/       解锁后的数据、存储、自动锁定、返回键、浮条、安装
src/components/  包好的组件和图表，每个组件一个文件夹
src/pages/       日历、添加和修改、统计、查询、我的、医生汇总、第一次使用
e2e/             页面测试
.github/         自动检查和部署
```

计算和界面分开：周期、合并这类规则都放在 `src/lib/`，能单独测试。

## 数据怎么读写

- 解锁后全部记录读进内存，查询和统计直接在内存里算。
- 保存时整份重新加密写入。按每天 20 条算一年约 4 MB，一万条记录时保存一次不到 0.3 秒，页面测试里有这一项。
- 开了多个标签页时排队写入，写完通知其他标签页，避免互相覆盖。
- 写入失败要告诉用户，不能当作已保存。

## 更新

新版本在后台下载好后，提示“有新版本，点这里更新”，不在用户填写时自动刷新。

## 包管理

用 **pnpm**，不用 npm 或 yarn，仓库里只保留 `pnpm-lock.yaml` 一份锁定文件。

- 版本固定在 `package.json` 的 `packageManager`（现在是 12.18.0），本机和 GitHub Actions 用同一个。
- 依赖自带的安装脚本默认不运行。确实需要的，查清楚用途后逐个允许，并在这里写明原因。现在没有允许任何一个。
- 刚发布不到一天的包不装，也不自动开例外，设置在 `pnpm-workspace.yaml`，用来避开刚被投毒的版本。
- 用到的包都要写进 `package.json`，不借用别的包带进来的。

## 命令

| 命令 | 做什么 |
|---|---|
| `pnpm install` | 安装依赖 |
| `pnpm add 包名` | 新增依赖，开发用的加 `-D` |

日常用的脚本：

| 命令 | 做什么 |
|---|---|
| `pnpm run dev` | 本地开发 |
| `pnpm run lint` | ESLint 和 Stylelint |
| `pnpm run format` | 用 Prettier 统一格式 |
| `pnpm test` | 规则测试 |
| `pnpm run e2e` | 页面测试 |
| `pnpm run check` | 格式、代码检查、类型、规则测试一次跑完 |
| `pnpm run build` | 打包 |
| `pnpm audit --prod` | 检查成品依赖的安全问题 |

提交时自动检查改动的文件；合进 `main` 后 GitHub Actions 再检查一遍，通过后自动部署，见 [11 自动检查与部署](11-deploy.md)。Node 统一用 26，写在 `.nvmrc`，本机和 GitHub Actions 用同一个。

## 约定

分支、提交、代码写法、测试、文档同步见 [14 开发规范](14-conventions.md)。
