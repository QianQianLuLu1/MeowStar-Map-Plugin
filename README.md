# MeowStarMap 插件示例项目

喵星图 3.0 的插件开发起点：一个可直接构建、打包、安装的示例插件，附带 Agent 约定与完整插件开发指南。

- 示例插件：页面 + 侧边栏入口 + 图库视图 + 契约调用（`src/index.jsx`）
- 宿主能力表：[`docs/HOST-CAPABILITIES.md`](docs/HOST-CAPABILITIES.md)（契约/插槽/SDK/权限/限额，与主仓库同步）
- 开发指南：[`docs/PLUGIN-DEVELOPMENT.md`](docs/PLUGIN-DEVELOPMENT.md)（包格式、构建、运行时 API）
- Agent 约定：[`AGENTS.md`](AGENTS.md)

## 快速开始

```bash
npm install
npm run build   # dist/index.js
npm run pack    # release/<插件名>-<版本>.zip
```

客户端「设置 → 插件管理 → 安装插件」选择生成的 zip，安装后窗口自动重载。

## 结构

```
manifest.json        插件清单（slots / permissions / engines）
src/index.jsx        示例插件入口：activate(ctx) 注册页面、侧边栏、图库视图
scripts/build.mjs    esbuild → IIFE（全局 MSM_PLUGIN，React 由宿主注入）
scripts/pack.mjs     manifest.json + dist/ 打包 zip
docs/                插件开发指南
AGENTS.md            本仓库的 Agent 约定
```

## 约定

- 入口导出 `activate(ctx)`；React / jsx-runtime 由宿主通过 `MSM_HOST` 注入，不打进包。
- 新功能按插件实现，宿主架构保持只读；样式只用语义令牌，同时兼容日间/夜间主题。
- 安装与更新走客户端内置安装器，宿主不做目录扫描。

## License

MIT，见 [LICENSE](LICENSE)。
