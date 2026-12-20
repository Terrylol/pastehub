# PasteHub Docker 部署

此部署在一台没有公网入站 IP 的主机上运行五项服务：`app`、MySQL、Redis、SeaweedFS 和 `cloudflared`。只有 Cloudflare Tunnel 建立出站连接；Compose 不向宿主机发布端口。

## 首次部署

1. 安装 Docker Engine 与 Docker Compose plugin，将项目复制到服务器。
2. 创建 Cloudflare Zero Trust Tunnel，并在它的 **Public Hostname** 中添加：
   - `paste.example.com` → `HTTP` → `http://app:8080`
   - `s3.example.com` → `HTTP` → `http://seaweedfs:8333`
3. 在 Cloudflare 的第二条路由中不要设置路径重写；S3 预签名 URL 的 Host、路径与查询参数必须原样转发。
4. 创建运行时环境文件并填入域名、强密码和 Tunnel token：

   ```bash
   cd deploy
   cp .env.example .env
   chmod 600 .env
   ```

   `APP_ORIGIN` 必须是主站 HTTPS 地址，`PASTEHUB_S3_ENDPOINT` 必须是 S3 HTTPS 地址，均不带末尾 `/`。密码和 S3 密钥不要使用空格、引号或 `$`。

5. 构建并启动：

   ```bash
   docker compose --env-file .env -f compose.yml up -d --build
   ```

6. 查看服务状态：

   ```bash
   docker compose --env-file .env -f compose.yml ps
   docker compose --env-file .env -f compose.yml logs -f app cloudflared
   ```

## 验证

打开 `https://paste.example.com/actuator/health`，应返回健康状态。之后从主站上传一张 PNG/JPEG/WebP，并在另一浏览器或设备打开取件码；这是对 Cloudflare S3 路由、预签名 URL 和 CORS 的完整验证。

若上传在浏览器报 CORS 错误，确认 `.env` 的 `APP_ORIGIN` 与浏览器地址完全一致（协议和域名均相同），然后重建 SeaweedFS 容器：

```bash
docker compose --env-file .env -f compose.yml up -d --force-recreate seaweedfs
```

## 搜索收录验证

- `https://www.defu5.top/robots.txt` 指向 `https://www.defu5.top/sitemap.xml`。站点按语言生成静态页面：首页 13 个语言版本、12 语言的指南/扩展/油猴页面，以及 `/tools/`（英文）、`/zh/tools/`（中文）与 86 个工具各自的英/中页面（`/tools/<slug>`、`/zh/tools/<slug>/`），另含 `/five/`。工具箱的英文工具页由 `tools/scripts/generate-seo-pages.mjs` 在构建后生成静态 HTML（标题、描述、canonical、hreflang、JSON-LD），中文页由 `frontend/scripts/localized-pages.mjs` 读取 `tools/dist/seo-manifest.json` 生成；因此重新构建需先构建 `tools/` 再构建 `frontend/`。
- 临时取件页 `/t/*`、创建结果页 `/created/*`、`/expired`、`/api/*`、`/pastehub/*`、`/offline.html` 以及 `/downloads/*` 会返回 `X-Robots-Tag: noindex, nofollow`；其余可收录页面返回自引用 canonical 与 `hreflang`。
- 在 Google Search Console 添加 `defu5.top` 的 Domain Property，完成 DNS TXT 验证后提交 `https://www.defu5.top/sitemap.xml`；Bing Webmaster Tools 可直接导入 Search Console 验证或单独添加站点并提交同一 sitemap。
- 部署后检查：`curl -s https://www.defu5.top/sitemap.xml | grep -c '<loc>'` 应为 272；`curl -sI https://www.defu5.top/t/example` 与 `/downloads/<hash>/<file>` 响应应含 `X-Robots-Tag: noindex`。

## 备份、升级与回滚

- 备份前先停止写入，使用 Docker volume backup 工具或宿主机备份系统保存 `mysql-data` 与 `seaweedfs-data` 两个卷；两者都不可缺失。
- 常规升级执行 `git pull` 后运行 `docker compose --env-file .env -f compose.yml up -d --build`。
- 回滚应用代码时切回旧提交并重新执行同一命令。不要在没有 MySQL 备份的情况下回滚到不兼容数据库迁移之前的版本。
- 不要执行 `docker compose down -v`，它会删除持久化的投递元数据和图片。
