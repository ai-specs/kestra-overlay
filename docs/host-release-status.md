# 已核对正式宿主

本页记录文档整理时核对的正式输入，不声称它是之后的最新 CI。

| 项目 | 核对结果 |
|---|---|
| 上游 BASE | `v2.0.13` / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe`，见 [BASE](../patches/BASE) |
| 宿主提交 | `361a2d641cffa6444b9de8f32f7826b00bdec2e8` |
| 成功 CI | [48548433303](https://github.com/ai-specs/kestra-overlay/actions/runs/48548433303)，2026-12-10 |
| 作业 | `patch-verify`、`build-push`、`ui-sdk-blackbox`、`oidc-blackbox`、`promote` 全部 success |
| 正式镜像 | `ghcr.io/ai-specs/kestra-overlay@sha256:3f275fa2ab271027e9991c9ecc5008e72e3183590af697e73d5731df47ca419c` |
| 补丁 | 71 个实际 patch；本提交扩充 0383 的普通授权一致只读快照，写事务保留原锁与锁后复查 |

commit 与作业结论通过只读 `gh run view 48548433303 --repo ai-specs/kestra-overlay` 核对。
同一运行的 `promote` 日志确认该 digest 已推广到 `v2.0.13-no-plugins`（并指向 `361a2d6`）。
已下载并核对本次的 3 项 PostgreSQL 快照检查、949 项 SDK 检查与两组原生 Flow 报告。
以上证据不等于独立插件 CI 或生产 Compose 验收通过。

## 已实现与历史依据

0330 评估生命周期、0340/0384 UI SDK、0403 书签返回、0404/0405 原生 Flow 有限能力，
以及 0410 通用 HTTP、0411 偏好 descriptor、0413 执行状态、0414 单文件只读服务、
0415 原生 ProblemDetail 回归、0416 受限文件路径域均已有实际 patch 并包含在该提交。
能力文档中的旧调查方案、实施顺序、本地红绿与候选 hash 按“已实现的历史依据”阅读；
其中“未发布”只描述当时阶段，不能将已实现能力继续当作未来工作。

应用组职责纠正后的旧宿主业务目录与 CLI 已移除，不能恢复为通用模型。
未适配的受限 ID 后端、bulk/import/backfill 和原生 Concurrency 等限制继续有效，
不能因宿主发布而声称已经支持。真正尚未接收或实现的需求仍留在所属能力文档，未作完成归档。
消费方必须选择包含所需契约的正式输入，独立发布产物，再由部署仓验证实际组合。

旧 README 候选与测试记录见[历史记录](readme-history.md)。
