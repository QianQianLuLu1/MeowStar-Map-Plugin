# AGENTS.md

本仓库是**喵星图插件示例项目**（第三方插件工程），只包含插件代码、构建脚本与插件开发文档。宿主（Electron 客户端、插件内核、SDK、默认 UI）在另一个仓库，不属于本仓库的修改范围。

开始任务前先读：本文件 → `README.md` → `docs/PLUGIN-DEVELOPMENT.md` 与 `docs/HOST-CAPABILITIES.md`（插件包/构建/API 与宿主能力/限额的权威说明，后者由主仓库同步，勿在本仓库单独修改）。

## 硬性规则

- 与用户沟通用中文，简洁直接；不写无关注释，不主动创建计划/分析文档。
- 只在被明确要求时提交，绝不主动 push / 合并 / 发布。
- **禁止改写历史**：不得对 `main` 或任何已发布分支执行 force push、`--force-with-lease`、`git reset --hard` 后推送；修正只能走 revert 或新提交。需要改动上游仓库时另开分支 / PR，由维护者合并。
- **宿主只读**：不得修改或试图修改宿主实现（`src/main`、`src/preload`、`src/renderer` Shell、`src/shared` 契约/插件内核/SDK/主题注册表、内置 UI 插件）。本仓库只写插件代码；宿主能力不足时向宿主仓库提 issue 说明动机与方案，不要在插件里绕过。
- **能力必须走宿主 API**：
  - 联网只走 `ctx.net.request`（HTTPS）或宿主受管的 `ctx.net.ws`（WSS）/ `ctx.net.p2p`（点对点），不得让渲染层直连外网、自行建 WebSocket 或修改 CSP；域名授权由宿主负责；
  - 读媒体库只走 `ctx.library`（声明 `library.read`），不得直接打开 SQLite、读数据库文件或扫描图库目录；
  - 私有文件读写只走 `ctx.files`（声明 `files.read` / `files.write`），不得越出宿主分配的插件目录；
  - 持久化只用 `ctx.storage`。
- 菜单树由宿主解析：页面只声明 `menu` 元数据，不得写死整棵侧边栏；工具型插件 UI 用 `media.actions` + `ui.openOverlay` 接入，不占菜单、不得注入 DOM 伪造入口；需要嵌进宿主页面时用 `page.widget`；参数在 manifest `settings` 中声明设置项（宿主内置 UI 统一渲染，旧 `settings.section` 已弃用并由宿主接管覆盖），值存 `storage` 的 `settings` 键。
- hybrid / 主进程插件只能提供 `activate/deactivate` 入口，不得自行 spawn 常驻进程或直接监听端口；入站监听统一走 `ctx.net.serve()`。
- 样式只用语义令牌（`text-ink` / `bg-surface` / `border-line` / `var(--accent)` 等），必须同时兼容日间与夜间主题；禁止硬编码亮/暗色。
- 插件构建约定：产物为 IIFE、全局名 `MSM_PLUGIN`、导出 `activate(ctx)`；React / jsx-runtime 由宿主 `MSM_HOST` 注入，不得打进包；页面/视图 id 不得使用 `core:` 前缀；清单声明的 `slots` / `permissions` 必须与实际使用一致。
- 不提交产物与本地文件：`node_modules/`、`dist/`、`release/`、`*.zip`、`.env*`（`.env.example` 除外）；不提交密钥。
- 先修根因，不用 `--no-verify`、不绕过门禁；构建坏了就修，别用临时脚本糊过去。
- 提交信息用 Conventional Commits：`feat` / `fix` / `refactor` / `docs` / `chore`。

## 验证

- 改动后至少运行 `npm run build`；涉及打包/清单时再跑 `npm run pack`，确认 zip 内为 `manifest.json` + `dist/` 且条目使用正斜杠。
- 安装验证：客户端「设置 → 插件管理 → 安装插件」选择 zip，确认插件能启用、页面/动作正常、无健康检查失败。
- 没有自动化测试时，在交付说明里写清已做的构建/安装验证与未覆盖项。
