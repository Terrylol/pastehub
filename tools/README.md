# PasteHub Tools（工具箱）

PasteHub 的开发者在线工具站，挂载在 `https://www.defu5.top/tools/`，与 PasteHub 主站同域部署。

本目录改编自 [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)（GPL-3.0），保留了原始许可证（见 [LICENSE](./LICENSE)），主要改动：

- 部署在 `/tools/` 子路径，构建产物输出到 `dist/`；
- 品牌统一为 PasteHub：替换标题、图标、脚注与关于页，移除原作者社交、赞助与 GitHub 导航入口，新增返回 PasteHub 主页的入口；
- 语言精简为中文（`zh`）与英文（`en`），并根据 `?lang=` 参数、PasteHub 语言偏好或浏览器语言自动选择；
- 配色对齐 PasteHub 品牌蓝（`#225fe1`）；
- 关闭原项目的 PWA / Service Worker 与第三方统计，避免与主站 Service Worker 冲突。

## 开发与构建

需要 Node.js 22+ 与 pnpm。

```sh
pnpm install
pnpm dev      # 本地开发（base 为 /tools/）
pnpm build    # 类型检查并构建到 dist/
```

为避免在 4 GB 内存以下的小机器上 OOM，构建脚本已限制 Node 堆为 3072 MB 并关闭 js 压缩（`--minify false`，由 Caddy 的 gzip/zstd 补偿传输体积）；构建时请确保没有其他占用 1 GB 以上的浏览器进程。

构建产物 `dist/` 由本仓库前端构建流程复制到网站目录的 `/tools/` 下，并由 Caddy 为 `/tools/*` 提供 SPA 回退。

## 目录说明

- `src/tools/`：各工具的实现；
- `src/layouts/`、`src/components/`：界面外壳与导航；
- `locales/en.yml`、`locales/zh.yml`：界面与工具文案；
- `src/plugins/i18n.plugin.ts`：中英文初始语言选择逻辑。

## License

GPL-3.0，原项目版权归 Corentin Thomasset 所有。

## SEO 静态页

`pnpm build` 末尾会运行 `scripts/generate-seo-pages.mjs`：它读取 `src/tools/*/index.ts` 与 `locales/{en,zh}.yml`，重写 `dist/index.html` 的 head 与静态回退内容，并为每个工具生成 `dist/<slug>/index.html`（独立标题、描述、canonical、`hreflang`、JSON-LD，挂载同一 SPA，Vue 启动后替换 `#app` 内的回退内容），同时输出 `dist/seo-manifest.json` 供 `frontend/scripts/localized-pages.mjs` 生成 `/zh/tools/` 中文页并写入 sitemap。先构建本目录、再构建 `frontend/`，否则后者找不到 manifest。新增或改名的工具必须同时补齐 `locales/zh.yml` 的 `tools.<key>.title/description`。
