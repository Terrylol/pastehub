## MODIFIED Requirements

### Requirement: 提供持久化运行时服务
系统 SHALL 提供可启动的 MySQL 和 Redis 容器配置，并为 MySQL 数据提供持久化存储。应用 MUST 能通过环境配置连接这些服务，而不得将连接凭据硬编码在代码中。生产部署中的 MySQL 和 Redis MUST 仅在内部服务网络上可访问，不得发布到宿主机端口。

#### Scenario: 启动本地基础设施
- **WHEN** 维护者启动项目的基础设施编排
- **THEN** MySQL、Redis 和对象存储服务均可被应用容器或本地应用访问

#### Scenario: 生产部署保护数据服务
- **WHEN** 维护者启动生产 Compose 栈
- **THEN** 应用可通过内部服务名访问 MySQL 和 Redis，且这些服务不在宿主机网络端口监听
