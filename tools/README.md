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
