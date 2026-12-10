# 已核对正式宿主

本页记录文档整理时核对的正式输入，不声称它是之后的最新 CI。

| 项目 | 核对结果 |
|---|---|
| 上游 BASE | `v2.0.13` / `61da533e0754fcdd6c69cc2ae598dc9e72a0ccfe`，见 [BASE](../patches/BASE) |
| 宿主提交 | `31b4a788e315ae9e95d9cfd0c1a8f7b2c05a9f56` |
| 成功 CI | [48484703872](https://github.com/ai-specs/kestra-overlay/actions/runs/48484703872)，2026-12-10 |
| 作业 | `patch-verify`、`build-push`、`ui-sdk-blackbox`、`oidc-blackbox`、`promote` 全部 success |
| 正式镜像 | `ghcr.io/ai-specs/kestra-overlay@sha256:2db8c870e536431269b3710bf003dc7934f24e39053eabe1f304a414d9788a11` |
| 补丁 | 71 个实际 patch；本提交按维护者裁决收窄 0399（移除 AI 会话循环内 RBAC 改造），见 [AI 范围裁决](ai-scope-and-tool-authorization.md) |

commit 与作业结论通过只读 `gh run view 48484703872 --repo ai-specs/kestra-overlay` 核对。
同一运行的 `promote` 日志确认该 digest 已推广到 `v2.0.13-no-plugins`（并指向 `31b4a78`）。
本次文档整理没有重新下载全部报告并逐项审计矩阵、
hash 与 provenance。以上证据不等于独立插件 CI 或生产 Compose 验收通过。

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
