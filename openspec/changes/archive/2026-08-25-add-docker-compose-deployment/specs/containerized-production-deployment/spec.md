## Purpose

让维护者能够通过一套可重复运行的 Docker Compose 配置，在无公网入站端口的主机上安全地部署完整 PasteHub 服务。

## ADDED Requirements

### Requirement: 提供完整的容器化部署栈
系统 SHALL 提供一个单命令可启动的 Compose 部署栈，其中应用服务同时提供网站静态资源和既有 API，MySQL、Redis、对象存储与 Cloudflare Tunnel 作为独立服务运行。应用服务 MUST 通过服务网络名称访问其依赖，而不得要求将数据服务端口发布到宿主机。

#### Scenario: 启动生产栈
- **WHEN** 维护者提供必需的环境变量并启动部署栈
- **THEN** 网站、API、MySQL、Redis、对象存储和 Tunnel 服务均启动，且应用可通过服务网络访问其依赖

### Requirement: 通过 Cloudflare Tunnel 发布最小入口
部署 SHALL 支持将主站域名路由至应用服务，并将独立的对象存储域名路由至 S3 兼容端点。MySQL、Redis 和对象存储管理端点 MUST NOT 通过宿主机发布。

#### Scenario: 用户访问公开服务
- **WHEN** 外部用户访问配置的主站域名
- **THEN** 请求经 Cloudflare Tunnel 到达应用服务，且用户无法通过该部署获得 MySQL 或 Redis 的网络入口

### Requirement: 持久化与可配置的运行时机密
部署 SHALL 为 MySQL 和对象存储数据提供持久化卷。密码、域名、Tunnel 凭据和对象存储凭据 MUST 由未提交的运行时环境配置提供，且示例配置不得包含可用于真实部署的机密。

#### Scenario: 重建应用容器
- **WHEN** 维护者重建或升级应用容器且未删除数据卷
- **THEN** 已保存的投递元数据和对象存储文件仍可供运行中的服务读取
