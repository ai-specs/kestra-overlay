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
| 接入 OIDC 或 MCP | 下方外部应用、MCP 客户端章节 |
| 接入授权或独立管理 UI | [扩展契约](#扩展契约)及对应能力文档 |
| 升级上游与运行宿主验收 | [上游版本升级与本地镜像验收](#上游版本升级与本地镜像验收) |

宿主侧当前已接入扩展的简要清单见根仓
[`docs/extensions.md`](https://github.com/ai-specs/kestra-monorepo/blob/main/docs/extensions.md)。
该清单不是宿主业务契约；扩展的详细行为、配置和验收仍以扩展仓自己的公开文档为准。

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
| RBAC / 应用组授权 | `kestra-rbac-authorizer.jar` / `/app/libs` classpath | 见 `kestra-plugin-rbac` 的 README；应用组、scope、策略和管理页面不属于 overlay |

### 通用 HTTP 扩展契约 V1（REQ-0410）

该通道由正式发布的 overlay 镜像提供。消费方必须使用包含该契约并通过成功 CI 的精确镜像
digest；源码、候选镜像或本地缓存标签不能作为编译输入。

公开类型为 `io.kestra.webserver.rbac.HttpExtensionRouteProviderV1`：

```java
int CONTRACT_VERSION = 1;
String id();
Optional<Target> match(HttpMethod method, String rawPath);
Publisher<MutableHttpResponse<?>> handle(HttpRequest<?> request, Target target);
record Target(String namespace, boolean documentReturn) {}
```

`match` 必须是纯 metadata（元数据）匹配：不得读取请求体、Flow、schema、数据库、队列或
授权状态。它必须使用原始路径，拒绝编码分隔符、反斜杠、双斜杠、分号和完整路径段 `.`/`..`；
合法的 `a.b`、`a..b` 段必须保留。provider ID 是入口能力 ID，不是业务实体名。多个 provider
同时匹配同一请求时宿主失败关闭；零匹配继续原生链。原生 `MethodBasedRouteMatch`、静态资源、
`api`、`ui`、`ui-extensions`、`oidc`、`.well-known`、`ping`、`swagger`、`static`、`oauth`、
健康检查、监控、根路径和 favicon 保留原生优先。

匹配到扩展后，宿主先要求生产认证，再对写请求复用现有 `CsrfTokenFilter.csrfFilter`；缺少
CSRF bean 或校验异常时失败关闭。独立 HTML 可以直接注入 Micronaut 标准
`CsrfTokenGenerator`/`CsrfTokenValidator`，生成同源 cookie 和 `X-CSRF-TOKEN`，不得依赖先访问
`/ui` 或调用 `UiIndexService` 拼宿主 HTML。模式 A 保留认证、CSRF 和原生路由；模式 B 还必须
启用 typed/evaluation 且 provider 唯一，否则扩展请求拒绝。无 provider 时宿主原生行为不变。

首门使用现有 `TypedAuthorization.Operation`：`Resource.EXTENSION_ROUTE`、`Action.EXECUTE`、
provider ID 作为 `resourceId`，namespace 使用既有 `QueryDomain`。宿主通过现有
`TypedAuthorizationGate.boundary/authorize` 管理开始、完成、异常和取消清理，并传递
`AuthorizationInvocationContext`；拒绝发生在任何 Flow/schema/业务查询前。`documentReturn=true`
只允许唯一 provider 匹配的同源安全 GET 文档参与 OIDC prior-login 书签；API、资产和错误 provider
不保存书签。原有 `/ui` safe 规则、cookie 取回、范围验证、编码检查和撤销清理保持不变。

Flow 查找、Flow 执行、AMIS schema、页面/API 声明和业务 trigger 不属于宿主契约。消费方必须先
通过独立 CI 编译和测试，再使用正式镜像与正式 jar 进行部署组合验收。

这是当前已发布输入的简要清单，不是未来扩展的预先注册。新扩展必须先完成宿主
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

## 上游 v2.0.13 升级与发布入口

当前源码 BASE 为 v2.0.13 / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe`。
源码升级不等于正式发布。只有对应最终提交的全部必需 CI、镜像推广及报告审计成功后，
该提交的镜像才可作为独立扩展的正式编译输入。正式镜像 digest 从该次成功 workflow 的
发布产物取得，由消费仓固定；本机候选 tag 不可替代正式产物。

本次保留全部 63 个需求补丁。认证入口保留上游 tenant guard，扩展菜单与路由保留上游
AI 开关，AI 工具派发同时执行既有授权与上游新增结果预算检查。宿主 UI 精确单元门为
160 项：原 154 项及 Playground readyToStart/reuse 新增 6 项，不减少原断言。
工具结果预算的新增拒绝回归进入后端精确门。Playground 的生产交互仍须在正式模式
A/B 中实际验证，不以源码包含或单元通过宣布缺陷修复。

部署顺序保持正式宿主→独立插件→部署组合；固定基础镜像仍由 `patches/IMAGE_BASE`
单独约束。升级工具与交付前文档检查见 [上游升级规则](docs/upstream-upgrade-agent.md)。

## 历史记录

旧版本发布、候选契约与阶段测试已归档到 [README 历史记录](docs/readme-history.md)。
这些记录不能替代当前所选版本的公开契约和发布证据。

这是面向第三方独立扩展项目的 Kestra 增强镜像。
本文说明如何部署镜像、接入 OIDC、接入 MCP，以及挂载扩展。

本分支构建目标基于 **Kestra OSS v2.0.13**，提供后端引擎、API、Web UI、内置 OAuth2/OIDC
及 OAuth2-only MCP。`no-plugins` 变体不预装插件或外部扩展 jar，由部署方控制插件集。

| 你的使用场景 | 从哪里开始 |
|---|---|
| 部署 Kestra 并使用 Web UI | 下方 Compose 示例与首次安装说明 |
| 无人值守部署，启动时创建账号 | 首次安装环境变量 |
| MCP 客户端连接并执行 flow 工具 | MCP 客户端接入与 flow 工具 |
| 自己的应用使用内置 IdP | 外部应用使用 OIDC |
| 增加任务、触发器或 Runner 插件 | 插件与外部授权扩展 |
| 开发外部细粒度授权组件 | 下方 classpath jar 与授权 SPI 契约 |

## 部署镜像

本镜像的 OIDC 模式使用 OAuth2/OIDC。
UI 登录、刷新和退出都使用 OIDC。
未登录用户访问受保护页面时，镜像跳转到 `/oauth/login/kestra`。

### 下载

镜像发布在 GHCR **私有包**：先登录，再拉取——

```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u <github-username> --password-stdin
docker pull "${KESTRA_IMAGE:?Set the verified published overlay image digest}"
```

`GITHUB_TOKEN` 需要 `read:packages` 权限（GitHub → Settings → Developer settings →
Personal access tokens → Fine-grained / Classic 均可）。无凭据匿名拉取会被拒绝（403），
这是预期行为。

`KESTRA_IMAGE` 必须是最终提交成功发布产物中的完整镜像 digest，由部署方固定。
不得从上方历史发布记录推断 v2.0.13 已发布，也不得使用本地候选作为正式插件输入。

**访问模型**：本仓库与 GHCR 包同为私有且互相关联——能读到本 README 的 GitHub 账号
（仓库协作者）即拥有镜像拉取权限，用自己的 PAT 登录即可，无需单独申请凭据。

多架构：镜像提供 `linux/amd64` 与 `linux/arm64`。

### 首次安装和登录

镜像内置 OIDC 服务器和用户目录。
镜像不提供默认账号和默认密码。
空数据库首次访问 `/ui/` 时，页面会打开 `/oidc/setup`。
你可以在页面中创建第一个用户，也可以使用环境变量完成初始化。
两种方式都不需要手工执行 SQL。

### compose 示例（内置 OIDC + UI）

下例用于本机 `http://localhost:8080`。启动前设置部署方生成的
`KESTRA_OIDC_UI_CLIENT_SECRET`；首次初始化会自动按配置注册 UI client。
生产部署同时更换公开 URL/issuer；首次注册的精确回调由 issuer 与客户端名称推导。
公开 issuer 必须可被用户和消费应用访问。数据库密码也由部署方设置。

```yaml
services:
  postgres:
    image: postgres:18
    environment:
      POSTGRES_DB: kestra
      POSTGRES_USER: kestra
      POSTGRES_PASSWORD: k3str4
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -d kestra -U kestra"]
      interval: 10s
      retries: 10

  kestra:
    image: "${KESTRA_IMAGE:?Set the verified published overlay image digest}"
    command: server standalone
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - kestra-data:/app/storage
      - ./plugins:/app/plugins   # 插件 jar（重启生效）
    environment:
      KESTRA_OIDC_UI_CLIENT_SECRET: "${KESTRA_OIDC_UI_CLIENT_SECRET:?Set a UI client secret}"
      KESTRA_OIDC_BOOTSTRAP_USERNAME: "${KESTRA_OIDC_BOOTSTRAP_USERNAME:-}"
      KESTRA_OIDC_BOOTSTRAP_PASSWORD: "${KESTRA_OIDC_BOOTSTRAP_PASSWORD:-}"
      KESTRA_OIDC_BOOTSTRAP_EMAIL: "${KESTRA_OIDC_BOOTSTRAP_EMAIL:-}"
      KESTRA_OIDC_BOOTSTRAP_NAME: "${KESTRA_OIDC_BOOTSTRAP_NAME:-}"
      KESTRA_OIDC_SETUP_ALLOWED: "${KESTRA_OIDC_SETUP_ALLOWED:-true}"
      KESTRA_CONFIGURATION: |
        datasources:
          postgres:
            url: jdbc:postgresql://postgres:5432/kestra
            driverClassName: org.postgresql.Driver
            username: kestra
            password: k3str4
        kestra:
          repository:
            type: postgres
          storage:
            type: local
            local:
              base-path: "/app/storage"
          queue:
            type: postgres
          url: http://localhost:8080/
          plugins:
            auto-install:
              enabled: false   # 加固基线：静态插件集
          oidc:
            enabled: true
            issuer: http://localhost:8080
        micronaut:
          security:
            enabled: true
            authentication: idtoken
            filter:
              enabled: true
            redirect:
              prior-to-login: true
              login-success: /ui/
              login-failure: /oidc/login?error=1
              unauthorized:
                url: /oauth/login/kestra
            intercept-url-map:
              - pattern: /oidc/**
                access: [isAnonymous()]
              - pattern: /.well-known/**
                access: [isAnonymous()]
              - pattern: /oauth/**
                access: [isAnonymous()]
              - pattern: /ping
                access: [isAnonymous()]
              - pattern: /ui/assets/**
                access: [isAnonymous()]
              - pattern: /ui/manifest.webmanifest
                access: [isAnonymous()]
              - pattern: /favicon.ico
                access: [isAnonymous()]
              - pattern: /api/v1/configs/login
                access: [isAnonymous()]
              - pattern: /**
                access: [isAuthenticated()]
            oauth2:
              clients:
                kestra:
                  client-id: kestra-ui
                  client-secret: $${KESTRA_OIDC_UI_CLIENT_SECRET}
                  scopes: [openid, profile, email]
                  openid:
                    issuer: http://localhost:8080
                    token:
                      url: http://localhost:8080/oidc/token
                    jwks-uri: http://localhost:8080/oidc/jwks
                    end-session:
                      enabled: false
    ports:
      - "8080:8080"

volumes:
  kestra-data:
```

运行说明：

启用 RBAC 时，站点图标仅对规范 `/favicon.ico` 的 GET/HEAD 使用公开静态资源判定：
必须没有业务方法路由覆盖，且实际静态解析指向镜像内 `root/favicon.ico`。错误或缺失
映射、写方法、编码/穿越路径仍拒绝。匿名、退出、零授权与失效会话可读取图标，不因此
获得业务 API 权限；部署保留上方精确匿名规则，不扩大其他路径的认证范围。
此契约必须对应提交 CI 与正式镜像推广成功后消费，不代表外部扩展或部署组合已验收。

- **认证**：首次访问 `/ui/` 时完成安装引导，或使用初始化环境变量跳过表单。
  初始化完成后，使用创建的账号登录。
- 主端口 **8080**（API 与 Web UI，入口 `/ui/`）。**8081** 是 management
  端点：缺省不暴露、**无鉴权**，仅开发用途。
- 配置只经 `KESTRA_CONFIGURATION` 环境变量进入；改配置、加插件、挂 jar 都**需重启**。
- 无预装插件：需要插件走 `./plugins` 挂载（重启）或运行期 API 安装（需 `auto-install.enabled: true`）。

### 首次安装：网页引导或环境变量

**首个账号事务参与者（REQ-0390）**：启用 RBAC 与应用组模式时，
真正空安装要求唯一 `io.kestra.webserver.oidc.OidcInitialAccountParticipantV1`。
宿主在标准账号写入前调用 `initialize(Connection, InitialAccount)`；上下文仅含
issuer、installationId、configuredLoginClientId、subject。扩展用借用连接建立自己的
目录及 typed grants，不提交、回滚、关闭连接或产生外部副作用。表单和 bootstrap 共用
同一事务；既有安装/用户不补授。关闭 RBAC 不调用。

缺少或重复组件时 setup 显示等待提示并阻止创建账号。扩展须放在约定的
`/app/libs/kestra-rbac-authorizer.jar`，带兼容的 Micronaut bean 索引；文件存在不代表
已经装载。补放后由部署方执行 `docker compose restart kestra`，页面退避等待服务恢复
并重新取得 CSRF；正常带 jar 启动首装无需重启。页面不保存密码或自动重新提交。
应用组模式自动为配置的 UI OAuth2 client 追加 selector，保留显式其他 scopes，不改变
外部 client 或模式 A；下方手工 scopes 示例仍可使用，不要求手工追加。

锁顺序：协议安全锁 → 首装锁 → 扩展目录/策略锁 → 标准身份行锁；READ_COMMITTED。
receipt 在所有数据库写入成功后、commit 前创建。创建前确认回滚的失败可以重新提交；
部分文件、损坏或提交结果未知仍锁存，不自动删凭据。非英文文案已按维护者本轮例外
直接编写，并通过完整翻译检查；中英共用浏览器21项实际文案与交互已通过。对应提交CI
及正式发布状态必须按所选版本核对；历史本地门不代表 v2.0.13 已发布。正式镜像
推广前，本地候选不能作为插件正式编译输入。见能力文档同日接收节。

首次引导使用双凭据：数据库安装身份与 `/app/storage/.oidc-installation`
共同决定状态，删除单一标记不能重新开放；异常失败关闭。凭据卷须持久化。

网页方式：设置 `KESTRA_OIDC_UI_CLIENT_SECRET`，`docker compose up -d` 后访问 `/ui/`。
空目录进入 `/oidc/setup`，填写用户名、密码（至少 8 字符，最多 72 UTF-8 字节）；
显示名、邮箱可选。提交成功后创建账号、安全密码凭据与 UI client，再进入 OIDC 登录。
首个用户具有 `admin` 角色声明；细粒度 RBAC 仍由独立授权能力提供，不能将声明当作已交付 RBAC。

无人值守方式：在启动镜像时加载这些环境变量（上例 compose 已接入）：

也可以直接在 compose 的 `kestra.environment` 中填值，无需 `export` 或执行 `psql`。
将下列字段合并到上面的完整服务配置（保留 `KESTRA_CONFIGURATION`）：

```yaml
services:
  kestra:
    environment:
      KESTRA_OIDC_UI_CLIENT_SECRET: "replace-with-your-generated-client-secret"
      KESTRA_OIDC_BOOTSTRAP_USERNAME: "your-login-name"
      KESTRA_OIDC_BOOTSTRAP_PASSWORD: "choose-your-own-password"
      KESTRA_OIDC_BOOTSTRAP_EMAIL: "you@example.org"
      KESTRA_OIDC_BOOTSTRAP_NAME: "Your Name"
      KESTRA_OIDC_SETUP_ALLOWED: "false"
```

然后只需 `docker compose up -d` 和访问 `/ui/`。镜像自身使用生产初始化服务执行
镜像使用这些字段创建用户、登录凭据、UI client 和安装状态。
镜像不会执行部署方提供的 SQL。
环境变量只跳过安装表单，不跳过登录。

| 环境变量 | 用途 |
|---|---|
| `KESTRA_OIDC_BOOTSTRAP_USERNAME` | 首个 OIDC 登录名。必须与密码一起提供。 |
| `KESTRA_OIDC_BOOTSTRAP_PASSWORD` | 首次密码；服务端安全保存，不保存明文用户密码 |
| `KESTRA_OIDC_BOOTSTRAP_EMAIL` | 可选邮箱 |
| `KESTRA_OIDC_BOOTSTRAP_NAME` | 可选显示名，缺省使用登录名 |
| `KESTRA_OIDC_UI_CLIENT_SECRET` | UI client secret。网页引导和无人值守初始化都需要。 |
| `KESTRA_OIDC_SETUP_ALLOWED` | 设为 `false` 时封闭网页首次安装；环境变量初始化仍可用，适合无人值守部署 |

```bash
export KESTRA_OIDC_UI_CLIENT_SECRET="$(openssl rand -hex 32)"
export KESTRA_OIDC_BOOTSTRAP_USERNAME='your-login-name'
export KESTRA_OIDC_BOOTSTRAP_PASSWORD='choose-your-own-password'
export KESTRA_OIDC_BOOTSTRAP_EMAIL='you@example.org'
export KESTRA_OIDC_BOOTSTRAP_NAME='Your Name'
docker compose up -d
```

初始化在首次访问 UI/OIDC 客户端入口时执行；提供环境变量后直接进入登录，不显示安装表单。
首次事务原子创建用户、凭据、UI client 与完成标记；并发安装只允许一次成功。
重启或改 bootstrap 环境变量不会覆盖已有密码/client。完成后 `/oidc/setup` GET/POST
返回 404，删除用户也不会重新开放匿名引导；账号恢复请使用部署方的备份流程。
已有用户部署首次升级保留账号，并关闭引导；若同名 client 与配置冲突，初始化拒绝，
不静默覆盖 secret/回调。不要在后续启动时随机重生成已经注册的 UI secret。

安装身份还保存在独立文件 `/app/storage/.oidc-installation`（权限 `0600`），须保留
示例 `kestra-data` 持久卷；多实例共享同一安装凭据，或由部署侧同步同一可信凭据。
可通过 `kestra.oidc.bootstrap.receipt-path` 指定其他持久化路径。
数据库标记删除时，文件锁存仍阻止 setup 和环境变量重建；文件删除时，数据库只恢复
原身份文件，不创建账号；身份不一致、损坏/符号链接/公开权限时拒绝初始化（500）。
初始化中断留下文件但没有数据库完成记录时也拒绝重试，避免再次激活；管理员须从可信
备份核对和恢复安装身份，不使用删除标记的方式重新安装。
在控制数据库与持久卷的管理权限之外，可进一步在部署配置中设置
`KESTRA_OIDC_SETUP_ALLOWED=false`，防止网页首装暴露。镜像不能判断有权同时重置数据库、
凭据卷和部署配置的管理员是否在重装；这些权限属于部署信任边界。

下例 client 配置名为 `kestra`，client ID 为 `kestra-ui`，精确回调为
`http://localhost:8080/oauth/callback/kestra`。自定义客户端配置名称时设置
`kestra.oidc.bootstrap.client-name`，同时对齐 unauthorized URL 与 callback 路径。

### 外部应用使用 OIDC

外部应用可以使用本镜像的 OIDC 服务登录用户。
应用需要 issuer、client ID、client secret、redirect URI 和申请的 scope。
授权端点、token 端点、JWKS 端点和 userinfo 端点来自 OIDC discovery。
每个应用使用独立的 client 和 redirect URI。
不要复用 UI client。

应用使用 Authorization Code 和 PKCE S256。
应用使用 access token 访问 API。
ID token 只用于确认用户身份，不用于调用 MCP。

### MCP 客户端使用 OAuth2

MCP 接入提供用户归属、consent、resource Bearer、复合 scope、OAuth-only、
owner 管理和共享注册限速。
外部 RBAC 扩展未包含在本镜像中，因此当前不能宣称具体 flow 或 namespace 数据隔离。
客户端先动态注册取得短期待绑定 client_id，再打开浏览器。
用户登录并同意后，client 绑定该用户。
之后签发的 token 使用该用户身份。
拒绝申请会删除 pending client，未确认的申请会过期清理。
正式 client 不在用户之间共享。

MCP 能力 scope 按资源大类区分 read、write 和 delete。
write 不包含 delete。
当前 scope 是 `mcp:flows:read` 和 `mcp:executions:write`。
用户可以在授权页收窄 scope。
外部 RBAC 启用后，MCP 工具执行的资源操作还必须通过 REST 使用的细粒度授权。

管理界面的 MCP 编辑页在 OAuth 模式下显示“由本实例内置 OIDC 服务器保护”。
页面不要求选择外部 OIDC provider。
PWA 安装提示不会覆盖管理页面的操作控件。

支持 RFC7591 动态 **public client** 注册，适用于公开 MCP、桌面及浏览器客户端：
`token_endpoint_auth_method=none`，不生成 client secret，授权码流强制 PKCE S256。
在 `KESTRA_CONFIGURATION` 中设置并重启：

```yaml
kestra:
  oidc:
    registration:
      enabled: true
      max-clients: 1000
```

默认关闭；启用后 discovery 发布 `registration_endpoint`。须先完成生产首次安装。
使用 README 的 `/oidc/**` 匿名规则时注册无需预共享凭据；部署侧应限制注册请求速率。
`max-clients` 是全部 client 的上限（含首装 UI client），并发注册不能突破；达到上限
返回 429；pending 额度与请求速率超限也返回 429，数据库故障返回 503。
服务端不抓取客户端提供的 URL，仅保存校验后的回调元数据。

```bash
curl --fail-with-body -X POST 'http://localhost:8080/oidc/register' \
  -H 'Content-Type: application/json' \
  -d '{"redirect_uris":["http://127.0.0.1:9999/callback"],"token_endpoint_auth_method":"none","grant_types":["authorization_code","refresh_token"],"response_types":["code"],"scope":"openid profile email","client_name":"Public OAuth client"}'
```

成功返回 201、随机临时 `client_id` 和确认的元数据，无 `client_secret`；记录为pending，
默认30分钟过期，未确认不能换token。登录consent原子绑定owner后才成为正式client；
拒绝删除pending，过期须重新注册。消费方保存有效client ID，
每次授权生成新的 verifier/challenge，携带 state/nonce；使用精确注册的回调换 token，
提交 `client_id`、code 和 `code_verifier`，不提交 secret。只允许 HTTPS 回调或 loopback
HTTP（localhost/127.0.0.1/[::1]），禁止 fragment、userinfo、通配符和非 loopback HTTP。
当前仅public授权码/refresh注册；已提供下述owner list/detail/revoke/delete管理，
不是RFC7592注册管理协议，不提供client元数据更新接口。

MCP 只接受 resource-bound access token。
未启用 OIDC 时，MCP 不可用。普通 REST 认证保留默认行为。
MCP 协议使用 Streamable HTTP。
不声称外部GUI兼容。`kestra.url`是公开资源基址，不从Host/Forwarded推导。
首装自动创建的MCP server id为`default`，地址为`${kestra.url}/api/v1/main/mcp/default`
（基址末尾斜线只保留一个）；`kestra`是默认OAuth客户端配置name，不是MCP server id。
管理API `/api/v1/main/mcp-servers/default` 可核对存在/disabled状态；disabled=true必须
由认证管理API启用后才可连接，空库未创建McpToolTrigger flow时tools/list为空。
客户端先读取401 WWW-Authenticate中的resource_metadata，再取JSON.resource作为
authorize/token的resource；不可用基址、无tenant路径或自行猜`kestra`别名替代。
`kestra.oidc.mcp-scopes`限定可授权能力（默认上述两项）；`kestra.mcp.execution.enabled=false`
关闭执行。pending TTL为`registration.pending-ttl-minutes`（1–120，默认30），
`max-pending-clients`默认100、`max-clients`默认1000、`max-clients-per-user`默认20。
`kestra.oidc.registration.requests-per-minute`默认60，是共享数据库hard ceiling；
IP/可信入口限速仍是部署责任，数据库异常503，超额429。
owner浏览器会话可GET `/oidc/clients?page=1&size=20`、GET `/oidc/clients/{id}`，
均无secret且只返回owner记录；detail返回五分钟单次interaction（每用户最多20）。
POST `/oidc/clients/{id}/revoke` JSON `{action:"revoke"|"delete",interaction:"..."}`
要求ACTIVE用户、当前IdP会话与同源Origin；interaction原子消费，重放403、他人404。
Origin必须精确为OIDC issuer的`scheme://authority`（不含路径），例如
issuer `https://kestra.example.org` 对应`Origin: https://kestra.example.org`。
管理调用使用浏览器登录IdP cookie、detail返回的interaction与该Origin，JSON提交；
单凭MCP access token不能管理client，curl不得遗漏cookie/Origin/interaction。
管理没有独立UI，也不是RFC7592；撤销立即阻断token、refresh和已有MCPsession后续调用。
消费应用从 `http://localhost:8080/.well-known/openid-configuration` 获取协议端点：
authorize `/oidc/authorize`、token `/oidc/token`、JWKS `/oidc/jwks`、userinfo `/oidc/userinfo`。
`localhost` 仅为本机示例；跨容器/跨主机应用使用部署的公开 issuer。

confidential client 需要由部署方预先注册，并使用精确的 redirect URI。
public client 使用上面的动态注册接口，不需要 client secret。
不要把 client secret 放入浏览器前端。
API 使用 Bearer access token；UI 使用 OAuth2 callback 建立登录 cookie。

#### MCP 地址和 flow 工具

本机默认 MCP 地址是 **`http://localhost:8080/api/v1/main/mcp/default`**。
`main` 是当前 OSS tenant，`default` 是首装自动创建的 server ID；`kestra` 是 OAuth
客户端配置名称，不能替代 server ID。自定义 server 先在 Web UI 的 MCP Servers 中
创建，再使用它的实际 ID。不存在的 server 返回 404，不提供授权发现信息。

连接前登录 Web UI，打开 MCP Servers 中的 `default`，检查 Enabled 开关并保存。
脚本管理方式是先 GET `/api/v1/main/mcp-servers/default`，保留其可编辑字段，再 PUT
同一路径，将 `authType` 设为 `OAUTH`、`disabled` 设为 `false`。管理请求使用有效的
UI 认证 cookie，写请求还须 `X-CSRF-TOKEN`；MCP resource-bound token 不用于管理 REST。

要暴露 flow 工具，在 UI 创建并保存下面的 flow（core 插件包含这些类型）：

```yaml
id: mcp-example
namespace: examples.mcp
tasks:
  - id: result
    type: io.kestra.plugin.core.debug.Return
    format: verified
triggers:
  - id: mcp
    type: io.kestra.plugin.core.trigger.McpToolTrigger
    mcpServer: default
    toolName: run-example
    title: Run example flow
    toolDescription: Execute the example flow and return its result
```

尚未配置工具时 `tools/list` 可以为空；这不等于 token 无效。客户端应从下面的发现
流程取得资源值，不猜基址、尾随斜线或省略 tenant 的别名。

MCP 只接受 OAuth2 Bearer access token。
MCP 资源 URL 是 `kestra.url` 加 `/api/v1/{tenant}/mcp/{server-id}`。
`kestra.url` 必须是客户端可以访问的稳定绝对 HTTP(S) 地址。

启用 OAuth2 后，MCP 客户端按下列顺序工作：

1. 向 MCP 地址发送 initialize；未带 Bearer 时收到 `401` 和 RFC9728
   `resource_metadata` 挑战。
2. 从 resource metadata/discovery 获取授权服务器和 MCP resource，调用动态注册取得
   临时 public `client_id`（无 secret）。
3. 生成 PKCE S256 verifier/challenge，打开浏览器授权；用户登录并确认客户端回调、
   申请 scope 和当前用户归属。拒绝或过期会删除 pending client。
4. 使用 authorization code、client ID、精确回调和 verifier 换 resource-bound token。
5. 使用 `Authorization: Bearer <access_token>` 初始化 MCP、列工具和调用工具；客户端
   不保存 client secret。access token、refresh token 和 PKCE verifier 需要由客户端安全保存。

例如上述地址的挑战应指向
`http://localhost:8080/.well-known/oauth-protected-resource/api/v1/main/mcp/default`。
该 URL 必须返回 JSON，其中 `resource` 为完整 MCP 地址；将此值同时传给 authorize
和 token 请求。MCP access token 的 `aud` 必须与其精确匹配。JWT 标准允许 `aud`
是字符串或数组，消费方需要按标准解析；未传 resource 签发的普通 OIDC token 不可调用 MCP。

`POST /oidc/consent` 是浏览器授权交互：除了同一 IdP 会话 cookie 与页面返回的单次
`interaction`，还要求 `Origin` 精确等于 issuer 的 `scheme://authority`，例如
`Origin: http://localhost:8080`（不含路径、末尾斜线）。浏览器提交会自动带上 Origin；
脚本应显式携带，遗漏/跨源返回 403。owner 管理 POST 使用同样的 Origin 要求，
但提交管理 detail 返回的 interaction 和 JSON action；授权 form interaction 不能混用。

当前 flow 工具声明两个能力：`mcp:flows:read`（工具定义与返回输出）和
`mcp:executions:write`（触发执行）；复合调用必须同时获得二者，write 不包含 delete。
用户授权页可以收窄申请范围，服务端不会自动扩权；scope 不足的调用不会创建 execution。
外部 RBAC jar 尚未交付，当前是能力级控制，不能据此宣称具体 flow/namespace 数据隔离。

owner 可以通过 OIDC 会话访问 `/oidc/clients?page=1&size=20` 查看自己的 client，
获取 detail 中的短期管理 interaction，再 POST `/oidc/clients/{client-id}/revoke`
撤销或删除。其他用户返回 404/403；撤销立即阻断 token、refresh 和已有 MCP session。
这些接口不是 RFC7592 管理协议，也没有 secret 返回。

## 扩展契约

REQ-0330／0340／0350 已随 `8d46953` 通过 CI `38732224758` 并正式发布，
镜像摘要为 `sha256:f2b2cb7fc3bb3286148dbdce8a5e6bc70c59e152e74a3d42079e26cd0c169253`。
这是宿主机制发布证据；独立插件和部署组合仍须各自验证。

### 插件

任务、触发器和 Runner 插件通过部署侧挂载 `/app/plugins`，重启 Kestra 后生效。镜像不
预装插件，也不在构建时烘焙第三方 jar。插件版本必须与实际部署镜像的上游版本及
公开契约兼容；当前源码基线为 `v2.0.13`，请按插件项目发布说明选择版本。

```yaml
services:
  kestra:
    volumes:
      - ./plugins:/app/plugins
```

### 外部授权扩展

外部细粒度授权扩展使用契约文件名 `kestra-rbac-authorizer.jar`，部署侧挂载到
`/app/libs/kestra-rbac-authorizer.jar`，重启后加入应用 classpath 与 Micronaut 上下文。
镜像构建只声明 classpath 条目，不包含扩展 jar。
扩展须针对所部署镜像的公开 SPI 构建，并带有 Micronaut 注解处理生成的 bean 索引。

```yaml
services:
  kestra:
    volumes:
      - ./libs:/app/libs:ro
```

启用统一授权时，在现有 `KESTRA_CONFIGURATION` 中合并：

```yaml
kestra:
  rbac:
    enabled: true
```

扩展实现 `io.kestra.webserver.rbac` 下的三个接口：

- `RbacAuthorizer`：消费可信主体与资源、动作，返回授权决定。
- `RestAuthorizationResolver`：在 REST 业务操作前解析完整资源操作计划；查询和批量
  计划必须覆盖实际查询域或全部副作用。
- `McpAuthorizationResolver`：在 REST/MCP 执行前解析实际 flow 输入、输出的额外资源读取。

角色、主体绑定、namespace 规则和支持的业务路径由扩展项目定义。统一开关启用时，
缺组件、组件异常、身份丢失或资源计划无法确定会拒绝请求；REST 拒绝返回
`403 application/problem+json`。MCP 仍独立要求能力 scope 与资源授权同时允许。
未设置统一开关时，不启用该扩展授权门。

镜像、扩展 jar 和部署配置分别发布。先取得通过 CI 的镜像与契约，再由扩展项目独立
构建 jar，最后在部署项目的 Compose 中组合。镜像选择 commit hash 标签或 digest，
扩展选择声明兼容该契约的固定版本；挂载 jar 不代表所有业务路径均已受支持，
具体支持范围和权限配置以扩展项目说明为准。

### 完整授权评估生命周期

以下为 REQ-0330 的新契约，源码及本地测试已存在，正式发布仍须选择包含它且通过全部
发布门的镜像；旧镜像不提供本接口。配置 `kestra.rbac.evaluation.enabled: true` 时，
必须同时开启统一 RBAC 和 typed。默认 false，保留现有静态 provider 行为。

扩展实现 `io.kestra.webserver.rbac.AuthorizationEvaluationProviderV1`：
`begin(RbacAuthorizer.Principal, String tenant)` 返回
`CompletionStage<AuthorizationEvaluationV1>`。评估对象提供
`authorize(TypedAuthorization.Operation)` 与 `close()`，分别返回 Decision 与 Void
的 CompletionStage。主体为宿主认证结果，扩展不得重新解析身份 header 或宿主 URL。

宿主负责 REST 完整业务请求、MCP 单次完整工具操作、实际 Flow 声明的嵌套检查和必要
查询范围的评估边界。扩展 begin 固定不可变策略快照，边界内不混合策略版本；新边界
重新读取当前策略。句柄不得持有 JDBC 连接／事务，不进入队列，不是 worker 每个 task
执行时的授权沙箱。晚到 begin 仍须释放；异常、超时、缺少或多个 provider 均失败关闭，
不得退回逐 operation。旧接口保留，新接口只有 V1 显式启用后才使用。

2026-10-30阻塞初始化隔离已在`48946d6`（CI`41007119467`）通过独立发布门：宿主先建立评估owner，再在有界阻塞线程池
执行可信身份复查与provider初始化，不在Netty事件循环等待JDBC安全锁。跨线程只传播
请求来源，不携带连接、事务或外层评估；取消后已开始的begin若晚到句柄，仍恰好关闭
一次。close工厂同样在有界阻塞线程池执行，清理使用空上下文，不阻塞取消或晚到完成
线程。不改变V1/V2接口、身份/租户匹配、安全锁或403/503分类。完整local-ci后端407项
（405通过、2项既有镜像前置跳过）及UI95/executable通过，
classpath/OIDC35/MCP及两模式生产UI镜像门通过，SDK949/几何60门通过；正式使用
仍须对应提交CI及镜像发布。该已验证版本的正式镜像为
`ghcr.io/ai-specs/kestra-overlay@sha256:d0d770076f026dd6c94d1c46ee7b6bbaa0dc5d3858645245cd0d74766549bfbe`，
实际下载报告及双架构未启动提取均已核对。后续提交的正式输入必须重新核对其自身CI与
推广产物；不能把本段历史成功记录直接当作后续版本或外部插件组合通过。

### OIDC 登录账号目录

以下为 REQ-0350 的公开契约。内置 OIDC 开启时，classpath 扩展可以
注入唯一的 `io.kestra.webserver.oidc.UserDirectoryV1`。它是服务器内受信能力，不提供
匿名或独立管理 HTTP 端点；扩展控制器必须自行要求管理权，并经过宿主认证与 CSRF。
公开目录不识别插件角色、应急管理员或授权绑定。

`list(page,size)` 使用 1 起始页、1–100 页大小；`find(subject)` 返回 Optional。
`create(username,name,email,password)` 原子创建账号及凭据，冲突不改旧密码；新账号无
可信角色。`update`、`setActive`、`resetPassword` 要求当前 revision，返回递增 revision。
账号 DTO 只含 subject、显示名、邮箱、active、revision，不返回凭据、哈希或 token。
subject 等于当前不可修改的登录名；没有改名或物理删除接口。失败用 DirectoryException
的 INVALID／NOT_FOUND／CONFLICT／UNAVAILABLE 区分，调用方映射到自己的稳定 API 错误。

停用、启用与重置会推进认证版本并撤销现有 token，旧 UI/IdP 会话不能通过重新启用复活。
资料更新不撤销会话。旧账号迁移默认版本 0；缺版本旧 token 仅在账号仍为 0 时兼容。
登录、退出及协议端点保留独立校验，失效 UI 会话仍能退出和重新登录；外部 issuer 不按
本地目录身份处理。目录操作失败不改变安装状态，不重开首次 setup。

### 独立管理页面

当已认证账号获准访问某扩展、但没有业务配置权限时，宿主使用独立扩展壳层提供语言、
主题、获准扩展导航和退出。拒绝页面提供相同的获准扩展入口；返回普通宿主页面仍须
通过其业务权限。此 REQ-0368 行为的正式使用须选择通过完整发布门的
对应镜像。配置获准的扩展继续使用完整宿主布局，不改变业务 API 权限。

REQ-0340 的源码和本地测试已存在，正式使用必须选择包含该契约且通过全部发布门的
镜像。Java 入口为 `io.kestra.webserver.ui.UiExtensionProviderV1`，返回 V1 descriptor：
扩展ID、`ui-extensions/<id>` classpath根、ESM入口、styles清单、文件SHA-256/MIME、
语言标题及可选capability API。重复ID、路径歧义、错误版本、缺文件或hash不符拒绝注册。
资源限制为单文件16MiB、单扩展64MiB、注册总128MiB。classpath共享，不宣称来源沙箱。

描述发现为 `/ui-extensions/{tenant}/manifest`，需宿主认证；有普通metadata权限的用户
获得200空列表，显式SYSTEM管理允许时显示管理描述。资源在同一路径的`/{id}/{file}`
下提供，继续经宿主授权；未声明资源返回404，不回退SPA HTML。扩展业务API带实际
tenant时按宿主SYSTEM管理门处理，插件仍须检查自身管理权限；不能靠资源可读或菜单
可见授权保存。关闭统一RBAC时沿用宿主现有认证边界，插件管理接口必须自行保持关闭。

宿主提供 `/ui/{tenant}/extensions/{id}/...` 根路由与独立 Extensions（扩展）菜单组，
与 Resources 下的 Plugins 插件目录入口区分。ESM导出contractVersion=1和
mount(container,context)，返回update／unmount。context提供tenant、根内路径、语言、
解析后主题、styles、assetBase、AbortSignal及导航／同源request函数，不提供Vue、router、
store、i18n实例或token。扩展自有ShadowRoot，只在根内装载styles，不向document注入
全局CSS；卸载与abort释放监听和副作用。基础按钮、输入和表格继续支持。0384的
overlayCompatibility仅支持KsDrawer/KsDialog/KsSelect/KsFilter经公开helper及owned
renderer使用；原始未适配弹层、popover、未列出的复杂下拉及KsPagination仍不支持。

已发布executable中的 `META-INF/kestra/ui-sdk/v1/` 是独立前端消费入口，含协议类型、
组件包精确版本／integrity、13种语言ID／回退与翻译完整性检查工具。插件从兼容正式
镜像提取此目录，npm只消费声明的公开包，不读取相邻宿主源码。组件locale含下划线，
使用SDK声明的别名映射。业务消息按locale包装JSON，运行check-translations.mjs；工具
只检查完整性和占位符，不证明翻译质量，仍须浏览器检查实际文案及主题。

### 独立仓消费边界

第三方扩展仓必须优先依赖稳定的公开契约。overlay 负责适配上游实现细节、提供必要的
激活点和承载能力；扩展仓负责业务模型、授权策略和业务 bean。插件不得解析或复制
`Controller`、`Handler`、URL 路由或 chart YAML。插件只能消费已发布的公开 SPI、类型
和配置契约；上游内部类、内部 URL 和部署模板不是插件接口。

typed 契约与宿主适配见 [R-EE-RBAC](docs/r-ee-rbac.md)。必须选择包含 0250/0260、
通过自身 CI 并完成发布的镜像；候选镜像不得作为插件正式编译输入或部署验收结论。

消费 `TypedAuthorizationResolver` 时同时设置 `kestra.rbac.enabled: true` 和
`kestra.rbac.typed.enabled: true`。插件接收版本化 Operation 并返回 Decision；宿主负责
路由、实际 execution owner、query/filter 与 dashboard datasource 解析。旧 REST resolver
在 typed 模式下不参与请求授权。执行输入/输出依赖继续使用 `McpAuthorizationResolver`。
QueryDomain 的 GLOBAL 必须显式声明；受限空集合为空域，null scope 或未知版本拒绝。
宿主将决定范围与请求域相交，在 SQL 分页、total 和 aggregate 前应用范围。
当前启用开关不增加上游不存在的 EE 页面；具体角色策略与支持行为由扩展发布说明规定。

交付顺序固定为：先构建 overlay 镜像并通过自身 CI，发布镜像并记录实际 commit 与
digest；再由扩展仓使用该已发布产物独立编译插件 jar，并通过扩展仓 CI；最后由部署仓
固定兼容的镜像 digest 和插件产物 hash，执行 Compose 验收。版本标签不能替代 digest
或 commit 证据。扩展仓不得读取相邻源码、patch、开发目录或未发布 jar，也不得触发
overlay 构建。

任何未解析的资源、身份、组件或业务路径都必须失败关闭。异常、缺少组件、契约不匹配
和无法确定资源计划时必须拒绝操作，并检查没有产生不应有的数据库、存储或队列副作用。
错误状态码单独不能证明授权正确。扩展支持范围以扩展仓发布说明为准；挂载 jar 不代表
所有 controller、handler 或 URL 均已支持。

上游升级时，overlay 先按上游版本重新检查公开契约和适配层，再发布新的镜像 digest；
扩展仓随后按新契约独立编译和验收。发现上游细节变化时，优先在 overlay 适配，不要求
插件解析新的内部实现。错误路径回退必须保持失败关闭；不得为恢复旧行为而绕过稳定契约、
放宽授权或回退到未发布接口。

### 配置与边界

Namespace 查询扩展可以替换公开的 `GlobalNamespaceAccessControl` 和
`GlobalLogDataStoreAccessControl` bean。`AccessScope.namespaces(subtrees, exactNamespaces)`
表达子树与精确 namespace 的并集；旧二参构造和单集合工厂保持子树语义。
`namespaceAllowed` predicate 与 JDBC/log 查询使用相同语义，Namespace 合成候选在
分页与计数前过滤。默认 GLOBAL 行为保持原样。角色、可信请求上下文、后台调用策略
和详情/写操作授权由扩展负责；完整契约见 [R-EE-RBAC](docs/r-ee-rbac.md)。

- `KESTRA_CONFIGURATION` 是部署配置入口；配置变更和插件挂载都需要重启。
- `/app/plugins` 只承载插件类型，不承载 Controller、Filter 或其他 Web bean。
- 镜像不烘焙业务扩展 jar；部署方负责扩展文件、版本匹配和运行时挂载。
- 本 README 描述本镜像对第三方的使用契约。

## 更多

### 账号与 client 凭据（REQ-0380–0382）

本节公开契约已在64c4498发布，不能以源码或开发树替代正式镜像。只有选择包含本契约且通过
全部发布门的镜像，才可用于独立插件正式编译和部署。当前 V1 目录说明继续描述旧公开
输入；组功能开启时新宿主的生产账号变更要求唯一新参与者，旧 guard-only 插件不能
直接作为兼容组合。账号/组业务权限仍由独立扩展实现，宿主不增加业务管理 HTTP API。

`io.kestra.webserver.oidc.UserDirectoryV2` 继承 V1，新增
`createTemporary(username,name,email)` 和 `delete(subject,revision)`。前者返回
`TemporaryUser(user,temporaryPassword)`，宿主生成随机临时密码，仅本次返回且 toString
脱敏；调用方必须 no-store、禁止日志和浏览器存储、关闭页面清内存，不能 GET 重取。
新账号必须首次改密，临时凭据不能建立正常 IdP/UI 会话或取得 code/token。
subject 永远是不可改登录名；删除后持久退役，不可同名重建，不删除历史执行/审计。

空资料公开契约（2026-10-28；仅对应提交 CI 与正式镜像推广成功后可消费）：V2
`createTemporary` 及目录 `update` 的姓名、
邮箱接受 null、空字符串和无控制字符的纯空白，统一存储并由 `find/list` 返回空字符串，
不编造 subject、`@localhost` 或“—”资料。非空字段仍最多256字符、不得带首尾空白或
控制字符；超长或控制字符纯空白仍拒绝。V1 `create` 保留 null 默认显示名/邮箱的既有
行为，不能据此假定 V2 也默认补全。更新空邮箱清除 email_verified，相同非空邮箱保留
该标记，其他邮箱变化清除标记。资料更新只推进目录 revision，不改变登录名、active、
角色、凭据或认证版本；旧 revision 拒绝且不保存。本地完整门通过不替代对应提交 CI、
正式镜像推广或部署仓组合验收。

生产登录以临时密码进入 `/oidc/password`，使用独立 HttpOnly、SameSite=Strict 的
`oidc_password_change` cookie（`/oidc`，10 分钟）。GET 返回主题/语言一致的独立表单。
POST 字段固定为 `csrf`、`password`、`confirmation`（不是 `csfr`）；Origin 必须精确为
issuer 的 scheme://authority。密码沿用至少8字符、最多72 UTF-8字节边界，不能复用临时
密码。成功 303 到 `/oidc/login`，清受限 cookie 并单次消费交互，必须重新生产登录。
同源 CSRF 错误返回403且无凭据字段；非法/不一致密码返回400及可重试表单；过期/已消费
交互返回410、清 cookie 并提供登录入口；存储故障503。全部响应 no-store，不回显密码。
外源请求可能在宿主 CORS 层先被403拒绝；不得为显示表单放宽该规则。公开退出入口
`/oidc/logout` 同时撤销受限交互并清 cookie，不依赖业务导航或管理权限。

`TrustedIdentityV2.current(Connection)` 在调用方可写 READ_COMMITTED 连接重验当前可信
请求，不另开连接，不 commit/rollback/close。已失效的actor/认证版本/可信claim或授予
返回既有生命周期FORBIDDEN；SQL、投影故障或损坏、缺失/重复组件返回UNAVAILABLE。
V1普通身份验证保持原失败契约；分派保留明确拒绝，不将未知运行错误视为权限拒绝。
普通授权评估可以调用`TrustedIdentityV2.currentForAuthorization()`；该default方法默认
委派旧`current()`，旧实现无需改动。宿主覆盖此入口，明确的SQL/连接/投影故障或provider
报告的`io.kestra.webserver.rbac.AuthorizationUnavailableException`通过typed链返回503
固定安全ProblemDetail。异常消息固定为`Authorization dependency is unavailable`，
不携带SQL或cause。未知运行异常、未知路由、独立授权provider缺失/重复保持原拒绝门；
不按异常消息或任意cause搜索分类。新入口使用自己的事务，不借用V2连接入口结束事务。
唯一 `IdentityLifecycleParticipantV1`
实现 `beforeChange(Connection,Change)`，Change 含 contractVersion=1、kind、issuer、
subject/clientId 和宿主重验后的 actor。kind 为 ACCOUNT_DELETE/ACCOUNT_ACTIVATE/
ACCOUNT_DEACTIVATE/PASSWORD_RESET/CLIENT_SECRET_ROTATE。扩展在借用连接中检查管理权、
最后管理员并在删除时清理所有组授予；异常全部回滚。禁止删除当前 actor；缺失/重复
参与者失败关闭。R24 同连接设计为主控裁决，维护者可以复核。

`ClientCredentialsV1.status(clientId)` 返回 clientId、clientType（PUBLIC/CONFIDENTIAL）、
secretSet、maskedHint、credentialRevision、rotationMode（NONE/ONLINE/DEPLOYMENT_MAINTENANCE）。
不返回哈希或旧明文。历史无提示时 maskedHint=null，UI 必须显示“已设置，提示不可用”。
`rotate(clientId,credentialRevision)` 要求唯一生命周期参与者，原子生成新值并保存哈希、
头3 + `••••••••` + 尾4提示和递增修订，返回 `IssuedCredential(status,clientSecret)`，仅
本次下发。public 与配置登录 client 在线轮换拒绝；旧 revision 冲突不自动重试；普通
轮换不改变已有用户 token 有效期。调用控制器自行保证 READ/MANAGE、CSRF 和审计脱敏。

#### 受限维护 CLI

宿主类 `io.kestra.webserver.oidc.cli.OidcClientCredentialsCommand` 提供独立 main，不启动
服务、迁移或真实插件。只操作标准协议表，必须已有完整安装和持久安装凭据。维护者
持有数据库与凭据卷管理权限；CLI 本身不代替这些部署权限。需显式传入环境变量：

| 变量 | 用途 |
|---|---|
| OIDC_MAINTENANCE_JDBC_URL / OIDC_MAINTENANCE_JDBC_USER / OIDC_MAINTENANCE_JDBC_PASSWORD | 同一安装的维护数据库连接；不得写入日志或报告 |
| OIDC_MAINTENANCE_ISSUER | 与安装精确一致的 issuer |
| OIDC_MAINTENANCE_LOGIN_CLIENT_ID | 当前配置登录 client ID；不是普通登记目标 |
| OIDC_MAINTENANCE_RECEIPT_PATH | 容器中可信安装凭据路径，通常 `/app/storage/.oidc-installation` |
| OIDC_MAINTENANCE_MAX_CLIENTS / OIDC_MAINTENANCE_MAX_CLIENTS_PER_USER | 与部署登记限制一致，默认1000/20；范围1–100000/1–1000 |

普通 confidential client 的正式登记入口是 `register-confidential <metadata.json>`，不是
直接 SQL 或内部服务。JSON 只含 clientId、ownerSubject、redirectUris、grantTypes、
protocolScopes；无组/角色/权限字段。owner 必须真实存在且可登录；不覆盖配置登录 client
或同名记录。redirect 至多10个且不重复，仅 HTTPS 或 loopback HTTP，禁止 userinfo、
fragment 和通配符。grantTypes 必须含 authorization_code，只允许附加 refresh_token。
protocolScopes 必须含 openid，仅可含 profile/email/offline_access/mcp:flows:read/
mcp:executions:write。登记不赋予组或资源权限，后续仍走标准 owner consent。

```json
{"clientId":"service-example","ownerSubject":"existing-login-name","redirectUris":["https://client.example/callback"],"grantTypes":["authorization_code","refresh_token"],"protocolScopes":["openid","profile","email"]}
```

在已有部署配置中显式传维护环境变量，使用相同固定镜像和安装凭据卷。以下命令仅
创建一个运行 CLI 的容器，不启动 PostgreSQL 或完整服务，不编译插件 jar 或构建镜像：

```bash
docker compose run --rm --no-deps --entrypoint java \
  -e OIDC_MAINTENANCE_JDBC_URL -e OIDC_MAINTENANCE_JDBC_USER -e OIDC_MAINTENANCE_JDBC_PASSWORD \
  -e OIDC_MAINTENANCE_ISSUER -e OIDC_MAINTENANCE_LOGIN_CLIENT_ID -e OIDC_MAINTENANCE_RECEIPT_PATH \
  -v "$PWD/client-registration.json:/run/client-registration.json:ro" \
  kestra -cp /app/kestra io.kestra.webserver.oidc.cli.OidcClientCredentialsCommand \
  register-confidential /run/client-registration.json
```

成功 stdout 是一次性 JSON，含新 secret，不能写入普通日志/截图/报告；stderr 错误脱敏，
失败退出码1。响应丢失不会补发旧值；普通登记重复失败且不改原值，后续通过公开轮换
取得新版本。`status <clientId>` 返回无敏感字段状态，可先取得维护所需 revision。

配置登录 client 禁止在线重置，使用同一 CLI（上例命令末尾替换为以下参数）：

```text
status <clientId>
prepare <clientId> <当前revision>
cancel <clientId> <当前revision>
activate <clientId> <prepare时revision>
rollback <clientId> <activate后revision>
confirm <clientId> <activate后revision>
```

prepare 只一次性输出待激活 secret，不影响旧登录；cancel 丢弃待激活版本。维护窗口
必须先停止宿主 JVM、同步消费端 secret 配置，再 activate（修订+1），更新 Compose 并
启动 JVM，通过真实生产登录验证。失败时停止 JVM，以专用 rollback（修订再+1）恢复
旧哈希，并恢复旧消费配置后启动；成功后 confirm 清除回退材料。旧哈希不经 HTTP 返回，
不长期同时接受两个值。CLI 不自动证明 JVM 已停止或真实登录已通过，这些是部署验收门。
R25 维护流程为主控裁决，维护者可以复核；未经完整维护回退验收不能宣称 T8 通过。

- [MCP 客户端交互流程与集成约束](docs/mcp-oauth-integration.md)
- [OIDC 服务与首次安装契约](docs/r-oidc-server.md)
- [R-EE-RBAC 扩展边界](docs/r-ee-rbac.md)

## 应用组协议契约

应用组、scope、应用支持登记、用户授予、权限元数据、业务初始化和管理 UI/API 归独立插件。
本仓不提供可写组目录、组业务表、组初始化 CLI 或最后管理员业务判断。旧宿主目录及其
CLI 已从正式64c4498移除，不提供兼容转发。该版本的协议契约已通过正式CI与镜像
推广；不得用相邻源码、候选executable或不含所需契约的旧镜像编译并交付匹配插件。

公开 Java 契约位于 `io.kestra.webserver.oidc`：

| 契约 | 职责 |
| --- | --- |
| `ApplicationGroupProtocolProjectionV1` | 扩展在宿主提供的同一事务连接中，为精确 issuer、tenant、client、subject 和可选 token 组 ID 返回只读协议投影 |
| `ApplicationGroupProtocolProjectionV2` | REQ-0383：同连接返回可为空的精确资源 `resourceAudiences`，不自动补入登录 clientId；V1 语义不变 |
| `OidcProtocolStateV1` | 标准账号/client 状态、有效 pending 登记查询、可登录性、安装前置核对和统一安全锁；不返回凭据或组业务数据 |
| `IdentityLifecycleGuardV1` | 宿主提交账号状态、密码和 client 撤销/删除前调用扩展；扩展判断业务约束，拒绝或异常回滚 |
| `TrustedIdentityV1` | 读取当前已经验证的身份；构造 DTO 不代表认证成功 |
| `ApplicationScopeDeclarationsV1` | 返回应用权限 key/name 元数据，供 consent 展示；不执行资源授权 |

扩展资源授权继续使用 `io.kestra.webserver.rbac.AuthorizationEvaluationProviderV2`，接收可信
身份和 tenant，并返回 `AuthorizationEvaluationV1` 句柄。实际应用权限由扩展自己的策略
决定，不能从 OAuth 协议 scope、角色名称、描述或权限元数据副本推断。

以下开关必须合并到完整 OIDC 配置，不能替代数据库、issuer、凭据、回调和安全过滤配置：

```yaml
kestra:
  oidc:
    enabled: true
  repository:
    type: postgres
  rbac:
    enabled: true
    typed:
      enabled: true
    evaluation:
      enabled: true
    application-groups:
      enabled: true
micronaut:
  security:
    oauth2:
      clients:
        kestra:
          scopes: [openid, profile, email, 'kestra:application-group-scopes']
```

协议保持单一、精确的 issuer 和共享端点。经签名的组 claim 包含组 ID、client ID、组 scope、
协议 scope 和撤权版本，不改写 `iss`。scope key 与应用权限 key 是不同概念；scope 的名称和
说明不作为授权依据。可获得 scope 的上限为应用支持与用户获授的交集，再受请求和 consent
限制。协议 scope 还须位于当前 client 注册上限内，refresh 不能恢复已撤销的范围。

`TrustedIdentityV1.Identity` 中，`issuer/subject/clientId/audiences` 必须来自已验证身份；
`tenant/applicationGroupId/applicationGroupScopes` 必须匹配当前投影。`authenticationVersion`
是账号认证版本，`authorizationVersion` 是组撤权 epoch，`directoryRevision` 表示当前组数据
修订，不能互相替代。UI 要求标准配置登录 client 的精确受众，MCP 要求当前 Bearer 和精确
resource audience。UI selector 不是角色，也不作为最终身份的业务 scope。

REQ-0383 的 V2 使用 `currentResources(Connection, V1.Request)` 返回 V2.Result（版本2）。
Projection 的资源字段为 `resourceAudiences`，其余目标、组版本和 scope 元数据与 V1 相同。
V2 继承 V1 仅用于唯一 provider 发现；其 V1 `current` 默认拒绝，不能当作 V1 投影使用。
只提供一个版本的 provider。V1 保持 approved 非空及包含登录 audience 的既有语义。
V2 允许空资源集合，不补 clientId、不表示全域；ID/UI 仍精确当前 clientId，未请求
resource 的标准 access aud 仍为 clientId，资源 access/MCP 必须精确当前登记的 resource。
普通 client 不会因资源为空获得配置 UI client 资格，普通 access 不能用于 MCP。

V2 签名组 claim 追加 `audience_contract_version=2`，code/refresh 使用
`application-group-v2.<组ID>.<epoch>.` 前缀。带资源 access 另含签名的精确 `resource`。
V1/V2 provider 切换使旧组凭据拒绝，用户必须重新生产登录，不自动转换或扩权。
当前资源收窄后旧带资源 token/refresh 拒绝；空→非空不扩大旧 code/refresh 的资源。
签名、issuer、组、epoch、协议 scope 上界不变。候选未经完整发布门不能用于插件正式编译。

连接属于宿主事务调用方。投影和 guard 不得提交、回滚、关闭该连接或另开连接替代检查。
授权状态变更使用 `READ_COMMITTED`；先取得公开安全锁，再取得扩展目录/策略锁，最后取得
标准账号/client 行锁。宿主账号和 client 生命周期保留各自的标准所有者与版本校验。
缺组件、重复组件、目标不符、异常和存储故障必须失败关闭，不回退旧组目录或角色推断。

缺投影 provider 或业务未初始化时，配置 UI client 可以进行不带组 claim 的标准零授权登录。
该会话不能取得业务权限。provider 恢复后必须重新走生产登录；旧授权码和 refresh 不会
自动增加组身份。已绑定组的凭据也不能在缺 provider 时降格继续使用。退出与换号不依赖
业务权限。业务初始化与管理的公开契约由插件维护，不再执行旧宿主目录 CLI。

普通应用接入时，先通过标准 DCR 取得 pending client，再由插件登记其应用支持范围，随后
进行生产 authorize/owner consent。有效 pending client 只能预览已经登记且用户可获得的
scope；预览不创建 token 或授权码。所有权确认后，绑定与签发必须重新核对当前有效状态，
过期或撤销不能因先前预览通过而继续签发。插件只通过公开 pending 查询验证登记前置。

当前源码、验证范围和发布限制见 `docs/r-oidc-server.md` 的职责纠正及只读接线记录。

### ID 查询域的首版适配范围

| 消费入口 | 受限 resource ID |
|---|---|
| JDBC 通用查询的 FLOW、EXECUTION | 每个 term 独立编译 namespace 与 `id` 条件，分页、total、聚合前过滤 |
| FLOW、EXECUTION 精确资源 predicate | 按完整 `(namespace,id)` term 判断，不做笛卡尔积 |
| JDBC tenant MCP_SERVER 列表 | 用独立 tenant 资源域限制 server ID，不解释 namespace |
| NAMESPACE_FILE_METADATA 的通用 JDBC 查询 | ALL_IDS 按 namespace term 过滤；RESTRICTED_IDS 按关联 namespace/path term 精确过滤，分页与 total 前执行；精确 READ 保留同一关联 |
| NAMESPACE、LOG、TRIGGER、KV_METADATA 的通用 JDBC 查询 | ALL_IDS 按 namespace term 过滤；RESTRICTED_IDS 未适配，明确拒绝 |
| namespace-only predicate、日志 AccessScope 与未适配后端 | 不丢弃 ID 后降级允许；RESTRICTED_IDS 明确拒绝 |

MCP 工具业务仍须同时满足协议能力门和扩展应用的资源授权。以上支持表不意味着其他后端、
全量业务页面或所有 ID 维度已经验收；新增适配必须重新提供真实查询和无泄露证据。

REQ-0416 当前源码支持 namespace 域的 `NAMESPACE_FILE COMPLETE_QUERY`
支持受限路径，`NAMESPACE_FILE_METADATA` JDBC 使用 `path` 精确过滤，并支持精确 READ。
namespace/path term 保持关联，tenant、当前/历史 revision 和其他查询条件继续求 AND。
本轮尚未发布。正式消费必须核对包含该契约的最终提交成功 CI 和精确镜像 digest，
不得使用本地候选作为正式输入。其他未适配资源继续拒绝。


协议 scope 的分类词汇表与 client 注册上界是两件事。宿主通过标准协议查询在同一连接
读取当前有效 client 注册：协议项必须在该上界内，refresh 也重新检查；应用组角色
不重复写入协议注册。UI selector 必须显式注册并匹配标准配置登录 client，不能从
应用组成员的额外身份类别推断。全局 MCP 能力词汇表不能扩大 client 注册范围。

资源查询域的 namespace exact/subtrees 逐值使用 `[A-Za-z0-9_-]+(?:[.][A-Za-z0-9_-]+)*`；
资源 ID 必须非空、不带首尾空白或控制字符。有效 opaque ID 保留原字节，不按冒号、
斜线或其他符号推断资源含义。codec 的结构校验不能替代这些构造边界的语义检查。

桌面advanced视口边界增量（2026-10-30，候选未发布）：下方足够时保持+6，否则上翻或clamp，保留原生overflow并限制正高度。原949/48保留，新增桌面4主题×3场景12项，总几何60；最终CI、推广及实际产物核验前不得消费此增量。


原生 popup reference 修复候选（2026-11-01，未发布）：0384 的 V1 API 与 13 文件
范围不变；同根精确 ARIA/reference 归属由宿主适配，消费方不设置内部 popup ID 或
修改组件 DOM。原 SDK949/几何60保留，四主题1280各新增
`stable-native-popup-reference-toggle-after-scroll`，总几何64。
0330 仅修正两条 REST 测试的完整响应消费，全部原断言和取消门保留，生产实现不变。
修正后的完整 local-ci 后端为410通过/0失败/2受控镜像入口跳过（总412），UI105通过。
当前新候选 `kestra-overlay:popup-reference-final-20261101` 使用 executable SHA-256
`64c978d7e490ed7378b125a268bff56d19417295ceb53c0379ed0486ed2ff3c5`，
重新执行自身镜像门与SDK949/几何64；具体结果和历史失败入口见 R-EE-RBAC 的候选记录。
本地候选不能替代对应提交 CI、正式发布或消费项目验收。

生产书签返回使用 `micronaut.security.redirect.prior-to-login: true`。REQ-0403 已随
提交 `d3247f96226668350efa359625272f4a16e02a4c` 的成功 CI `44407072165` 发布，正式镜像
为 `ghcr.io/ai-specs/kestra-overlay@sha256:0bbf3c61e3c3e550b42338202cd6f9ea008db31ed14a706bb42805c5e18b6efd`。
该发布事实不代表下方 REQ-0404a 候选已发布。模式 A/B 共用框架返回 cookie。匿名访问受保护的业务
UI GET 后，登录 callback 返回同源原路径并保留 query；无书签仍按 `/ui/` 进入默认
页面。关闭配置保留原行为。API、认证及静态资源路径不保存为书签；退出清除残留目标。
此机制不授予目标页面权限，返回后仍执行正常授权。


### Flow 列表有限执行能力（REQ-0404a）

本机制只覆盖原生 Flow 列表的末次执行日期、状态和每行执行统计，不代表完整 Flow
详情页及其 Overview、Logs、Metrics、Triggers、Concurrency 已支持细粒度显示。
不修改账号权限，不忽略业务403，不重写OSS Me权限方法。

宿主已认证配置 `GET /api/v1/configs` 新增 boolean `flowExecutionCapabilitiesRequired`，
值直接来自 `kestra.rbac.enabled`。false时原生列表保持OSS行为，不请求能力API；true时
列表必须先按目标预检，缺typed/evaluation或唯一provider返回503，不回退OSS。

`POST /api/v1/{tenant}/ui/flows/execution-capabilities` 使用same-origin session与既有CSRF，
JSON `formatVersion:1`；`targets` 为1..100项，每项精确包含tenant/namespace/flowId/
capabilities；固定枚举为EXECUTION_STATISTICS_READ、LATEST_EXECUTIONS_LIST，
每项1..2且无重复，总能力项≤200，重复目标整批拒绝，原始正文≤128KiB。
重复JSON字段、未知字段、未知版本/枚举、错误类型及不合法上游Flow标识整批400。
namespace与flowId复用固定BASE的AbstractFlow字段验证规则，并接受现有typed
namespace语义检查；不自定义较宽标识规则。当前仅main，目标tenant必须匹配路径。

响应formatVersion为1，results按请求顺序返回同三元组与被请求枚举的AVAILABLE/
UNAVAILABLE，不返回策略、授权域、角色或执行IDs；所有控制器响应no-store。
先FLOW.READ，再以同一可信身份和冻结snapshot评估固定执行query。latest为
LIST COMPLETE_QUERY；统计为READ COMPLETE_QUERY EXECUTION aggregate。
当前插件这两类query均在同scope内求READ/LIST域交集，READ-only与LIST-only均不可用。
AVAILABLE只表示可以尝试经过授权执行ID域过滤的该Flow查询，不代表有执行数据，
不授予业务API权限；flowId不是executionId，能力查询不查当前执行存在性。

结构错误400，跨源/目标tenant不匹配403，正文超限413，缺组件或可观察评估边界故障503；
匿名由既有认证链拒绝。已有gate将部分未分类异常折叠deny，保留该限制，不宣称所有
故障都能区分成503。完整发布、宿主独立真实浏览器门及部署仓生产验收之前不得计为交付。


### Flow 详情有限能力（REQ-0404b）

只覆盖原生固定默认 Overview 及已分类运行 tab 的读取。模式 B 保留原生 10 卡，
移除 execution search total 对整页的挂载前置；描述、执行统计、日志统计及触发器统计
分别预检，无权卡片显示局部拒绝，不发其数据请求。Executions/Logs 的 LIST 与内部
aggregate 分别判断；Triggers 行内日志另检查 LOG；Metrics 使用既有 METRIC.READ。
Flow source/edit/graph/revisions/dependencies 的原链不依赖上述运行能力。
Concurrency 尚未分类，明确显示当前授权模式未支持，不计本批功能支持。运行写能力不在本批。

复用 `POST /api/v1/{tenant}/ui/flows/execution-capabilities`，新增 `formatVersion:2`。
v1 两枚举、每目标1..2及其全部边界不变。v2精确相同目标形状，固定9枚举：
`EXECUTION_STATISTICS_READ`、`LATEST_EXECUTIONS_LIST`、`FLOW_DESCRIPTION_READ`、
`LOG_STATISTICS_READ`、`TRIGGER_STATISTICS_READ`、`FLOW_EXECUTIONS_LIST`、
`FLOW_LOGS_LIST`、`FLOW_TRIGGERS_LIST`、`FLOW_METRICS_READ`。
每目标1..9，最多100目标、总项≤200、正文≤128KiB；未知字段/枚举/版本、重复与非法
目标整批拒绝。响应回显版本与有限状态，不返回角色、策略或domain。旧宿主不能处理v2时
明确显示故障，不回退true。既有身份、同源/CSRF、no-store、冻结snapshot及异常语义不变。

先检查目标 REST FLOW.READ；描述实际为 DASHBOARD_AGGREGATE FLOW.READ SINGLE /
FLOW_DESCRIPTION；执行、LOG、TRIGGER统计分别是对应资源的 READ COMPLETE_QUERY /
对应aggregate；运行列表是各自 REST LIST COMPLETE_QUERY；Metrics仍为既有 REST
METRIC.READ SINGLE，资源ID为当前Flow ID。Flow ID不充当execution/log/trigger ID。
当前provider的COMPLETE_QUERY仍按同scope READ/LIST域求交，非空能力不查业务数据存在性。
LOG/TRIGGER受限ID查询尚无消费者适配，保持失败关闭，不丢限制或冒称已支持。

固定卡片完整定义以内容摘要核对；未知、被改变或custom定义不借同名卡片放行。
模式 A 不装插件且公开配置为false时不请求投影，保留原生显示、custom装载和实际刷新。
模式 B 更新投影前清除旧generation，按30秒期限重查；新鲜投影可跨短暂focus/visibility
变化保持，隐藏期间到期则清空。换号、换目标、卸载与显式刷新使旧generation失效。
0404a/b的AbortController在当前BASE普通SDK facade中不保证物理HTTP取消；本契约保证
旧响应不再恢复可选内容，业务API仍独立授权，不以浏览器投影代替服务端许可。

宿主独立CI新增 `native-flow-detail-browser` artifact，要求37项（21行为、16主题/语言/
宽度）具名计划全过、零失败/跳过/未运行，完整诊断、readiness/runId/sourceHash、输入
摘要与源码快照可独立核对；失败也上传。测试transport明确不代表生产身份或数据库验收。
所选版本必须通过完整本地门、正式 CI 和镜像发布，再由部署仓消费正式产物验证生产流程。

## 上游版本升级与本地镜像验收

固定源码与产物、逐补丁裁决、AI 升级任务模板和发布门见
[上游升级规则](docs/upstream-upgrade-agent.md)。评估脚本只生成调查输入，不代表兼容。
本次 v2.0.13 必须独立通过完整本地门、候选镜像门及最终正式 CI/推广；历史结果不继承。

本地已有 PostgreSQL 时，四个镜像门支持显式隔离模式，避免停止用户服务或另起数据库：

```bash
export BB_EXISTING_PG_CONTAINER='<running-postgres-container>'
export BB_EXISTING_PG_NETWORK='<existing-docker-network>'
export BB_EXISTING_PG_PORT='<explicit-host-forward-port>'
export BB_EXISTING_PG_ADMIN='<local-admin-role>'
export BB_RESOURCE_OWNER='<unique-test-owner>'
bash scripts/blackbox-oidc.sh '<fixed-image>'
```

四项输入必须完整；不传时 CI 保留原独立测试 PostgreSQL 路径。显式模式只在既有实例
创建随机独立数据库和受限角色，应用使用该身份，结束后只清理本次成功创建的资源。
主机端口必须由部署方提供可用转发，脚本不修改原容器网络或启动 PG 内转发进程。
不输出测试密码；本地凭据只存放临时私有环境文件。此模式不能把模拟测试或本地候选
提升为正式发布证据。MCP/UI 门使用相同变量，并保留所有原业务、安全与副作用断言。

### 执行服务的公开方法子集

消费方必须从匹配成功 CI 的正式 digest 编译，下列同源现有方法是支持的最小子集，
不新增执行引擎或 bridge：`RbacExecutionGate.checked/finishRequest/readResult`；
`WebhookService.startExecution(Execution)`、`runContext(Flow,Execution)`；
`FlowInputOutput.readExecutionInputs(FlowInterface,Execution,Map)`、`typedOutputs`；
`Execution.newExecution(FlowInterface,List<Label>)`；`FlowService.getFailedChecks/validateForExecution`；
`ConditionService.isValid(AbstractTrigger,Flow,RunContext)`；
`LabelService.labelsExcludingSystem/withoutPinned/forExecution`；`ExecutionOutputService.getOutputs`；
`AuthorizationInvocationContext.captureHostInvocation`、`AuthorizationEvaluationContext.call`。

准备、输入、条件检查和提交必须全部位于已授权 supplier 内。长等待前必须 await 释放
`finishRequest()`；结果访问必须建立新授权。READ 与 ACCESS_OUTPUTS 不可互代。
`startExecution` 确认提交处理，不代表执行终态。禁止消费 `newExecution(AbstractWebhookTrigger)`
及裸 queue。`FlowMetaStoreInterface`/`FlowMetaStores` 支持读取当前运行声明，但
`findForRuntimeOrRaw` 有 raw fallback，不保证失败关闭；业务必须验证 tuple、revision、
Flow disabled 与 trigger 状态。Flow/Execution repository 的 WithoutAcl 查询只能在首门后
按精确请求 tuple 受限使用，完成具体授权前不得返回内容。签名编译探针只证明链接，
实际执行由独立插件 CI 和根仓真实组合验证。

### 独立文档的 UI SDK 偏好 descriptor

从正式 SDK `contract.json.preferences` 获取 localStorage 存储键与默认语义。主题键为
`theme`，缺失默认 `syncWithSystem`，支持 light/dark/dark-2；system 由声明的 media query
解析。locale 键为 `lang`，缺失或空值默认 en；支持语言和别名由同一 descriptor 声明。
刷新重新读取，跨文档监听 storage；写入文档必须更新自己的视图。不得用 navigator 推断
宿主已保存偏好，也不得抓取私有 bundle 或导入 SPA。此追加字段向旧 SDK 消费者保持兼容。
消费仍须匹配成功 CI 与精确正式 digest，原949/64门不减少。

### Webhook 执行状态传播 V1（REQ-0413）

独立扩展调用现有 `WebhookService.startExecution(Execution)` 时，host 保留调用方已经准备的
`FAILED` 状态并写入 `Create.stateType`；正常 `CREATED`、`RESTARTED` 或无 state 保持既有默认。
其他预提交状态失败关闭。host 不执行 BLOCK 准备、不提供裸 queue、不创建第二执行引擎。waiter
注册、operationId、queue、event 和 trace 顺序保持既有语义。该契约不证明业务执行成功；消费方
必须用成功 CI 的正式 host 产物独立编译并由根仓完成真实组合验收。


### Flow 授权的单文件只读 API V1（REQ-0414）

消费须匹配成功 CI 与正式 artifact。公开类型为
`io.kestra.webserver.rbac.FlowNamespaceFileReaderV1`，方法为：

```java
Mono<Optional<FlowNamespaceFileReaderV1.Content>> read(
    Authentication authentication, String tenant, Flow flow,
    String targetNamespace, String path, int maxBytes);
```

调用方必须先通过自己的入口授权，再提供已核对 tuple/revision 的正式运行 Flow 声明。
服务校验身份、活动声明和目标，并在自己的授权边界重新验证该 Flow 的 READ 与 EXECUTE；
不要求 EXECUTION.CREATE，不创建执行。HTTP 调用的 Authentication 必须等于真实当前请求身份；
身份缺失或不一致失败关闭。模式 A 仍需真实认证；通用 HTTP 扩展在模式 A 保留请求来源并跨工作线程传播。

逻辑 tenant 只接受 `main`。存储 tuple 使用 Flow 的实际 `getTenantId()`，包括 OSS 默认存储的
`null`，不得直接把逻辑 `main` 当成存储 tenant。仅允许 Flow 自身或严格父级 namespace 的一个
规范绝对文件 path；拒绝兄弟、子级、穿越、编码别名。`maxBytes` 为 1..16 MiB，超限拒绝。
`Content(namespace, path, bytes)` 对输入和输出字节均作防御复制。

服务在 boundedElastic 工作线程读取，私有 metadata 查询域只在当前活跃 Owner 内有效，
先于普通域缓存检查，结束、失败或取消后不得复用。它不授予文件列表、写入、删除或原生管理 API 权限。
只有实际元数据不存在返回 Optional.empty；I/O、内容缺失、身份、授权或依赖异常均保持错误。
服务拥有输入流关闭责任；正常、异常、取消及取消后才返回的流通过同一原子持有者关闭一次。
调用方负责声明选择、父级回溯、内容解释与业务验证；该 API 不接受业务模型或外部读取 callback。

host 定向测试与精确 XML 门验证该公开机制；真实认证、存储和插件组合仍由部署仓以正式产物验收。


### REQ-0415：会话依赖503的原生ProblemDetail回归（未发布）

RBAC/HTTP扩展消费组合发现0410 lifecycle依赖故障503缺instance/traceId。0410原来源实施最小修复，0415仅追加HTTP回归，复用已有ProblemFactory，恢复固定安全detail、instance、traceId与关联日志，保留
no-store及原401/403语义，不新建错误模型。非PG HTTP六项精确门及完整local-ci02已通过；
webserver699通过、2既有镜像假设跳过（不计通过），其余Java35、UI160及偏好Chromium31通过。
原classpath、OIDC35、MCP四份XML（各1项零跳过）、form/env完整镜像门已通过，
其中dependency503各7项；同一冻结输入的SDK949与原生筛选几何64通过。
正式CI尚未运行；此状态不是正式镜像交付或插件组合通过。
契约、失败证据与职责见`docs/extension-mechanisms.md` REQ-0415及差异表对应项。
