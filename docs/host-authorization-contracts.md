# 授权查询域与应用组协议契约

返回[宿主 README](../README.md)。当前状态见[已核对正式宿主](host-release-status.md)。
本页保留完整公开契约；带日期的首次发布与本地测试是历史证据，不能替代所选版本的发布门。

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

当前源码、验证范围和发布限制见 `r-oidc-server.md` 的职责纠正及只读接线记录。

### 普通授权的一致只读快照（REQ-0383 只读增量，已发布）

消费方为 `kestra-plugin-rbac`。核对正式 `31b4a78` 宿主和 PostgreSQL 时，单个安全写事务持锁即可让普通可信身份和策略读取的两个独立检查都超时；直接向已发布 `account/client` 传入只读 `REPEATABLE_READ` 连接时，宿主拒绝该事务模式。现有授权 SPI 能复用同一次评估，但不能解除这两处快照开启与写锁的竞争。不能以插件私有 SQL 查询宿主表或把 `READ_COMMITTED` 多次查询当作一致快照。

接收范围：`ApplicationGroupProtocolProjectionV2.supportsReadOnlyAuthorizationSnapshot()` 默认 `false`。只有主动声明支持的唯一 V2 provider，宿主才在普通授权及携组身份的会话校验中用 PostgreSQL 只读 `REPEATABLE_READ` 事务读取标准账号、client 与扩展投影，不获取写侧安全锁。`OidcProtocolStateV1.account/client` 接受该读事务；pending 查询、安装核对、借用写连接、签发与生命周期变更不改变。旧 provider 保留原路径。不支持的数据库、SQL 或投影故障不得降级允许；已撤销身份继续拒绝，不改 503 的依赖故障分类。

宿主管理自身连接，不缓存授权快照；扩展使用收到的连接完成投影，不在其中写入或开第二个连接。扩展自行开启策略快照时必须用一次一致读，并重新核对当前账号版本、组 epoch、client 和 scope。已开始的读可见写提交前的状态；在写提交后开始的新读必须看见撤权。已获准副作用不承诺撤回；真正的生命周期写入保持原锁序及锁后复查。

宿主独立验证旧 provider、只读 opt-in、持写锁时普通读不等待、写提交后重新读被拒绝及事务故障失败关闭。根仓在两仓分别发布后验证生产登录、普通读、撤权后新请求、管理写和拒绝无副作用。该宿主契约由 `361a2d6` 的 CI `48548433303` 发布。插件及组合必须单独验证。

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
REQ-0416 已包含在已核对正式宿主中。正式消费仍须核对成功 CI 和精确镜像 digest，
不得使用本地候选作为正式输入。其他未适配资源继续拒绝。


协议 scope 的分类词汇表与 client 注册上界是两件事。宿主通过标准协议查询在同一连接
读取当前有效 client 注册：协议项必须在该上界内，refresh 也重新检查；应用组角色
不重复写入协议注册。UI selector 必须显式注册并匹配标准配置登录 client，不能从
应用组成员的额外身份类别推断。全局 MCP 能力词汇表不能扩大 client 注册范围。

资源查询域的 namespace exact/subtrees 逐值使用 `[A-Za-z0-9_-]+(?:[.][A-Za-z0-9_-]+)*`；
资源 ID 必须非空、不带首尾空白或控制字符。有效 opaque ID 保留原字节，不按冒号、
斜线或其他符号推断资源含义。codec 的结构校验不能替代这些构造边界的语义检查。

生产书签返回使用 `micronaut.security.redirect.prior-to-login: true`。REQ-0403 已随
提交 `d3247f96226668350efa359625272f4a16e02a4c` 的成功 CI `44407072165` 发布，正式镜像
为 `ghcr.io/ai-specs/kestra-overlay@sha256:0bbf3c61e3c3e550b42338202cd6f9ea008db31ed14a706bb42805c5e18b6efd`。
该首次发布记录不限制后续版本；下方 REQ-0404a/b 已包含在已核对正式宿主中。模式 A/B 共用框架返回 cookie。匿名访问受保护的业务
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
