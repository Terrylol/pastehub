# PasteHub

[打开 PasteHub](https://www.defu5.top/) · [中文界面](https://www.defu5.top/zh/) · [Guides](https://www.defu5.top/guides/) · [Chrome extension](https://www.defu5.top/extension/) · [Userscript](https://www.defu5.top/userscript/)

PasteHub v1.0.0 lets you move text or an image between devices using a QR code, a link or a six-character code. No sign-up. Transfers expire after ten minutes. The server can read what you send, so don't use it for passwords or keys; it does not transfer files.

在电脑上粘贴截图或文字，按 Ctrl / Cmd + Enter 发送。用手机扫码，或在另一台设备上输入六位取件码。选中「仅可查看一次」后，接收者须主动打开，成功后不能再次提取。接收者仍可自行保存副本。服务端可读取内容，请勿发送密码或密钥。

支持 12 种界面语言。在支持安装的浏览器中，可将网站加入主屏幕。发送与提取需要联网，Service Worker 仅缓存离线提示页。

## 发布与验证

- Node 22：`cd frontend && npm ci && npm run build && node scripts/release-check.mjs && npx vitest run && npx vitest run --config vitest.results.config.ts`。
- Java 17：`cd backend && sh mvnw clean package`。生产升级前备份数据库，Flyway V3 添加一次性投递与首次打开字段。
- 可选统计：等 Flyway V3 完成后，在 MySQL 应用库执行一次（不要重复执行） `deploy/stats-mysql.sql`，再设置随机的 `PASTEHUB_STATS_PASSWORD`。不要把生产配置提交到仓库。浏览器端使用本地随机标识估算访客数；汇总项包括来源类别、语言、设备与地区。
- 流量统计默认开启，尊重已关闭的偏好及 DNT/GPC。页面不显示统计开关。随机 ID 仅保留在标签页的 sessionStorage。UV 估算的是独立会话，同一人多次打开可能重复计入。Redis 流量汇总保留 35 天；MySQL 业务计数独立于流量统计。地区估算使用可选的 MaxMind GeoIP `/usr/share/GeoIP/GeoIP.dat`，缺失时显示未知。仅将覆盖写入 X-Forwarded-For 的反向代理加入 `PASTEHUB_TRUSTED_PROXIES`。
- 部署 `frontend/dist` 时保留各语言目录和根目录 `sw.js`。反向代理优先查找语言目录的 index.html，对 `/t/*`、`/created/*`、`/expired`、`/api/*` 和图片存储响应设置 `X-Robots-Tag: noindex` 与 `Cache-Control: no-store`。自托管需替换默认站点域名。

## 项目结构

- `frontend/`：Vue 3 + TypeScript + Vite
- `backend/`：Spring Boot + Java 17 基线（可升级至 Java 21）
- `infra/`：本地 MySQL、Redis、SeaweedFS
- `产品方案书.md` / `技术方案.md`：产品与技术设计

## 本地启动

```bash
# 终端 1：基础设施
docker compose -f infra/docker-compose.yml up -d

# 终端 2：后端
cd backend && ./mvnw spring-boot:run

# 终端 3：前端
cd frontend && npm install && npm run dev
```

前端开发服务器会把 `/api` 代理到 `http://localhost:8080`。可用 `GET /api/v1/status` 检查后端状态。

## 生产运行配置

生产环境使用 MySQL 保存投递元数据，并使用 Redis 对匿名写入接口限流。启动后端时设置：

```bash
SPRING_PROFILES_ACTIVE=prod \
PASTEHUB_DB_URL='jdbc:mysql://mysql:3306/pastehub' \
PASTEHUB_DB_USERNAME=pastehub \
PASTEHUB_DB_PASSWORD='请使用安全密码' \
PASTEHUB_REDIS_HOST=redis \
PASTEHUB_RATE_LIMIT_ENABLED=true \
./mvnw spring-boot:run
```

默认固定窗口为 60 秒：文本创建 10 次、图片初始化 10 次、图片发布 20 次、删除 20 次（均按 IP）。可用 `PASTEHUB_RATE_LIMIT_*` 覆盖阈值和窗口。超限返回 `429 RATE_LIMITED` 与 `Retry-After`。

默认不信任 `X-Forwarded-For`。只有反向代理的直连地址配置到 `PASTEHUB_TRUSTED_PROXIES`（逗号分隔）后，系统才会使用其转发的客户端 IP。

## 当前状态

已完成文本与图片临时投递 MVP；当前正在按 OpenSpec 完成 MySQL 持久化与 Redis IP 限流变更。
