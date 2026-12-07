# 宿主扩展公开契约

返回[宿主 README](../README.md)。当前状态见[已核对正式宿主](host-release-status.md)。
本页保留完整公开契约；带日期的首次发布与本地测试是历史证据，不能替代所选版本的发布门。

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

以下为 REQ-0330 的公开契约，已包含在已核对正式宿主中；旧镜像不提供本接口。
配置 `kestra.rbac.evaluation.enabled: true` 时，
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

REQ-0340 已包含在已核对正式宿主中，正式使用须匹配该契约的发布镜像。
Java 入口为 `io.kestra.webserver.ui.UiExtensionProviderV1`，返回 V1 descriptor：
扩展ID、`ui-extensions/<id>` classpath根、ESM入口、styles清单、文件SHA-256/MIME、
语言标题及可选capability API。重复ID、路径歧义、错误版本、缺文件或hash不符拒绝注册。
资源限制为单文件16MiB、单扩展64MiB、注册总128MiB。classpath共享，不宣称来源沙箱。

已核对正式宿主的描述发现为 `/ui-extensions/{tenant}/manifest`，需宿主认证；统一RBAC
启用时逐描述请求`EXTENSION / READ`，没有该权限的用户获得200空列表。资源在同一路径的
`/{id}/{file}`下提供，同样经`EXTENSION / READ`；未声明资源返回404，不回退SPA HTML。
扩展业务API带实际tenant时按`EXTENSION / READ`或`EXTENSION / UPDATE`处理。插件必须
检查自身管理权限；不能靠资源可读或菜单可见授权保存。关闭统一RBAC时沿用宿主现有认证
边界，插件管理接口必须自行保持关闭。

REQ-0417 已接收并实施，尚未发布，不包含在已核对正式宿主中。正式使用必须选择包含
`patches/webserver/0417-extension-authenticated-open.patch` 且CI成功的正式镜像。该镜像起：
描述清单对每个已认证身份返回全部已注册描述；已注册扩展的声明资源和
`/api/v1/{tenant}/extensions/{id}/...`业务接口只要求认证并保留CSRF，宿主不再构造
`EXTENSION`操作；权限由每个扩展在自己的接口内应用，菜单显示继续由`capabilityPath`
决定。未注册id、其他tenant和歧义路径继续拒绝。契约、探针和组合验收条件见
`extension-mechanisms.md` REQ-0417。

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

typed 契约与宿主适配见 [R-EE-RBAC](r-ee-rbac.md)。必须选择包含 0250/0260、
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
和详情/写操作授权由扩展负责；完整契约见 [R-EE-RBAC](r-ee-rbac.md)。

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

- [MCP 客户端交互流程与集成约束](mcp-oauth-integration.md)
- [OIDC 服务与首次安装契约](r-oidc-server.md)
- [R-EE-RBAC 扩展边界](r-ee-rbac.md)
