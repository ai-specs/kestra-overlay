# 上游 AI 范围裁决与工具调用环节授权要求

> 维护者裁决，2026-12-10。本页记录范围裁决、当前状态和改造后的授权要求。
> 本页不是扩展点提案，不代表任何能力已实现、已测试或已发布。
> 证据分级见[差异表](oss-ee-gap.md)。

## 1. 裁决

1. 上游 AI 不在本仓改造范围。维护者说明的理由：中国国内不支持上游 AI 限定的模式，
   上游 AI 相关功能必然要改造。
2. 改造前，不得对上游 AI 做任何扩展或补丁。
3. 改造完成后，也不得对 AI 循环本身做 RBAC 扩展改造。RBAC 只作用于大模型的
   工具调用环节：不同权限的用户使用 AI 时，大模型进行到工具调用才遇到授权判定，
   并由此得知无权限。此前的 AI 核心流程无需更改。
4. 工具调用指向 RBAC 对上游常规对象的扩展，不为 AI 建立平行的授权模型。

边界说明（主控归纳，维护者可以修订）：

| 分类 | 包含 |
|---|---|
| AI 循环（不得做 RBAC 改造） | 线程的创建、读取和状态流转；对话与确认接口；模型调用；事件输出；消息持久化；主体解析 |
| 工具调用环节（RBAC 作用点） | 模型发起工具调用后，工具执行前后的授权判定，以及工具访问的常规对象 |

## 2. 相关上游事实

固定 BASE `v2.0.13` / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe` 的上游源码在
工具调用环节已提供接口（[src]，2026-12-10 核对）：

| 类型 | 上游用途 |
|---|---|
| `AgentToolPermissionEvaluator` | 工具派发时的授权门；默认实现全部允许，注释说明可以替换 |
| `AgentToolCallScope` | 包裹每次工具调用，使工具访问的服务能够取得调用方 |
| `ToolPermissionDeniedException` | 编排器把拒绝转换为工具结果，模型据此调整，不使整轮对话失败 |

核对命令（在 BASE 为该提交的上游树执行）：

```bash
P=webserver/src/main/java/io/kestra/webserver/services/ai/agent/tool
git show 61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe:$P/AgentToolPermissionEvaluator.java
git show 61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe:$P/ToolCatalog.java
```

这些接口是上游 BASE 源码中的类型。它们是否属于本仓已发布公开契约、能否由扩展仓
不修改宿主直接替换，本轮未验证。验证并发布前，不得作为插件编译输入。

## 3. 处置与当前状态（2026-12-10）

维护者裁决：现存 0399 与 0400 中属于 AI 循环的部分现在移除，不采用冻结。

移除范围由主控确定并实施，维护者没有逐项确认。主控在提交前的汇总里列明本表的范围，并提请维护者确认。

| 0399 的内容 | 处置 | 依据 |
|---|---|---|
| 流式输出通道对每个输出事件重新评估授权 | 移除 | 裁决第 3 条 |
| 对话入口、线程与消息写入前的重复评估（`AiThreadManager`） | 移除，文件恢复为上游原文 | 裁决第 3 条 |
| 工具派发及结果返回时的授权（`AiToolAuthorization`） | 保留 | 裁决第 3 条：RBAC 只作用于工具调用环节 |
| 工具调用时的实际主体、线程归属、取消信号传递 | 保留 | 工具调用环节的输入，不是对 AI 循环的 RBAC 改造 |
| 会话失败后恢复线程空闲 | 保留 | 生命周期修复，不含授权 |
| 依赖校验 `AuthorizationValidationContext` | 保留 | 与 AI 循环无关 |
| 0400：`AiController.getProviders` 映射到 `AI.READ` | 未修改 | REST 路由适配，不修改 AI 循环；主控已提请维护者确认，答复前保持未修改 |

状态（2026-12-10 提交时）：补丁按 [AGENTS.md](../AGENTS.md) 第 5.3 节的 git 增量法重新生成（22 节，触达上游
22 个文件），`./scripts/check-patches.sh` 结构门 15/0，`--apply-check` 在独立 BASE 上顺序应用
17/0（71/71），完整 `./scripts/local-ci.sh` 全绿。该提交（`31b4a78`）的
[CI 48484703872](https://github.com/ai-specs/kestra-overlay/actions/runs/48484703872) 五个作业全部成功，
镜像已推广为 `ghcr.io/ai-specs/kestra-overlay@sha256:2db8c870e536431269b3710bf003dc7934f24e39053eabe1f304a414d9788a11`
（见[正式宿主证据](host-release-status.md)）。消费方可以选择该镜像作为正式输入。

移除后的行为变化，必须在组合验收中核对：

- 撤权不再中断进行中的模型回复。撤权在下一次入口请求或下一次工具调用时生效。
- 生成类工具（如 `author_flow`）运行期间仍每秒评估一次。这是工具调用环节的成本，本轮未改。

连带范围，在各自仓同步：

- `kestra-plugin-rbac` 的 `AI` 资源授权（`ApplicationGroupAuthorization`、`ApplicationGroupPolicy`）。
  本轮未改。
- 部署仓的 AI 验收脚本（`scripts/application-project-ai-*.mjs`）及其报告检查。依赖逐事件撤权的
  用例需要调整。
- 本仓 [AGENTS.md](../AGENTS.md) 当前范围、差异表和 manifest 的状态描述。

下列记录仍按当时的“已接收”“已发布”描述这两项需求。它们是历史依据，不代表当前补丁内容，
不得作为继续扩展 AI 循环的依据：

- `docs/r-ee-rbac.md` 的 REQ-0399、REQ-0400 节
- `docs/oss-ee-gap.md` 文首的 REQ-0399、REQ-0400 两条
- `docs/extension-mechanisms.md` 的 REQ-0400 节
- `docs/readme-history.md` 的 REQ-0399 段

除工具调用环节外，不得再对上游 AI 新增或修改补丁。

## 4. 改造后工具调用环节授权的候选要求

以下要求由主控根据 2026-12-10 的评审归纳，状态为候选，未接收、未实现、未发布。

1. 授权按工具调用计，不按输出事件计。每次工具调用的评估次数必须有上限断言。
2. 工具映射到既有类型化操作。例如读取流程对应 `FLOW.READ`；重启执行对应
   `EXECUTION.UPDATE`、`FLOW.READ` 和 `FLOW.EXECUTE`。复用 0250/0260 提供的契约。
3. 授权拒绝与评估不可用必须可区分，并留有审计记录。评估层不可用不得表现为“无权限”。
4. 上游新增的工具没有被映射时必须失败关闭，并留下可观测记录。
5. 验收覆盖模式 A 和模式 B 的允许、越权拒绝、拒绝无副作用。

## 5. 上游引入、只记录的问题

上游 AI 工具默认不携带授权：`DefaultAgentToolPermissionEvaluator` 对所有调用返回允许
（[src]）。按维护者规则，本项只记录，等待上游 AI 改造，改造前不处理。
