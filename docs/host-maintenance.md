# 宿主维护与执行服务公开契约

返回[宿主 README](../README.md)。当前状态见[已核对正式宿主](host-release-status.md)。
本页保留完整公开契约；带日期的首次发布与本地测试是历史证据，不能替代所选版本的发布门。

## 上游版本升级与本地镜像验收

固定源码与产物、逐补丁裁决、AI 升级任务模板和发布门见
[上游升级规则](upstream-upgrade-agent.md)。评估脚本只生成调查输入，不代表兼容。
v2.0.13 正式宿主已核对；后续升级必须重新通过自身本地门和正式发布门。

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

保留旧标题以兼容链接。该机制已实现并包含在正式宿主 `4c5ba4d`，不再是未发布候选。
会话依赖故障复用原生 `ProblemFactory`，返回固定安全 detail、instance、traceId 和关联日志，
保留 no-store 及原 401/403 语义，不新建错误模型。历史本地矩阵见
[README 历史记录](readme-history.md)。实际存储、队列副作用与恢复仍须部署仓验证。
