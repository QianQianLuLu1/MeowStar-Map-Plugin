# MeowStarMap Plugin · 照片模板匹配示例

喵星图 3.0 的第三方插件示例：在照片详情里根据**图库元数据**自动匹配 Top 3 模板，实时套框预览并记录选择。规则版原型，不做像素推理。

## 功能

- 在客户端「照片详情 → 媒体动作」注册 **匹配模板**
- 依据构图（横/竖/方）、相册、标签、时段、评分/收藏、分辨率、来源、照片新旧与视频类型打分（5–99）
- 每张结果附命中原因，例如「构图匹配（竖幅）」「标签命中：夜景」「评分 5★」
- 用真实缩略图套模板边框预览；选择写入插件存储 `choice:<mediaId>`
- 8 套示例模板与权重全部在 [`src/templates.js`](src/templates.js)，可直接增删

## 快速开始

```bash
npm install
npm run build   # dist/index.js
npm run pack    # release/com.example.template-match-0.1.0.zip
npm run smoke   # 规则排序 + 插件 IIFE 装载冒烟
```

客户端「设置 → 插件管理 → 安装插件」选择生成的 zip 即可，安装后窗口自动重载。

## 目录

```
manifest.json          插件清单（slots: media.actions）
src/index.jsx          媒体动作 + Top 3 模板浮层（media.actions + ui.openOverlay）
src/templates.js       模板清单与纯函数打分
scripts/build.mjs      esbuild → IIFE（全局 MSM_PLUGIN，React 由宿主注入）
scripts/pack.mjs       manifest.json + dist/ 打包 zip
scripts/smoke.mjs      规则与装载验证
docs/DEVELOPMENT.md    插件开发指南（宿主约定/API/扩展方式）
```

## 已知边界

- 只使用 `MediaFileDto` 元数据，不做像素级风格识别；后续可替换为 CLIP embedding / ONNX。
- 选择结果只记录在插件存储，不导出图片、不修改原文件。
- 卸载插件会清理插件存储中的模板选择。

开发细节见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## License

MIT，见 [LICENSE](LICENSE)。
