# 实践课 6 实现过程与截图记录（接力填写）

> 配套需求文档：[06-Pi-Agent-plugin-proposal.md](06-Pi-Agent-plugin-proposal.md)
> 用途：小组 4 人按 S1–S8 接力开发时，每个人在自己负责的小节里留下**可复核的过程证据**（命令、输出、截图），最后拼成一份完整交付记录。

## 0. 填写规则

1. **一节一人**：只填自己负责的小节（见总表），不要改别人已填的内容；需要修正就在文末「修订记录」追加一行。
2. **先做后填**：每完成一个可演示的步骤就立刻补表并在本地 commit，不要攒到最后一次性补写；事后回忆的内容不算证据。
3. **截图命名**：`S<需求号>-<序号>-<要点>.png`，统一放在 `doc/pictures/`，例如 `S1-1-parallel-3-subagents.png`。截图里必须能看到**当前分支、命令或 TUI 状态**三者之一，纯结果窗口无效。
4. **"实际输出"列不许写"成功/正常"**：粘贴关键几行原文（报错要整段），或写清"退出码 0，输出共 N 行，关键行为……"。
5. **本地多提交，最后推一次**：本地按步骤 commit（`feat(subagents): …` / `docs(06): …`，正文带 `Refs #<任务 Issue>`），**全程不推送**；两条需求都自测通过后，才一次性 `git push` 并提**一个** PR（流程见 0.1）。
6. **状态图例**：☐ 未开始 · ◐ 进行中 · ☑ 本地自测通过 · ✔ 已合并 main。

### 0.1 本地做完两个需求 → 一次推送 → 一个 PR

1. 从 `origin/main` 切一条**个人分支**（如 `zhangjiayao-A`），自己负责的两条需求都在这条分支上做；
2. 本地自由 commit（每完成一步一次），**不 push、不开 PR**；
3. 两条需求都满足下方「本地完成标准」后，先 `git fetch origin` + `git rebase origin/main`；
4. 一次性 `git push -u origin <个人分支>`；
5. 在小组仓库提**一个** PR，标题覆盖两条需求，正文分两段各写演示路径与 Refs；
6. 约另一位组员 review，合并后删分支。

**本地完成标准（两条都满足才允许推送）**：

| 检查项 | 通过标准 |
|---|---|
| 功能 1 | 一句话触发 → 可见效果，截图齐全 |
| 功能 2 | 一句话触发 → 可见效果，截图齐全 |
| 过程记录 | 两节表格填完，"实际输出"有原文，截图文件名与占位一致 |
| 构建 | `npm run build` 退出码 0 |
| 回归 | 功能 2 完成后重跑功能 1 的演示，仍通过（同一进程内先测 2 再测 1） |

> 中途改坏了不要靠 push 备份，用本地 commit 或 `git stash`；确需远程备份就推到个人分支但**不开 PR**，下次推送继续用同一条分支。

## 1. 接力总表（每完成一步就更新本表）

| 需求 | 负责人 | 个人分支 | 状态 | 截图数 | 关联任务 Issue | PR（每人 1 个） |
|---|---|---|---|---|---|---|
| 基线取证 | 张家尧A | `zhangjiayao-A` | ◐ | 2（S0-1、S0-2） | #__ | — |
| S1 sub-agents | 张家尧A | `zhangjiayao-A` | ☐ | 0 | #__ | #__ |
| S2 MCP 增强 | 张家尧A | `zhangjiayao-A` | ☐ | 0 | #__ | 同 S1（合并为 1 个） |
| S3 btw 旁路对话 | 郭夏琪B | `guoxiaqi-B` | ☐ | 0 | #__ | #__ |
| S4 plan mode | 郭夏琪B | `guoxiaqi-B` | ☐ | 0 | #__ | 同 S3（合并为 1 个） |
| S5 goal 多轮目标 | 周丽C | `zhouli-C` | ☑ | 5 | [#6](https://github.com/superheror/pi-hunnu-2026/issues/6) | #__ |
| S6 dynamic workflows | 周丽C | `zhouli-C` | ☑ | 5 | [#10](https://github.com/superheror/pi-hunnu-2026/issues/10) | 同 S5（合并为 1 个） |
| S7 skill: playwright-cli | 阳凌杰D | `yanglingjie-D` | ☐ | 0 | #__ | #__ |
| S8 skill: markdown-converter | 阳凌杰D | `yanglingjie-D` | ☐ | 0 | #__ | 同 S7（合并为 1 个） |
| 集成验收（8 项同装） | 全员 | `main` | ☐ | 0 | #__ | — |

## 2. 基线（开工前统一填写一次）

| 项 | 值 | 取证命令 |
|---|---|---|
| 基线 commit | `c3cc91632d0a1950fb122605b190233f2aa0006e` | `git rev-parse HEAD` |
| 工作区状态 | （无输出=干净） | `git status --short` |
| 启动方式（必须用源码版） | `node packages/coding-agent/dist/cli.js` | 见附录 A |
| 扩展/ skill 初始数量 | 0 / 0 | `/reload` 后看列表 |

现状截图（已归档）：

![S0-1 启动横幅与版本](pictures/S0-1.png)

![S0-2 初始扩展与命令列表](pictures/S0-2.png)

---

## 3. S1 sub-agents 并行子代理

**元信息**：负责人 张家尧A ｜ 个人分支 `zhangjiayao-A`（S1+S2 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/subagents/` ｜ 关联 Issue #__

**目标（一句话）**：一次任务里并行派发 3 个只读子代理，主代理汇总后继续；TUI 出现 3 条子代理状态行。

### 3.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | 新建 `types.ts`：子任务、结果、状态字段 | 类型可编译 | | — |
| 2 | | | 注册 `spawn_subagent` / `collect_subagent` 工具 | `/reload` 后工具列表可见 | | S1-1 |
| 3 | | | 子 loop 只读工具白名单（read/grep/find/ls） | 子代理调用 write 被拒 | | S1-2 |
| 4 | | | 并发上限 3 + 排队 | 第 4 个任务排队不报错 | | S1-3 |
| 5 | | | 结果结构化 JSON + 主代理摘要注入 | 汇总报告含 3 段来源 | | S1-4 |
| 6 | | | 单代理对照计时 | 记录两次总耗时 | | S1-5 |

### 3.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/subagents/types.ts` | | | |
| `.pi/extensions/subagents/index.ts` | | | |

### 3.3 截图证明

![S1-1 三个子代理并行状态行](pictures/S1-1-parallel-3-subagents.png)

![S1-2 子代理写操作被拒](pictures/S1-2-subagent-write-denied.png)

![S1-3 第 4 个子代理排队](pictures/S1-3-queue-over-limit.png)

![S1-4 主代理合并报告](pictures/S1-4-merged-report.png)

![S1-5 单代理与并行耗时对照](pictures/S1-5-timing-compare.png)

### 3.4 验收

- [ ] 正常：一句话触发 3 子代理 → 3 条状态行 → 合并报告
- [ ] 边界：超过并发上限排队；子代理超时被取消且主代理收到原因
- [ ] 回归：`npm run build` 通过；9 个内置工具与 `/compact` 不受影响

**证据**：

### 3.5 交接 / 已知问题

- 给下一位的接口约定：
- 未解决：

---

## 4. S2 MCP 增强（管理面，不改协议层）

**元信息**：负责人 张家尧A ｜ 个人分支 `zhangjiayao-A`（S1+S2 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/mcp-plus/` ｜ 关联 Issue #__

**目标**：`/mcp` 列表显示每个 server 的状态、工具数、最近一次调用耗时；支持按会话临时禁用单个工具。

### 4.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | 复用一个官方 filesystem MCP 配置 | 连接成功 | | S2-1 |
| 2 | | | `registerCommand("mcp-plus")` 列表渲染 | 状态/工具数/耗时可见 | | S2-2 |
| 3 | | | 工具级开关（会话内） | 关闭后工具从列表消失 | | S2-3 |
| 4 | | | 健康检查与失败重试 | 断网时给明确提示 | | S2-4 |

### 4.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/mcp-plus/index.ts` | | | |

### 4.3 截图证明

![S2-1 接入官方 filesystem MCP](pictures/S2-1-filesystem-mcp-connected.png)

![S2-2 /mcp 状态与工具数](pictures/S2-2-mcp-status-list.png)

![S2-3 单工具临时禁用](pictures/S2-3-tool-toggle.png)

![S2-4 健康检查失败提示](pictures/S2-4-health-check-fail.png)

### 4.4 验收

- [ ] 正常：`/mcp` 能列出内置 MCP 与本插件管理的 server，且不重复注册
- [ ] 边界：server 未启动/超时，列表显示 failed 并给重试命令
- [ ] 回归：原有 `/mcp`、`docs/mcp.md` 行为不变

**证据**：

### 4.5 交接 / 已知问题

- 与内置 `src/extensions/mcp/` 的边界：
- 未解决：

---

## 5. S3 btw 旁路对话

**元信息**：负责人 郭夏琪B ｜ 个人分支 `guoxiaqi-B`（S3+S4 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/btw/` ｜ 关联 Issue #__

**目标**：主任务运行中开隔离旁路会话，答完即走，不污染主上下文。

### 5.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | 第二个 agent loop 实例 + 独立 JSONL | 两路互不阻塞 | | S3-1 |
| 2 | | | `/btw <问题>` 命令与快捷键 | 面板独立滚动 | | S3-2 |
| 3 | | | 独立 token 计量显示 | 主/旁 token 分开 | | S3-3 |
| 4 | | | 可选"`合并回主会话`"入口 | 不点则主历史无记录 | | S3-4 |

### 5.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/btw/index.ts` | | | |

### 5.3 截图证明

![S3-1 主任务运行时开启旁路](pictures/S3-1-btw-while-running.png)

![S3-2 旁路面板独立回答](pictures/S3-2-btw-panel.png)

![S3-3 主/旁 token 分别计量](pictures/S3-3-token-split.png)

![S3-4 主会话历史未被污染](pictures/S3-4-main-context-clean.png)

### 5.4 验收

- [ ] 正常：主任务不停，旁路 1 轮内给出回答
- [ ] 边界：模型限流时旁路提示"稍后再试"，主任务不受影响
- [ ] 回归：`/new`、`/fork`、`/compact` 行为不变

**证据**：

### 5.5 交接 / 已知问题

- 未解决：

---

## 6. S4 plan mode

**元信息**：负责人 郭夏琪B ｜ 个人分支 `guoxiaqi-B`（S3+S4 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/plan/` ｜ 关联 Issue #__

**目标**：`/plan <需求>` 进入只读规划态，输出结构化计划，`/plan approve` 后才解锁写工具。

### 6.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | `tool_execution_start` 拦截 write/edit/bash 写操作 | 被拒且给出原因 | | S4-1 |
| 2 | | | 计划结构（文件/顺序/风险）落 `appendEntry` | 进程重启后计划还在 | | S4-2 |
| 3 | | | `/plan approve` 解锁并逐步执行 | 逐步执行有回显 | | S4-3 |
| 4 | | | 与 tool-search / codemode 共存测试 | 不误拦只读工具 | | S4-4 |

### 6.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/plan/index.ts` | | | |

### 6.3 截图证明

![S4-1 写工具在 plan 态被拒](pictures/S4-1-write-denied.png)

![S4-2 结构化计划输出](pictures/S4-2-plan-output.png)

![S4-3 approve 后执行](pictures/S4-3-after-approve.png)

![S4-4 只读工具未被误拦](pictures/S4-4-readonly-ok.png)

### 6.4 验收

- [ ] 正常：模糊需求先出计划，未 approve 前 0 次文件写入
- [ ] 边界：approve 中途取消，状态回退且可重新 approve
- [ ] 回归：非 plan 态写工具正常

**证据**：

### 6.5 交接 / 已知问题

- 未解决：

---

## 7. S5 goal 多轮目标

**元信息**：负责人 周丽C ｜ 个人分支 `zhouli-C`（S5+S6 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/goal/` ｜ 关联 Issue [#6](https://github.com/superheror/pi-hunnu-2026/issues/6)

**目标**：`/goal set` 后每轮自动对照目标推进，`/compact` 后目标仍可见，达成或超轮次停止并汇总。

### 7.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | 2026-12-05 | 周丽C | `/goal set --rounds 5 <三轮核对目标>` | 创建目标并启动第一轮 | 第一轮报告 README.md 的首个标题为 `# Pi`，状态为 `进行中 · 1/5 轮` | S5-1 |
| 2 | 2026-12-05 | 周丽C | 导出会话 JSONL，用 PowerShell 筛选 `goal-instruction` 和 `goal-next` | 初次及后续推进都带同一目标和最新进展 | 导出记录依次显示 `0/5`、`1/5`、`2/5`。第二轮后已核对包名 `pi-monorepo`，只剩扩展入口待核对 | S5-2 |
| 3 | 2026-12-05 | 周丽C | 查看第二、三轮的进展、差距和状态 | 每轮汇报，遇到目标含义不明时等待确认 | 第三轮读到入口注册函数 `registerGoal`。模型把 S5 当成源码里的字样进行搜索，未匹配后报告 `待确认`，Pi 显示 `已暂停 · 3/5 轮`、`需要人工核验结果。` | S5-3 |
| 4 | 2026-12-05 | 周丽C | 同一会话执行 `/compact`，再执行 `/goal status` | 压缩后仍能看到目标、进度及暂停原因 | `Compacted from 10,562 tokens`。随后仍显示原目标、`已暂停 · 3/5 轮` 和人工核验提示 | S5-4 |
| 5 | 2026-12-05 | 周丽C | 用 `/goal set --rounds 2 <三轮核对目标>` 启动另一轮验证 | 两轮后自动暂停并汇总 | `已暂停 · 2/2 轮`、`已达到轮数上限。`。进展为读到包名 `pi-monorepo`，剩余核对项为 `.pi/extensions/index.ts` | S5-5 |

### 7.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/index.ts` | 项目扩展公共入口，注册 goal | 6 | `e7217c1e8` |
| `.pi/extensions/goal/register.ts` | 命令、状态栏、会话恢复及自动继续 | 162 | `e7217c1e8` |
| `.pi/extensions/goal/state.ts` | 进展报告、停滞判断、轮数上限和汇总 | 73 | `e7217c1e8` |
| `packages/coding-agent/test/suite/goal-extension.test.ts` | 六个离线集成用例 | 141 | `e7217c1e8` |

### 7.3 截图证明

S5-1、S5-3 至 S5-5 为周丽在课程版 Pi 终端中的手动实测截图。S5-2 为从同一会话导出的续轮指令记录。S5-1 至 S5-4 使用三项文件核对任务，S5-5 用两轮上限单独验证停止行为。

![S5-1 /goal set 与状态](pictures/S5-1-goal-set.png)

![S5-2 导出会话中的初次与续轮指令](pictures/S5-2-inject-each-turn.png)

![S5-3 本轮进展、剩余差距与人工核验](pictures/S5-3-status-progress.png)

![S5-4 compact 后目标仍在](pictures/S5-4-survive-compact.png)

![S5-5 超轮次自动停止](pictures/S5-5-auto-stop.png)

### 7.4 验收

- [x] 正常：连续 3 轮围绕同一目标推进。文件核对实测第三轮进入人工确认，离线用例另验证第三轮判定达成后停止。
- [x] 边界：连续两轮无进展即停止并请求人工确认
- [x] 回归：无 goal 时普通提示只运行一轮，没有附加目标指令

从 `packages/coding-agent` 运行 `node ../../node_modules/vitest/dist/cli.js --run test/suite/goal-extension.test.ts`。六个用例覆盖三轮完成、两轮停滞与确认续跑、限轮及压缩重启、普通会话、人工验收、连续调用工具时停止。

### 7.5 交接 / 已知问题

- 在仓库根目录运行 `.\pi-test.ps1`，信任此项目的扩展后输入 `/goal set <目标>`。默认最多 5 轮，可用 `--rounds N` 指定。暂停后用 `/goal resume` 确认续跑；已用完额度时，续跑增加 5 轮。
- 进展判断依赖模型按“结论、本轮推进、剩余差距”汇报。扩展识别缺失报告和重复证据文本；自然语言证据的真实性仍需核验。主观目标可在暂停后用 `/goal done` 确认完成。
- 若连续 16 个模型轮次都在调用工具而没有结束汇报，扩展中断运行并保留目标。

---

## 8. S6 dynamic workflows

**元信息**：负责人 周丽C ｜ 个人分支 `zhouli-C`（S5+S6 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/workflows/` ｜ 关联 Issue [#10](https://github.com/superheror/pi-hunnu-2026/issues/10)

**目标**：`/flow run fix-tests` 串行执行"读需求 → 改代码 → 跑测试 → 失败回修"，TUI 显示步骤；中断后 `/flow resume` 从断点继续。

**范围限制**：只做串行步骤 + 单条件跳转 MVP，不做并行分支/嵌套工作流。

### 8.1 实现步骤

周丽在课程版 Pi 中用 `node check.cjs` 演示了两次运行。第一次复现断言失败并回修，第二次在测试步骤中断并恢复。两次运行的状态都保存在 `s6-demo.jsonl`。

| # | 日期 | 执行人 | 命令 / 操作 | 预期 | 实际结果 | 截图 |
|---|---|---|---|---|---|---|
| 1 | 2026-12-05 | 周丽C | 启动 `fix-tests`，指定 `node check.cjs` | 进入读需求步骤 | TUI 显示 `【读需求】`、`回跳 0/2`。Agent 读取两个样例文件，定位到 `answer.cjs` 导出 0，而测试期望 42 | S6-1 |
| 2 | 2026-12-05 | 周丽C | 在 PowerShell 读取 `s6-demo.jsonl`，筛选 `hunnu-flow-v1` | 磁盘上可查步骤与产物数 | 第一次运行以 `report / complete` 结束，回跳 1 次、记录 6 份产物。第二次运行暂停时为 `test / paused`，回跳 0 次，保留 2 份产物 | S6-2 |
| 3 | 2026-12-05 | 周丽C | 查看第一次进入改代码时的步骤条 | 标出当前步骤 | 四步依次可见，第二步显示为 `【改代码】`，回跳数仍为 `0/2` | S6-3 |
| 4 | 2026-12-05 | 周丽C | 首轮保留样例返回值 0，由工作流运行测试 | 测试失败后回到改代码 | `node check.cjs` 退出码为 1，输出 `AssertionError [ERR_ASSERTION]: expected 42` 和 `0 !== 42`。TUI 显示“测试失败，回到改代码。”及 `回跳 1/2` | S6-4 |
| 5 | 2026-12-05 | 周丽C | 在测试步骤中断后执行 `/flow resume` | 从测试步骤续跑 | 截图中先后显示“已暂停”和“执行中”，两处均标记 `【跑测试】`、`回跳 0/2`。会话记录随后进入 `report / complete`，共 4 份产物 | S6-5 |

### 8.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/workflows/types.ts` | 工作流定义、配置校验、持久化状态校验、步骤条与步骤指令 | 新增 75 | `49a7a6b2b` |
| `.pi/extensions/workflows/register.ts` | 注册命令、推进步骤、按退出码回跳、处理中断及超时、保存产物与断点 | 新增 251 | `49a7a6b2b` |
| `.pi/extensions/index.ts` | 接入工作流，与 S5 共用入口 | S6 新增 2 | `49a7a6b2b` |
| `packages/coding-agent/test/suite/workflow-extension.test.ts` | 六项离线用例，覆盖真实进程、写工具、会话重开和同会话 S6 → S5 | 新增 153 | `49a7a6b2b` |

### 8.3 截图证明

![S6-1 启动后进入读需求，测试命令为 node check.cjs](pictures/S6-1-flow-run.png)

![S6-2 磁盘会话中的两次运行及测试步骤断点](pictures/S6-2-state-persist.png)

![S6-3 步骤条高亮第二步改代码](pictures/S6-3-step-bar.png)

![S6-4 断言失败后回到改代码，回跳 1/2](pictures/S6-4-retry-jump.png)

![S6-5 测试步骤由已暂停恢复为执行中](pictures/S6-5-resume.png)

### 8.4 验收

- [x] 正常：四步直通，各步产物写入 `.artifacts/flows/<运行 ID>/`。
- [x] 边界：最多回跳两次；第三次失败停止。单步限时设为 1 秒时，长时间运行的测试被终止，回跳数为 0。
- [x] 本地回归：普通对话仍为一轮；同一会话先完成 S6，再执行 S5，目标达成，已完成的 S6 状态保持可读。

在 `packages/coding-agent/` 运行 `node ../../node_modules/vitest/dist/cli.js --run test/suite/workflow-extension.test.ts test/suite/goal-extension.test.ts`，结果为 `Test Files 2 passed (2)`、`Tests 12 passed (12)`。仓库根目录的 `npm run check` 和 `npm run build:offline` 均以 0 退出。

### 8.5 交接 / 已知问题

- 默认每步限时 300 秒。使用 `/flow status` 查看当前步骤及产物目录。中断后重新打开原会话，执行 `/flow resume` 重跑未完成的一步。
- 完整在线构建 `npm run build` 在拉取 Vercel AI Gateway 模型目录时出现 `UND_ERR_CONNECT_TIMEOUT`。本次已验证本地缓存模型目录下的完整离线构建。
- S5/S6 合并 PR 编号待回填。

---

## 9. S7 skill: playwright-cli

**元信息**：负责人 阳凌杰D ｜ 个人分支 `yanglingjie-D`（S7+S8 共一条，最后 1 个 PR） ｜ 落点 `skills/playwright-cli/` ｜ 关联 Issue #__

**目标**：自然语言"打开 localhost:3000 登录后截图结算页"能驱动浏览器并回传截图与断言结果。

### 9.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | `SKILL.md`（name/description + 触发词 + 用法） | `/reload` 后 skill 列表出现 | | S7-1 |
| 2 | | | `scripts/cli.mjs`：open/click/fill/screenshot/assert | 每个子命令输出 JSON | | S7-2 |
| 3 | | | 浏览器二进制与依赖探测 | 缺失时提示安装命令 | | S7-3 |
| 4 | | | 有头/无头切换与登录态传入 | 无头可跑通 | | S7-4 |

### 9.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `skills/playwright-cli/SKILL.md` | | | |
| `skills/playwright-cli/scripts/cli.mjs` | | | |

### 9.3 截图证明

![S7-1 skill 被 /reload 发现](pictures/S7-1-skill-loaded.png)

![S7-2 浏览器截图与断言结果](pictures/S7-2-browser-shot.png)

![S7-3 缺依赖时的安装提示](pictures/S7-3-missing-binary.png)

![S7-4 登录流程完整跑通](pictures/S7-4-login-flow.png)

### 9.4 验收

- [ ] 正常：登录 → 截图 → 断言三条命令一次完成
- [ ] 边界：页面 404/超时给出可读错误，不挂死
- [ ] 回归：不触发 skill 时 `read`/`bash` 行为不变

**证据**：

### 9.5 交接 / 已知问题

- 未解决：

---

## 10. S8 skill: markdown-converter

**元信息**：负责人 阳凌杰D ｜ 个人分支 `yanglingjie-D`（S7+S8 共一条，最后 1 个 PR） ｜ 落点 `skills/markdown-converter/` ｜ 关联 Issue #__

**目标**：`.docx/.pptx/.pdf/.xlsx` 统一转 Markdown（含表格与图片引用），转不动时明确降级提示。

### 10.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | | | `SKILL.md` + 格式探测与路由表 | 四类格式各有分支 | | S8-1 |
| 2 | | | `scripts/convert.mjs` 调 pandoc/pdftotext | docx→md 表格保真 | | S8-2 |
| 3 | | | 图片抽取 + 相对路径重写 | 图片可在 md 中打开 | | S8-3 |
| 4 | | | 缺二进制降级提示 | 输出安装命令而非空文件 | | S8-4 |

### 10.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `skills/markdown-converter/SKILL.md` | | | |
| `skills/markdown-converter/scripts/convert.mjs` | | | |

### 10.3 截图证明

![S8-1 skill 被发现](pictures/S8-1-skill-loaded.png)

![S8-2 docx 转 md 结果](pictures/S8-2-docx-to-md.png)

![S8-3 图片与表格保留](pictures/S8-3-images-tables.png)

![S8-4 缺 pandoc 的降级提示](pictures/S8-4-degrade-hint.png)

### 10.4 验收

- [ ] 正常：docx/pdf 各转一份，Pi 能直接 `read` 生成的 md
- [ ] 边界：加密/超大文件给出明确失败原因
- [ ] 回归：不触发 skill 时普通文本读取不变

**证据**：

### 10.5 交接 / 已知问题

- 未解决：

---

## 11. 集成验收（最后一人汇总时填）

| 检查项 | 命令 / 操作 | 实际结果 | 截图 |
|---|---|---|---|
| 8 项同装后 `/reload` | | 命令/工具/skill 列表共 __ 项 | S9-1 |
| 构建 | `npm run build` | exit=__ | S9-2 |
| 冒烟 | `node packages/coding-agent/dist/cli.js -p "读取 README 第一行"` | | S9-3 |
| 回归：`/compact` | | | S9-4 |
| 回归：`pi-web-access` 搜索 | | | S9-5 |
| 单项崩溃隔离 | 故意让一个插件抛错 | 其余 7 项正常 | S9-6 |

![S9-1 八项扩展全部加载](pictures/S9-1-all-loaded.png)

![S9-2 构建通过](pictures/S9-2-build-ok.png)

![S9-3 冒烟命令输出](pictures/S9-3-smoke.png)

---


## 附录 A：环境与启动（每次实验前照抄执行）

```powershell
cd C:....\pi-hunnu-2026
git status -sb
git rev-parse HEAD
node -v
npm run build
node packages/coding-agent/dist/cli.js
```

说明：

- 必须用仓库源码构建出的 `dist/cli.js`，不要用全局 `pi`，否则测的不是小组改动。
- 构建前若要联网生成模型数据，先设代理变量；启动 Pi 前再清掉，避免 DeepSeek 接口被代理中间人导致证书错误（详见 04 报告）。
- 截图时把窗口标题或 `git status -sb` 一起截进去，便于证明是哪个分支。

## 附录 B：提交与 PR 对应关系

| 动作 | 时机 | 命令 |
|---|---|---|
| 本地提交（可多次） | 每完成一个步骤 | `git add <改动文件> doc/06-实现过程与截图记录.md doc/pictures/S1-*.png` → `git commit -m "feat(subagents): 并行派发与结果汇总\n\nRefs #12"` |
| 同步主干 | 推送前 | `git fetch origin` → `git rebase origin/main` |
| 一次推送 | 两个需求都达标后 | `git push -u origin zhangjiayao-A` |
| 一个 PR | 推送后立即 | 标题 `feat: sub-agents 并行派发 + MCP 管理面`；正文两段，各写演示路径 / Refs / 截图 |

**禁止**：

- 不要做一半就 push + 开 PR；
- 不要为两条需求开两个 PR（评审看一个整体，回归也一起验）；
- 同一分支后续修复直接追加 commit 再 push，PR 自动更新，不要关掉重开。
