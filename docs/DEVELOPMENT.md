# 开发指南

面向继续扩展本插件（或照着写类似工具型插件）的开发者。宿主完整规则见喵星图主仓库的 `docs/PLUGIN-DEVELOPMENT.md`，这里只覆盖本项目用到的部分。

## 1. 宿主加载模型

- 插件必须经客户端「设置 → 插件管理 → 安装插件」安装并写入 `registry.json` 后才会加载，宿主不做目录扫描。
- 包格式：zip，根目录放 `manifest.json`，入口由 `manifest.entry` 指向（本项目为 `dist/index.js`）。
- 渲染层以 IIFE 求值，全局名固定 `MSM_PLUGIN`，并导出 `activate(ctx)`；`deactivate` 可选。
- `react` / `react/jsx-runtime` 由宿主通过 `MSM_HOST` 注入，**不要打进包**；SDK 同理（`MSM_HOST.sdk`）。
- `activate` 只做注册（20s 健康窗口），耗时逻辑放到组件挂载后。

## 2. 本项目用到的插件面

| API | 用途 |
| --- | --- |
| `ctx.registerMediaAction({ id, label, when, run })` | 在照片详情注入「匹配模板」动作；`when.fileTypes` 限定图片/视频，单文件 |
| `ctx.ui.openOverlay({ title, size, component })` | 打开宿主浮层，`component` 用闭包拿 `ctx` 与匹配结果 |
| `ctx.ui.closeOverlay()` | 关闭浮层 |
| `ctx.storage.get/set` | 持久化用户选择的模板（`choice:<mediaId>`） |
| `MSM_HOST.sdk.thumbnailUrl(path, 'high')` | 取宿主缩略图用于模板预览 |

样式只使用语义 CSS 变量（`var(--text-primary)`、`var(--bg-tertiary)`、`var(--accent)` 等），同时兼容日间/夜间主题；**不要在插件里硬编码亮/暗色**。

## 3. 构建与打包

```bash
npm install
npm run build      # esbuild IIFE → dist/index.js
npm run watch      # 开发监听
npm run pack       # release/<name>-<version>.zip（manifest.json + dist/）
npm run smoke      # 先 build，再验证规则与插件装载
```

`scripts/build.mjs` 把 React 相关 import 解析到 `MSM_HOST.React` / `MSM_HOST.jsxRuntime`；正式插件可打开 esbuild `minify`。

`scripts/pack.mjs` 在 Windows 用 .NET ZipFile 写入正斜杠条目（安装器按安全相对路径校验，反斜杠会被整包拒绝）。

## 4. 模板与打分

模板定义在 [`src/templates.js`](../src/templates.js)：

```js
{
  id: 'night',
  name: '夜色黑卡',
  tagline: '深色卡纸收边，适合夜景、灯光与暗调照片',
  frame: { background: '#0b0d12', padding: 14, radius: 14, color: '#eef1f7', caption: 'NIGHT' },
  rules: {
    aspects: ['landscape', 'portrait'],     // 构图匹配 ±24 / -16
    albums: ['screenshot', 'adventurephoto'], // 相册匹配 +20
    mediaSources: ['game'],                   // 来源匹配 +14
    tags: ['夜景', '夜', '灯光', '月亮', '霓虹', 'night', 'neon'], // 每命中 +12，最多 +24
    hours: [20, 6],                           // 支持跨零点时段 +14
    minRating: 3,                             // 评分达标 +10~20，否则 -8
    favorite: true,                           // 收藏 +10
    minWidth: 2000,                           // 高清 +10，否则 -6
    minAgeDays: 90,                           // 旧照片 +12，否则 -4
    video: true                               // 视频 +32 / 非视频 -60
  }
}
```

总分 = `32 + 命中分`，钳制 5–99；`reasons` 取分值最高的 4 条用于 UI 解释。新增模板只需在 `TEMPLATES` 里追加一项，并给 `smoke` 增加对应断言。

## 5. 调试

- 浮层不出现：确认插件已安装且启用；看插件管理页的禁用原因，或 `%APPDATA%/meow-star-map/logs/main.log`。
- 修改源码后需 `npm run build` 再重装 zip（宿主不做热更新，整窗重载生效）。
- 缩略图不显示：确认 `file.filePath` 来自图库记录；`thumbnailUrl` 只接受已入库路径。
- 夜间/日间样式异常：检查是否用了硬编码颜色，改用语义变量。

## 6. 后续方向

- 语义匹配：CLIP 类小模型（ONNX）出图片/模板 embedding，余弦相似度排序；宿主侧可用 hybrid 后台 + `ctx.task` 上报进度。
- 不推荐在客户端内置 YOLO：目标检测不解决“风格是否适配”，且许可/体积/推理成本不划算；确需主体检测时选 Apache/MIT 许可的轻量 ONNX 模型。
- 导出：当前只记录选择；真正套版导出可由插件生成 canvas 或交由后续媒体转码插件实现。
