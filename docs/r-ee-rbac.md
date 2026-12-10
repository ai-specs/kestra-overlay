> 当前状态：已核对正式宿主 `4c5ba4d`、成功 CI `46373108361` 与镜像推广；
> 版本、digest 和核对限制见[正式宿主证据](host-release-status.md)。
> 下方已由实际 patch 实现的调查、阶段方案及“未发布”记录属于历史依据，不是待实施任务。
> 尚未适配的资源、后端和操作仍保持原限制；宿主发布不代表插件或生产组合通过。

## REQ-0416：namespace file 受限路径查询与精确读取（已接收，本地验证中、未发布）

本标题保留历史锚点。该机制已实现并随 `4c5ba4d` 发布；下方本地验证描述发布前阶段。

消费项目为 `kestra-plugin-amis-apps`。主控在 root06 生产组合模式 B 中确认文件树请求
返回 403：RBAC 的 READ/LIST 求交产生受限文件路径域，0401 typed gate 拒绝
`NAMESPACE_FILE COMPLETE_QUERY`。即使仅放开 gate，metadata JDBC 查询仍未绑定路径字段，
`NamespaceDomainCondition` 在受限 ID 配合空 ID 字段时继续拒绝。该运行证据由部署主控
提供，本仓不读取消费项目源码或 jar 作为构建输入，也不将其记为本仓已执行测试。

主控已接收入口 B 最小契约：沿用 typed V2、评估生命周期和现有 metadata repository，
允许 namespace 域内 `NAMESPACE_FILE` 的受限 ID 完整查询；将
`NAMESPACE_FILE_METADATA` 的资源选择字段适配为 `path`，不是 `id`；补齐对应查询能力
白名单与精确 READ 适配。每个 namespace/path term 的关联、排除与求交必须保持。
授权条件必须与原 tenant、当前/历史 revision 及其他查询条件求 AND，在分页和 total 前
执行；不得移除旧过滤或放宽其他未适配资源。文件路径以存储规范路径精确比较，不把
路径字符串解释为前缀许可。原生写入和删除授权保持不变。

0410 只提供认证后入口，不能代替文件权限。0414 是 Flow READ/EXECUTE 驱动的单文件
运行读取，不授予列表或原生管理权限；其私有 Owner metadata 域不得用于本需求。
overlay 只负责通用 gate、存储字段及精确读取适配。READ/LIST 策略组合归授权扩展；
文件树、编辑器、内容解释、缓存与 AMIS 模型归消费项目。无新业务 API、策略模型或 jar
构建依赖。旧镜像继续拒绝，不提供绕过回退；上游升级必须重验 path、tenant、revision
和所有调用方能力白名单。

宿主独立门必须覆盖：受限路径 LIST 和精确 READ、namespace/path 关联反例、同名跨域
路径、exact/subtree/排除、多 term、ALL_IDS、分页与 total、实际 metadata 当前/历史
revision 及 tenant 隔离、未知资源与空 ID 字段拒绝、身份和组件失败、取消与撤权、模式 A
及 0414 回归。拒绝必须检查零内容 I/O 或零写入副作用。新增矩阵必须具名并进入精确
数量门，失败报告保留。完整 local-ci、独立镜像门和正式 CI/发布依次完成后，消费项目
才可使用正式产物；本轮仅授权本地实施，不提交、推送或发布。部署仓随后用精确镜像
digest 和 jar hash 重跑 root06，核对完整列表、逐文件允许/拒绝及只读/修改分离。

## v2.0.13 升级说明

REQ-0416 本地验证记录（2026-11-30，未提交、未发布）：原宿主自有五项红例四失败、
一通过、零跳过；最终定向30项全部通过。新增 NamespaceFileDomainTest 五项和
NamespaceFileMetadataDomainTest 三项覆盖 gate、SQL path、精确 READ、deleted、路径
前缀/子串拒绝、跨 namespace 同路径、tenant/revision、撤权及取消关闭。完整 local-ci
通过，webserver710项零失败/错误、2项既有镜像专用跳过不计通过；UI160与偏好31通过。
归属迁移涉及0401的Gate/JDBC函数、0402同源SYSTEM拒绝行和0405查询能力函数，其余
文件段保持原字节。结构15/0、实际apply17/0，70/70补丁重放；459个全触达文件在dev、
verify和独立重放树逐字节一致。详细本地证据位于本次独占worktree的
`.work/owner/`，不是正式CI或部署组合报告。宿主镜像门结果另由主控核对。

当前源码 BASE 固定 v2.0.13 / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe`。
此次升级不改变 typed V2、评估生命周期、来源传播、相关查询域或失败关闭契约。
AI 工具仍在真实执行前后授权，并保留上游新增的 provider/实例结果预算与拒绝行为。
上游秘密输入展示遮蔽和命名空间 replacement 安全回归纳入独立具名门，不减少现有门。
正式消费以最终提交自身 CI、镜像推广与报告审计为准；本地候选不得作为正式插件输入。
下方按日期记录的发布状态只描述当时版本，不覆盖 README 当前源码与条件式发布入口；
公开契约和安全要求继续适用，真实业务组合由部署仓验收。

## REQ-0407：MCP 后台工具刷新隔离调用方连接上下文（2026-11-23，历史实施记录）

消费项目为 `kestra-plugin-rbac`，但修复归宿主后台机制，不引入插件业务模型或权限例外。
部署仓 CI `45092941429` 使用正式宿主 `e27864c` 与插件 `3645f7b`，在
wrong-application-group 检查期间，01:35:33 后台刷新报告 Connection is closed；
01:36:12 刷新查询被取消，随后 FlowInterface 队列查询报告 transaction aborted 并触发
宿主 fatal 关闭。原始证据为部署仓报告 `fragments.hostFatalDiagnostics`、
`hostExitDiagnostics` 及对应 queue-fatal 摘要。未执行 dependencyFault 表改名。

独立 H2 机制复现使用真实 ApplicationContext、Micronaut ConnectionOperations.executeRead、
真实 McpServerHandlerTransport.refreshTools 和 McpToolService spy。调用方 Test worker
持有的 Connection 与 boundedElastic 后台读取的 Connection 是同一 Java 对象，后台同时
继承 PropagatedContext marker。安全隔离断言原实现红：1失败、0跳过；在后台发布与订阅
边界使用 empty PropagatedContext 的对照绿：1通过、0跳过。证据位于本仓忽略目录
`.work/queue-context-20261123/logs/run-red.log`、`run-empty.log` 及对应 XML。
这证明连接上下文传播机制；未用 H2 冒充 PostgreSQL 取消、fatal 或生产组合验收。
取消请求的最初来源、CI 中实际连接身份及同步 findRevisions 的责任尚未由该探针证明。

0170 的 subscribeOn 只改变线程，Micronaut 自动传播仍携带 ConnectionStatus；0366 仅验证
工具调用身份路径，不能覆盖后台刷新。最小接收范围为 0407：后台工具刷新发布和订阅必须
显式采用空 PropagatedContext，不继承队列连接、事务、授权 evaluation 或 HTTP request；
tenant/server 参数显式捕获不变。工具调用的可信身份和权限路径不变，不增加公共 SPI。
模式 A/B 均适用。错误继续按既有 Mono 错误信号交付；不得修改队列 fatal、重试、自动重启
或拒绝断言。已有并发 server 注册、工具更新与关闭生命周期必须保留。

宿主定向门覆盖调用方关闭后后台实际读取、并发隔离、业务错误不污染调用方连接、模式
A/B 和后台上下文清理，新增6项与既有15项共21项通过。生产变更仅限 refreshTools；
0170 原调度块交由0407接管，其他文件段逐字节不变。63补丁重放444文件与已测源码
逐字节一致，结构检查17/0，独立索引 cached diff 检查退出0，不使用空白或来源豁免。

本地验证（2026-11-23）：完整原 local-ci 退出0，脚本自测30、后端631项零失败/错误、
其中2项既有镜像专用 assume 不计通过；core3、UI153、翻译/构建与 executable 通过。
本机 arm64 候选镜像 ID 为
`sha256:36da750c7cbbe8a0dfeabc3fc05be49dfc10b24af6983263543a5019286ec96f`，
实际提取 executable 的 SHA-256 为
`68822c4eb9dccd8e660e87c43d239086e4885ce15e704dbcd1ba6c8f3fba8c21`，
与本轮构建一致；镜像内532个UI资源与10个公开SDK资源逐hash一致，零内置插件jar。
classpath、OIDC35、MCP4份XML（含原镜像专用检查）、form、env串行通过；form/env
分别归档11份认证报告与截图，每门结束核对本owner容器、网络、卷为空。原生列表21与
详情37零失败/跳过/未运行；显式测试transport不代表生产身份、数据库或插件组合。
本轮镜像公开输入SDK949/949、geometry64/64通过，零失败/跳过/未运行；最终审计通过。

完整报告位于忽略目录 `.work/queue-context-20261123/`。正式CI、双架构发布、镜像推广
及部署仓生产组合验收均未执行。候选未发布，不得作为正式插件编译输入或生产版本。

证据保留限制：原完整 local-ci 的631项后端XML未在MCP镜像门覆盖前封存。原运行日志
及主控当时读取的计数审计保留，但摘要不能代替原XML。随后原后端完整选择命令实际
单独重跑，134份XML（631项、零失败/错误、2项既有镜像专用跳过）保存于
`backend-retest-xml/`，命令与日志位于 `logs/backend-rearchive-command.sh` 和
`logs/backend-rearchive.log`。这些是相关后端重测，不冒称原完整门报告，也不与原门
core/UI报告拼接为一次新完整运行。原core3、UI153报告另存于 `fullci-evidence/`。

## REQ-0406：Flow 首屏配置重载与身份失效补偿（2026-11-23，正式发布；下文保留接收记录）

本节发布事实优先于下方历史候选记录：0406 已随宿主 `e27864c` / CI `45069032782`
正式发布，digest `sha256:116c5503bbca8b889c65de95ae86afdf196be461f1201dabda7e5f2fc8b492f8`。
0405 已随宿主 `84fe614` / CI `44463537757` 发布。下方候选标题保留接收时的历史状态，
不能用于否定正式输入，也不能证明本轮0407候选已发布或生产组合通过。

消费项目为 `kestra-plugin-rbac`。主控在正式宿主 `84fe614` / 镜像 digest
`sha256:e53cee7718204388fdf3da2460ed0a191446298ce1bd0b98fd8f392daa297a69`
与插件 `c45cd91` 的模式 B 生产组合中，以 `company.reference` 的受限测试账号完成
首次改密和登录，直接进入 `/ui/main/flows`。原生 search 200、同 cookie 查询 total=1，
页面却显示 No Flows Found；点击原生 Refresh data 后立即显示，reload 再次为空。
部署仓证据入口为 `.work/mode-b-permission-counterexamples/target-ui-diagnostic/` 下
`ego-initial.json`、`ego-after-native-refresh.txt` 与 `ego-pinia-timeline.json`。
182–185ms 期间能力开关和登录状态均为 true，misc 变更仍引发 Flow store 清空。
主控另在同一独占组合关闭 RBAC 并移除 jar 挂载，模式 A 的 configRequired=false；
自然首屏仍空，同 cookie API total=1，原生刷新立即恢复，证据为同目录 `ego-mode-a.json`。
这些路径只用于审查，不是宿主构建输入；生产范围与身份验收仍由部署仓负责。

现机制不足：0404 用 `watch(() => [sources...])` 返回新数组，App 异步重新加载 configs
时，即使 boolean 未变化，数组引用变化仍触发 identityChanged。该回调同步清空列表并
递增 pageGeneration；在途 search 的 commit:false 结果因此被丢弃，已提交列表也会清空。
既有表格不因 data 清空而自动重载，故页面停留在空列表。现有十项测试预置稳定 configs，
没有真实 App 初始化的同值对象替换，也只验证身份切换清空，没有验证新身份加载恢复。

接收的最小修复为 0406 增量补丁：监听独立来源并按值比较；同值 configs 对象替换不得
清空列表或丢弃在途结果。真实 user、登录状态、tenant 或能力模式变化仍须同步清空旧列表、
失效能力并隔离旧响应；已挂载且登录状态允许时，按当前分页、排序和筛选补偿一次加载。
变化合并到 Vue 更新后调度，卸载取消补偿，退出不得重新请求。未知模式不得当成 OSS；
undefined→true/false 必须在安全失效后恢复当前查询。不得仅删除安全失效来修复首屏。
SDK 仍只保证代次隔离，不宣称物理 HTTP 取消。无新 Java SPI、HTTP 字段、权限策略或
业务模型；模式 A 不装插件且 false 时保留 OSS 查询，模式 B 继续逐目标能力预检和服务端授权。

宿主回归门保留原十项及原诊断/source hash 审计；新增同值配置替换（请求前/在途/提交后）、
undefined→true/false、真实身份/tenant/模式变化后的延迟旧响应与当前查询恢复、退出和卸载
禁止补偿。真实浏览器使用原生列表与 Refresh data；明确测试 transport 不代表生产身份。
独立门必须具名、零失败/跳过/未运行并绑定最终输入。完整本地门、正式 CI 与镜像发布由
主控另行协调；部署仓随后使用兼容正式产物复测模式 A/B 生产登录、直接访问、reload、
原生刷新、授权列表及无执行权限时不发 latest/chart，保留拒绝与副作用门。本段仅表示
缺陷接收和候选设计，不表示修复已发布、插件兼容已验证或 Compose 验收通过。

本地验证（2026-11-23，未发布）：最终原生列表 Ego/Playwright 各21/21、详情各37/37，
均零失败/跳过/未运行，严格诊断与结束输入 hash 复算通过。CI 驱动曾将 async predicate
的 Promise 当成成功；本机 Chromium 的 async false 反例证实。两个原生门的 Playwright
适配器现共用有界 await evaluate helper，仅 literal true 成功；6项离线反例和实际浏览器
false超时/false到true/throw检查通过，不放宽业务断言或诊断分类。合法 total=50、size=25
租户切换确认旧 held 与补偿请求均保留 page=2、排序和筛选，并显示25行。

完整原 local-ci.sh 通过：脚本自测29、namespace6、后端625（623通过，2项既有镜像专用
assume，不计通过）、core3、UI18文件153项、翻译/构建和 executable。镜像 MCP 原门
随后实际执行4份XML，包含先前两项镜像专用检查，均零失败/错误/跳过。后续仅10个浏览器
测试/适配文件变化；原完整门的 inputs.json 与XML保留，不伪称以新hash重跑后端。
两个 Git 测试 delta 刷新验证树后，最终62补丁/443触达文件在 dev、全新重放树及完整门
验证树逐字节相同；结构17/0。4711个生产输入及实际资源内容完全相同，聚合hash和
executable未变，绑定证明见 `fullci/final-source-rebinding.json`。0404仅移出两处接线，
其他23文件与正式61补丁树一致；0406接管BASE独立边界，触达17文件。

本机 arm64 候选镜像 `kestra-overlay:flow-list-initial-20261123` 的 digest 为
`sha256:6c994ee50ef5440d46e845c3c28cacb5c94f32e53936a478460a1081d561b2c6`，使用
原Dockerfile、固定 IMAGE_BASE c5115b、零外部jar及 staged executable SHA-256
`3f1dcc1d030695f1af2aa235f5b10f1511cf73114c0d4ced0ce8db6865e72ecb`。
classpath H2、OIDC35、MCP、form/env原镜像门已串行通过，每门结束docker ps为空。
SDK公开输入从此实际候选镜像提取；geometry64/64、SDK949/949完整通过，零失败/跳过/未运行，
SDK严格报告、当前source/build hash、诊断零错误及两门同一buildId复核通过。
所有本轮证据位于本仓 `.work/flow-list-initial-20261123/`，最终列表报告为
`driver-fixed-ego/` 与 `driver-fixed-playwright/`，详情为 `detail-driver-fixed-ego/` 与
`detail-driver-fixed-playwright/`，原完整门/最终绑定为 `fullci/`，结构为
`replay-all-gates-final-structure.log`。正式CI、镜像推送/推广及部署仓生产组合未执行。

宿主原生列表浏览器报告附属公开产物为 `published-classifier.mjs`：
`scripts/run-flow-execution-browser.sh` 在 driver 执行前，将最终已重放验证树的
`ui/tests/flow-execution-capabilities/diagnostics.mjs` 原字节复制到 OUTPUT。正式
`native-flow-execution-browser` artifact 一同发布该文件。消费方从对应正式成功 CI
实际下载，并核对其 SHA-256 与独立输入锁及报告 `inputs["./diagnostics.mjs"]` 一致；
不得只从0404初始new-file段推断已被0406修改的最终源。不新增业务API或授权契约。

# R-EE-RBAC：OSS 上的外部细粒度授权能力（需求文档）

## 2026-11-18 namespace 补集与未解析操作收窄提案

### 2026-11-18 消费者审计与特殊功能调查（0401/0402 已正式发布）

本次已发布机制为 REQ-0401（19 文件，域代数和相关执行）与 REQ-0402（4 文件，未知操作拒绝）。
原完整相关包执行 296 项全部通过；随后新增 namespace 合成候选、H2 拓扑双端、
ChartDataService 分子/分母 H2 count 与 unsupported-ID REST 403/零业务调用专项。
最终 namespace-scoped COMPLETE_QUERY 保留相关 IDs，标量和创建空 ID 仍要求 ALL_IDS；
构造时请求域外 namespace 与 gate 策略拒绝分别测试，不能合并为同一拒绝阶段。
最终源码另有定向报告，不能将不同轮报告拼成一次完整执行。本次完整 localCI 已运行：
后端597项（595通过、0失败、2项原镜像专项 assume）、core3、UI130通过，真实单例
PostgreSQL 已执行并自动清理；classpath H2、OIDC35、MCP、form/env及geometry64
候选镜像门通过，SDK949最终949项全部通过，具名ID唯一、零失败/未运行且source hash
复核一致。上述为发布前本地证据。REQ-0401/0402 随 `d6c26ec` 的正式 CI
[44278423018](https://github.com/ai-specs/kestra-overlay/actions/runs/44278423018) 通过并发布，
镜像摘要为 `sha256:571926cbc65f00646a03724ebb6045dbff1fd00214da2ed7197eb26c314fa889`。
该发布事实不代表消费插件或部署组合已全部验收。
0260 仅重新生成 JDBC 单个 diff 段，将 Field 声明移到 scope 声明之前，避免新增补丁
与既有插入边界重叠；其他文件段保持原字节，不修改 checker。0401/0402 均从 Git
中间树生成，58 个 patch 在独立 verify 顺序重放后与冻结 dev 树字节一致。

本轮使用 BASE `172dd0f3760fb1255d3b22bd1fd07ce31b173fa3` 顺序应用既有补丁，
在独占开发树调查。下表区分执行入口与验证状态；源码接通不能代替正式 CI 或组合验收。

| 消费者与具体方法 | 域执行方式 | 正反例与限制 |
| --- | --- | --- |
| `AbstractJdbcRepository.aclCondition(Resource,String)` | 优先 structuredDomain，逐 term OR，项内包含/排除/IDs | H2 分页、总数、聚合和相关 IDs；非 FLOW/EXECUTION 受限 IDs 明确拒绝，不计支持 |
| `AbstractJdbcFlowRepository.singleReadFilter`、execution repository | 精确读调用 resourceReadAllowed，查询走统一 JDBC 条件 | Flow 详情 IDs、范围外拒绝；执行 owner 仍由宿主解析 |
| `AbstractJdbcLogDataStore.aclCondition` | 独立日志 structuredDomain，复用 SQL term 编译 | H2 子树补集、带下划线根与前缀碰撞；受限 IDs 不支持并在 gate 拒绝 |
| `TypedNamespaceAccessControl.domain/resourceReadAllowed/namespaceAllowed` | 短评估取得 QueryDomain，实际谓词使用 effectiveDomain | 单资源关联 ID 与 namespace；旧 AccessScope 只作可表达的投影，不能携带补集 |
| `NamespaceController.getNamespaces/searchNamespaces/autocompleteNamespaces` | namespaceAllowed 过滤合成、强制及 system 候选，先过滤再分页 | 既有合成候选/分页门；新增真实 controller 补集 company/company.sub 拒绝、company2/outside 允许 |
| `AbstractJdbcFlowTopologyRepository`、`GraphService` 展开子流程 | 拓扑两端 JDBC ACL，展开 owner 经 namespaceAllowed | 既有展开拒绝回归；新增 H2 双端补集只保留两端均允许的边 |
| KV 与 namespace-file metadata store | JDBC 查询入口；验证 facade 保留原评估上下文 | 不支持相关 ID 查询时拒绝；不能宣称全部 KV/file 查询支持 ID 限制 |
| `TypedDashboardGate`、`ChartDataService.fetchData/fetchValue` | datasource 操作与请求域求交，repository 执行 structured term | 新增 ChartDataService KPI 分子/分母分别执行 H2 count，补集排除 company 子树并保留 outside/company2，结果50%；生产 dashboard 仍归部署验收 |
| `FiniteBodyAuthorization`、SSE 授权 helper | 正文订阅/逐记录新评估保留实际查询域 | 既有 CSV/SSE 回归；流式运行产物未验收 |
| `TypedTenantResourceAccessControl.domain` | MCP_SERVER TENANT term IDs，不能借 namespace GLOBAL | MCP_SERVER/METADATA/AI gate 正例与 mixed 拒绝；租户 SQL 正常门仍须发布前核对 |
| `AiToolAuthorization.scoped` | 每个实际 namespace/ID 调用 resourceAllowed | 旧 ID 空值判断已迁移；AI 工具包仍须完整回归 |
| `McpToolService.fetchFlowWithMcpToolTrigger/visibleToolSpecs` | findWithNoAcl 获取候选；同一次 capabilities.evaluation 内逐 Flow readable 进入 V2 scalar gate | 默认旧 GLOBAL 上界下测试 company.sub 同 namespace 两 ID、补集、company2、协议 scope 与 tenant 错误；不是 repository ACL 过滤 |
| `McpToolService.buildCallHandler`、`McpCapabilityGate.execute/preflight/outputs` | 旧独立 AccessScope 上界后，typed READ/EXECUTE/CREATE/输出及依赖逐项授权 | list 允许不授执行；保留协议 scope、可信上下文与运行时门；真实执行拒绝专项需另核对 |
| `McpToolScope`、`McpServerHandlerTransport` | 保留既有独立 AccessScope 上界与身份/协议缓存隔离，动态 list 每请求重算 typed READ | 未新增结构化 MCP SPI；默认 GLOBAL 不替代 typed 决策；旧空 IDs 按 AccessScope.resourceAllowed 的既有不限语义处理，V2 RESTRICTED_IDS 空集仍为空 |

MCP 新 `executableDomain` SPI 调查已由主控拒绝：生产没有此需求，已有每 Flow typed gate
可以执行补集和相关 IDs。调查差异仅保存在忽略的独占工作目录；四个 MCP 生产文件已按
完整已应用 overlay 的 index 快照恢复，不从 BASE HEAD 恢复，不改变旧缓存协议。

当前 BASE 的特殊功能分类建议如下，供主控逐项裁决，不预授未知路径：

| 实际 controller/handler | 已有分类或实际缺口 | 最小后续方案 |
| --- | --- | --- |
| `PluginController.installPlugins/getInstallJob/detectMissingPlugins` | 安装发起与 job 查询没有明确稳定许可；detect 需进一步核对是否纯分析 | 候选有限插件安装功能与独立读/执行动作；先审查实际副作用和 job 归属，不新增泛 FEATURE |
| Plugin schemas/properties/inputs/list/icons/documentation/UI | 现有 METADATA READ | 继续复用，不因插件安装需求扩大 METADATA |
| `MiscController.getConfiguration/getExpressionFilters/getExpressionFunctions` | METADATA READ；配置 API 为读取 | 复用；没有证据支持新增“服务配置写”功能 |
| `MiscController.getUsages` | FLOW/EXECUTION 查询与统计 | 必须执行数据域，不是特殊功能 |
| `McpServerController.listMcps/getMcp/createMcp/updateMcp/toggleMcp/deleteMcp` | 明确 MCP_SERVER tenant 配置操作 | 复用 tenant typed 声明，不创建特殊功能 |
| AI providers/agent thread/chat/confirm、实际工具 | AI.READ/EXECUTE 与业务子操作 | 复用；功能许可不能绕过工具数据域 |
| `FlowController.updateFlowsInNamespace/bulkUpdateFlows/importFlows`、source replace、delete/disable/enable by-query/by-ids | 普通数据批量，当前 adapter 未完整解析 | 单独最小批量 typed patch，先生成完整 namespace/ID/动作计划再产生副作用；本批保持拒绝 |
| Trigger unlock/restart/backfill/set-disabled 的单项与 by-query/by-triggers | 普通 TRIGGER/EXECUTION 数据操作，现有 adapter 覆盖不足 | 按实际目标分类并补完整计划；不能作为 SYSTEM 或 feature |
| Blueprint search/get/source/graph/tags | 资源读取，现有 adapter 覆盖不足 | 后续明确 BLUEPRINT/METADATA 分类；不是特殊功能 |
| Dashboard preview/export | 实际 datasource 数据查询 | 复用 dashboard gate，不能用特殊功能扩大查询域 |

未知 SYSTEM 拒绝是本批安全收窄；上表未适配正常操作仍属未完成能力，不将全拒绝计为支持。
特殊功能标识清单尚未获主控批准，本批不新增 feature 类型、标识或泛 SYSTEM 许可。

**裁决：入口 B/C 已接收；REQ-0401/0402 已随 d6c26ec 的 CI 44278423018 正式发布。**
本节取代下文关于“未知业务操作生成 SYSTEM/EXECUTE 并可由实例权限放行”的设计。
下文保留接收时的目标约束；已实现的具体 Java 类型和限制以本仓 README 的 V2 候选
契约为准。特殊功能与普通批量路径尚未实现，不在本次域机制通过范围内。

### 消费行为、证据与现有机制不足

消费项目为 `ai-specs/kestra-plugin-rbac`。部署仓主控已真实复现：默认首装账号可在
`outside` 创建 Flow 和 KV；插件在普通数据声明之前按管理域放行，绕过原 namespace
写范围。这一业务策略缺陷归插件修复。宿主必须同时补齐普通范围表达和未解析操作拒绝，
否则收窄插件仍不能安全保留未知路径或表达动态 namespace 补集。

主控已核对消费项目的正式产物 pin 与提取 provenance 均为镜像
`sha256:dd40ed1149ac322fa175055481100e70d01c345c11d67eabc4f5ee2f5e28379b`。
对该正式产物的 `OssRestOperationAdapter` 反汇编确认：未知非扩展 controller 与 Flow
未知 handler 均调用 `administrative(tenant)`；它生成 `SYSTEM/EXECUTE`、namespace 和
resourceId 均为空、GLOBAL 查询域、COMPLETE_BATCH、EXTERNAL。该 Operation 没有路由
或功能标识，不能区分真正特殊功能与普通资源未适配的批量或导入路径。此处确认兜底机制，
不声称已穷尽并真实执行全部 bulk/import HTTP handler。

同一公开 QueryDomain 的 `contains` 和 ResourceDomain 的 `allows` 使用
`excludedNamespaces.contains(namespace)`，只排除精确名称，不能排除整棵子树。
现有 NamespaceAccessControl、JDBC/log ACL、typed gate 与评估生命周期应继续复用；
OSS 查询钩子没有补全此代数，旧单一 namespace grant 或精确排除也不能枚举未来子空间。
调查可复现入口为对固定正式 executable 中的 host-webserver.jar 执行
`javap -c -p io.kestra.webserver.rbac.OssRestOperationAdapter`，并分别检查
`TypedAuthorization$QueryDomain`、`TypedAuthorization$QueryDomain$ResourceDomain`。
宿主接收和测试不得依赖部署仓反汇编文件或真实插件源码。

### 结构化域与精确集合语义

采用版本化的相关项析取范式（DNF）：域是有限个 term 的并集。每个 term 必须独立保存
资源范围、namespace 包含域、namespace 排除域、ID 选择器。宿主只接结构化值，不解析
`!company`、角色、scope 或任何插件语法。Java 类型与固定上限已在本批冻结，公开
形状见 README 的 V2 候选契约；不得静默改变已发布 V1 构造器的含义。

| 组成 | 目标契约 |
| --- | --- |
| 资源范围 | 显式区分 NAMESPACE 与 TENANT。namespace GLOBAL 仅表示当前已验证 tenant 内全部合法具体 namespace 的宇宙 U，不含 null，不跨 tenant；TENANT 表示没有 namespace 的租户资源，不是 U 的别名 |
| 包含域 I | 显式 ALL_NAMESPACES，或精确名称集合与子树根集合的并集；空受限集合为空。子树包含自身及点分隔后代，不含相似前缀 |
| 排除域 E | 精确名称集合与子树根集合的并集；每项仅约束所属 term。只允许 NAMESPACE term 使用 namespace 选择器 |
| ID 选择器 J | 显式 ALL_IDS 或 RESTRICTED_IDS 集合；受限空集合为空，不能升级为全部。ID 与同一 term 的 I/E 绑定；不得把不同 term 的 namespace 与 IDs 做无条件交叉组合 |
| term 谓词 | 对 NAMESPACE 资源，实际 tenant 必须匹配，具体 namespace n 属于 I 且不属于 E，实际资源 ID 属于 J；无 ID 的合法操作必须有单独定义的 ALL_IDS 规则，不能借 null 匹配受限 IDs |
| TENANT term | 无 namespace 包含域或排除域；仅匹配已分类的无 namespace 租户资源及其 ID 规则。不得用 TENANT 代表 namespace GLOBAL，也不得用 GLOBAL 授予特殊功能 |

域并集直接保留独立 term。不得跨 term 汇总排除项：合并排除会误拒，丢弃排除会泄漏。
例如 `(U \\ subtree(company)) × {a}` 与 `subtree(company) × {b}` 并集，必须允许
outside/a 与 company/b，拒绝 outside/b 与 company/a。另一条正向 company grant
仍独立生效；补集不是全局 deny。新 namespace 按谓词即时判断，不在授权保存时枚举。
消费方的 `!company` 且 `descendants=true` 必须翻译为 main 的 namespace 宇宙 U
减去 company 自身及其点分隔后代；company2 保留。该例仅说明消费方预期集合，
宿主不接收或解析感叹号字符串。

交集对左右 term 做笛卡尔配对：资源范围与 tenant 必须一致；每对结果为
`(I_left ∩ I_right) \\ (E_left ∪ E_right)`，IDs 为 `J_left ∩ J_right`。
ALL 是各自宇宙中的恒等元，空结果丢弃；NAMESPACE 与 TENANT 配对为空。
READ/LIST 或请求域与授权域的求交都使用此代数；调用方的策略组合仍归扩展。
不得把顶层旧 exclusions 全局传播到互不相关的并集项。

必须设置并公开有限复杂度上限，至少约束输入 term 数、每项选择器/ID 数、交集配对数
和归一化后输出项数。本批固定 terms256、每项包含/排除各128、IDs256、配对4096。
构造、求交或 SQL 编译
超限必须在业务查询或副作用前明确拒绝；不得截断、丢弃排除、退回 GLOBAL 或只检查前几项。
未知版本、非法 namespace、混用 TENANT 选择器、身份或 tenant 缺失同样失败关闭。

### 实际执行、未解析操作与特殊功能

所有查询执行器必须将相关 term 编译为 OR，每项内部为包含 AND NOT 排除 AND IDs；
tenant 条件必须在所有 OR 项之外强制成立。子树条件为相等或点分隔后代，SQL 必须
参数化并正确处理 LIKE 转义，不能用裸前缀或拼接用户文本。列表、total、分页、统计、
聚合、日志、namespace 合成候选、dashboard 数据源与导出必须在读取结果前执行同一域。
详情与实际写入/执行检查使用同一 namespace×ID 谓词，不得展平关联项或读取后过滤分页。
不支持某资源 ID 条件或补集的执行器必须拒绝该域，不得近似为 namespace-only。

未识别 controller、handler、数据源、资源归属和空/不完整批量计划必须拒绝；不得生成
可被策略授予的通用 SYSTEM.EXECUTE。批量/导入必须先解析全部实际资源与动作，在第一项
数据库、存储、队列或外部副作用前完成完整计划授权；不能完整解析则拒绝整个操作。
后续运行时 gate 和可信身份、CSRF、MCP 能力范围、短期评估生命周期仍独立有效。

真正特殊功能必须没有 tenant/namespace 数据范围语义，并由宿主显式登记稳定功能标识
与明确动作。候选公开形状为独立、版本化的功能操作：`featureId + action + source`，
使用现有可信身份与评估边界；不得拿 namespace GLOBAL、TENANT 或空 resourceId 代替。
标识必须是宿主拥有的语义标识，不是 controller、handler、URL 或插件管理域。
允许的 featureId/action 对必须在发布契约中逐项列明；本提案不预授任何功能，不保留
“other”或通配功能。未知、重复、版本不符及未登记组合拒绝。若所谓特殊功能实际读写
业务资源，必须改为相应 typed 数据操作，或将其子操作加入完整计划，不能借功能许可绕过。
扩展决定各功能授予和撤销，不要求使用一个不可拆分管理许可。

### 兼容、升级与双方职责

旧精确排除必须继续保持精确含义；不得升级为子树排除。新补集不能降级传给旧 provider
或执行器。新增公开版本须有明确能力协商和最低兼容版本；宿主或 provider 不支持必需
语义时拒绝启用该组合，不得忽略新字段。旧 SYSTEM 兜底的撤除会收窄既有许可，未适配
路由会被拒绝；发布说明须列出受影响操作、明确支持列表及迁移要求，不为兼容继续泛放行。

overlay 负责公开代数、实际执行器、完整操作解析、稳定功能分类及独立发布；插件负责
用户表达式、权限数据与界面、首装计划和已有声明显式维护。宿主不包含插件业务模型，
不自动改写扩展存储或补授权限。先发布通过全部宿主门的镜像，再由插件独立消费、测试、
发布，最后由部署仓验收。仅先关闭 SYSTEM 兜底可形成阶段性安全修正，但不表示补集、
全部正常业务路径或组合已交付。

### 必需独立测试与组合验收

宿主仅使用自有最小 provider 与测试数据，不能读取或构建真实插件。必须新增具名门：

- 代数：精确/子树排除、company2、未来子空间、空域、GLOBAL 与 TENANT 分离、相关
  IDs、独立 term 并集、逐项交集、交换律与对有限宇宙逐点谓词的等价性、复杂度超限拒绝。
- 执行：真实 SQL 与独立日志条件、详情、分页/total/聚合/统计、namespace 合成候选、
  dashboard 与导出均验证相关项；不支持 IDs 或补集时拒绝，不能只测 DTO 或字符串 SQL。
- 操作：未知 controller/handler、Flow 默认分支、普通批量/导入混合允许与拒绝资源、
  未解析归属和空计划，拒绝前后核对数据库/存储/队列及延迟副作用。明确可支持的批量
  路由必须有成功用例，不能把全拒绝计为完整支持。
- 功能：逐 featureId/action 正反例、未知和重复标识、无权限、撤权、跨主体与未知版本；
  功能许可不得放行普通数据操作。保留身份、CSRF、MCP、评估生命周期和关闭 RBAC 回归。
- 兼容：旧 V1 精确排除不变、新旧版本不兼容失败关闭、超限或异常无业务调用；报告核对
  精确具名集合及零失败/跳过/未运行。具体新增数量随实现冻结，不能借文档声明已经通过。

部署仓另用正式镜像与插件产物执行真实双账号登录：首账号 company 子树读写，子树补集
只读；第二账号仅 company.sub 子树 Flow/KV 读写，其他范围拒绝。读取须核对列表、详情、
总数与相关 IDs，允许写须真实 UI 保存读回，拒绝须核对即时与延迟副作用；补集不通过
特殊功能授权。此为组合条件，不放入 overlay CI，不作为本次文档交付已运行结果。

2026-11-11 最新本地候选为第二候选（未提交/未发布）：源内 SSE 授权 helper，
49 patch 重放17/0、356触达文件字节一致；完整local-ci后端453项中451通过、0失败、
2镜像专用跳过，UI126通过。候选镜像2e2895e6、executable ef2992e4已内容核对。
主控真实Ego十次生产创建保存执行、数据库SUCCESS及SSE id=end通过，通知零；加载失败
语义、八秒关闭和路由清理已实测。宿主classpath、onboarding21、auth-recovery4、OIDC35、
MCP四XML各1/0/0/0、form/env整脚本含dependency503各七项、SDK949和geometry64均已通过。
SDK949具名ID顺序、source hash及buildId已核对，零失败/跳过/未运行及诊断错误。
正式CI、镜像推广及最终组合交付仍待主控审查。


## 原生 popup reference 被误判外部点击（2026-10-31，入口C已接收，未发布）

消费项目：`kestra-plugin-rbac`。其独立真实Chromium门在正式宿主`ff707ddd`、镜像
`sha256:15c7cace895531459fa1ef03446ec3945cd9ec1440c36a165c62b52e21472bac`的公开SDK
与固定design-system 0.5.0上复现：打开原生KsFilter的Add filters，进入高级筛选并Esc，
再次打开、滚动、点击同一trigger关闭时，popup先关闭又重开。插件CI41211531677中720项
全部运行，713通过/7失败，失败均为桌面此行为；Java286/PG108/生命周期24均通过。
完整artifact13046354851为67403323字节，ZIP SHA-256
`521d1e94fada2c0c28d6d6a5d32ffc7393bd046534b51a4dada44b0f87eb7798`。
七份真实trace均确认同一trigger的`aria-describedby`和同一popover id在leave后再次enter，
并非另一个tooltip。独立本机原生事件复现等待实际enter/leave类消失后失败；仅等visible
可能早于onShow注册，不能将此前本地绿色视为此行为通过。不得以固定延时或换关闭按钮掩盖。

现有机制为何不足：0384 SDK的window capture `mouseup`执行pointerOutside，insidePopup
只识别popup class或data标记；公开KsPopover的reference DOM未获得这个标记，虽然实际
reference与popover已有原生ARIA关联。SDK先当outside关闭，随后的原生click又切换打开。
公开helper本应隔离ShadowRoot中的原生outside行为；扩展无法可靠取得内部popup序号，
不应修改vendor组件或给其私有DOM打补丁。该归因来自公开SDK/npm实现与真实事件，不包含
插件业务路径或数据模型，因此按入口C接收为已有机制缺陷，不增加业务能力。

最小修复范围：只修0384已有ShadowRoot popup逻辑归属，确认当前已注册popup的真实
reference/trigger也在其内部；优先复用公开组件实际reference语义或本根内精确ARIA关联。
不得把任意button、同名id、其他ShadowRoot或失效reference当内部，不得全局禁止outside。
不变更业务API、Java授权、存储、主题CSS、vendor源码或默认动画。公开contract V1保持
兼容；修复算法由宿主适配组件的精确版本。若必须新增类型或属性，应先另行提出最小契约。

安全与异常：真正外部点击仍关闭当前popup；嵌套弹层按真实归属/激活顺序处理；同根不同
实例、不同根相同id、失效/移除触发器、未知ARIA与卸载后监听均须反例。不能依赖其他
客户端焦点，不能将内层点击误关外层，不能留下全局监听或把关闭改成授权放行。

双方职责和发布门：overlay以自有最小原生组件探针复现并补单元/真实浏览器门，不读取
插件源码或产物，不含业务CRUD；原SDK949与几何60不得减少，新增稳定进入后的trigger
toggle具名用例。必须完整本地校验、对应提交CI、实际下载报告及正式镜像推广。
插件先保留失败报告，强化精确实例与稳定原生状态断言，待正式SDK发布后才更新固定宿主
输入、独立编译jar、全720及自身CI；root仅在两者发布后运行生产流程与集成计划。
上游提供等价reference/ShadowRoot outside机制时移除该适配，不扩大支持组件名单。

## 授权身份复查阻塞事件循环（2026-10-30，已在48946d6独立发布）

版本记录：`48946d6`的CI`41007119467`五job成功，7件artifact实际下载重解析，
正式镜像digest为`d0d770076f026dd6c94d1c46ee7b6bbaa0dc5d3858645245cd0d74766549bfbe`，
双架构正常pull及created未启动提取的executable逐字节一致，SHA256为
`2e91a34a3bd0751eff756bdd9ea38b85831d342600ba1c1ea62a102d7445721a`。
BuildKit request/resolvedDependencies completeness为false，不能单凭provenance宣称完整
依赖可复现。下文本地候选输入仅为实施检查点，不能替代正式产物；后续提交必须分别
核对自身CI、推广及正式产物，部署组合仍由消费方独立验收。

消费项目：`kestra-plugin-rbac`。部署方以正式宿主`e0e952b`、正式插件`73fa96e`
运行两个真实管理员互删。原1.5秒并发门只有一个JDBC waiter及本次holder；两次完整
运行均失败，同一环境独立诊断可通过，说明调度相关而非允许降低双waiter标准。
第二次失败的实际SIGQUIT线程栈显示`default-eventLoopGroup-1-2`在
`OidcSecurityTransactions.lock → OidcProtocolState.lockSecurityState →
OidcTrustedIdentity.currentForAuthorization → AuthorizationEvaluations.boundary`等待JDBC。
宿主JVM持续运行；诊断仅打印线程栈。失败命令为部署方完整生产组合验收，实际锁样本
与线程栈已保存；本节自包含其归因，不要求宿主构建读取部署仓证据。

按入口C接收：0330既有通用授权boundary在订阅线程同步调用阻塞身份复查，控制器的
`@ExecuteOn(IO)`发生在更后面，不能保护此宿主激活点。不得用扩大事件循环数、延长
验收超时或复制扩展CRUD规避。最小面是在现有边界将可能阻塞的可信身份/评估初始化
调度到受控阻塞工作线程，并只传播所需授权来源/身份。不得复制JDBC事务上下文，不改
业务模型、存储、API形状或安全锁，不取消锁后身份重查，不降低403/503分类。

宿主负责边界调度、请求来源传播、取消/错误/资源释放。插件继续负责业务策略与CRUD。
公开类型与默认行为兼容；发布新宿主后插件仅从正式产物重编译，根仓再真实组合。
独立测试必须在单事件循环上提交两个被安全锁阻塞的授权初始化，证明循环上的独立心跳
仍可执行且两个初始化均能进入；还须覆盖请求上下文、身份不匹配、依赖不可用、取消和
评估资源恰好释放一次，并保留全部旧门。完整本地CI、正式镜像门与成功CI是发布门；
部署仓另须原1.5秒真实双waiter、互删/互停各一允许一拒绝、旧会话撤权及持久清理。
**附加面接收（2026-10-30，主控明确授权）**：公开`AuthorizationEvaluationV1.close()`
没有承诺创建CompletionStage的调用本身非阻塞。独立probe在已取得handle的取消线程
和取消后晚到handle的完成线程均复现心跳及回调阻塞，2项红测均失败、无error/skip。
仅扩充既有`closeOnce`的调度：同步唯一closing标记，实际close工厂在有界阻塞池和
空上下文执行；不复制请求、owner或JDBC事务上下文，不丢异常，保留released/failure/
timeout及恰好一次。资源释放通知不是此附加面接收依据，以后续明确授权为准。
精确新增门为`AuthorizationInitializationTest`10项及`AuthorizationCleanupSchedulingTest`
2项，原`AuthorizationEvaluationTest`16项完整保留。三组合并28项零失败、零跳过；
关闭工厂两项绿测均heartbeat=true、回调返回true、closes=1。完整门已针对最终补丁执行，结果见下文。

候选0330在订阅线程先建立owner，再用Reactor有界阻塞线程池执行可信身份读取和
provider初始化。只从Reactor或当前线程提取`AuthorizationInvocationContext`，从空上下文
重建来源；初始化不携带连接、事务、外层owner或查询上下文。身份读取期间取消后不再
进入begin；begin已经进入时不持owner监视器，取消可以立即结束边界，晚到句柄仍由
既有closeOnce释放。V1/V2公开签名、安全锁、锁后读取与403/503分类不变。

本轮证据保存在`.work/authorization-io-host/`。初始化红测2项及关闭工厂红测2项
均为实际行为失败，无error/skip；初始化旧实现采样entered=1、heartbeat=false，
新实现两个初始化均进入且心跳继续。关闭新实现取消/晚到两路均heartbeat=true、
回调返回true、closes=1。初始化/provider屏障模拟阻塞锁，不冒称真实PostgreSQL并发。
原生命周期16项保留；取消测试先等begin/authorize进入，100轮竞争先等owner晚到
回调注册；保留原future竞争2秒限制及恰好一次断言，异步close另在2秒内检查释放。
检查器精确要求初始化10项、关闭2项，并已由最终XML验证，未删旧门或放宽跳过检查。

最终完整local-ci为99份XML、407项，405通过、失败/错误0，2项既有镜像前置跳过
另由镜像专项实际执行。46补丁干净BASE顺序应用、335文件源码一致、UI95项与
executable构建通过；公开类签名无变化，编译class与实际executable逐字节一致。
classpath、OIDC35和MCP四份专项XML各1项零跳过已通过；两模式生产UI/身份镜像门
通过，SDK949/几何60门通过。全部运行资源带owner标签、单PG逐阶段使用并定点清理。
最终SDK949/949、几何60/60及8份诊断通过，诊断事件只有request/http-response/document。
两门同buildId`b4271b56c3cb6b2c3b95c7f88d12499730376bcdedff9e3d2188cff97b3fc0cb`，
本地镜像digest`f67aaa8a4dbb9a471766a6072d4d6f2b7fb87f0b12e0baf67d6e03bba096162b`；
镜像executable与暂存SHA256均为`c18a0ab95c40dea505881211ef9ff66115c10f96ed5610499eac509068866476`。
运行中的check先写passed:false，37行中间观察不是最终失败；原进程最终60全绿，无重跑。
上述为发布前本地检查点；正式48946d6发布结果见本节顶部。后续提交的CI、推广与部署
组合须分别核验，不能把本地候选镜像作为插件正式编译输入。


## 桌面高级筛选视口边界缺口（2026-10-30，历史失败输入，父基线已发布）

### 消费与实际失败

消费项目为 `kestra-plugin-rbac`，当时失败输入的正式宿主为 `27520a2`（CI `40941713707`，
正式 digest `bd04a934…460e191`）。部署仓 `root local-ci-full146` 在唯一生产登录组合中
记录：移动geometry48生产观察通过、projects三项筛选通过；桌面权限页面原生
`.adv-clear` 的真实鼠标点击报 outside viewport。失败PNG由该报告的failureArtifact
指向。主控另保留初次居中安全基线 `production-desktop-bottom-anchor-gap.json`；
明确失败复现为真实打开后施加host-layout scroll刺激，并等待scroll定位生效：
viewport1280×900、anchor.bottom=880.1875、adv.top=886.1875、bottom=997.6875、
Clear.y=941.1875、maxHeight=630。证据 `production-desktop-bottom-layout-gap.json`
明确该刺激不是业务写入；不能据此声称每次首次打开都越界。
上一轮明确未扩桌面范围，不能以移动修复发布或浅页面桌面用例通过替代本次失败。

本节保留当时的失败、归属及验收依据，不表示当前仍待发布。桌面修复已包含在本次
授权任务的正式父基线`e0e952ba77804e84724d23d415ec11bbcc8f3684`，其正式镜像digest为
`sha256:1b2b11023c35adf44f3f0dd534d591eaeeb243acab76ddcb9fc98625486e269a`。
本次0330授权修复不改SDK/UI源码；新候选仍须针对自己的输入执行完整门。

### 原生基线与归属（历史调查）

公开 DS0.5 `AdvancedFilterBuilder` 原生 `computePosition` 以 document 内的原生按钮
或rules-pill为锚，取anchor.bottom + window.scrollY + 6，并写absolute；原生CSS提供
max-height:70vh和overflow:auto，但没有按该锚点的实际剩余垂直空间翻转/收窄。
当时宿主公开renderer为扩展ShadowRoot捕获本实例锚点并改成viewport-fixed，桌面
分支仅横向clamp，top恒为anchor.bottom+6，没有纵向翻转/clamp/可用高度约束。
70vh本身不能保证面板底部或Clear按钮可见，离屏锚点更不能靠此恢复。

因此最小缺口属于宿主通用高级筛选renderer定位，不是插件权限模型、业务布局或CRUD。
不得按业务路径特判、复制vendor、改全局查询、换键盘激活或放宽真实内部按钮断言。

### 已接收的最小公开契约（已随本次正式父基线发布）

1. 仅对本renderer已登记、由当前owned customize/rules-pill激活的adv-builder处理。
   继续使用本实例锚点及现有横向边界，host document decoy不参与定位。
2. 下方空间足够时保持原top=anchor.bottom+6及既有正常样式；不足时优先上翻。
   上下空间均不足或锚点离屏时，在visual viewport安全边距内clamp。
3. maxHeight严格为正且不超过实际top到viewport底的空间，并保留原生overflow滚动；
   内容展开、重复添加条件或说明增高不能把面板/实际Clear按钮永久推到不可达区域。
   真实滚动后必须能点击Clear、Add condition及关闭按钮，不要求所有长内容同时可见。
4. 延续registered style patch后的重算，处理window/root scroll、resize及visualViewport
   scroll/resize；如需观测内容尺寸，只允许本登记层的有界生命周期监听，先证明必要性，
   不引入定时轮询或自触发MutationObserver循环。
5. 关闭/remove/dispose成对释放监听和modal/inert/focus；chip edit保持原生语义，
   移动已正式发布的viewport/逻辑父修复不回退，不扩大公共组件或业务权限。

### 必需红绿与发布门

- 用正式275 helper保留桌面底部/离屏真实点击失败、精确rect、source document/events和PNG，
  再验证候选；不能只通过模拟overlay或mock矩形宣布真实几何通过。
- 原949全部ID/断言及原48几何完整保留。建议新增桌面矩阵为4主题×3具名场景：
  desktop-bottom-anchor-flip、desktop-offscreen-anchor-clamp、
  desktop-boundary-expand-reopen-resize，共12项，总几何60、原8诊断源仍必须零错误。
  主控已接收总60精确矩阵；不得静默变更生产checker。
- 新增场景用至少1280桌面、两个owned filter交替重开、host decoy、真实字段展开/选值、
  多条件增高、原生滚动、真实Clear/关闭、resize/ESC/焦点与dispose清理。
  正常空间+6基线与移动+8/flip/clamp继续原门核验，不减少覆盖。
- 单元、完整local-ci、普通镜像门、949与最终几何同source/build/image绑定；最终CI实际
  下载报告及失败PNG、正式推广/双架构provenance和pull/exe审计后，插件才能消费新SDK。
  真实业务插件不进入宿主构建或CI；部署仓最后重新执行正式组合真实鼠标操作验收。

上述“候选”和资源限制描述当时的实施阶段，已由本节正式父基线状态取代。本次
授权修复已获主控明确资源交接，单PG逐阶段验收；尚未提交或发布新授权候选。

## 移动筛选视口边界缺口（2026-10-30，历史正式基线）

该增量已随正式 `27520a2`、成功CI `40941713707` 发布。以下保留当时失败与设计依据；桌面增量的当前状态见上一节正式父基线说明。

消费项目为 `kestra-plugin-rbac`。正式宿主 `1e3632e` 的 SDK 在长详情页暴露移动弹层
垂直边界缺口：部署仓生产 Ego 记录 viewport 390×900、mobile-bar.bottom=1669、
sheet.maxHeight=0px、目标字段纵坐标1766；同矩阵 Playwright 真实点击报 outside viewport。
证据为部署仓 `production-mobile-bottom-anchor-gap.json`。此前浅页面36项几何通过，
不能证明底部或离屏锚点可用。插件布局使触发位置变深，但视口定位属于宿主通用 renderer。

当时正式1e363 helper 将移动层迁入专有 portal 后固定 top=bar.bottom+8，并按下方剩余空间计算
maxHeight；没有翻转或视口 clamp。原生 DS0.5 自身为相对父容器向下 absolute 展开，
不能直接证明迁入 fixed portal 后的边界正确。不得按插件业务路径、字段或模型特判。

最小契约：同实例锚点下方有足够空间时保持 +8；不足时优先上翻；上下空间均不足或
锚点离屏时，将面板限制在当前视口安全边距内，提供严格正且可滚动的高度。横向仍采用
本实例 bar 的位置与宽度并受视口约束。不得留下0高度、将合法操作改为键盘操作或要求
消费方滚动到碰巧可用的位置。原生内容、按钮、主题及 AND/OR 业务语义不变。

位置必须在初开、重开、根内/外部滚动和 resize 后重算；沿用既有 native filter 注册、
renderer.remove、modal/inert/焦点释放及监听清理，不增加全局 DOM 查询或定时定位。
重复开关/resize新增真实门另复现 renderer.insert parent=null：迁移后的物理portal父/邻居不能作为Vue原子树patch关系。候选仅为已迁移mobile-sheet/scrim保存逻辑父与原anchor，parentNode/nextSibling成对返回，remove释放关联，外部根插入仍拒绝。

候选测试先以旧正式 helper 证明底部/离屏红，再验证下方、上翻、clamp、正高度、多实例、
重复开关及390宽各主题。原949用例ID/断言和已有36几何用例不删减；新增用例单列计数、
源码/构建/镜像绑定和全部诊断源，正式CI必须实际执行并下载核验。

本轮仅在独立 overlay release 与自有验证树实施；真实插件不是宿主构建或CI输入。
公开SDK正式发布后插件才能消费，部署仓再执行真实生产组合验收。该移动基线已通过其对应最终发布门；历史结果不得替代本轮桌面增量发布门。

## 原生筛选弹层锚定缺口（2026-10-29，历史正式基线）

该增量已随正式宿主 `1e3632e27a639c10052de3f56bfe2ddbe2427335` 发布，成功CI为 `40822882820`。以下保留当时失败及实施依据；不表示本轮移动视口候选已发布。

消费项目为 kestra-plugin-rbac。维护者要求复用宿主原生筛选的弹窗位置与内部交互。
主控用正式90388镜像及正式862ccf9插件经生产登录实际对照 Namespaces：宿主触发器
(301,92,112,32)，高级弹窗以left301/top130锚定；插件应用组触发器(311,163,123,32)，
高级弹窗却在(0,0)，style为空，关闭重开仍偏移。用户/权限页面也复现。证据位于部署仓
.work/access-control-v3-20261027/resumed/filter-native-comparison。按钮失效另由插件的
groupable:false配置造成，属于插件修复，不将业务字段或筛选规则迁入宿主。

现有公开createShadowRenderer仅重定向Teleport与移动弹层位置；上游AdvancedFilterBuilder
使用document.querySelector查锚点，无法看到扩展ShadowRoot。最小通用契约是在扩展专有
renderer中核对当前触发控件及所属原生filter后，为桌面高级筛选和chip编辑层计算该根内
锚点；不得临时替换全局document.querySelector、复制vendor实现、按业务路径特判或读取
插件源码。保持上游按钮、条件编辑和样式，计算坐标时明确viewport与portal定位基准，
覆盖多filter、滚动、resize、重复开关、嵌套select、ESC/焦点及销毁监听清理。

宿主需补独立真实原生filter矩阵与精确几何/点击断言，并执行自身发布门；插件仅消费
已发布SDK。部署仓最后用Ego对照宿主页面验证，旧949或静态组件存在不能证明本修复。

该历史增量以正式4151完整46补丁为父输入；高级层仅在本根原生customize/rules-pill
触发后定位，单次消费锚点，缺失或跨根拒绝；原生style patch后仅重算已登记高级节点。
根内scroll捕获与window监听共同跟随布局；移动sheet保存实际mobile-toggle所属bar，
避免节点重排后从portal误查anchor。原生chip编辑定位保持不变，不修改vendor或全局查询。
本地完整395后端（2个专用镜像skip由MCP专项覆盖）、UI89及新增原生几何36通过；
旧949矩阵ID/断言保持原字节；该正式基线已完成对应CI及推广核验。旧失败、
测试前置遗漏和修正证据独立保留，不以这些历史结果替代本轮移动视口候选的最终CI与推广。

## 系统主题生命周期（REQ-0369，已接收、未发布）

正式宿主 `5cac500` 与插件 `e285360` 的真实浏览器矩阵通过 light、dark、dark-2
共 39 个语言组合；system 在偏好页之外改变系统配色时超时。上游只在 BasicSettings
页面监听媒体查询，离开后停止。插件消费宿主解析后的主题，不能自行维护冲突的监听。
最小修复由宿主既有 useThemeCycle 注册媒体变化事件，仅 syncWithSystem 调用既有
switchTheme，卸载时清理，显式主题不变，不新增公开 SDK 字段。四项新增回归与 CI
相同入口的 64 项前端检查通过；正式镜像和浏览器矩阵仍须复验。


## REQ-0368 通用扩展入口独立于业务配置（2026-10-18，已接收、未发布）

消费项目：`kestra-plugin-rbac`。本提案基于 overlay
`5cac500003433edd95d842bf0d3ece67001722bc` 的 39 个 patch，BASE 为
`172dd0f3760fb1255d3b22bd1fd07ce31b173fa3`。主控报告该提交 CI
`39110903137` 全部 success（含 promote），主控已下载后端和浏览器报告并核对正式
digest `1ffea645d37525ca4b789233f61d4c30fee810467983caffed7404cab806bb3c`。
不修改或重新生成 0366/0367，不改变 Java SPI、descriptor 或 UI SDK 的 V1 版本。

### 失败行为及归因

主控提供的真实组合输入：正式宿主 digest `df41b913711f32beedffa35617914be80b877ef81271059af58a071fe782580c`
与插件 `4bfcb29de2c38fcd6e5fa0f31c30d349f6859cd9`。通过真实 UI 编辑 client 后目录
推进 epoch，重新登录后 capability 返回 needsReconciliation=true、allowed=true、
reconciliationAllowed=true，业务 configs 返回 403。真实浏览器证据同时确认 manifest
被外层 METADATA 门拒绝；恢复 API 本身返回 200，恢复编辑器未挂载。

源码确认：`ui/src/main.ts` 的 OIDC beforeResolve 无条件 loadConfigs，把 403 转到
access-denied；它在 ExtensionPage 的 manifest 装载之前执行。App.vue 的
loadGeneralResources 又调用 loadConfigs；只修改守卫不足。DefaultLayout 以 configs
决定是否显示 LeftMenu、RouteTabsSidebar 与 ContextDrawer；App 顶栏还装载 GlobalSearch
及完整业务菜单。不能伪造空 configs 让这些组件误认为完整初始化成功。

已发布机制足以做扩展独立授权：UiExtensionController.manifest 逐 descriptor 执行
EXTENSION.READ；注册资源仍经宿主真实安全过滤。registry.ts 已支持可选 capabilityPath
且要求 allowed===true；ExtensionPage 当前只查 manifest，未复用 capability 检查。
插件 ProjectTypedPolicy 已明确允许获准恢复者的 EXTENSION.READ/UPDATE，而普通
METADATA 拒绝符合其契约。故缺口属于宿主 UI 初始化耦合，不是业务 configs 权限缺失。
OSS task 模块联邦不是管理入口，也不能修复此守卫链。

实际 docs 中不存在独立 ui-extension*.md。现有能力入口为本节所属的管理页面公开扩展
契约、extension-mechanisms.md 的管理页面机制和 oss-ee-gap.md 的 REQ-0340/0362。
本提案复用这些机制，不新增与现有能力重复的文档或服务端通行例外。

### 最小接收范围

主控接收并收窄：先认证 manifest 与目标 capability，再正常尝试 configs。只有 configs
明确返回 403 且目标扩展明确获准时，才启用该扩展的 fallback 安全壳层；configs 获准
的正常扩展继续完整宿主布局和菜单。其他错误不得作为 fallback，普通路由维持原门。

实现使用明确的 fallback
状态控制 App general resources；普通路由重新经过 configs，不伪造 configs。拒绝页
认证发现的通用获准扩展链接和其他安全、竞态、主题、语言矩阵保持接收。

补充真实证据：round18 的独立 manifest 请求也返回 403；同一身份 capability 与目标
恢复 API 均 200，configs 403。证据入口为部署仓本轮 `round-18-recovery-defect.json`。
源码确认 OssRestOperationAdapter 将 UiExtensionController.manifest 先分类为 METADATA，
TypedRestRbacFilter 因而在 Controller 的逐 descriptor EXTENSION.READ 前拒绝发现。
按主控增补接收最小发现激活：仅实际 UiExtensionController.manifest、main tenant、
精确 manifest 路径、GET/HEAD 请求可在已认证且既有评估边界内交给 Controller 逐项
EXTENSION.READ 过滤。不是 protocol/匿名豁免，不放行任何业务 METADATA、asset 或未知路径。
空发现可返回 200 空列表，但不授予目标访问。普通配置与资源/API 门保持独立。

1. 路由只按既有命名路由 extensions/page 及对应匹配记录识别扩展，不能按任意字符串
   包含 extensions 识别。先规范 tenant，再校验 ID，取得同源、禁重定向、携带当前 cookie
   的认证 manifest。仅目标 descriptor 存在、版本正确且声明的 capability（若有）明确
   allowed===true 时准入。空列表的 200 不证明目标有权访问。每次 direct、refresh、SPA
   进入均重新验证，不以先前成功或 configs 缓存替代。装载前继续使用同一通用校验流程。
2. 扩展路线验证 descriptor/capability 后正常请求业务 configs；仅该请求的 403 启用 fallback。
   configs 获准时保留完整宿主布局，其他错误不作为 fallback；普通路线仍执行原 configs 门。登录配置只用于选择认证
   流程，不证明身份。401 走既有登录；403、无目标或能力拒绝不装载模块；网络错误、非法
   JSON、未知版本、异常与超时不作为允许。无身份、恶意 ID 和错误 tenant 均失败关闭。
3. 仅为 configs 拒绝且扩展获准的路线使用专用安全壳层，明确这是扩展视图，不能声称完整宿主 UI。壳层提供获准
   扩展列表、根内导航、宿主导航链接、主题、语言及宿主真实退出动作。返回宿主链接进入
   原守卫，仍受 configs 门。扩展列表来自认证 manifest 和 capability，不硬编码业务 ID。
4. App 的 general resources watcher 必须同时观察路线类别、fallback 与 anonymous 状态，fallback 路线
   不调用 loadGeneralResources；离开扩展到普通路线须重新经过 configs 门并恢复普通
   初始化，不能仅观察 anonymous（两类路线都为 false）。专用壳层不挂载完整 AppTopNavBar、
   DefaultLayout 的业务侧栏/上下文抽屉、版本通知、tour 或 PWA 业务提示等配置消费者。
   保留通用错误处理和必需的卸载/未保存处理，不吞全局错误。禁止对整个应用 suppress 403。
5. 主题继续使用 misc.theme、switchTheme 和既有系统主题监听；语言继续使用 init.ts 的
   偏好、动态语言分块和 design-system locale。壳层只复用无业务请求的宿主偏好控件或最小
   通用控件，不复制翻译表。保持 ExtensionPage context 的主题/语言更新和 ShadowRoot 隔离。
6. 拒绝页保留突出拒绝原因及真实退出换号入口；增加可选的通用获准扩展链接列表，以使
   登录默认落到普通页面而 configs 拒绝时仍可点击进入恢复入口。列表按 main 认证 manifest
   和 capability 过滤，不解析 needsReconciliation 或任何插件模型，不要求用户先手改 URL。
   零授权列表为空；发现失败不得阻断原拒绝页和退出，不显示不可获准的业务入口。

宿主不解析 rbac、project、scope、reconciliation 等业务路径或字段，不放宽 configs、
METADATA、扩展业务 API、匿名规则或 CSRF；不按恢复状态改变服务器授权。模块和 API
每次请求仍经真实过滤器；capability 只是 UI 装载条件，不授予 API 操作权限。

### 实施与验证边界

独立 overlay clone 新增 `patches/webserver/0368-*.patch` 并更新所属现有机制文档。
主控追加授权按既有来源归属重新生成 0132/0220/0300/0310/0340，仅演进原通用激活点。
0368 承载独立 helper、壳层与宿主最小 probe；使用本任务独占源码/验证树，沿 BASE
逐项需求提交生成全部 patch，禁止手写 hunk。测试不得读取真实
插件源码作为构建输入。不得修改正式 overlay、root tracked 文件、plugin、CI 或 manifest。
未登记 manifest 的结构门预期不通过，必须如实报告；正式集成登记由主控另行处理。

| 检查 | 必需断言 |
|---|---|
| 宿主独立最小 provider/probe | EXTENSION READ/UPDATE 可允许且 METADATA/configs 拒绝；资源授权、认证、CSRF 不变 |
| 壳层实际挂载 | direct/refresh/SPA 都挂载目标；准入的一次 configs 尝试后无 feeds、业务搜索等壳层附带请求；App watcher 不补发 configs；route teleport 目标必须先挂载 |
| 普通导航回归 | 扩展到普通页面仍请求 configs，403 仍拒绝；有 METADATA 时普通页面仍完整初始化；拒绝页可返回获准扩展 |
| 拒绝矩阵 | 零授权、未认证、缺 provider、未知 extension、恶意/编码 ID、错误 tenant、manifest/capability 403/401/500/超时/错误版本均不 mount |
| 生命周期 | navigation 竞态取消、撤权后再次进入、模块/资源缺失错误；离开卸载，不复用旧允许 |
| 偏好和界面 | light/dark/dark-2/system、语言切换/刷新/页面切换、窄屏、键盘焦点与错误可读；实际动态语言资源成功 |
| 安全与副作用 | 真实安全过滤下允许 probe 写入、未授权/CSRF 写拒绝且 probe 存储不变；业务 configs/API 仍拒绝 |
| 来源与重放 | 39+0368 完整顺序重放，git apply --numstat 可解析，重放源码与需求提交树一致，定向前端与宿主测试记录失败/跳过 |

浏览器只使用宿主自有最小 probe；真实插件恢复、完整候选审核及保存由主控在正式宿主
发布后的组合环境复验。2026-10-18 候选源码本地前端 58 项、真实 EmbeddedServer/filter
宿主定向测试 8 项通过，无跳过。40 patch 使用未改 provenance 算法通过，干净 BASE 顺序
重放通过；实际检查与来源记录在本任务独占树。浏览器已发现并修复 fallback teleport
挂载顺序缺口；Vite 自有 HTTP 响应程序检查与真实宿主过滤测试分别记录，不能合称正式镜像验收。
结构脚本因未登记 0368 manifest 行仍失败一项；正式登记、CI、发布与真实组合验收均未完成。
复用已有依赖缓存，不复制 node_modules/fatjar，不删除旧 .work，不修改或 reset 主控编译树。

### 主控本地复验

最终 40 个补丁通过原版结构门和干净 BASE 顺序重放；重放 tree 与需求 tree 均为
`9377f8326dfebfefe99b06752ec37c058fd47bde`。宿主定向 283 项中 281 项通过，
两项既有外部环境探针跳过，必需报告门无失败或跳过。前端 58 项、生产 UI 构建与
executableJar 通过。主控 ego-browser 的宿主自有 UI 探针验证 light、dark、dark-2、
system 主题及 KsSelect wrapper 的可见键盘焦点；该探针后端为自有响应程序，真实
HTTP 安全过滤由独立宿主测试验证。正式镜像和真实插件组合仍须后续 CI 与部署验收。

### 兼容与升级影响

不新增公开服务端端点、不修改 V1 DTO 或 Java 二进制签名。已获准扩展仍消费同一 ESM
context；没有扩展的普通页面保持原门。仅 configs 拒绝但扩展获准的视图使用专用壳层，属于有意的布局变化，
不能把隐藏完整业务菜单表述为完整宿主 UI 兼容。恢复完毕后用户通过明确宿主导航回到
完整界面，configs 仍需其实际授权。无 capabilityPath 的既有描述继续由 manifest 授权。

上游升级必须重新核对 main.ts 守卫、App watcher、route/layout、偏好控件和 init 依赖图；
以探针证明壳层不隐含 configs 请求。上游提供等价的已认证扩展独立初始化和壳层后可移除
0368。正式发布仍由主控执行；本任务不提交、推送、发布正式仓或取消既有 CI。

## MCP 异步可信来源修复（2026-10-18，已接收、未发布）

消费项目为 `kestra-plugin-rbac`。基线 overlay 为
`8279e82e2ad9b4bbaaca2d181f2eab8e19930cf2`，BASE 为
`172dd0f3760fb1255d3b22bd1fd07ce31b173fa3`。部署验收的安全诊断显示允许工具调用
在等待执行完成后的新输出评估失败：`OidcTrustedIdentity.current:36` 缺少 HTTP 来源，
调用链包含 `AuthorizationEvaluations.lambda$boundary$0:80` 和 `MonoTakeLastOne`。
REST 56 项和 MCP 9 项拒绝／撤权通过是消费方提供的归因证据，本次宿主测试不代替其复测。

现有 `AuthorizationInvocationContext` 已支持短期 HTTP 来源；无需新增身份 SPI 或插件
模型。0170 的同次工具 publisher 仅保留 `PropagatedContext.empty().plus(origin)`，
不复制 JDBC 事务、旧评估或查询上下文。`ReactivePropagation.propagate` 恢复订阅与
回调线程的来源；runtime flow 和执行事件等待流分别在异步边界包裹它。
`ReactorPropagation.addPropagatedContext` 经 `contextWrite` 提供同一最小 Reactor 上下文。
仅写 Reactor context 不能保证 `OidcTrustedIdentity.current()` 的线程读取取得来源。

来源只限当前已认证 HTTP 请求的同次 publisher 生命周期，不写入队列或 MCP session。
transport `userId` 仅用于主体一致性检查，不能建立认证。无来源或不同主体失败关闭。
提交和 runtime 评估结束后仍关闭原句柄；等待期间不持有评估句柄。输出读取新建评估，
重新调用 `OidcTrustedIdentity` 在线核对账号认证版本及项目 epoch。晚到撤权拒绝且不读输出存储。
关闭新模式保留 V1 行为；新增传播不扩大任何 scope、角色或目录授权。

宿主独立探针 `McpAsyncIdentityContextTest` 使用宿主最小 V2 provider、真实
`OidcTrustedIdentity` 和独立执行事件线程，覆盖输出允许、等待期间 epoch／账号撤权、
无来源及主体错配、每个句柄恰好关闭一次、测试 JDBC marker 和旧评估不传播。
新增五项、既有 V1 生命周期三项和可信身份四项均通过，无失败或跳过。
主控最终定向矩阵共 278 项，276 项通过，两个既有外部环境探针跳过；必需应用项目
及类型化授权报告数量门全部通过，无失败或跳过。外部环境探针由镜像验收另行覆盖，
不得将这两个跳过项计为本地通过。
源码需求提交与 format-patch 已核对；0170 来源为 `7618b5b`，0366 来源为 `c23b2df`。
新测试已加入定向 CI 与报告数量检查，要求五项全部执行且无失败或跳过。
主控负责正式 CI、镜像发布、插件重新固定正式产物及允许／拒绝／撤权组合验收。
差异表 R-EE-RBAC 与机制文档的既有授权来源职责不变；需要同步的发布状态由主控处理。

> **状态**：实施中（2026-10-13）。消费仓已指定为 `ai-specs/kestra-plugin-rbac`。
> 独立 jar 承载业务角色模型与 REST 操作解析；overlay 提供统一授权 SPI、REST
> 失败关闭门、REST 执行前 gate、MCP 可信主体传递及逐操作激活点，构建期只注入 classpath 元数据。
> 真实 jar、镜像和 CI 验收全部完成前，不宣称完整细粒度资源隔离已交付。
> **归属**：`docs/oss-ee-gap.md` §2-B 行 / §4 R-EE-RBAC 行的展开。
> **一句话**：让任何下游能以 EE 同构方式（外部组件 + 配置）在 OSS 上获得**每请求
> (资源， 动作， namespace) 级**的授权判定。补的是授权判定钩子这个架构能力，
> 不复刻 EE IAM 产品面。

证据分级：`[src]` = BASE（v2.0.5 @ 172dd0f37）源码；`[live]` = 2026-10-07 本地 vanilla
实例（kestra:v2.0.5-no-plugins，Basic Auth admin 会话）实测；`[docs]` = kestra.io 官方
文档（`[docs-rbac]` = auth/rbac 页原文，`[docs-sa]` = auth/service-accounts 子页）。

## 1. 背景：OSS 实测现状

API base 校准：`/api/v1/main/flows/search` → 200（会话有效）；`/configs` 真实路径 =
`/api/v1/configs`（MiscController `@Controller("/api/v1")`）。

| 探测 | 返回 |
|---|---|
| `GET /ui/main/admin/iam` | EE 推销页（标题 + 介绍 + Contact Sales/Learn more → kestra.io/docs/enterprise/auth） |
| `GET /api/v1/configs` | 200：`edition:"OSS"` |
| `GET /api/v1/{users,roles,permissions,groups,service-accounts,me}`（含 `/main/` 变体） | **全部 route-miss 404** problem+json |

`[src]` OSS 主源码零授权钩子（webserver/core 无 SecurityRule/intercept-url-map 类，
2026-10-07 复扫）。认证过滤器链不在 OSS 构建（`webserver/build.gradle:25` 仅 csrf，
差异表 §1-S6）。

⇒ EE 的 IAM 不是「OSS 有端点但门控 403」（区别于 MCP authType 那类点门控）。
判定面整体在 EE jar。OSS 侧没有可解禁的开关，只能从外部叠加。

## 2. EE 参照面（能力语义基线；本需求**不照抄**其产品语义）

`[docs]` kestra.io/docs/enterprise/auth/rbac（2026-10-07 抓取）：

- **权限原子 = 资源 × 动作**。核心 namespace 级资源：FLOW、EXECUTION、TRIGGER、
  NAMESPACE、KVSTORE、SECRET、CREDENTIAL。tenant 级资源：DASHBOARD、BLUEPRINT、APP、
  TESTSUITE、ASSET、MCP_SERVER、COPILOT、USER、GROUP、ROLE、BINDING、SERVICE_ACCOUNT、
  INVITATION、AUDITLOG、POLICY、SYSTEM_SETTINGS、TENANT_SETTINGS。通用动作
  VIEW/LIST/CREATE/UPDATE/DELETE + 资源专属（FLOW:EXECUTE、EXECUTION:KILL/REPLAY/
  ACCESS_OUTPUTS、USER:IMPERSONATE）。**无通配符语法**。
- **绑定（binding）= 角色 ↔ 主体（用户/服务账号/组），scoped 到 namespace 且向子级
  级联**（绑 `prod` 覆盖 `prod.engineering`）。绑定不可变，只能删除重建。
  「角色本身不授予任何东西——必须经绑定附着到主体」。组绑定授予全部成员；删组只剥权限，
  成员保留。
- **内置角色 5 个**（Instance Owner 可另建自定义）：Admin（全资源全动作）/ Developer /
  Editor / Launcher（执行系动作，无 flow 写）/ Viewer（只读+EXPORT）。
  Instance Owner 是独立用户类型（跨 tenant 管理，无 flow/execution 访问）——不是 Admin 角色。
- **服务账号**：与用户同等接收角色绑定（"treated as users when binding role assignments"
  `[docs-rbac]`）；「无密码、无 UI、仅 API token 认证」出自 service-accounts 子页 `[docs-sa]`。
- **SSO 默认角色**：可为经 SSO 新加入的用户配置自动指派默认角色 `[docs]`——本需求 ③ 层
  「OIDC claim → 角色」映射的官方同构参照。
- 管理面：IAM UI / SCIM / Terraform / 流程内 IAM 任务 `[docs-rbac]`（官方 RBAC 页另链
  「Permissions reference」资源↔端点映射；未写明管理 REST 与 deny 的 HTTP 语义——本需求
  §3 的 403 problem+json 是自定目标行为，不归因官方宣称）。impersonation
  （USER:IMPERSONATE，Instance Owner 可对用户执行）用于验证生效权限。

**2026-10-07 官网一致性审核**：资源清单、动作与无通配符、绑定级联/不可变/「角色须绑定」、
五内置角色——四组论断与该页逐项一致。两处已修正：服务账号细节改标 `[docs-sa]` 归属；
管理 REST 与 deny→403 官方页未写明，改注为本需求自定行为。

## 3. 目标能力（需求本体）

在 OSS 镜像上（本仓 patch 集 + 扩展仓 jar + 部署配置的组合形态）：

1. 任一**已认证**主体的 REST 请求与 MCP 工具内部实际资源操作可被**外部授权组件**按
   **(资源， 动作， namespace)** 判定 allow/deny。二者使用同一主体和授权语义；
   MCP 共用 HTTP 入口不能代替逐工具/子操作判定。
2. deny → **403 problem+json**（复用上游错误管线）。未认证 → 401（API 客户端）或登录
   重定向（浏览器）。与 EE 语义一致。
3. 角色/权限模型与主体-角色映射由扩展仓自带。模型自定，不要求复刻 EE 的五角色/
   binding/级联语义。机器身份走 OIDC JWT（差异表 §2-A 替代路线），不建 EE 式 token 库。
4. 本仓 MCP 能力 scope 独立控制资源大类 read/write/delete（write 不含 delete），
   不由外部 RBAC 定义或代替；RBAC 启用时两层均须允许。详细契约见
   [MCP OAuth2 双层门](mcp-oauth-integration.md#mcp-能力-scope-与外部-rbac-的独立双层门)。
5. RBAC 启用但组件不可用、主体丢失或具体资源无法确定时失败关闭，不静默放行。

## 4. 非目标（AGENTS.md §2 拒绝清单约束）

本节限定宿主业务实现范围。2026-10-15 新需求中的用户、角色和授权管理属于独立插件，
不受本节历史产品非目标排除；宿主新增机制仍须单独接收。候选范围见本文末的管理页面提案。

| 不做 | 理由 |
|---|---|
| 在宿主实现用户/组/服务账号/角色/绑定业务 CRUD 与页面 | 业务功能归独立扩展；OIDC 账号目录机制按所属能力单独接收 |
| SCIM 目录同步 | EE 产品功能 |
| 审计日志 | EE 产品功能 |
| impersonation | EE 产品功能 |
| EE 式 API token 签发/管理 | 机器身份走 OIDC JWT |
| UI 按钮/菜单按细粒度 RBAC 隐藏 | 不在本需求；OIDC/MCP 用户同意与能力 scope 页面是独立已接收认证契约，不受此非目标排除 |
| 照抄 EE 五内置角色/binding 不可变/级联语义 | 业务语义归扩展仓设计 |

## 5. 交付分层与归属（EE 同构三通道）

| 层 | 内容 | 归属 | 通道 |
|---|---|---|---|
| ① | 扩展 jar 进镜像的承载机制 | **本仓骨架**（R-CLASSPATH-MERGE，已立案待实施，机制文档 §4） | ② 前置 |
| ② | 认证链（micronaut-security）+ `intercept-url-map` 全局认证门 | 认证层（R-OIDC-SERVER patch 内置——前置裁定②）+ 部署配置 | ①+④ |
| ③ | 细粒度判定：SecurityRule + 必要的执行层 Authorizer，(主体，资源，动作，namespace) → allow/deny；覆盖 REST 与 MCP 实际调用 | 扩展仓 jar（角色模型在此层），本仓提供最小激活面/主体传递 | ② |

依赖链 ①→②→③，逐层可验收（② 即差异表 §2-B-1 最小端点门）。

**数据面占位（已立，2026-10-07）**：`extensions.tsv` 的 classpath 行 `kestra-rbac-authorizer`
——约定文件名 `kestra-rbac-authorizer.jar` 即 R-CLASSPATH-MERGE 落地后的 manifest
Class-Path 条目（休眠占位：缺席=静默休眠；外部仓按约构建、挂载 `/app/libs`、重启生效）。

## 6. overlay patch 面

角色/权限实现进外部 classpath jar，不进 overlay。仅靠 HTTP SecurityRule 是否
能覆盖现有 MCP 执行路径须逐工具实证，不能预先承诺零 patch。若直接服务调用、
批量/异步/流式路径缺执行层授权点，按 AGENTS.md §2 入口 B 收最小激活 patch
（消费仓 + 调用路径证据 + 差异表行），不搬入业务权限模型。缺口未闭环不得交付。

## 7. 前置与触发条件（形态绑定，AGENTS.md §3-6）

- 前置：R-CLASSPATH-MERGE 落地（jar 承载）。
- 本仓侧的扩展点充分性（通道②承载、激活点盘点）按基本原则独立推进，不受外部
  指名时序影响（AGENTS.md §0·基本原则）。
- 开工（动刀：patch/实证）要件：① 指名消费扩展仓（kestra-oidc-provider 侧或未来
  授权扩展仓）；② 行为证据（缺授权时哪个端点/页面/流程暴露）；③ 最小面声明；
  ④ 差异表 §2-B 行（已存在，本文即其展开）。

## 8. 验收判据（①②③ 全部落地后执行）

```
无 token    curl POST /api/v1/main/flows            → 401（或浏览器 307 登录重定向）
低权限 JWT  curl POST /api/v1/main/flows            → 403 problem+json
低权限 JWT  curl GET  /api/v1/main/flows/search     → 200（只读放行）
高权限 JWT  curl POST /api/v1/main/flows            → 2xx（业务结果）
namespace 边界：低权限对 {ns-allowed} 可写、对 {ns-denied} 403（由扩展仓角色模型定义）
同用户/资源/动作：REST deny → MCP tools/call 也 deny，无业务副作用
复合/批量/直接服务/异步：全部子操作受控，身份传递不丢失，无路由绕过
scope deny + RBAC allow → deny；scope allow + RBAC deny → deny
RBAC 启用且组件异常/主体缺失/资源不明 → deny
回归：无认证链部署（不装 ②③）行为与 vanilla OSS 逐字节一致（本仓 patch 不引入授权行为）
```

## 9. 风险与开放问题

- **OQ-RBAC-1**：SecurityRule/Authorizer bean 从外部 classpath jar 注册的端到端实证未做。
  随 R-CLASSPATH-MERGE 实施步骤 2 一并闭环（F2：bean 发现=启动期，须带 micronaut 注解
  处理索引）。
- **OQ-RBAC-2**：过滤器链与执行层死角未扫。开工前盘点 BASE 路由及全部 MCP
  工具→服务→具体资源操作（直接、复合、批量、异步、流式）路径，逐一标注统一
  Authorizer 执行点。只完成路由盘点不算闭环；MCP 路径未覆盖就是授权漏洞。
- **OQ-RBAC-3**：与 CSRF/SecurityFilter 顺序（micronaut SecurityFilterPhase）协同未实证。
- **OQ-RBAC-4**（2026-10-07 充分性审查新增）：deny 的 403 是否被上游
  `ProblemResponseFilter` 自动 problem 化未实证（该 filter 对 ≥400 且无 body 的响应补
  problem 文档；安全链 403 的 body 形态取决于 micronaut-security 渲染）。若不自动，
  由 ③ 层扩展仓渲染——不影响占位具备性，只影响 §8 验收细节。

EE 未来 release 的 RBAC 语义变化不影响本需求（不复刻其语义）。BASE 升级复扫仅核对
§1 的「OSS 零钩子」事实是否仍成立（差异表 §5 命令集覆盖）。

## 10. 证据清单（复现）

```bash
# [live] vanilla 实例（Basic Auth admin 会话）：
curl -s http://localhost:8080/api/v1/configs | jq .edition          # "OSS"
for u in users roles permissions groups service-accounts me; do
  curl -s -o /dev/null -w "%{http_code} /api/v1/$u\n" http://localhost:8080/api/v1/$u   # 全 404
done
# [src] BASE 树内（差异表 §5 命令集）：
git grep -ln "SecurityRule\|AuthorizationInterceptUrlMap" -- 'webserver/src/main/**/*.java' 'core/src/main/**/*.java'  # 空=零授权钩子
grep -n "micronaut-security" webserver/build.gradle                  # 仅 csrf
```

文档源：kestra.io/docs/enterprise/auth（索引）、…/auth/rbac、…/auth/service-accounts
（2026-10-07 抓取；`.md` 后缀取纯文本）。

## 11. 本阶段实施接收（2026-10-13）

入口 B 四要件：

- 消费仓：`ai-specs/kestra-plugin-rbac`，以 monorepo submodule 组织。
- 行为证据：现有 `McpCapabilityGate` 仅有 MCP READ/EXECUTE 扩展 SPI；
  REST `FlowController.createFlow` 与 `ExecutionController.createExecution` 在认证后
  直接调用业务服务，未消费资源授权组件；外部 jar 缺席时无法约束 REST。
  `selfrun` 使用 `java -jar`，未声明 Class-Path 时 `/app/libs` jar 不进入应用上下文。
- 最小面：构建脚本注入 manifest 元数据；overlay typed SPI、常驻失败关闭门、
  可信角色传递和执行前授权激活点。角色、绑定与权限模型属于外部仓；上游路由适配属于宿主。
- 归属行：差异表 §2-B 与 §4 的 R-EE-RBAC / R-CLASSPATH-MERGE。

部署统一开关为 `kestra.rbac.enabled`。未知、无法确定完整资源集合或无法安全解析
的路径必须拒绝，支持路径以消费仓覆盖清单及真实镜像验收为准。
使用本次 CI 推送并验收后的 commit hash 标签或 OCI digest，不能依赖复用的版本
标签判断代码是否更新；monorepo 固定镜像与插件提交组合。

本阶段实证发现 REST `createExecution` 在选择 revision 与 namespace meta 处理后才
获得实际 runtime flow；因此仅在 HTTP 入口解析作者源码不能证明覆盖实际输入/输出读取。
overlay 在 `readExecutionInputs` 之前消费真实 runtime flow、execution ID 和可信主体，
执行资源权限与外部依赖计划检查。该点不包含角色模型或业务路由策略。
## Namespace 查询契约：REQ-0240

入口 B，消费扩展仓 `kestra-plugin-rbac`。用户生产目标要求普通用户只看到授权
namespace 的列表、分页、计数和统计，并支持多角色权限并集。旧 `AccessScope`
只能表达子树：Exact `team.a` 会错误匹配 `team.a.child`；只读枚举数据库后传入
旧 scope 仍有同样问题。Namespace search/autocomplete 在仓库 ACL 之后补充父级和
system namespace，未授权候选会进入分页和 total。这两条失败路径是接收依据。

最小宿主面为 scope 数据表达、统一 JDBC 与独立 log-store 条件翻译，以及 Namespace
控制器合成候选过滤。宿主不得包含角色、主体绑定、管理员或后台身份策略。

`AccessScope` 保留 `GLOBAL`、`NAMESPACES`、`DENY_ALL`。三参构造为
`AccessScope(Kind, List<String> namespaces, List<String> exactNamespaces)`；旧二参构造
及 `namespaces(List)` 保留子树语义。`namespaces(subtrees, exact)` 返回两者并集；
两集合为空时拒绝全部。集合复制为不可变列表。Exact 只比较相等；子树匹配自身及
点分隔后代，不匹配前缀碰撞。`GLOBAL` 不改变默认 OSS 行为。

`AccessScope.namespaceAllowed(id)` 提供统一匹配；
`NamespaceAccessControl.namespaceAllowed(resource, id)` 是基于当前 scope 的 default
方法。Namespace search/autocomplete 在父级展开之后、分页和 total 之前过滤全部候选，
包括 system 与强制 IDs；强制 IDs 不得绕过 predicate。候选来源保持原状，不承诺发现
只有 KV/file 或尚无 flow 的 namespace。详情及写操作仍须由 REST 计划授权。

MCP scope 匹配使用同一 predicate，缓存键区分 Exact 和子树集合，防止跨 scope
共享工具缓存。没有新增 enum，已有 switch 仍穷尽全部 kind。旧构造调用描述符保留；
record 反射和序列化增加组件，消费方必须按发布产物核对兼容性。

插件可以替换 `GlobalNamespaceAccessControl` 和 `GlobalLogDataStoreAccessControl`，
按可信请求身份生成资源 scope。未登录、上下文丢失和后台 engine 行为由插件
决定。此契约不提供写操作授权、任务沙箱或请求上下文传播保证。

宿主定向探针 `NamespaceScopeContractTest` 验证 Exact/child/前缀碰撞、混合 union、
空 scope、GLOBAL、二参构造、真实 H2 SQL 条件、独立 log 条件、MCP 缓存隔离，以及
Namespace 分页、total 和强制候选。真实插件和 Compose 验收归消费仓与部署仓。

## Typed 宿主适配：REQ-0250 / REQ-0260

入口 B，消费仓为 `kestra-plugin-rbac`。普通 UI 的 Flow revisions/graph、Execution search、
KV/file、Dashboard preview 必须使用稳定资源语义。旧 REST SPI 将 controller、handler 和 URL
交给扩展解析，导致扩展随上游路由变化而修改。Dashboard Execution/Log/Trigger `fetchData`
没有附加已有 namespace ACL，是聚合查询越权的实际路径。

比较结果：复用 `NamespaceAccessControl`、独立 log ACL 和现有 runtime execution gate；
增强查询排除条件与 dashboard fetchData 条件；新增宿主适配器消费版本化 typed policy。
不新增角色模型、IAM API 或菜单产品功能。上游适配集中在 `OssRestOperationAdapter`，
扩展只实现 `TypedAuthorizationResolver`，不读取 URL、controller、handler 或 chart 文本。

`kestra.rbac.enabled: true` 和 `kestra.rbac.typed.enabled: true` 同时启用 typed REST 与查询门。
typed 开关默认关闭，以保留旧已发布扩展兼容性；启用后旧 REST resolver 不参与请求授权。
历史实现将未知业务操作生成 SYSTEM/EXECUTE 完整批次操作；2026-11-18 提案已裁决
撤除此可授予兜底，尚待源码实施，不得将历史行为作为新授权契约。实际执行 gate 和 MCP gate 在 typed 模式下消费同一 policy，MCP scope
检查保持独立。输入/输出依赖解析继续使用已有公开 `McpAuthorizationResolver`。

`QueryDomain` 明确区分 GLOBAL 与 RESTRICTED。受限空集合为空域；null scope、null 集合、
集合中的 null、非法 namespace、不完整分页域和未知版本必须拒绝。宿主将 policy scope
与实际查询域求交集。排除项表示精确 namespace，SQL 在分页、total 和聚合之前附加排除条件。
Exact 不包含后代或同名前缀。Namespace 合成候选使用同一 predicate。

Dashboard 在合并真实 global filters 后解析实际 datasource；只接受宿主 Execution、Log、
Trigger 数据源及 FlowDescription，拒绝未知类型与表达式。实际 repository 执行范围受
namespace/log ACL 限制；KPI 的分子和分母均使用 repository ACL。展示字段不进入授权。
Namespace file 根目录只读列举不会创建目录。Execution 文件读取只接受实际 execution
storage prefix 中的规范 `kestra:` URI，其他 scheme、跨 execution、编码和路径歧义拒绝。

宿主自身探针包括真实 Netty、真实 H2 Flow 搜索、精确 namespace/child/前缀隔离、拒绝创建后
无 Flow 持久化，以及 typed 缺组件/身份/异常、scope 交集与 datasource 检查。构建脚本必须
校验专属 XML 无失败和跳过。通过源码探针不代表发布镜像或第三方 Compose/UI 已验收。

REQ-0261 在现有 topology repository 的查询入口附加 source/destination 两端 Flow
namespace ACL。未授权的依赖边不得进入图构造；H2 条件探针验证 Exact 不包含 child，
且任一端越权都排除。该机制不改变依赖业务模型，不将策略放入宿主。

REQ-0270 将 Dashboard 数据查询授权放在 `ChartDataService` 的实际 repository 调用前。
公开 `DashboardQueryAccessControl` 提供默认 GLOBAL bean，宿主 typed adapter 替换该 bean。
每次 `fetchData` 和 `fetchValue` 都必须先完成授权。百分比 KPI 的分子与分母分别生成
operation；分子域额外交集 numerator 中的 namespace 条件，分母只使用实际 where 域。
实际 SQL 范围继续由 namespace/log ACL 应用。未知 datasource 或表达式拒绝，普通
策略不读取 chart 文本。执行顺序探针验证两次 operation 和拒绝时零 repository 调用。

REQ-0280 不再根据缺少 `ServerRequestContext` 推断全域内部调用。HTTP filter 捕获实际
请求来源，宿主执行器包装器使用 Micronaut `PropagatedContext` 传播来源和身份；上下文
完全丢失且无显式内部标记时，namespace/log 查询 scope 为空。身份缺失不能被内部标记
覆盖。runtime KV/file metadata façade 和定时 KV 清理入口显式声明宿主调用来源；HTTP
调用该入口仍保留原请求。后台 scope 不等于 HTTP 主体权限，不向插件暴露线程名或路由。
裸线程上下文丢失、线程池请求传播、明确内部调用、内部标记下HTTP身份缺失和真实H2查询
探针必须通过。真实 Compose 仍需验证 engine、scheduler、MCP及关闭RBAC回归。
异步任务只复制授权来源，不复制 JDBC 连接、事务等执行上下文。queue subscriber 为明确
后台入口，订阅创建发生在 HTTP 处理中时也不能继承请求的连接与短期身份。该隔离由
上下文探针及真实 MCP 实例长连接/第二用户/SDK检查验证。

REQ-0290 对 GraphService 的实际 subflow 展开目标，在读取 Flow source 前复用
namespace ACL。Execution graph 原先的 WithoutAcl 读取不得绕过目标 owner 范围。
未知或越权目标拒绝；允许两个 namespace 时保留正常展开。GraphService 探针验证
拒绝发生在 repository 调用前，允许场景可以执行同一实际 source lookup。

### REQ-0300：UI、usage 与 MCP 读取反馈提案

消费项目为 `kestra-plugin-rbac`。用户实际报告登录落在缺少 tenant 的 dashboard 空白页、
usage 显示全局统计、MCP 只读页面被统一拒绝，以及零授权账号无法退出换号。
现有机制已经提供可信 principal、typed operation 和 namespace ACL，无需新增插件业务模型。

接收范围：UI 在首次资源加载前规范 tenant 路径；配置 API 拒绝后显示独立 403 页面，
退出动作复用宿主 OIDC 撤销会话和清除 cookie；usage 使用 tenant 报告入口及现有 Flow/
Execution ACL；MCP listTools 分类为完整 Flow 查询。MCP server READ/LIST grants 归插件
配置，配置写入仍需单独授权。宿主不得因允许连接页面而允许服务配置写入。

#### MCP 页面与宿主操作的对应关系

已有有效授权的受限用户必须能查看以下页面。角色无映射且无用户身份绑定的用户仍须拒绝。

| 页面 | 受限用户行为 | 宿主授权操作 |
|---|---|---|
| `/ui/main/admin/mcp-servers` | 查看服务列表 | `MCP_SERVER` 完整查询，要求 READ/LIST |
| `/ui/main/admin/mcp-servers/edit/default/edit` | 查看配置；不得保存或开启/关闭 | 读取为 READ，保存和开关为 UPDATE |
| `/ui/main/admin/mcp-servers/edit/default/connect` | 查看和使用连接说明，无额外配置变更 | 服务配置 READ；工具执行独立授权 |
| `/ui/main/admin/mcp-servers/edit/default/tool-flows` | 查看其 Flow 授权命名空间中的工具 | `FLOW` 完整查询，查询前应用授权范围 |

当前需求只允许明确获得实例管理权限的用户修改、保存和开启/关闭服务。部署配置将服务
只读权限与配置写权限分开，扩展策略决定权限。宿主不得按用户名作管理权限特例。
宿主不得因页面在 `admin` 路径下而将全部读取分类为管理操作，也不得因读取允许而放行写入。
当前 UI 控件可能可见；API 拒绝和原配置保持不变是必需验收条件。

连接页面可用不代表 token 获准调用工具。OAuth 能力范围与实际资源授权必须同时允许。
服务配置的租户级读取权限不得扩大 Flow 查询范围。后续宿主适配必须保留这些区别，
并使用本仓独立操作测试验证；实际角色配置和组合页面验收由部署仓负责。

此改动复用已发布 SPI，不改变版本和编译契约。宿主以独立操作分类探针验证，部署仓必须
验证每个角色的实际登录、规范路径、usage 统计范围、MCP 读取/修改拒绝/工具范围，以及
未知角色拒绝后点击返回登录并以另一账号成功登录。跨域多角色必须检查 A 写、B 读、B 写
拒绝和域外拒绝，拒绝检查须核对持久化。提案已接收并实施。宿主 CI
`38520344869` 通过并发布镜像；部署组合的当前验收证据由部署仓维护，本节不作为部署版本锁。


### REQ-0310：拒绝页的视觉与主题兼容

`/ui/access-denied` 使用宿主语义颜色变量，兼容所消费宿主版本的全部主题选择。
页面突出拒绝原因与退出换号入口，移除 K 字母标志、对应样式和多余间距；清除内容区
继承的最小高度，避免短页面出现多余滚动。此调整不改变身份、授权、会话撤销或 cookie
清除行为。认证页面的主题选择、独立登录页实现与宿主浏览器矩阵统一见
[r-oidc-server.md 的认证页面主题兼容要求](r-oidc-server.md#认证页面主题兼容req-0132--req-0310)。

部署仓仍须通过生产登录验证零授权账号的拒绝页面、退出与换号，并检查所选主题下的
实际显示。源码和发布状态以对应提交、CI 与部署仓验收为准，本节不作为已部署证据。

## 管理页面公开扩展契约（2026-10-15）

### 2026-10-27 抽屉/对话框/select 兼容补足（最小方向已接收，候选未发布）

消费项目 `kestra-plugin-rbac` 的新管理页面需要四个通用抽屉、居中确认对话框和 select。
主控已核对正式 `c2390ff` executable 的 `META-INF/kestra/ui-sdk/v1/contract.json`，其中
`unsupportedComponents` 明确列出 dialog/popover/complex dropdown/KsPagination；README
只承诺基础按钮/输入/表格、路由详情及页内确认。当前正式输入不能支持将候选新组件称为
已兼容；这是公开契约与目标行为之间的缺口，不以 npm 导出存在替代真实失败/通过证据。
生产装载/交互证据仍须补齐。本次主控接收最小通用扩容方向，不等于兼容清单已经通过；
候选可以调查插件报告，但不得读取或复制插件业务源码作为构建输入。

已独立核对本仓缓存公开 npm `@kestra-io/design-system@0.5.0`，lockfile integrity 与已发布
SDK 声明相同。真实 exports 包含 `components/Feedback/KsDrawer`、`KsDialog` 和
`components/Form/KsSelect/KsSelect`。其 dist wrappers 使用 Element Plus，并把 `$attrs`
转发给 ElDrawer/ElDialog/ElSelect；Drawer 默认 appendToBody=true，但显式 attrs 在默认
值之后合并。公开依赖缓存的 Element Plus 为 2.14.7，drawer/dialog 的 Teleport 消费
appendTo，select 同样传递 append-to。以上仅为指定 npm 版本的源码机制，不证明
ShadowRoot 焦点、滚动锁、遮罩、主题、语言或宿主卸载已经通过，也不承诺其宽泛依赖范围。

最小候选先验证扩展自己拥有的 ShadowRoot 内 HTMLElement portal：显式 appendTo、
appendToBody=false，不向 document.body 注入弹层/全局样式；select 弹层也使用同一
目标。只消费已发布 context 的主题、语言、styles、AbortSignal 和 mount/update/unmount，
不传 Vue/router/store/i18n 实例，不改 vendor 源码。若公开属性已足够，应仅扩充经验证
的 SDK 精确组件/依赖版本、兼容说明与独立探针；只有实际探针证明宿主根生命周期或
焦点协调缺机制时，才另外提出最小版本化激活点，不提前增加全局 portal 服务。

必须冻结的兼容边界：portal 属于当前扩展且随卸载销毁；Esc/遮罩/关闭按钮的关闭顺序，
最上层焦点圈定和关闭后深层触发元素焦点恢复；嵌套对话框/select、四抽屉互斥、保存中
禁闭、丢弃确认取消不丢草稿、最大化/还原；宿主主题和全部 SDK 语言下的真实计算样式/
按钮文案，390/768/1280 宽度；路由切换和 abort 后无残留节点、监听、滚动锁或焦点陷阱。
未知目标、资源装载失败、版本不符或卸载异常必须报失败，不能把空白/无法操作算支持。

早期单文件组件调查候选只作为开发期历史证据保留，不是当前发布输入或默认消费入口。
当前独立探针入口为 `bash scripts/rbac-ui-probe/sdk-run.sh`，使用下节的公共SDK、精确
公开npm依赖与通用测试数据，不含账号/组/scope/策略业务。共享矩阵为
`scripts/rbac-ui-probe/sdk-browser-matrix.mjs`，包含 `sdk-theme.mjs` 的实际主题终态检查。
探针须验证根外样式不变、portal范围、实际DOM和键盘焦点、主题/语言update及unmount；
组件构建通过只是编译证据，浏览器错误必须保留。未消费的早期调查文件不进入发布清单，
正式CI/产物发布后插件才可依赖经接收的新兼容声明。

#### 0384 最小实施与验证入口

新增补丁承接通用 SDK 兼容补足，不改写 0340。消费项目为 `kestra-plugin-rbac`，
宿主只拥有页面生命周期、导航与通用组件适配，不引入该项目的账号、组或策略模型。
已有公开 npm 属性解决 HTMLElement portal 目标，但不能独立解决深层焦点与全局 ESC。
已复现 document.activeElement 返回 shadow host、原始 Drawer openAutoFocus 不传 DOM
事件参数。主控浏览器最初记录：多选 Second 后第一次 ESC 进入抽屉丢弃确认，动画快照
仍有列表。随后事件轨迹校正：该次 ESC 之前 select 已逻辑关闭，不证明同一键重复
处理；显式重开并等到 popupOpen=true 后，ESC 只关闭 select、保留抽屉及草稿。保留
两次原始现象与校正，不把旧推断写成已确认的重复处理。单元不替代完整浏览器矩阵。

候选 SDK 的 `shadow-overlays.mjs` 只接收消费方自己的 Vue 运行时与公开 npm 组件。
它将 appendTo 固定为当前扩展 ShadowRoot 内的 portal，禁止 document.body；关闭
Element Plus 的 document 滚动锁与重复 ESC 处理。适配层根据 modal/popup 激活顺序
选择最上层处理者，在 window 捕获原始 ESC。转发给 select 的键事件不跨 ShadowRoot，
避免再次进入 document 全局处理器。深层焦点读取、Tab 圈定、嵌套恢复、触发元素缺失时
的 fallback、content inert/overflow 恢复与 abort 清理均属于该通用适配面。
触发器通过原生 pointer/key 的 composedPath 记录，不假定 macOS 的原生按钮 pointer
点击会先取得 activeElement。包装后的 modal 可以显式提供 triggerElement（本扩展根内
HTMLElement），类型为 ShadowModalTriggerOptions；该字段不转发为 vendor DOM 属性。
未显式提供时，scope.captureTrigger 先取原生交互目标，再以根内活动元素补充。外部根
的显式触发器拒绝。嵌套层分别保留本层触发器与初始外层触发器；仅内层关闭时返回本层
触发器，全部层退出且 inert 解除后返回初始外层触发器，不能返回即将销毁的内层 input。
移除、隐藏或禁用的触发器使用调用方 fallback，不用固定 sleep 猜测动画结束。
Element Plus 原生可取消的 focus-trap 事件名称由 SDK 隔离；这是对精确版本的适配，
不得声称所有 Element Plus 版本兼容。不得使用其无 ShadowRoot 兼容的全局 MessageBox；
草稿丢弃与保存禁闭通过消费方 beforeClose 和根内 KsDialog 实现。

进一步公开 npm 调查确认两处根因。Element Plus 多选分支本身不关闭 expanded；其
document clickoutside 使用 event.target，ShadowRoot 事件重定向后可能误判根内选项为
外部点击。SDK 只在逻辑 popup/触发控件内截断 mousedown/mouseup 的根外冒泡，使用
真实 composedPath 做本根的 outside 关闭；不阻断普通根外事件。单元发送选项的
mousedown、mouseup、click 全序列，不只发送 click 或给 input 派发键事件。

design-system 0.5.0 的 FilterEditPopover 与 AdvancedFilterBuilder 直接使用字符串
Teleport to=body，未公开 appendTo；只包装 KsSelect/KsPopover 不足以兼容 KsFilter。
createShadowRenderer 使用消费方 Vue 公开的 createRenderer/nodeOps/patchProp，在扩展
专有 renderer 的 querySelector 阶段将 body 定位为 portal，不先插入 document.body
再搬移。显式外部 HTMLElement 插入拒绝。原生 filter overlay 在同一根内加入焦点/ESC
生命周期并随移除释放；不改 npm vendor 源码，也不复制其组件实现。消费方必须用该
renderer.createApp 创建使用原生 KsFilter 的应用；普通 V1 mount 不要求更换。

matrix3 已实证公开 Filter footer 的重置按钮内嵌原生 Tooltip，会解析默认
`#kel-popper-container-*`，不能只适配字符串 body。使用原生 Tooltip 的最小程序已复现
同一个 Unknown extension Teleport target，失败日志保留。候选 renderer 的第三参数
接收消费方公开 npm 的 ID_INJECTION_KEY（idInjectionKey）与 ElConfigProvider 的
namespace，类型为 ShadowRendererOptions。renderer.createApp 为本 scope 提供唯一
数字前缀，只把该精确默认 selector 定位到本根 portal；其他未知 selector 仍拒绝。
原生钩子可能建立自己的空 document 容器，但弹层字节从未插入其中。scope 只清理该
专有 ID 的空元数据容器；已有宿主容器保留，异常非空容器报错、不删除用户节点。
没有更改 KsFilter、KsButton、Tooltip 的源码或样式，也不对任意 generated selector
开放 document 回退。消费入口为 createShadowRenderer(Vue,scope,
{idInjectionKey:ID_INJECTION_KEY,namespace:"kel"})。

首轮完整矩阵另确认原生窄屏分支使用 MobileFilter，而不是桌面 chip。候选 renderer
保留原生 mobile-scrim/mobile-sheet 的 DOM、表单、按钮和主题 CSS，只将两个弹层节点
在首次插入时放入本根 portal，以原生 mobile-bar 为锚点定位并在滚动/resize 后更新。
关闭仍调用原生 scrim 处理器；Tab、ESC、inert、回焦和卸载归同一通用 scope。
不得为复用桌面定位而强制关闭上游响应式分支。

独立探针通过原生 sm 类解除 Drawer 在 1200px 以上的 min-width:800px，再使用公开
size 指定 min(760px,100vw)，不复制 Drawer 样式。原生 fullscreen 的 99% 宽度按所选
npm CSS 精确核对，关闭复位仍独立断言。矩阵定位原生 input 自身的 data 属性、桌面
同一元素上的 chip/filter-chip 类与真实移动筛选入口，不以放宽断言修复定位错误。

V1 mount/update/unmount 保持有效。新增 context.fullPath 为扩展根内 path 与规范 query，
不含宿主前缀或 fragment；context.query 是冻结的解码对象，重复值为冻结数组，保留
null 与空字符串。navigate 接受该形式，路径仍拒绝绝对路径、编码歧义和穿越；query
中的编码斜线只是值，不按路径拒绝。被拒绝的 navigate 返回 rejected Promise。
mounted.beforeNavigate(target) 可选且可异步；target.fullPath 是宿主 router 的目标规范
路径，target.extensionPath 在同扩展内为根内路径，离开扩展时为 null；target.query 同样
冻结。只有显式 true 允许；false、异常、未完成 mount、并发确认或 abort 拒绝。
宿主菜单、根内 query、扩展切换及 History popstate 共享 router 守卫；偏好 update 不触发
离开确认。原 V1 不提供 hook 时保持导航行为。异步确认没有强制五秒超时；安全 abort
直接取消等待，不询问扩展。宿主既有 anonymous 安全路由先 dispose，不允许草稿 guard
阻止拒绝/登录流程。document 级刷新不支持异步应用确认，不冒充 SPA guard 已覆盖刷新。

独立探针入口为 `bash scripts/rbac-ui-probe/sdk-run.sh`；仅构建公开 npm 包、自己的 SDK
和宿主导航代码，不读取真实插件。默认开发树为 `.work/access-control-v3-sdk-dev`，
输出其 `sdk-probe/dist`。启动命令由脚本打印；默认静态端口 5199，无 Docker、PG 或
浏览器启动。`/sdk/items` 为候选，`?raw=1` 为未经适配的公开 npm 对照。build-evidence.json
记录源码输入 hash 与 CSS hash；window.sdkProbe.inspect 提供版本、事件轨迹、根外
sentinel 计算样式与清理状态。probe-matrix.mjs 为单元与浏览器共享断言，
sdk-browser-matrix.mjs 的 runSdkBrowserMatrix(page,base,options,record) 只消费调用方现有
Ego/CI 共用适配器，不创建浏览器。固定 156 个偏好配置及 949 条检查，逐项保留失败；
未执行不得计为通过。探针偏好持久化只验证测试桥接，不证明生产宿主偏好实现；生产
扩展仍消费宿主 context。13 语言、全部主题、三种宽度、原生 KsFilter 的真实操作
与查询结果均为浏览器必需门，不由构建或 jsdom 证明。
诊断必须按用例起始 event ID 取差集，并保留每个事件对应的 document 来源；不得在每个
失败行复制整个累计 collector。console、HTTP 和异常均保留，不截断全局错误来缩小报告。

公开 npm 调查版本：design-system 0.5.0（integrity 与正式 SDK 相同）、Element Plus
2.14.7、Vue 3.5.39、vue-router 5.0.6。宿主锁文件的单元环境另为 Element Plus 2.14.2
及 vue-router 5.1.0；两种证据必须区分。打包contract的overlayCompatibility以
contractVersion=1/status=supported声明仅四个经公开helper/owned renderer使用的
KsDrawer/KsDialog/KsSelect/KsFilter；原始未适配弹层、popover、未列出的复杂下拉及
KsPagination仍不支持。内置SDK README给出精确版本、portal/focus/ESC/返回焦点及
导航契约。该条件式能力声明不是当前工作树发布声明；消费必须从对应提交完整CI与
镜像推广均通过的正式executable提取SDK，不使用源码或本地候选作插件正式编译输入。

**状态：REQ-0340 的基础契约已正式发布（2026-10-15）。** 宿主 `8d46953` 的
CI `38732224758` 全部通过并推广镜像
`sha256:f2b2cb7fc3bb3286148dbdce8a5e6bc70c59e152e74a3d42079e26cd0c169253`。
下载报告核对两阶段各 6 项页面检查、26 项主题检查、52 项语言检查均通过。
真实插件组合随后发现浏览器标题仍保留上一页面；本次修复复用宿主 `useRouteContext`，
不增加扩展业务契约，新增标题断言纳入同一浏览器检查。该修复仍须对应提交的 CI。
消费项目为 `ai-specs/kestra-plugin-rbac`。本契约只
定义通用 UI 装载与上下文机制，不在宿主实现用户、角色、grant 或绑定页面。现行一般 UI
patch 拒绝规则仍有效；实施前必须按入口 B 明确接收这个通用激活点的例外，不能借认证
页面的 REQ-0132 例外直接实施。主控依据独立探针接收通用激活例外，范围同步到 AGENTS.md，
不接收插件业务页面、内部组件源码依赖或任意 EE 功能。

### 用户行为与失败证据

用户挂载独立 classpath jar 后，要从管理菜单打开插件角色列表，进入详情、保存并刷新。
在固定 BASE `172dd0f37` 加当前补丁的源码中：

- `ui/src/main.ts` 直接导入 `routes/routes.ts`，`utils/init.ts` 将该表传给 createRouter。
  `override/components/useLeftMenu.ts` 生成静态菜单，IAM 项 locked，路由仍为 demo/IAM。
  因此仅挂载 bean jar 不会把新页面加入宿主路由或菜单；直接路径落入通配错误页面。
- `remoteComponents/useFederatedModule.ts` 已有模块联邦（运行时加载外部前端模块），
  但以 task type、plugin group、`plugin-ui.js` 为输入。`packages/slot-contracts/src/index.ts`
  仅有 topology details、task drawer、task modal；没有管理页面插槽或菜单注册。
- `UiController.serve` 可读取 classpath `ui/` 文件，但不存在文件会回退 SPA HTML；这不是
  页面注册协议，不能用 HTTP 200 证明插件入口已装载，也不能靠资源同名覆盖宿主页面。
- 发布镜像 `sha256:878be36bcb1a2d15266f6c7c05921f77d836136604bd956a5318671c2f34186c`
  的 executable 有 UI 静态资源，无管理页面扩展注册类型。对应 CI `38686689513` 成功；
  这只证明现有机制，未证明本候选可用。

初次源码调查：在固定 BASE 应用补丁后检查上述文件，并搜索 `registerRemotes`、
`createRouter`、`admin/iam` 与 KnownSlotsPropNames。初次只有源码证据；接收所需的
最小浏览器探针已补充如下。

补充行为证据：`scripts/rbac-ui-probe/` 在正式发布宿主运行静态测试 jar，浏览器实际
执行 ESM mount，但菜单仍无扩展入口、直接访问和刷新为 Page not found，缺失 JS 为
200 HTML。公开 design-system 独立消费也已运行：全局 styleBase 污染宿主；ShadowRoot
内单独加载样式后，在真实宿主 MCP 管理页面核对根外字体、颜色、间距不变，Inter
实际加载，三主题、表单焦点、窄屏和卸载有浏览器证据。错误及早期失败均保留。
该证据支持最小页面激活，不代表所有 vendor 弹出层、语言组件或新生产契约通过验收。

### 最小公开契约

候选以版本化 classpath 描述声明扩展 ID、相对资源根、内容 hash、模块入口、样式与
菜单标题。只注册扩展根路由及其 catch-all，详情路由由扩展自己解释，不把完整前端路由
对象搬入 Java SPI。宿主限定 `/ui/{tenant}/extensions/{extensionId}/...`，不覆盖 IAM、
认证和宿主路由，不注册假任务类型。以下方案比较用于确定最小面，尚不代表接收。

| 方案 | 依赖与升级影响 | 当前判定 |
|---|---|---|
| ESM 模块提供 mount/unmount，扩展自带 Vue 与业务 i18n | DOM 挂载、偏好数据和导航回调是稳定边界；不绑定宿主 Vue/router/store 实例，但多一份运行时和 CSS 隔离工作 | 优先以最小探针验证；验证失败再调整，不直接发布 |
| 模块联邦共享宿主 Vue/i18n | 可以复用现有 task UI 加载器，但要协商 Vue、router、i18n、组件包和单例初始化，升级耦合更大 | 不作为首选；仅有独立双版本兼容证据时重新比较 |
| iframe 独立应用 | 隔离较强，但偏好、焦点、导航、尺寸和宿主外观需额外桥接 | 首期不选 |

首选候选的模块只导出契约版本和 `mount(container, context)`，返回 `update(context)`
与 `unmount()`。宿主拥有容器、路由和订阅生命周期；扩展拥有自己的应用实例，卸载
必须清除监听、定时任务、弹出层及资源引用。重复挂载、离开时仍在加载、取消、模块
错误和未知契约版本必须有确定行为。函数签名及错误类型在接收前由探针定稿。

context 只含版本化数据：tenant、API/base URL、扩展内相对路径、locale、主题语义和
受支持语言；回调只允许扩展根内导航、订阅偏好及按公开规则发起同源 API 请求。不得
传入 Vue app、router、Pinia store、i18n 实例、Authentication、cookie 或 token。
请求桥接处理 CSRF 及公开的 401/403 语义，返回标准响应，不承诺宿主内部拦截器对象。
浏览器本来具备同源权限，桥接不是安全沙箱，服务端仍逐请求授权。

插件自带业务翻译，使用公开组件包的语言资源；复用宿主文案必须先定义有限、版本化
文案入口，不能导入内部 JSON。宿主将主题／语言变化作为 context 更新通知，插件更新
自身实例。CSS 必须限定扩展根，弹出层挂入扩展拥有的容器，不污染宿主样式。
独立 i18n 实例仍采用宿主同类 vue-i18n、语言目录、偏好与回退规则；必要的翻译检查／
生成工具必须经公开产物取得，不能复制源码或另写平行翻译表。工具发布形式和全部语言
消费验证是接收前检查项，不能只发布 locale 字符串就称国际化契约充分。

已有公开 `@kestra-io/design-system@0.5.0`，实际 npm tarball 有 dist、组件 exports、
styleBase 与语言相关入口。其存在缩小新增机制范围：优先发布宿主与该包的兼容清单，
以独立消费探针核对样式、Vue/i18n 单例和主题变量，再决定是否需要很小的适配包。
不复制宿主内部组件或翻译，不把整个 UI 工程作为扩展 SDK。宿主 workspace 的
`0.0.0-dev` 不能作为精确兼容版本；构建发布门必须生成可核对的版本／hash 对照。

静态资源只接受同源、扩展清单声明的相对路径，验证路径穿越、重复 ID、重复路由、版本、
文件存在、MIME 和内容 hash。稳定入口重新验证，hash 分块可长期缓存。清单不得接受任意
远程 URL 或可执行字符串。扩展代码具有同源脚本权限，属于部署可信 jar，不是脚本沙箱。

菜单可见性可由扩展自己提供的受保护 capability API 决定；未知／失败隐藏条目并显示
直接访问错误，不能决定 API 授权。宿主不保存角色名或调用插件业务表。资源放行仅限
必要静态目录，不扩张 `/api/**`、OIDC 目录或受保护页面匿名规则。

### 管理 API 机制的复用与限制

首期仅实例管理员管理。当前 `OssRestOperationAdapter.resolve` 对带实际 `tenant=main`
的未知控制器默认分类为 SYSTEM/EXECUTE，但这是源码行为，不能直接成为外部扩展的
稳定契约。接收前用本仓最小控制器验证并明确公开规则：怎样声明管理端点、怎样取得
可信主体、RBAC 开关与异常怎样处理。优先公开现有行为；如需声明激活点，限于控制器
管理语义，不包含角色名或 RBAC 业务对象。不能将所有未知路由扩大为可自选授权路径。

`SecurityFilter.AUTHENTICATION` 的内部 attribute 只作调查定位，正式消费方式须在公开
契约中说明。现有 `/api/.*` cookie CSRF 和认证继续复用。插件自己检查当前管理身份，
写策略时在事务内复核；不能仅靠 @Secured、菜单或 API 路径决定管理权。

当前 TypedAuthorizationGate 将异常／超时转换为 deny，TypedRestRbacFilter 返回 403。
保持这个失败关闭语义，不为本管理需求扩展全局状态码协议。只有已进入扩展控制器后
发生的业务存储故障可以由扩展返回 503；不得承诺授权数据库故障一定到达控制器。

首期不需要新增宿主 USER/ROLE/BINDING 枚举，不允许真实 RBAC 插件识别宿主
controller 或 handler。管理控制器／前端请求是插件自身 API，可自定义路径；宿主接口
适配仍留在宿主。委派管理若将来需要细分动作，重新提出类型化资源契约，不通过全局
绕过过滤器实现。首次复用前，宿主独立探针必须真实注册一个外部控制器并验证此行为。

### 兼容、异常与验收

这是新增可选机制；无扩展配置时保留原 UI。版本不符、重复 ID、资源缺失或描述非法
时拒绝该注册并报告诊断，不回退成另一个页面。模块装载失败必须显示可理解的错误并
保留宿主导航／退出。静态资源缺失返回真实 404，不能把 SPA HTML 当 JS 返回。
升级时由 overlay 适配 router/layout/主题内部变化，插件只依赖已发布版本和组件包。

宿主测试使用本仓最小 classpath 扩展：注册、菜单点击、详情、直接访问、刷新、上下文
路径、locale／主题动态变化、窄屏、404、重复／缺失／未知契约、加载失败、扩展关闭、
cookie 写 CSRF、普通用户拒绝和管理员允许。不得 checkout 真实插件仓。
部署仓再用正式发布镜像和插件 jar 验证真实 CRUD、管理拒绝无副作用、登录／退出和
与宿主管理页面一致的布局、表格、表单、按钮、错误及全部语言／主题。

裁决：接收通用页面挂载点和偏好桥接的最小范围；收窄共享组件需求为已发布包的
兼容声明；拒绝搬入业务页面、替换 EE edition、源码相邻依赖和通用动态 bean 装载。
生产实现、公开产物和组合验收仍须依次通过，接收记录不表示已发布。

主控接收 REQ-0340 的实现范围：一个通用根路由／菜单组、classpath 描述发现、清单内
资源真实 404、独立 ESM mount/update/unmount、AbortSignal 生命周期与同源请求桥接。
上下文只含 tenant、根内路径、语言、主题和必要函数，不传框架实例。扩展采用独立
ShadowRoot 及显式 styles 列表；宿主不加载业务 CSS 到 document，不改 NPM vendor 源码。
首期已验证控件只含公开按钮／输入／表格等基础控件，详情走路由、确认走页内区域。
不得以收窄范围删除原弹出层失败记录，也不承诺任意第三方组件的 ShadowRoot 兼容。

宿主同时发布可从正式 executable 取得的 UI 协议类型、支持语言与回退约定、公开组件
精确版本及独立翻译完整性检查入口，插件只消费该发布产物和 npm 包。业务翻译仍由插件
按同类 vue-i18n／语言目录提供；不用硬编码英文替代缺失语言。新接口无扩展时不改变
原业务页，未知／重复描述与缺失文件拒绝；菜单 capability 失败隐藏入口但服务端继续
授权。实现须包含独立最小扩展及原 UI 回归测试，发布后才允许真实插件编译消费。

## 授权评估边界候选提案（2026-10-15）

组合缺陷修复（2026-10-17，发布待验证）：数据库评估模式的 `tools/list` 在工具注册时
未建立评估边界，导致所有 READ 失败关闭而列表全空。0170 沿用现有激活点修复：
每个已验证本地或跨节点 session 的列表请求独立计算授权列表并直接返回，不读取缓存的
SDK 工具可见性；全部 Flow READ 共用一个短期快照。SDK 注册表只保存调用处理器，
不作为列表授权依据；`tools/call` 仍独立检查完整要求。独立 `McpDynamicToolListTest`
覆盖快照一致、新请求刷新、身份隔离、本地／跨节点 session、请求 ID 和缺组件拒绝。
此处不代表新提交 CI、协议黑盒或真实组合已通过。

**状态：REQ-0330 已随上述 `8d46953` 正式发布（2026-10-15）。** 宿主报告包含完整
REST、MCP、实际 flow 声明与生命周期检查，必需测试无失败；真实插件组合仍须独立验收。
消费项目为 `kestra-plugin-rbac`，需求是数据库
策略在线修改时，完整复合操作不能拼接来自不同策略版本的允许结果。策略表、revision、
缓存、管理员及 grant 均归消费项目，本宿主只负责操作评估的生命周期。

组合反馈（2026-10-15）：插件通过管理 API 新建仅 FLOW/READ 角色并绑定已登录账号，
读取已存在且授权的 Flow 详情得到 404，管理员同路径为 200。根因是单条 JDBC Flow 读取
复用集合查询的 READ/LIST 范围。宿主在已有 NamespaceAccessControl 增加默认兼容的
`resourceReadAllowed(resource,tenant,namespace,id)`，仅精确详情读取使用它，列表、总数和
聚合继续使用原查询域。评估模式用当前同一快照执行 SINGLE/READ，检查精确 ID 和范围；
缺身份、域外及其他 ID 继续拒绝。插件角色模型不变，不要求业务插件解析宿主查询路径。
真实 HTTP＋SQL 探针覆盖 READ-only 详情 200、列表 403、其他 ID／域外 403 和无上下文
仓库读取为空。该修复尚待新提交 CI 与组合复验。

### 可复现的机制缺口

固定 BASE 加当前补丁后，TypedRestRbacFilter 对计划中的 operation 逐个调用 gate；
RbacExecutionGate 对 READ、EXECUTE、CREATE 和额外依赖分别调用；NamespaceAccessControl
还缓存 request 内的 query scope。公开单 operation SPI 没有开始／结束评估或传入稳定
句柄。假设策略 V1 只允许 A、V2 只允许 B，在两次调用之间替换策略，逐次读取最新策略
可能允许要求 A+B 的计划，但两个版本都未授予该计划。这是新数据源需求触发的机制
缺口；现有配置策略不变时不构成已证实的线上漏洞。

本仓 `scripts/rbac-evaluation/` 已用正式发布宿主 jar 运行受控 provider：A-only 和 B-only
分别拒绝，切换后 REST、实际 flow 声明 gate、MCP execute 子门混合允许，查询缓存混用
资源版本。主控亲自复跑确认复现与预期失败；证据入口是该目录 README 和运行脚本，
不读取真实插件。这是组件级行为证据，不是 HTTP、SQL、完整 MCP 或组合通过。

主控据此接收必要的评估生命周期激活点，需求编号 REQ-0330。范围覆盖 REST 完整请求、
MCP 单次完整工具操作、实际 flow 声明检查的嵌套评估，以及必要的查询范围缓存与异步
引用传播；不增加角色、revision、数据库、worker 任务执行时授权或队列身份持久化。
只修 REST 而遗漏实际 MCP 工具链不能通过发布门。长时间执行后的输出和流式读取
另建短期读取评估，不无限延长先前允许；具体分段必须在实现测试中列明。

### 最小语义与候选形态

每个完整 REST 计划、MCP 工具计划和 runtime execution 检查拥有独立评估边界。宿主
先开始边界，全部要求及查询缓存使用同一 provider 评估句柄，结束或异常时释放。
runtime 是新的完整检查，不能沿用先前 REST/MCP 的已授权结果。已经开始的评估可以
完成；新边界必须调用 provider 取得新快照，不承诺取消已发生的副作用。

候选为可选的版本化评估生命周期 SPI：provider 在 begin 接收可信主体与来源，返回
不透明句柄，宿主将其传给边界内的单次决策和依赖检查，finally/取消时 close。宿主
不解释句柄，不保存策略 revision；无扩展时保持静态 provider 的现有行为。启用需要
动态一致性的 provider 时，缺生命周期、版本不符、缺／多 provider 或异常必须拒绝，
不得悄悄退回逐 operation 模式。具体签名和兼容探测在最小探针后确定，避免增加一组
与现有 SPI 重复的业务类型。
句柄只保留不可变授权数据，不得持有 JDBC 连接或事务。开始时的读取事务立即结束，
close 负责生命周期资源，不把数据库锁持有到业务请求或队列任务完成。

只增加 List<Operation> 批量方法不能覆盖 repository 查询与动态依赖；ThreadLocal
不能跨可靠的异步边界；按 subject 全局缓存会把不同请求错误合并。因此先验证显式
句柄及必要上下文传播的最小范围，不能直接公开内部 HTTP request、JDBC 事务或完整
PropagatedContext。任务排队后不保留请求句柄，实际执行重新建立边界。

允许开工的条件是：探针复现混合版本问题，评估边界的全部调用路径及释放点已列明，
公共契约版本和旧 provider 兼容规则已明确，差异表与机制同步接收。移除条件为上游
提供等价完整评估生命周期及安全上下文传播；不按插件阶段编号绑定移除条件。

实施契约以版本化 provider.begin(principal, tenant) 返回不透明评估对象为起点，评估对象
消费现有 Operation/Decision 并提供异步 close。显式开关启用一致模式；旧接口保持二进制
兼容且默认不变，新模式缺组件／多组件／begin 失败必须拒绝，不能回退逐 operation。
主体完整属性、tenant 与嵌套边界必须校验；释放由宿主唯一所有者负责，晚到 begin 也要
释放。独立模型已有完成／异常／取消及故障探针；生产必须重新证明这些语义，不把模型
通过当作宿主接入通过。该接收不改变一般 UI patch 禁令或批准目录业务实现。

首版接口名为 AuthorizationEvaluationProviderV1 与 AuthorizationEvaluationV1；begin、
authorize 和 close 均返回 CompletionStage。配置 `kestra.rbac.evaluation.enabled`
默认 false，开启要求统一 RBAC 与 typed 同时开启。评估中缺少上下文不得推断成内部
全域；内部可信调用沿用现有显式标记，不把 HTTP 句柄传播到后台。begin／决策故障和
超时在副作用前拒绝；close 失败记录诊断且不可把拒绝改成允许，响应结束后不能声称
回滚已发生副作用。晚到 begin 继续由原所有者清理，不重试清理或复用已关闭句柄。

宿主独立检查必须包括版本切换 A+B 拒绝、同句柄完成、下个边界重新 begin、查询域
一致、异步传播、异常／超时／取消 close、嵌套执行边界、旧静态 provider 回归和组件
缺失拒绝。部署仓再验证真实数据库修改、两个 JVM、REST/MCP/runtime、新请求撤权、
查询总数与无拒绝副作用。两者都不能用插件单元测试替代。

### UI 项目 scope 选择器（已接收）

`kestra:project-scopes` 是显式 protocol scope，只允许目录登记的第一方 UI client 使用。它展开为该 client 的获批项目 scopes，再与 subject assignment、项目启用状态和用户 consent 求交；selector 不属于 projectScopes，不含本地权限。普通/DCR client 逐名申请实际 scope。未授予请求为 `invalid_scope`；无 assignment 账号可以登录但保持业务零授权。每个实际 project scope 仍必须独立包含完整 ResourceIntent，不因 selector 改变完整权限语义。

### REQ-0362 扩展资源通用授权与 MCP tools/list 失败证据

主控核实 `0340` 的 `UiExtensionController.managementAllowed` 以空 scopes 的 `SYSTEM.EXECUTE` 构造主体，`OssRestOperationAdapter` 默认行政分支也将扩展 API 按 SYSTEM 处理。这不能区分 IDENTITY/LOCAL_POLICY 管理，也会阻断目录 epoch 过期后的本地绑定重新确认。最小宿主修正是通用 `TypedAuthorization.Resource.EXTENSION`：resourceId 为已注册 extensionId；资源发现、装载和只读 API 使用 READ，已注册扩展写 API 使用 UPDATE。路径归宿主适配器和 registry，不加入 RBAC 业务模型。未知 extension、非注册 ID 或不匹配前缀必须拒绝；认证和 CSRF 继续由宿主处理。

manifest 每个 descriptor 单独评估 EXTENSION.READ；扩展 provider 决定其可见性，页面可读不授 API 写权，Controller 仍细分 IDENTITY/LOCAL_POLICY。普通业务无管理意图不暴露页面或资源。旧模式保留失败关闭；新增资源枚举不能放宽旧 provider。应用项目模式的 V2 trusted identity 必须贯通该门。

REQ-0417（2026-12-07 接收，已实施、未发布）替换了上述宿主侧门：授权扩展只对自己的管理页面给出 `EXTENSION` 允许，其他已注册 UI 扩展的菜单因此不可见。新契约下宿主不再构造 `EXTENSION` 操作，描述清单、声明资源和业务接口按认证开放，权限由每个扩展在自己的接口内应用。`Resource.EXTENSION` 枚举值保留。契约、探针和组合验收条件见 `extension-mechanisms.md` REQ-0417。

最新组合证据：根仓 `1cef9d2`、CI `39026951944` 使用正式 overlay digest `1b044df…`。日志先显示 `RBAC COMPOSE ENABLED ALL GREEN`；随后 missing-jar 阶段 `scripts/blackbox-rbac.mjs:287` 失败：REST reader/writer 缺 jar 均 403，writer MCP initialize 200 后 `tools/list` 返回 500。该失败与旧 digest `144de64` 的 reader per-resource 过滤断言失败不同；不能归因正常 provider 列表仍 500，也不得删除断言或只重跑。修复必须保留 fail-closed，将缺组件/授权拒绝转换为稳定 MCP 响应并核对无副作用，同时回归启用正常模式的动态 tools/list 与 tools/call。

### 管理域范围修正（主控冻结）

`IDENTITY` 管理意图是内置 issuer 下的共享身份目录范围，适用于项目创建、scope、成员 client 和 subject 授予；它不授予本地策略或业务实例权限。`LOCAL_POLICY` 与 `BUSINESS_INSTANCE` 才按 project/tenant 范围解释。三域的 `READ` 与 `MANAGE` 必须显式声明，不能按 scope 名称、subject 或 `admin` 字符推断。


### LOCAL_POLICY 显式目标项目（主控接收，实施中、未发布）

消费项目为 `kestra-plugin-rbac`。已核实的失败路径是：唯一 UI client 只属于控制台项目，
`IDENTITY.MANAGE` 可以创建其他应用项目，但原 `LOCAL_POLICY` 只覆盖控制台项目，
无法从同一正式管理页面为新项目建立本地绑定。已有 client membership、selector 和
callback 不提供项目切换；不增加多项目 client，不使用 subject 旁路或隐式全域。

最小公开变更是在 `ApplicationDirectoryV1.ManagementIntent` 增加 `projectIds` 精确集合，
仅 `LOCAL_POLICY` 可以使用非空集合。空集合明确指向该 scope 所属项目，不表示全部。
非空集合只指向列出的项目 ID，不额外包含所属项目；不支持通配、名称推断或跨 issuer。
ID 使用既定项目 ID 语法，管理写入必须验证目标项目存在。创建目标项目后，身份管理员必须创建带新稳定标识的管理 scope，显式列出新目标，
不得扩大既有 scope 的 projectIds 或其他授权语义。先由当前控制台管理 scope 完成本地
完整恢复并增加新 scope 的独立绑定，再显式批准 UI member 和 subject 授予。每次目录
mutation 推进 epoch 后必须重新登录；旧 refresh token 不能用来恢复。取得新 scope 后
完整恢复控制台目录 revision，再创建新目标的本地绑定。共享上界不能自动扩大旧本地 grants。`IDENTITY` 继续是精确 issuer 下的共享身份目录；`BUSINESS_INSTANCE`
仍只覆盖所属项目和 main tenant。三域互不包含，普通业务权限保持逐 scope 完整授权。

插件本地 `managementGrants.projectIds` 采用相同空集合语义，必须被同 scope 的共享
管理意图覆盖。正常管理 API 必须将路径中的目标项目 ID 交给管理授权器；授权器不得
只验证登录项目。首版没有未声明目标的项目创建本地绑定权。请求目标存在与否不能把
一次拒绝变成允许。恢复过期本地绑定时，当前可信管理 scope 必须继续被最新共享上界
覆盖；只恢复明确获准目标项目的完整本地绑定，不开放身份 CRUD 或普通业务资源。

旧两参数 Java 构造保留并等价于空集合；已发布前不得消费新字段。宿主测试覆盖空集合、
精确目标、无效或未知目标、其他管理域非法目标和 epoch 撤权；插件测试覆盖本地扩大、
跨 scope 拼接管理动作与目标、错误 issuer、错误目标及同名 scope 跨项目。
部署验收必须通过真实 UI 完成“创建目标项目、显式授权目标、本地绑定、保存刷新、
未获准项目拒绝”，并检查拒绝写入无副作用。此节不代表生产链或正式发布已经通过。


### 身份目录的不可变授权上界快照（主控接收，实施中、未发布）

消费插件保存和评估时需要同一目录修订的项目、scope 上界及管理可达性。现有逐个
`project/scopes/clients/assignments` 调用各开事务，不能保证同一修订；插件不能读取
宿主内部 `ProjectDirectoryState` 或 IdP 数据表来拼接快照。最小公开读取为
`ApplicationDirectoryV1.policyBoundaries()`，在一个短事务内返回不可变的
`PolicyBoundary` 列表。每项含 project、scopes、audiences、reachableManagementScopes、
protocolScopes。project 包含 revision 与 authorizationVersion；audiences 是该项目
获批有效 client 的精确受众并集，不是通配。reachableManagementScopes 只列仍有真实
active subject 授予且至少有该 subject 可登录的有效获批 client 的 scope；不返回凭据、
subject 名单或用户资料，不评估插件本地 grants。snapshot 不保留连接，不跨请求缓存。

该读取是可信 classpath 扩展的身份目录投影，不提供 HTTP 匿名端点，不授予身份 CRUD。
插件负责按当前管理域和目标项目限制 HTTP 投影，仅把目标 project/scopes 返回恢复页。
插件可以据此验证最后本地管理员：在最新同一快照上，至少有一个完整 scope 同时具有
共享与本地 LOCAL_POLICY.MANAGE、覆盖实际目标且仍可达；不得把一个 scope 的动作与
另一个 scope 的可达性拼接。目录错误、损坏或缺项目失败关闭。身份变更仍先提交 epoch，
本地评估检查版本，跨仓不能原子提交的迁移保持明确失败关闭。

旧公开方法保留兼容；新列表和集合必须不可变、唯一且有上限。宿主测试证明事务一致、
真实 active/owner/firstPartyUi 可达性、关闭功能可读 schema、异常与损坏拒绝。插件在
正式产物发布后消费，不得用内部目录对象或未发布 jar 提前编译。


### 目录修订与撤权 epoch（候选实现，未发布）

`TrustedIdentityV1.directoryRevision` 等于同一目录快照的 `Project.revision`，表示
管理授权所确认的目录修订。`authorizationVersion` 等于 `Project.authorizationVersion`，
表示 token/session 的撤权 epoch。两者是独立概念；即使常规写入同时递增，也不得互换。
独立宿主探针使用 revision=19、epoch=7，分别核对输出；旧 epoch、未知 scope、错误
UI audience 和无请求上下文必须拒绝。MCP 当前请求优先消费 Bearer filter 建立的
认证属性，不能从环境中的 UI cookie 取得另一主体。

`protocolScopes()` 当前是固定标准项与启动配置生成的不可变词汇表，不是数据库中的
动态目录。多次读取不改变目录修订。未来若允许动态修改，必须将它纳入同一修订快照；
当前候选不承诺动态修改。身份目录故障或身份核对不匹配继续失败关闭。

### 应用项目宿主发布状态（2026-10-18）

上述应用项目机制及目录迁移数据源修正已在 `4b017f6` 的正式 CI
[39087229293](https://github.com/ai-specs/kestra-overlay/actions/runs/39087229293) 通过，
镜像已推广为 `sha256:ba19764bf232306e6501c5226af015d3e18d006da75a4e96a55c6baecee457af`。
先前段落中的“候选／未发布”描述提案与实施时状态；本条只确认指定提交的宿主公开机制、
镜像级 MCP/OIDC/浏览器检查和发布，不确认独立插件业务、完整迁移或 Compose 组合。
使用契约与范围以 README 的应用项目章节为准；后续提交须检查自身 CI，不沿用此记录。

### REQ-0365 MCP 调用异常安全诊断（主控接收，本地候选，未发布）

消费项目为 `ai-specs/kestra-plugin-rbac`。2026-10-18 部署仓使用宿主 `d63518c`
及插件 `9715def` 执行真实组合验收：56 项 REST 检查通过，但 security 的
`wrong-project` 允许基线在 `main-tool-call-response` 返回 HTTP 200，JSON-RPC
result 为 `isError:true`、`Failed to execute flow`。这只能证明工具调用链进入异常
fallback，不能证明插件拒绝，也不能据此修改授权。原始证据入口为部署仓本轮
`ego-progress.json` 指向报告中的该 check/step；报告不得包含凭据。

现有 `McpToolService` 最终 `onErrorReturn` 静默替换异常；输入拒绝的 DEBUG 日志和
协议错误映射均不能说明该异常的来源。Logback formatter 会渲染传入的 Throwable，
直接记录异常可能泄露 message、cause 或 suppressed 中的秘密。按既有 R-EE-RBAC
的 MCP 执行激活点缺陷接收最小诊断，不增加 SPI、配置或响应字段。

0170 在原最终异常 fallback 前调用独立安全诊断 helper；0365 只新增 helper 和测试，
发送 WARN 事件 `MCP_TOOL_CALL_FAILED`，记录异常类名及最多 12 个 class/method/line
栈位置。符号限定字符集和长度，不记录
异常 message、Throwable、cause、suppressed、文件名、请求参数、token、输入输出、
Flow 全文或身份。不插入阶段状态，不包装或重构调用链；诊断保持现有授权、队列和通用响应。
宿主负责事件生成与脱敏；插件负责业务策略，部署仓负责真实调用和最终根因裁决。

兼容性不改变公开 Java 契约、MCP schema 或开关。升级时只适配最终异常 fallback 激活点；
上游提供等价安全诊断后移除补丁。异常继续失败关闭，拒绝不增加权限。
宿主独立测试通过完整 handler 注入带恶意 message/cause/suppressed/文件名的异常，
使用真实 Logback formatter 检查事件可定位且秘密不输出，并核对原响应不变。
本地检查不代表 CI 或镜像已发布。正式宿主发布后，部署仓必须重跑允许调用、拒绝分类
和无副作用检查，用实际诊断定位异常；不得把新增诊断本身计为业务修复。

主控已拒绝插入阶段状态的旧候选，收窄为维护 0170 原激活点并新增独立 helper。
旧候选只作为失败检查证据保留，不作为当前实现或发布输入。当前两个补丁必须由各自
真实需求提交生成，并在干净 BASE 上顺序重放及通过结构门；不得豁免重叠规则。

2026-10-18 收窄候选本地检查：诊断、MCP 评估生命周期和执行门共 5 项定向测试通过，
无失败或跳过；结构门无跨补丁重叠，37 个补丁从固定 BASE 顺序应用成功。
相对 `d63518c` 的实际宿主源码只改变最终 fallback 的诊断调用并新增 helper/测试。
这些结果不代表正式 CI、镜像发布或真实 MCP 执行通过。

### HTTP 授权边界显式请求来源（2026-10-31，入口 B 已接收，发布须核匹配提交CI）

消费项目为 `ai-specs/kestra-plugin-rbac`。部署仓使用正式镜像
`sha256:0238b214fdd284dab3017c8cd2049e5f599f2f2e71afe3dbf1d94c0d26ba4784`、
宿主 executable `6c4bd609bd6a5e19b521b543cf3811da6e20ea20f454524c66f75d512522f7f7`、
插件提交 `3ff3d099bb7633660b23ee1a777ea189df9ea431` 执行真实 T6。
最近三次全量报告中，一个请求约 103ms 返回 RFC7807 403，未观察到两个安全锁等待者；
另一个请求在观察器释放锁后完成。实际 holder 持有 bigint 安全锁 `1380073797`。
JWT 约一秒前签发、有效期一小时，CSRF cookie/header hash 一致，不能归因过期或双提交值不匹配。
失败报告入口名为 `root-final-target-denial-local`、`root-final-target-denial-repeat1`、
`t6-early-refusal-credential-diagnostic`。前两次分别在 disable、delete 失败，第三次在 disable 失败。
同一保留部署后续两次真实 T6 均为 4/4，成功时有两个实际等待者且拒绝来自 controller code。
**这些历史 403 与本节缺口是否同源仍未证明**；本节宿主反例不替代部署组合归因。

现有机制中，`AuthorizationInvocationFilter` 在 FIRST+1 写入调用来源，
`AuthorizationInvocationContext.currentRequest()` 支持 `ServerRequestContext` 回退。
但 `AuthorizationEvaluations.minimalContext()` 只截取 Reactor/Propagated 中已有的调用来源；
没有来源时，异步初始化不能仅依赖订阅线程的请求上下文。`TypedRestRbacFilter` 此时仍持有
真实 `HttpRequest` 和认证属性，却未把它显式绑定到新评估边界。可信身份入口找不到请求时，
在安全锁前抛异常，既有错误映射返回 403。FIRST 过滤器存在不能证明后续订阅一定携带其上下文。

宿主独立反例使用真实 `HttpRequest`、宿主过滤器/评估代码及最小 `TrustedIdentityV2` 测试实现，
不读取真实插件、不启动数据库或容器。没有 ambient 调用来源时，原代码得到 403，
可信身份入口计数为 1、模拟安全锁入口计数为 0；显式绑定后为 200，两计数均为 1。
此测试只证明来源传递，不证明 JWT 签名、安全锁 SQL、真实 PG 并发或历史 T6 的根因。

主控按入口 B 接收的最小机制：在持有真实 HTTP request 的 typed REST 边界上，通过
Reactor 绑定 `PropagatedContext.empty().plus(new AuthorizationInvocationContext(request, false))`。
来源必须是本次 filter 参数，覆盖陈旧 HTTP 或 internal 来源，不从 subject/角色构造可信身份。
只带来源，不复制连接、事务、旧评估或查询上下文；下游继续执行全部身份、租户、provider、
业务授权和安全锁检查。身份缺失仍拒绝，未知异常仍 403，明确依赖不可用仍 503。
独立非 HTTP boundary 缺来源继续失败关闭，不推断 internal。

修复归既有 REQ-0330 HTTP 激活点，不增加 SPI、配置、业务模型、SDK 或公开响应字段。
插件仍负责策略、controller 权限和最后管理员业务判断；部署仓负责真实生产登录、两个实际
等待者、允许/拒绝、存储及延迟副作用检查。上游升级须复核 filter 参数、Reactor 传播和
初始化/取消/关闭生命周期；上游提供等价可靠 HTTP 来源绑定后可移除这一增量。

独立门为 `AuthorizationHttpOriginBoundaryTest` 的五个具名测试：

- `actualHttpRequestWithoutAmbientOriginSurvivesAsyncInitialization`
- `concurrentRequestsOverrideStaleOriginsAndTrimTransactions`
- `missingOriginOutsideHttpFilterStillFailsClosed`
- `requestWithoutAuthenticationStillReturns401BeforeIdentityOrBusiness`
- `explicitUnavailableAndUnknownFailureKeep503And403`

新增门核对无来源允许路径、两个真实请求并行初始化且各自来源不串用、陈旧 HTTP/internal
来源覆盖、事务/旧评估/查询上下文裁剪、缺来源/认证拒绝和 403/503 分类。
原 `AuthorizationEvaluationRestTest` 两项及其全部断言保持原文；backend checker 要求新增
5 项的精确名称、数量及零失败/跳过。既有取消、晚到句柄、close 恰好一次及事务裁剪门仍保留。

本轮定向本地 42 项全部通过（新增 5 项、既有 37 项），无失败、错误、跳过；
命名红测 1 项失败、绿测与并发/拒绝门 5 项通过。证据位于忽略目录
`.work/request-origin-boundary/` 的 `named-red.log`、`named-green.log`、`regression.log`、
`regression-reports/` 与 `inputs.json`。定向运行使用当前补丁重放源码与缓存宿主依赖，
未生成 Micronaut 索引，不能替代完整 Gradle/local-ci。
主控随后实际完成完整 local-ci：100份XML共412项，410通过、零失败/错误，2项既有
镜像前置检查另由镜像四份XML各1项零跳过执行；UI95通过。classpath、OIDC35、MCP4、
form/env两种首装及20份认证JSON均已检查，SDK949/949与几何60/60零错误通过。
这些是发布前本地门，不是正式发布或部署组合通过。正式消费必须另核匹配提交的成功CI、
候选推广及registry正式产物；UI未改也必须保留正式CI全部既有门。


### 原生 reference 与 REST 测试修复候选（2026-11-01，未发布）

0384 保持 13 个触达文件与 V1 公开 API，仅在同一 ShadowRoot 中沿真实事件目标的
祖先核对 ARIA，要求唯一解析到当前注册 popup 的 portal 内容；嵌套 tooltip 有独立
ARIA 时仍可找到真实外层 reference。不同根、不同实例、缺失/失效/重复引用仍按
outside 处理。扩展不设置内部 popup 序号，不修改 vendor DOM。

0330 的两条既有 REST 测试已接收最小消费修复：
`Flux.from(...).single().block(Duration.ofSeconds(10))` 等待完整响应终结，且要求恰好
一个响应。403/200、零业务副作用、快照查询、begin/close 次数的全部原断言保留；
生产 Java 与取消语义不变，0330 仍为 20 文件。相关类 2 项及未修改的取消/晚到句柄/
关闭调度 18 项通过。修正后完整 local-ci 通过：后端 412 项中 410 通过、0 失败、
2 个受控镜像入口跳过；UI 105 项全部通过，其中 shadow 31 项，无跳过。

当前唯一新候选为 `kestra-overlay:popup-reference-final-20261101`，镜像 ID
`sha256:6dde36977bd08452269413e64dd7a31a113572a94d9075624d99c23d7c8f80dd`，
内含 executable SHA-256
`64c978d7e490ed7378b125a268bff56d19417295ceb53c0379ed0486ed2ff3c5`。
新候选镜像门与 SDK949/几何64在独占 `final-candidate/` 目录重新执行；原报告保持
原 image 绑定，不用于替代新候选结果。对应提交 CI、推广与正式发布仍须另行验证。

历史失败与证据入口（保留）：根目录
`.work/popup-reference-20261031/` 中，`unit-red.json` 为原实现 3 失败；
`geometry-red-final.json` 使用最终同一几何驱动复现同 trigger 关闭后重开。
`geometry-green.json` 的最近 ARIA 判断仍漏掉外层 reference；
`geometry-green-2.json` 已关闭精确 popover，但错误地断言整个 scope 无任何 popup，
原生 tooltip 仍存在；`geometry-green-3.json` 改为精确同实例关闭断言并通过全部64项。
关闭、重开、实际滚动、原生过渡结束与同 trigger 身份断言始终保留，原60项未删减。
新增四项的 evidence 固定为 `triggerPopoverRelation`（trigger、ariaAttribute、ariaValue、
popoverId）及四个 true 布尔字段 `nativeTransitionsSettled`、`sameTriggerClosed`、
`sameTriggerReopened`、`afterScrollClosed`；顺序和64个ID由 `geometry-contract.json` 声明。

SDK 修复后的额外 Java 复测失败为
`AuthorizationEvaluationRestTest.shouldDenySwitchingCompositePlanBeforeBusinessContinuation`：
先前完整 local-ci 通过，补存报告复测及最低必要单类复测均在即时读取异步 close
次数时失败。`backend-extra-failure/`、`backend-focused-once/` 保存旧失败 XML/HTML，
`CancellationCleanupProbe.java` 与 `cancellation-cleanup-probe.json` 保存确定性取消
时序证据。相关 Java 与父 HEAD 全部原补丁的定向重放逐字节一致；不是父镜像完整门
重新执行结论。主控据此接收0330测试消费修复，新绿色报告另存
`response-completion-fix/focused-green/`、`cancellation-green/`、`complete-backend/`
及 `local-ci.log`，不覆盖旧失败。最终唯一新候选的实际产物门报告位于
`final-candidate/`；正式交付仍取决于匹配提交 CI 与发布证据。

## 2026-11-11 执行 follow 授权生命周期与通知候选（未发布）

消费项目为 kestra-plugin-rbac。主控真实 Ego 创建并查看
6Okvt87vgB8dJiLhq2r3DK（company.consistency/consistency_repro_01）时出现不存在通知。
部署方 browser-repro-01-server.log 记录普通执行 GET 200，follow 的 Await 条件十秒
始终返回 null；数据库 SUCCESS 是主控组合证据。后续刷新也出现 follow 200 头后断流。
这些证据不表示缺少首账号授权，也不改变缺身份/缺权限返回 403 的既有规则。

正式 BASE 的 TenantService 固定返回 main，core/utils/Await.await 已设置
pollInSameThread。真实 controller 直接订阅测试保留来源、evaluation 和 query 上下文。
裸 Awaitility 默认 executor 的丢失探针不能用于解释生产调用，候选不修改 Await 或
ExecutionController。TypedQueryDomains 只解释用户筛选，不负责上下文传播。

持久 ExecutionFollowContextTest 把实际 follow body 放入 HTTP response：filter
返回 200 并关闭原 evaluation 后，再订阅 body。repository 的带 ACL findById 使用实际
TypedNamespaceAccessControl 判断可见域；旧实现十秒超时并报找不到 execution。
因此按入口 C 修复 0330 response 与延迟 SSE body 的授权生命周期边界；入口 B 的
消费需求归 R-EE-RBAC，不新增 SPI、业务模型或账号特例。主控已授权该最小实施。

0330 候选在 body 订阅时建立独立 evaluation，重新检查原操作；完成、异常或取消时
独立关闭。缺来源仍拒绝，订阅前撤权不得读取 repository，非 SSE 保持原单次边界。
宿主负责 HTTP 来源、生命周期和查询 ACL 激活；插件继续通过现有公开 SPI 负责业务策略。
端点和事件格式不变，未使用新的 WithoutAcl 查找或放宽首账号权限。

0393 候选复用既有 ErrorToast 与翻译键：401/403/404 按真实响应状态展示；SSE 200 头后
失败或无状态网络错误不推断为不存在。所属通知八秒关闭，恢复/再次 follow/卸载只清除
本次消息，保留其他全局错误；关闭订阅取消遗留 throttle。SDK fetch wrapper 完整转发
input/init，不修改认证与重试策略。去重只证明单 SSE 终结一次；REST 与 follow 同时
403 的跨请求去重尚未由真实候选镜像验证，不能抑制真实拒绝来获得通过。

以下为第一候选历史本地结果；该候选随后真实组合失败，不代表当前能力。
2026-11-11 历史本地证据位于 .work/first-account-20261111：旧延迟 body 定向红例失败，
候选实际 controller/ACL 六项与既有 REST 两项通过；前端旧实现六项失败，候选十项通过。
49 patch 干净 BASE 顺序重放、354 触达文件 SHA-256 一致，结构17/0，diff检查通过。
独占 verify-full 的原 local-ci 通过：后端447项中445通过、0失败/错误、2镜像专用跳过；
UI126项零失败/跳过；翻译与 executable 构建通过。XML、UI报告、日志及 executable
封存在 .work/first-account-20261111/evidence。镜像专用跳过不计通过。

剩余门：主控审查本地候选镜像、镜像专用四XML、生产登录连续十次创建执行查看、SSE
id=end、数据库SUCCESS、拒绝/撤权及副作用、断网/断流和REST+follow同时失败通知。
实际浏览器证据仍归部署仓。对应提交CI、镜像推广、插件正式消费和Compose验收未完成；
本地候选不能作为插件正式编译输入，不能把定向探针当作已发布镜像的浏览器通过。

### 第二候选：源内激活（已接收，待重新验收）

第一候选虽然本地完整门通过，真实组合仍在200头后十秒超时，不得发布。完整旧产物和
报告已冻结于本轮 candidate1-freeze 与 evidence/full；verify-full 已重用于第二候选，
不是旧候选冻结目录。Micronaut 4.10.28
RouteExecutor.processPublisherBody 在实际流外层固定旧 PropagatedContext，内层
contextWrite/ReactivePropagation 会覆盖 filter 新边界。补上该真实框架包装的永久
回归后，第一候选明确失败；原裸 HttpResponse<Flux> 绿例不足以证明生产修复。

主控接收在 SseConnectionMetrics.track 的 execution/logs/dependencies 共用入口增加
极小包装钩子，解析与重授权由独立宿主 SseAuthorization helper负责，移除filter外包。
filter只在全部operation允许后保存已求交用户查询限制的不可变restPlan。
helper在流源订阅时用必要HTTP来源、主体、tenant和该计划开启新evaluation，原计划
逐项重授权后才读取源；不捕获旧owner、连接或事务。完成/异常/取消恰好关闭一次。
指标类生产注入必须有非空helper，单参构造仅兼容隔离指标测试；关闭RBAC不读取插件bean。
新增源内日志/依赖、关闭功能、缺来源、实际bean唯一发现、精确关闭与非SSE回归，必须
重新通过定向、顺序重放、完整local-ci和真实候选组合，第一候选结果不计为第二候选通过。

## 2026-11-11 Monaco inline completion 释放兼容候选（入口 C，未发布）

根仓CI43023388148十次真实创建执行通过，但onboarding-normal诊断记录四次
page-error：`this.provider.disposeInlineCompletions is not a function`，来源为flow新建页
Monaco removeRef释放路径。消费为宿主原生编辑器及kestra-plugin-rbac生产组合。
锁定monaco-editor 0.56.0公开InlineCompletionsProvider要求disposeInlineCompletions；
YAML注册provider仍使用旧freeInlineCompletions且as any隐藏类型不兼容。
主控按入口C接收最小兼容修复：只替换释放回调并恢复公开provider类型检查，不更换
依赖、不扩其他编辑器、不回移上游功能、不豁免page-error。持久红例必须从实际注册
源码取得provider，经真实Monaco引用释放路径验证；定向/重放后另行执行完整门与
真实浏览器验证，当前不宣称已发布或生产修复通过。


本轮本地候选0394验证：实际生产provider对象经锁定Monaco原removeRef实现，旧实现两项
失败、新实现两项通过；provider公开接口定向类型检查通过。50 patch重放17/0、358触达
文件字节一致；原完整local-ci后端453项零失败/错误、2受控镜像专用跳过，UI128通过。
candidate3本机arm64 executable为8af6608ee58e0b61627bc97b6db7aab340dd4a7bd9c1ca1c768cd8177c4cd1ed。
classpath、onboarding21、auth-recovery4、OIDC35、MCP四XML各1/0/0/0、form/env含
依赖503各七项、SDK949与geometry64全部本地通过；SDK精确ID顺序、source hash及零诊断
错误已核。证据入口为.work/first-account-20261111/monaco-compat。
Ego两次原生执行对话框提交等待超时已保留，不记十次通过；主控CI adapter十次业务/SSE
通过且Monaco page-error0，但其初始dashboard导航四个未知取消诊断仍需最终生产门核对，
不豁免。未提交、正式CI及镜像发布仍未通过本轮最终版本验证。


### REQ-0395 可选原生 feeds 错误边界（2026-11-12，入口 C，已接收未发布）

消费项目为 kestra-plugin-rbac；根仓正式组合两轮复现原生 feeds 请求失败，
第二轮首装及12项业务检查通过，但外部 feeds 错误使诊断剩余2项。首轮证据为
`/var/folders/g4/qy4zrl7x6kx0d2n_d_4dx_l40000gn/T/application-projects-bb-EpOdbZ/frozen-browser/browser-report.json`：
event321 为 api.kestra.io/v1/feeds ERR_CONNECTION_CLOSED，322为相同requestId网络console，
323为同文档1毫秒后AxiosError/h.onerror。323与feeds关联有强证据但报告无异常requestId，
不宣称一对一运行时绑定。源码确定App.loadGeneralResources未等待或捕获loadFeeds返回的
Promise，外层watch的try/catch不能接住该拒绝。既有统计关闭配置不控制feeds。

主控裁决只修既有原生App可选feeds调用边界：单独捕获并以console.warn保留失败信息，
不阻塞正常通用资源初始化，不改变store成功数据与拒绝契约、不改权限或全局Axios、
不增加配置或诊断豁免。归属0368既有App初始化生命周期，新0395单独记录失效修复。
持久回归从实际App挂载验证拒绝无unhandled及成功数据保留；原代码必须红、新代码绿。
宿主负责独立UI/结构/重放验证，根仓负责最终生产浏览器与零未知诊断验收。
本地验证：旧实际App+真实api store在Axios拒绝时1项失败、4项通过并报告1个
unhandled rejection；新实现5项通过，无unhandled。原local-ci相同UI选择范围14文件
130项全过，数量门与自身5项测试通过。51个patch从正式BASE顺序重放，358触达文件
与独占dev字节一致；结构15/0。vue-tsc app检查仍返回既有错误，新旧24行诊断
逐字一致，无新增诊断，不记类型全绿。证据位于
`.work/first-account-20261111/feeds-compat`。未运行完整local-ci、镜像或浏览器门，
未提交、CI或发布；不扩大SSE或其他外部请求范围。

### REQ-0398 有限CSV正文授权（2026-11-15，入口 C，候选未发布）

消费扩展为 kestra-plugin-rbac。真实 Micronaut filter/controller 组合复现：
`GET /api/v1/{tenant}/executions/export/by-query/csv` 返回 `MutableHttpResponse<Flux<String>>`
后，旧实现延迟正文再进入 `executionRepository.findAsync` 时 typed query domain 为空，
A-only用户得到空CSV。这不是授权过滤通过，也不能用HTTP 200或空文件替代可用导出。

候选新增宿主 `FiniteBodyAuthorization`，仅在CSV入口消费：捕获当前HTTP来源、主体、
tenant与已求交REST计划，在正文订阅时建立新evaluation；先逐项复核计划，再进入repository
source。每条CSV记录投递前复核，空闲正文也周期复核快照；拒绝或过期立即终止；取消/异常/完成关闭evaluation。
不修改CSV列/行格式，不预取全库，不使用WithoutAcl，不把机制挂到SSE连接指标类。
SSE仍由REQ-0397独立守卫处理。

定向证据：旧实现红例见 `.work/stream-authorization-p5/red/p5-red.log`；新
`DeferredCsvAuthorizationTest` 5项通过，覆盖延迟正文query domain与数据、订阅前撤权不查询、
导出中快照到期停止后续记录、空闲快照过期失败关闭、取消释放；`ExecutionFollowContextTest` 既有13项全部通过。
54补丁结构检查与干净顺序重放通过。完整本地build后端493项（491通过、2既有镜像专用跳过）、
UI130、executable、Class-Path与零jar检查通过。上传GHCR时本机buildx先后遇到DNS no such host
与broken pipe；质量门已完成，候选发布必须由匹配提交CI与推广证明。

真实生产组合预验证使用本机arm64候选、正式jar `42b901a4...bb0c`、隔离PostgreSQL：
默认快照下A-only CSV包含A数据且不含C；撤权后0.4秒完整送达属于快照期限内行为，
不计泄露。将隔离部署 `kestra.rbac.policy-snapshot-max-age-seconds` 显式设为2秒后，
原始TCP暂停10.2MB响应正文、撤权并等待3秒再恢复：正文未完成，观察7,327,997
字节后 aborted，基线10,245,732字节，后续不含C。证据在root
`.work/stream-dependency-20261114/p5-slow-raw-http-report.json`。该2秒仅为隔离验收参数，
默认仍为60秒；正式插件消费与root默认组合验收待完成。

### REQ-0396 MCP 监听与会话释放（2026-11-13，入口 C，已接收候选未发布）

消费扩展为 kestra-plugin-rbac，真实 root MCP 组合周期出现无监听流保活告警。
锁定 SDK 1.1.3 与 c3fe848 源码的独立机制红例已确认两条链：真实 DELETE 返回200、
广播被真实 McpSessionService 消费且持久/本地登记消失，但 SDK delete 返回的 Mono
未订阅，GET监听未结束、pending请求未释放；POST-only initialize保留合法会话后，
原30秒调度器连续两个周期对 MissingMcpTransportSession ping，产生重复WARN。
这不是正式HTTP/PG验收，也没有证据证明越权或堆持续增长。私有复现源码、日志及命令在
`.work/stream-lifecycle-20261113`，输入为正式镜像exe及其锁定SDK，不消费插件源码。

裁决最小面：协议会话登记与当前GET可发送监听分开；POST正文取消、GET断流不删除
持久会话，保留后续POST及同身份GET重连。仅保活枚举活跃监听，普通notifyClients广播保持原行为；不在ping失败时
删session、不关闭所有保活、不降日志级别、不改会话寿命、权限或DELETE返回码。
DELETE/归属转移广播必须受管理地执行异步delete：先登记service持有的关闭订阅，
再异步执行，错误记录且有超时，终态从集合移除，service停止时取消剩余订阅；
不阻塞广播队列线程，不使用无人管理的裸subscribe。
GET旧dispose误删新监听已取得实际红例，按流实例条件注销。
DELETE后才订阅的旧GET必须拒绝，不能复活已删除会话；异步关闭捕获旧SDK实例，
不得移除或关闭新owner。stop/超时/错误在取消异步关闭链时，还须关闭捕获的
实际SDK监听流并释放pending，不能仅以订阅已取消计释放。

备选直接在ping失败时删除会话被拒绝，因无GET是合法协议状态；全局关闭保活或
同步block广播队列也不接收。新增0396承载机制及测试；0170保留原归属删除调用行并改为受管理helper，
避免0396再次覆盖0170来源行。完整顺序应用后才编译，不改BASE。
持久回归须真实宿主service/provider与SDK，覆盖删除释放、错误/取消、POST-only、
GET重连及新旧流交叠；正常保活仍可达，停止后调度停止，身份隔离原门保留。
先定向红绿与顺序重放/字节对照，再由主控协调完整local-ci和镜像/正式发布门。
当前未宣称候选完整门通过或已发布，不扩持续SSE撤权、CSV、AI及插件策略。

初版候选定向结果（2026-11-13，非完整发布门；由下方13项结果取代）：同一持久JUnit类在原宿主service/provider
运行删除释放、POST-only和旧GET注销三项全部失败；最终候选11项全部通过，
包括延迟GET在DELETE后拒绝、旧异步关闭及队列回调交叠不伤新owner、实际GET/pending
在stop取消时释放。原身份隔离1项及动态工具列表4项通过；新增报告门及原首装门自测各2项通过。
普通notifyClients与正式基线方法字节完全相同；不改变通知重放语义。保活反例使用
实际30秒周期观察两次，正例验证真实监听收到ping，关闭后scheduler停止。
52补丁顺序重放，359触达文件零字节差异，结构15/0。证据为
`.work/stream-lifecycle-20261113/final11b-junit.xml`、`persistent-red.xml`和`replay-sha256.json`。
本地以正式宿主exe作类路径编译实际service/provider和持久测试，JUnit Platform直接执行；
没有运行Gradle完整local-ci、真实HTTP/PG或镜像门，不将方法级HttpRequest探针冒充网络HTTP。
完整Gradle/相关镜像、双节点广播与长时间资源结果仍待主控安排，未提交或发布。

主控复审新增四条释放状态核对：timeout/error/cancel三条已释放真实SDK pending，
但初版closingSessions.add返回false时未执行终态hook，新增实际GET/pending红例失败。
最终以显式幂等releaseListener处理拒绝登记，四路径全部绿；反射仅用于测试锁定SDK的
pendingResponses从1到0、requestIdToStream清空及listeningStreamRef回到Missing状态，
不以宿主集合清空代替释放。最终持久回归13/13及原有5项回归通过，完整前缀52次
apply-check/apply均通过，最终359触达文件字节一致。新增报告门精确检查13个方法名。
覆盖限制：13项只验证不同session ID互不影响，未包含真实监听层tenant/client/subject
三维隔离矩阵；原McpSessionIdentityTest覆盖subject/client/resource拒绝，未覆盖tenant。
DELETE后旧GET404已有直接断言；不把SDK GET侧pending清理宣称全部工具副作用取消。
正式网络HTTP/PG、全量local-ci及发布仍未通过本轮候选验证。

2026-11-14最终状态更新：REQ-0396已随宿主 `95863ec` / CI `43552415541` 全部成功并推广
镜像 `sha256:7bef038e2383bae6b3c01ea381b8e0abd822d66da6a7727a02eb71686e071304`。
插件 `189206c` / CI `43575563419` 已消费该输入；root `568a30e` / CI `43595272358`
new-install组合及最终artifact审计通过。上文候选红绿与限制保留为历史过程，不再把
REQ-0396描述为未发布当前状态。


## REQ-0399：AI 用户身份与异步工具授权（2026-11-15，入口B已接收，未发布）

> **2026-12-10 状态**：维护者裁决上游 AI 不在改造范围，AI 循环不得做 RBAC 改造。本节记录的
> 会话入口授权、逐事件输出授权、线程与消息写入前评估已从 0399 移除；工具调用环节授权、线程归属、
> 主体与取消信号传递、会话失败恢复保留。随 2026-12-10 的提交交付，CI 与发布状态以该提交的 CI 运行为准。下文是当时的
> 接收与验证记录，只作历史依据。见 [AI 范围裁决](ai-scope-and-tool-authorization.md)。

2026-11-17生产组合补充提案（主控已接收；补充契约未发布）：消费方仍为
`kestra-plugin-rbac`。正式宿主`4891c3d`及插件`2b7b433`下，普通账号显式拥有租户
`AI.READ/EXECUTE`，原生AI页面却在GET `/api/v1/main/ai/providers`返回403后无法装载
composer；Ego证据为根仓忽略目录`.work/stream-authorization-ai/ego-ai-stage-1794878944613/report.json`。
原因是固定main路径的`AiController.getProviders`没有tenant路径变量，也没有明确typed操作计划，
现有默认行政分派不能由普通AI授权满足。不得添加SYSTEM或管理权限来绕过该缺口。

最小接收面：仅精确已知`AiController.getProviders`固定main路径映射到租户`AI.READ`，
同时校验实际GET方法及公开路由。provider列表只含既有id/displayName/isDefault，不能泄露配置
或密钥，不授予模型执行或业务资源读取权限。其他AiController方法（包括旧generateFlow）
不因该规则放行；未知路径、方法、handler及非main租户失败关闭。模式A关闭RBAC保持原生路径。
独立宿主测试须真实HTTP验证AI.READ允许、零AI拒绝、未知方法拒绝及无密钥响应，并保留
既有AI授权回归。先本地相关门、宿主CI与正式镜像，再由插件消费正式输入独立发布，最后
根仓重新执行模式A/B生产UI；本提案不代表新版本已发布或组合验收通过。

消费项目：`ai-specs/kestra-plugin-rbac`；组合验收由根部署仓负责。
维护者要求补齐SA-06并同时兼容模式A/B，不将未激活能力当作全部交付。

实际失败：在BASE+当前54补丁的独立源码树中，原生AiAgentController创建线程
未记录已认证alice；bob读取显式归属alice的线程未拒绝。两个定向测试分别因
userId=null及未抛NotFound失败；有效红例位于本仓忽略目录
`.work/stream-authorization-ai/red-evidence/thread-ownership-valid-red.xml`。
初始编译及测试初始化失败不作为产品红例。

既有机制：AgentPrincipalResolver/AgentToolPermissionEvaluator可替换，ToolCatalog
为共用派发点；但粗权限检查不接收实际参数，不能解决执行归属、列表查询域或重启队列写入。
已有TypedAuthorizationGate和可信HTTP来源可复用，不新增插件业务CRUD、存储或AI角色模型。

接收的最小机制：宿主绑定真实认证主体和线程归属；异步工作只传递不可变主体及HTTP
来源，不保留旧evaluation/连接；每次工具实际读取/写入及返回结果重新建立短评估。
原生工具在宿主解析FLOW/EXECUTION/LOG/METADATA的实际资源操作，插件仍使用现有
公开类型化契约作策略决策，不解析上游Controller/工具内部路由。未知工具、身份、
资源、缺组件及失效策略失败关闭，拒绝前不得提交队列。模型不得覆盖tenant或授权域。

2026-11-16入口契约复核：SYSTEM.EXECUTE不能由普通应用scope明确授予，继续使用它会使
管理账号以外的AI允许路径失效。接收最小补充：TypedAuthorization.Resource增加AI，
表示租户级AI会话能力；get使用READ，create/chat/confirm及流续用使用EXECUTE。
namespace/resourceId为空，线程归属仍单独检查；未知handler失败关闭。扩展策略必须显式
授予AI操作，AI入口授权不授予任何FLOW/EXECUTION/LOG权限。现有namespace级AI声明
不得自动提升为租户级许可；消费插件负责显式新声明及其业务存储。该契约未发布。

来源裁决：AI由已认证REST入口触发，使用Source.REST并保持真实HTTP授权来源，
不得伪造MCP协议身份或标为internal以绕过ACL。线程归属不授予业务权限。
重启需明确检查原执行读取/更新、实际流程读取/执行；指定revision会创建执行时额外
检查EXECUTION.CREATE。已合法提交的队列工作不因后来撤权自动回滚；撤权后新提交
及后续输出分别检查。校验和草稿中隐藏的流程查询必须受资源域约束，不把METADATA
授权当作全租户流程读取许可。具体绿例与公开README在实现确认后补充，不预宣称支持。

模式A关闭RBAC时保留原生工具可用行为、确认和取消，不要求授权插件或业务scope；
对已认证会话仍维护线程主体隔离，匿名纯OSS上下文保持原生单用户兼容。模式B开启
RBAC时必须有可信主体与实际策略，覆盖精确namespace/ID、列表分页前过滤、只读/
修改分离、确认等待撤权、重复确认、取消、输出、模型故障及缺组件。

升级影响：保持现有HTTP DTO及工具名；不得将此未发布机制用于插件编译输入。
先完成宿主红绿、全部相关local-ci与镜像门并正式发布，再让插件消费，最后根仓
用正式镜像/jar验证模式A/B生产登录与真实资源、副作用及最终提交CI。

REQ-0399本地候选验证（2026-11-16，未发布）：55补丁结构15/0与独立重放通过，
24触达文件SHA逐字节一致。完整local-ci后端580项578通过/零失败/2原镜像专用跳过，
core3及UI130全部通过；镜像classpath、OIDC35、MCP四份XML各1且零skip、form/env
全部通过，SDK949/几何64、首装浏览器21及认证恢复4通过。候选exe SHA256
`ea96774b4a3d8ad2df1d8acbd5f13397cc2f2d7f77f9e3150c16a2793d1ca875`。
证据`.work/stream-authorization-ai/candidate-entry/stage-summary.json`及完整XML归档
`.work/stream-authorization-ai/full-local-ci-entry-02-evidence/`。模式A无插件Ego候选
已实际生产登录、发送文本和点击Stop，线程IDLE/CANCELLED与模型断连读回；该预检
不替代正式版本根仓矩阵。正式CI/镜像推广、插件消费与生产组合仍待执行。


## REQ-0400：原生 AI provider 列表授权（2026-11-17，本地候选，未发布）

> **2026-12-10 状态**：0400 未修改。它是 REST 路由到类型化操作的适配，不修改 AI 循环；主控已提请维护者确认，
> 答复前保持未修改。见 [AI 范围裁决](ai-scope-and-tool-authorization.md)。

承接 REQ-0399 下已接收的生产补充提案。消费项目为 `ai-specs/kestra-plugin-rbac`。
[src] 已独立读取根仓 `ego-ai-stage-1794878944613/report.json`，确认同一 GET providers
在模式 A 为 200、模式 B 为 403。主控报告普通主体已有租户 AI.READ/EXECUTE。
本轮不读取插件内部策略，不将其构建为宿主输入。

独立红例：`providers-red.log` 及 `providers-fix-20261117/red-xml/`。解析允许例得到空
计划，未知方法带 main 变量得到 SYSTEM.EXECUTE；真实 HTTP 仅授 AI.READ 返回 403。
以上为实际断言失败，不是编译或初始化失败。新 0400 不修改已发布 0399；生产改动为
OssRestOperationAdapter 中精确识别固定 main GET providers 的 7 行，生成既有租户
AI.READ。其他 AiController handler、路径、方法或非 main 租户无计划并拒绝。
不授予 SYSTEM/BUSINESS_INSTANCE，不扩展旧 generateFlow 或模型执行。

新增 AiProvidersOperationTest 两项、AiProvidersHttpTest 三项、AiProvidersNativeHttpTest
一项。真实 HTTP 仅 AI.READ 允许并精确断言三个响应字段；零 AI 权限拒绝且未读取
provider 配置；未知方法及旧生成入口不调用 provider 服务。模式 A 关闭三个 RBAC
开关，策略即使拒绝仍保持原生 providers 200。测试配置初次只关闭 RBAC 而仍开启
evaluation 导致启动 500，该错误已修正并单列保留，不能作为产品红例。

复现命令（在开发树，JAVA_HOME 指向 JDK 25）：
`./gradlew :webserver:test --tests 'io.kestra.webserver.rbac.Ai*' --tests io.kestra.webserver.controllers.api.AiAgentControllerTest --tests io.kestra.webserver.controllers.api.AiOutputLifecycleTest --tests io.kestra.webserver.controllers.api.AiTurnSchedulingTest --tests io.kestra.webserver.services.ai.agent.AiModeLifecycleTest --tests io.kestra.webserver.services.ai.agent.tool.ToolCatalogTest --console=plain`。
本轮该组 93 项全通过、失败/错误/跳过均为零，XML 留在 owner 目录。Node 命令
`node --test scripts/rbac-ui-probe/sdk-canonical.test.mjs scripts/rbac-ui-probe/sdk-evidence.test.mjs scripts/rbac-ui-probe/sdk-theme.test.mjs`
为 7 项全通过。检查脚本新增 2/3/1 精确数量，不减少旧组或放宽失败/跳过要求。

当前状态以本节下方的完整检查点和最终汇总为准；剩余正式门为主控审查、对应提交
CI 与镜像推广、插件正式输入独立发布，最后由根部署仓重跑生产模式 A/B。不得以
源码或本地通过宣称正式交付。owner 为 `ai-provider-fix-20261117`；原证据与用户备份
均保留，独立验证树位于 `.work/stream-authorization-ai/providers-fix-20261117/verify`。


REQ-0400 本轮完整本地验证（2026-11-17，未发布）：独立 owner 验证树运行原
`WORK=<owner>/verify KESTRA_TEST_RESOURCE_OWNER=ai-provider-fix-20261117 ./scripts/local-ci.sh`
通过。后端 586 项中 584 通过、零失败/错误、2 项原镜像专用跳过；core 3/3、UI 130/130，
翻译、executable、Class-Path 和零扩展 jar 检查通过。既有两项跳过另由镜像 MCP 四份
XML 各 1 项、零失败/错误/跳过覆盖，不把跳过计为通过。`./scripts/check-patches.sh` 结构门 15/0；
`./scripts/check-patches.sh --apply-check <owner>/replay` 在独立干净 BASE 上顺序应用
56/56，含应用检查共 17/0；全部补丁触达的 387 文件与 dev/verify/replay 字节一致。

候选仅在本机 arm64 构建，镜像 ID 为
`sha256:83c8a39da0600c8d358f47506f4312fc23a15ad30d5d24e2a9b90d9aa7e76644`；
实际从镜像提取的 executable 与 staged 产物一致，SHA-256 为
`d380949df3d5159c9a066ee625fd9aa43468a823ab6a03b461bd68aa0fc02044`。
classpath、OIDC 35、MCP 四 XML、form/env 完整脚本、geometry 64、onboarding 21 和
recovery 4 已通过。onboarding/recovery 是宿主自有 HTTP 替身浏览器门，不是部署组合
生产验收。form/env 原样脚本复制 116 文件 SHA 一致；12 份不同认证 JSON 加 8 份浏览器
JSON 已本地归档。env 目录还保留 6 份 form 报告副本，不重复计数。浏览器子脚本曾按
进程工作目录写入共享 `.work/`；已复制本轮 8 份到 owner，旧 candidate-entry 证据仍保留。
该路径限制单列记录，不宣称首次报告写入完全隔离。原脚本和全部断言均未修改。

SDK 原完整 949 首次执行为 948 通过、1 失败、零未运行，失败 ID 为
`preferences/system/de/768/drawer-1`，原报告、PNG、日志和 SHA 保留。`pmset -g log`
实际记录 10:55:49 Maintenance Sleep、11:02:13 唤醒；失败用例墙钟 10:55:51 至
11:02:13，和该休眠区间吻合。原 until 用 Date.now 的 15 秒期限；唤醒时最后谓词样本
仍在入场位置，随后 catch 快照仍有一项运行动画，之后截图抽屉已显示。不能据单一
截图把该例计为通过，也不能据定向重跑删除完整失败。当前和旧镜像 SDK 的同配置
六项原断言诊断各 6/6；18 源文件 hash、buildId、CSS hash、矩阵 SHA 与旧成功输入
一致。旧镜像重建 dist 有 4 个路径/输出差异，不能宣称全部旧运行产物完全相同。
主控据系统证据授权一次原 949 完整重跑，冻结 source/dist，使用 caffeinate 防空闲
休眠并记录墙钟及 monotonic 调度间隔；不增加等待时间，不改共享断言或 UI 产品源码。
重跑最终为 949/949、失败/跳过/未运行均为零，原具名 ID 顺序完全一致。调度监测
的 992 个间隔中，最大墙钟 1121 毫秒、最大 monotonic
1120.827 毫秒；进程退出 0。冻结 source 18 文件、dist 444 文件与首轮及几何
输入保持一致。详细状态见 owner 的 stage-summary.json 和 sdk-end-audit.json。

错误检查点单列：首次完整门是 operatorInvalidation，主动 SIGTERM 导致 Test Executor
退出 143，不是产品红例；onboarding 首次缺 GITHUB_WORKSPACE 在输入收集期 EISDIR，
未进入测试，修正后 21/21 独立记录。真实 provider 红例仍为最初的解析/HTTP 三失败。
全部证据位于 `.work/stream-authorization-ai/providers-fix-20261117/`，本地配置、原始
日志和 executable 不上传；公开报告必须按显式白名单审核。未提交、推送、触发正式
CI 或推广；正式交付仍待主控审查、对应提交 CI/镜像发布及插件、根部署仓的顺序验收。


## Flow 关联执行内容的有限页面能力（2026-11-19，0404a列表候选已实施、未发布）

消费方为 `kestra-plugin-rbac` 下的宿主原生 Flow 列表与详情。真实组合使用仅有 Flow/KV
权限的测试账号，namespace 正反授权正确，生产登录也已正确返回书签 `/ui/main/flows`，
但列表仍发出 `POST executions/latest` 和每行 `dashboards/charts/preview`，返回403并显示
错误提示。部署现场证据为部署仓
`.work/mode-b-permission-counterexamples/ego-final-1795037033884/diagnostics`，
event1672及1678起的20条事件，来源页面为 `/ui/main/flows`。此路径仅用于核对失败，
不是本仓构建输入。不得通过增加执行权限、忽略403或隐藏错误提示解决。

已确认原因：`ui/src/components/flows/Flows.vue` 已有 `EXECUTION` 条件，latest 使用
`hasAnyActionOnAnyNamespace(EXECUTION, LIST)`，统计列使用 `hasAny(EXECUTION)`；
但 OSS `ui/src/override/stores/auth.ts` 的 `Me` 方法全部返回true。原生显示条件因而不能
表达外部真实授权。扩展 descriptor 的 capabilityPath 及扩展能力只控制扩展装载，
不代表原生业务权限。现有类型化服务端 gate 继续正确拒绝 API；缺口是可选关联内容的
请求前能力查询。不得把插件策略、domain表达式或权限树复制进前端，也不得改造全部
Me 方法以扩大本需求范围。

### 主控初裁的最小候选契约

新增宿主通用、受认证保护的有限页面目标 batch 能力查询。只接受固定目标
`{tenant, namespace, flowId}`，以及固定能力枚举 `EXECUTION_STATISTICS_READ` 和
`LATEST_EXECUTIONS_LIST`。输入不得携带role、scope、任意资源动作、datasource或查询
表达式；不得接受客户端自报身份。一次最多当前页100个目标，并限制总能力项数量、
字符串长度及重复项；超限或结构非法整批拒绝。具体公开类型版本、路径和方法须在实现
前按本仓接收规则冻结，目前不是已发布 Java/HTTP 契约。

宿主从同一可信请求身份与冻结授权快照执行只读判断。先校验目标 `FLOW.READ`，避免
借能力查询探测不可见Flow。执行能力由真实类型化gate按对应查询的关联语义求非空
授权domain；`flowId`是Flow标识，不能直接当作Execution资源ID。必须调查并复用
latest与执行统计实际使用的Flow关联过滤，再与执行授权范围求交，不能只检测全局允许，
也不能因namespace中某个执行可读就认定所有Flow均可读。AVAILABLE只表示与目标Flow
候选及关联ID约束求交后的授权查询域非空，不表示全部执行可读；空业务数据不得导致
恒定false，不得依据实际执行记录是否存在作能力决策。不得为了能力查询读取业务
统计或执行副作用。结果只返回每个已请求目标的有限能力状态，不返回策略、domain、
角色、scope或授权范围树。

`AVAILABLE`只表示允许尝试相应可选业务查询，不保证存在数据、不授予API权限。
正常业务请求仍由服务端独立逐请求授权。前端仅让实际Flow列表/详情消费者按对应目标
能力加载可选执行内容。无执行能力时正常展示Flow/KV，不发送相应latest/chart请求，
不产生预期403；有能力时保留原功能及正常错误处理。不能整体捕获并吞掉403、网络或
服务故障。当前不改变Me的其他永真方法，不新增插件路由或插件路径特例。

### 失败语义、兼容与职责

RBAC启用时，未知枚举、目标不可解析、身份无效、缺少/重复provider、契约版本不符、
快照失效或gate异常均不得返回AVAILABLE。不可见Flow与不存在Flow的对外结果必须
一致，不能泄漏存在性。结构错误和服务异常保持明确协议错误；UI不加载可选内容并按
既有错误规范呈现真实故障，不将故障伪装为无权限成功。快照结果只用于当前页面，不
持久缓存成授权事实；撤权后的API继续立即失败关闭，能力更新须有明确生命周期。

模式A不装RBAC插件且RBAC关闭，直接保留OSS行为。模式B装载插件并启用RBAC，
宿主负责目标解析、关联查询语义、可信身份、只读gate与有限响应；插件只通过已发布
类型化SPI提供真实策略决策。不得由插件解析Controller、路由、chart YAML或查询
内部结构。新能力是宿主独立机制，不能作为0403书签修复的隐含依赖。

### 独立与组合验收条件

宿主测试必须覆盖：有限batch输入边界、重复/恶意目标、FLOW.READ前置及存在性隐藏、
同namespace不同Flow、执行授权domain为空/非空、相关flowId语义、部分目标可用、
未知与异常失败关闭、同快照一致性、撤权和关闭模式回归。真实浏览器分别核对原生列表
与详情：无执行权限时不发latest/chart请求且Flow/KV正常；有权限时发正常请求并显示
数据；混合目标按行区别加载，不能以全局布尔值扩权。真实统计与latest API继续验证
授权范围，AVAILABLE不能代替业务结果检查。

发布顺序保持宿主独立CI与镜像、插件正式输入及独立CI、部署仓真实Compose验收。
根仓使用正式产物验证仅Flow/KV账号、执行读取账号、混合范围及撤权，不得沿用本次
候选或先前报告。0404a只实施下方接收的列表范围，详情仍须独立接收；0403已正式发布，0404a候选不改变其发布事实。


## REQ-0404a 接收范围：原生 Flow 列表有限执行能力（2026-11-19，已接收、候选未发布）

主控已接收只读提案，并冻结本次实现为 Flow 列表 latest、末次日期/状态和逐行 TimeSeries。
不修改复合 Overview 或其他详情 tab，不将其403处理或详情可用性计为本次通过。
新增宿主有限 HTTP POST /api/v1/{tenant}/ui/flows/execution-capabilities，formatVersion=1；
target 显式包含 tenant/namespace/flowId/capabilities，1..100目标、每目标1..2固定枚举、
无重复目标或能力、总项≤200、正文≤128KiB。字符串复用上游验证规则。
模式A由宿主公开配置boolean关闭能力请求并保持原OSS行为；RBACtrue缺组件503，不回退。
同一可信身份与冻结snapshot内复用typed gate；先FLOW.READ，再执行固定query operation。
latest为LIST COMPLETE_QUERY，统计为READ COMPLETE_QUERY EXECUTION aggregate；
当前插件二者均按同scope READ/LIST域交集求值，不能改为只LIST或放宽READ-only统计。
执行ID只保留在授权domain；flowId不充当executionId。不查当前执行存在性决定能力。
无新SPI、无策略前端副本、无新授权存储、无插件业务改动。业务API继续独立授权。
能力响应no-store；沿用session和CSRF。gate已有未分类异常折叠deny限制保留。
前端按目标装载；换页、刷新、换号、取消和错误必须清除或隔离旧generation，不能泄漏旧结果。
宿主独立无PG定向测试及真实浏览器native list门使用明确测试transport。
正式交付必须通过宿主完整本地门、正式CI及镜像发布，再由部署仓消费兼容正式产物验收。
本机制当前为未发布候选，源码与局部门通过不能替代正式发布证明。


0404a候选核对（2026-11-19，未提交、未发布）：固定BASE+59独立dev，
服务7、真实Micronaut/H2 HTTP5、缺provider1、modeA1，连同domain6/gate5/
原评估生命周期16，同轮41/41零失败/错误/跳过；hook4/4。
原生Flows.vue/KsDataTable/TimeSeries显式测试transport共享计划在Ego与Playwright
各10/10，未缩减断言；报告预置10个notRun、失败保留剩余项，结束重算源码/driver/
adapter/transport/lock hash，复用宿主sdk-browser-diagnostics记录文档来源，
只有精确当前document能力503及同请求network log作为预期。
分页项是测试transport调用native loadData的代次刺激，不是实际分页按钮点击，
生产分页仍由根组合门验证。scopeQueryDomains用例是宿主预计算domain投影，
不冒充插件同scope策略算法。正式生产身份、数据库范围与无副作用未在本仓计通过。
guard最小移位后的完整localci通过：webserver619项中617通过、零失败/错误、2项原镜像专用跳过；core3、UI134及翻译/构建通过。原classpath/OIDC/MCP/form/env镜像门通过，MCP四份XML已独立覆盖镜像专用检查。完整SDK949/949与geometry64/64均通过，失败/跳过/未运行均为零，冻结probe及driver结束hash复核通过；首装HTTP替身浏览器21/21、认证恢复4/4通过。正式CI及推广未执行。
新Java SPI未新增；已有gate折叠未分类异常的deny语义保持。
详情Overview/logs/metrics/concurrency及其它tab尚未完整分类，不属于0404a，
不得把它们403吞掉或计作支持。

0404a guard边界收敛（候选，未发布）：精确委派guard在Authentication读取之后，
先短路核对authentication非空，再执行原精确matches。匿名仍返回401，未改变策略或
HTTP契约。最初tenant解析段仍属于0330的来源边界，故未采用该位置。
结构含实际apply门17/17，60/60补丁应用，全部414个触达文件字节等值，旧59hash未变。
移位后原41项与原生Ego/Playwright共享10项均重新执行通过；完整verify来源的原生Playwright10项也通过。旧产物不作为新源码证明。本地fullci候选仅用于验证，不是插件正式编译输入。


## REQ-0404b 接收范围：原生 Flow 详情有限读取（2026-11-19，候选未发布）

消费方kestra-plugin-rbac。主控生产second仅company.sub FLOW/KV与必要METADATA，直接
刷新Overview时executions/search403阻断整页；edit刷新无新HTTP错误，正常编辑保存已
有独立组合证据。不得把Overview遗留toast当作edit失败，不改正常source/edit链，不加执行权限。

已接收：模式B移除Overview执行存在性前置，仍用原生Dashboard/Sections渲染固定10卡；
4 ExecutionsKPI及pie/timeseries/recent共7卡按EXECUTION aggregate、描述按FLOW_DESCRIPTION、
next按TRIGGER aggregate、logs按LOG aggregate分别预检。无权局部占位，不挂载数据组件，
刷新/导出/lazy不得绕过门。固定定义摘要与实际BASE默认YAML独立检查，未知/变更/custom
定义不因同名id/type获准。KPI分子/分母固定STATE条件不改变namespace/ID域，业务gate仍分别授权。

有限HTTP增量v2的9枚举和边界见README。v1保持不变；无新Java SPI、策略副本或授权存储。
可信主体、同一冻结评估、FLOW.READ前置与真实source/action/coverage/aggregate复用typed gate；
COMPLETE_QUERY保留同scope READ/LIST求交，不按数据存在性判断，也不把Flow ID当关联资源ID。
宿主投影复现既有消费者的最小ID支持限制（不改旧helper/调用行）；LOG/TRIGGER受限ID继续拒绝，未扩大旧授权。

Executions/Logs/Triggers/Metrics在组件setup前按各自实际读取操作门控；列表和内部统计分离，
Trigger展开日志独立LOG门。Metrics五种Flow/Task读取沿用现有METRIC.READ SINGLE适配，
不把EXECUTION当作指标许可。运行写操作不因这些能力获准。ConcurrencyController仍无typed
映射，不构造虚假操作，明确当前模式未支持；后续必须独立裁定count/search/PUT及嵌入列表。

模式A不请求能力，保留OSS包括真实Refresh和custom配置装载。Flow目标切换以generation约束
异步getDashboardId/defaults/definition/load及store提交；旧响应不得覆盖当前定义或source。
可选投影保留30秒期限及换号/目标/卸载/刷新失效；短暂可见性变化不卸载新鲜表格。
当前普通SDK facade未转发signal，0404a/b保证的是generation隔离和拒绝旧响应，不保证物理
HTTP取消。身份用例必须等精确旧request真实终态和新权限稳定，不能把跨case晚达abort忽略。
既有gate未分类故障折叠deny限制保留；可观察协议/服务错误显示局部error，不伪造空数据。

独立门：v1回归、v2输入/来源/动作/ID/非空域与H2 HTTP；原生共享37项计划；模式A真刷新、
延迟旧定义/旧目标反例；29个诊断及报告checker正负例。诊断503仅同文档同精确URL同request，
且request→503→network console顺序成立；未知/跨文档/乱序不豁免。所有报告精确矩阵、事件
完整性及结束source hash必须复核。CI独立artifact native-flow-detail-browser包含全部源码快照、
输入、readiness、日志、诊断及截图，失败保留notRun；部署仓下载审计后再做生产组合。
本段不将本地测试transport计作生产账号/存储授权，不以0404a绿色结果替代本批发布。
