# kestra-overlay

面向独立扩展功能集的 Kestra 公共宿主。镜像提供后端引擎、API、原生 Web UI、
内置 OAuth2/OIDC、OAuth2-only MCP 及公开扩展机制，不承载具体扩展的业务模型。
`no-plugins` 镜像不预装任务插件或外部扩展 jar，由部署方选择并挂载正式产物。

`kestra-plugin-rbac` 是当前已接入的授权扩展，不是所有扩展的模板或必选依赖。
下文 `io.kestra.webserver.rbac`、应用组和授权开关属于对应能力的公开契约；
非授权扩展不需要实现这些接口，也不能因装载 jar 自动取得业务权限。

| 目标 | 阅读入口 |
|---|---|
| 部署宿主、首次安装与登录 | [部署镜像](#部署镜像) |
| 开发或接入新扩展功能集 | [通用扩展接入指南](#通用扩展接入指南) |
| 接入 OIDC 或 MCP | [协议接入与客户端步骤](docs/host-deployment.md#外部应用使用-oidc) |
| 接入授权或独立管理 UI | [扩展契约](#扩展契约)及对应能力文档 |
| 升级上游与运行宿主验收 | [上游版本升级与本地镜像验收](#上游版本升级与本地镜像验收) |

宿主登记与实际消费见[当前宿主扩展清单](#当前宿主扩展清单)；部署侧组合清单见根仓
[`docs/extensions.md`](https://github.com/ai-specs/kestra-monorepo/blob/main/docs/extensions.md)。
该清单不是宿主业务契约；扩展的详细行为、配置和验收仍以扩展仓自己的公开文档为准。

## 部署镜像

从[正式宿主证据](docs/host-release-status.md)取得精确镜像 digest，设置 `KESTRA_IMAGE`，
按[完整 Compose 示例](docs/host-deployment.md#compose-示例内置-oidc--ui)准备数据库、
`/app/storage` 持久卷与固定的 `KESTRA_OIDC_UI_CLIENT_SECRET`。私有 GHCR 拉取需要包访问权限。
镜像支持 `linux/amd64` 和 `linux/arm64`。

首次访问 `/ui/`：空安装进入 `/oidc/setup`；也可以通过 bootstrap 环境变量创建首个账号。
没有默认账号或默认密码。已有安装必须保留数据库与安装凭据；修改 bootstrap 不会覆盖已有账号。
配置变更使用 Compose 更新容器；只替换 jar 也必须重启容器中的 JVM 才能装载。
完整部署配置、首装、OIDC 与 MCP 步骤见[部署指南](docs/host-deployment.md)。

## 通用扩展接入指南

先选择宿主已经提供的通道，再定义扩展业务；不要为每个功能集复制宿主补丁或
默认依赖 RBAC。通道机制及限制见 [扩展机制](docs/extension-mechanisms.md)。

| 扩展形态 | 接入方式 | 限制 |
|---|---|---|
| Kestra 任务、触发器、Runner 插件 | 部署挂载 `/app/plugins` 并重启 JVM | 不用于发现宿主 HTTP Controller/Filter 等应用 bean |
| 应用 classpath 扩展 | `extensions.tsv` 登记文件名，宿主构建注入 manifest `Class-Path`；部署挂载 `/app/libs/<约定文件名>.jar` | 必须选择已发布且包含该条目的宿主；不是任意 jar 自动扫描 |
| 独立管理页面 | 已装载扩展通过 `UiExtensionProviderV1` 描述资源，消费正式镜像内 UI SDK | 页面业务、存储、授权及自身浏览器验收归扩展仓 |
| 独立进程或服务 | 自有仓发布镜像，由部署仓组合 | 不进入宿主镜像或 `extensions.tsv` |

classpath 注册表登记 `kestra-rbac-authorizer` 与 `kestra-amis-apps`；前者是授权能力的约定文件名，
不是所有扩展必须共用的名称。其他 classpath 扩展必须先登记自己的条目并通过
宿主发布门；不能只把新 jar 放进 `/app/libs` 就宣称应用 bean 已装载。普通插件
和独立服务不得为了形式统一而加入 classpath。

### 当前宿主扩展清单

| 扩展功能集 | 约定文件名/通道 | 详细说明 |
|---|---|---|
| [RBAC / 应用组授权](https://github.com/ai-specs/kestra-plugin-rbac) | `kestra-rbac-authorizer.jar` / `/app/libs` classpath | 见 `kestra-plugin-rbac` 的 README；应用组、scope、策略和管理页面不属于 overlay |
| [AMIS 应用](https://github.com/ai-specs/kestra-plugin-amis-apps) | `kestra-amis-apps.jar` / `/app/libs` classpath | 实际消费通用 HTTP、偏好 descriptor、执行服务与 Flow 文件读取；schema、页面/API 声明及业务执行准备归扩展仓 |

清单说明宿主登记与实际消费，不替代扩展 CI 或部署组合验收。新扩展必须先完成宿主
契约接收、独立 CI、正式产物和部署组合验收，再加入清单。

独立扩展的接入与发布顺序：

1. 扩展仓公开其功能、所需 SPI/SDK 版本、配置、产物名称、数据与生命周期边界。
   业务 CRUD、存储、权限模型和页面归该仓，不进入 overlay。
2. 优先消费现有正式机制。确有宿主缺口时，在本仓所属能力文档记录消费项目、
   实际失败、现有机制不足、最小契约、兼容与安全语义及独立探针，接收后再实施。
3. 宿主独立构建、通过全部适用 CI 并发布镜像；新增注册条目只注入元数据，
   不读取、构建或打包消费仓 jar。扩展从已发布镜像取得编译依赖与 SDK，不使用
   相邻源码、开发验证树或候选产物。
4. 扩展独立编译并通过自身业务、安全及适用 UI 门，发布 jar/镜像和宿主输入
   provenance。部署仓固定镜像 digest、扩展版本及 hash，执行真实组合验收。
5. 新增或升级扩展必须检查无扩展、启用该扩展及与其他已启用扩展组合的行为。
   宿主探针只证明公开机制；RBAC 的正式组合报告也不能证明其他扩展已经可用。

已有授权接口、账号目录和管理页面的具体契约见下方对应章节。选择适用契约即可，
不要将应用组、scope 或 RBAC 的初始化和开关当作所有扩展的统一业务模型。

## 公开机制索引

| 机制 | 完整说明 | 机制依据 |
|---|---|---|
| 部署、首装、OIDC 与 MCP | [部署指南](docs/host-deployment.md) | [OIDC](docs/r-oidc-server.md)、[MCP](docs/mcp-oauth-integration.md) |
| HTTP、classpath、授权 SPI、账号目录、UI SDK、凭据 CLI | [扩展契约](docs/host-extension-contracts.md) | [扩展机制](docs/extension-mechanisms.md) |
| 应用组只读协议、ID 查询域、Flow 列表/详情有限能力 | [授权与协议契约](docs/host-authorization-contracts.md) | [R-EE-RBAC](docs/r-ee-rbac.md) |
| 执行服务、偏好 descriptor、状态传播、Flow 单文件读取 | [维护与执行服务契约](docs/host-maintenance.md) | [扩展机制](docs/extension-mechanisms.md) |
| 能力归属和需求接收 | [OSS/EE 差异表](docs/oss-ee-gap.md) | [patch 总账](patches/manifest.tsv) |

## 上游 v2.0.13 升级与发布入口

当前 [BASE](patches/BASE) 为 `v2.0.13` / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe`。
本次核对的正式宿主为 `31b4a788e315ae9e95d9cfd0c1a8f7b2c05a9f56`，
[CI 48484703872](https://github.com/ai-specs/kestra-overlay/actions/runs/48484703872) 五个作业成功，
镜像已推广。精确 digest、核对方式与限制见[正式宿主证据](docs/host-release-status.md)。
该运行不称为此后的最新 CI。实际为 71 个 patch；本提交按维护者裁决收窄 0399，
移除 AI 会话循环内的 RBAC 改造，见 [AI 范围裁决](docs/ai-scope-and-tool-authorization.md)。

## 维护构建与升级入口

维护者先读 [AGENTS.md](AGENTS.md)。源码由 [BASE](patches/BASE) 与
[manifest](patches/manifest.tsv) 固定；基础镜像由 [IMAGE_BASE](patches/IMAGE_BASE) 独立固定。
独立构建入口为 [build.sh](scripts/build.sh)，完整本地门为 [local-ci.sh](scripts/local-ci.sh)。
接收、测试与发布要求见 AGENTS.md 第 2–6 节。升级必须按
[上游升级规则](docs/upstream-upgrade-agent.md)逐补丁裁决；宿主发布后插件再消费正式输入。
既有 PostgreSQL 的隔离验收输入见[本地镜像验收](docs/host-maintenance.md#上游版本升级与本地镜像验收)。

## 历史记录

旧发布、本地候选和调查阶段见[README 历史记录](docs/readme-history.md)。
已实现状态按[正式宿主证据](docs/host-release-status.md)阅读；未支持范围仍保留在所属能力文档。

## 旧章节链接

以下标题兼容原 README 锚点，完整说明已迁入专门文档。

### 通用 HTTP 扩展契约 V1（REQ-0410）

详见[完整说明](docs/host-extension-contracts.md#通用-http-扩展契约-v1req-0410)。

### 下载

详见[完整说明](docs/host-deployment.md#下载)。

### 首次安装和登录

详见[完整说明](docs/host-deployment.md#首次安装和登录)。

### compose 示例（内置 OIDC + UI）

详见[完整说明](docs/host-deployment.md#compose-示例内置-oidc--ui)。

### 首次安装：网页引导或环境变量

详见[完整说明](docs/host-deployment.md#首次安装网页引导或环境变量)。

### 外部应用使用 OIDC

详见[完整说明](docs/host-deployment.md#外部应用使用-oidc)。

### MCP 客户端使用 OAuth2

详见[完整说明](docs/host-deployment.md#mcp-客户端使用-oauth2)。

#### MCP 地址和 flow 工具

详见[完整说明](docs/host-deployment.md#mcp-地址和-flow-工具)。

## 扩展契约

详见[完整说明](docs/host-extension-contracts.md#扩展契约)。

### 插件

详见[完整说明](docs/host-extension-contracts.md#插件)。

### 外部授权扩展

详见[完整说明](docs/host-extension-contracts.md#外部授权扩展)。

### 完整授权评估生命周期

详见[完整说明](docs/host-extension-contracts.md#完整授权评估生命周期)。

### OIDC 登录账号目录

详见[完整说明](docs/host-extension-contracts.md#oidc-登录账号目录)。

### 独立管理页面

详见[完整说明](docs/host-extension-contracts.md#独立管理页面)。

### 独立仓消费边界

详见[完整说明](docs/host-extension-contracts.md#独立仓消费边界)。

### 配置与边界

详见[完整说明](docs/host-extension-contracts.md#配置与边界)。

## 更多

详见[完整说明](docs/host-extension-contracts.md#更多)。

### 账号与 client 凭据（REQ-0380–0382）

详见[完整说明](docs/host-extension-contracts.md#账号与-client-凭据req-03800382)。

#### 受限维护 CLI

详见[完整说明](docs/host-extension-contracts.md#受限维护-cli)。

## 应用组协议契约

详见[完整说明](docs/host-authorization-contracts.md#应用组协议契约)。

### ID 查询域的首版适配范围

详见[完整说明](docs/host-authorization-contracts.md#id-查询域的首版适配范围)。

### Flow 列表有限执行能力（REQ-0404a）

详见[完整说明](docs/host-authorization-contracts.md#flow-列表有限执行能力req-0404a)。

### Flow 详情有限能力（REQ-0404b）

详见[完整说明](docs/host-authorization-contracts.md#flow-详情有限能力req-0404b)。

## 上游版本升级与本地镜像验收

详见[完整说明](docs/host-maintenance.md#上游版本升级与本地镜像验收)。

### 执行服务的公开方法子集

详见[完整说明](docs/host-maintenance.md#执行服务的公开方法子集)。

### 独立文档的 UI SDK 偏好 descriptor

详见[完整说明](docs/host-maintenance.md#独立文档的-ui-sdk-偏好-descriptor)。

### Webhook 执行状态传播 V1（REQ-0413）

详见[完整说明](docs/host-maintenance.md#webhook-执行状态传播-v1req-0413)。

### Flow 授权的单文件只读 API V1（REQ-0414）

详见[完整说明](docs/host-maintenance.md#flow-授权的单文件只读-api-v1req-0414)。

### REQ-0415：会话依赖503的原生ProblemDetail回归（未发布）

详见[完整说明](docs/host-maintenance.md#req-0415会话依赖503的原生problemdetail回归未发布)。
