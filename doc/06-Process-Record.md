# 实践课 6 实现过程与截图记录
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
3. 两条需求都满足下方「本地完成标准」后，先 `git fetch origin` + `git merge origin/main`（已推送分支不 rebase）；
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
| 基线取证 | 张家尧A | `zhangjiayao-A` | ✔ | 2（S0-1、S0-2） | [#2](https://github.com/superheror/pi-hunnu-2026/issues/2) | [#1](https://github.com/superheror/pi-hunnu-2026/pull/1) |
| S1 sub-agents | 张家尧A | `zhangjiayao-A` | ✔ | 6 | [#7](https://github.com/superheror/pi-hunnu-2026/issues/7) | [#9](https://github.com/superheror/pi-hunnu-2026/pull/9) |
| S2 MCP 增强 | 张家尧A | `zhangjiayao-A` | ✔ | 7 | [#8](https://github.com/superheror/pi-hunnu-2026/issues/8) | 同 S1（[#9](https://github.com/superheror/pi-hunnu-2026/pull/9)） |
| S3 btw 旁路对话 | 郭夏琪B | `guoxiaqi-B` | ✔ | 4 | [#12](https://github.com/superheror/pi-hunnu-2026/issues/12) | [#14](https://github.com/superheror/pi-hunnu-2026/pull/14) |
| S4 plan mode | 郭夏琪B | `guoxiaqi-B` | ✔ | 4 | [#13](https://github.com/superheror/pi-hunnu-2026/issues/13) | 同 S3（[#14](https://github.com/superheror/pi-hunnu-2026/pull/14)） |
| S5 goal 多轮目标 | 周丽C | `zhouli-C` | ✔ | 5 | [#6](https://github.com/superheror/pi-hunnu-2026/issues/6) | [#11](https://github.com/superheror/pi-hunnu-2026/pull/11) |
| S6 dynamic workflows | 周丽C | `zhouli-C` | ✔ | 5 | [#10](https://github.com/superheror/pi-hunnu-2026/issues/10) | 同 S5（[#11](https://github.com/superheror/pi-hunnu-2026/pull/11)） |
| S7 skill: playwright-cli | 阳凌杰D | `yanglingjie-D` | ✔ | 5 | [#3](https://github.com/superheror/pi-hunnu-2026/issues/3) | [#5](https://github.com/superheror/pi-hunnu-2026/pull/5) |
| S8 skill: markdown-converter | 阳凌杰D | `yanglingjie-D` | ✔ | 2（共用 S7-1） | [#4](https://github.com/superheror/pi-hunnu-2026/issues/4) | 同 S7（[#5](https://github.com/superheror/pi-hunnu-2026/pull/5)） |
| 集成验收（8 项同装） | 全员 | `integration-test-S9` | ☑ | 15 | [#15](https://github.com/superheror/pi-hunnu-2026/issues/15) | [#16](https://github.com/superheror/pi-hunnu-2026/pull/16)  |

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

**元信息**：负责人 张家尧A ｜ 个人分支 `zhangjiayao-A`（S1+S2 共一条，最后 1 个 PR） ｜ 落点 项目级 `.pi/settings.json` 声明 `npm:pi-subagents@0.90.0`（不改仓库源码） ｜ 关联 Issue [#7](https://github.com/superheror/pi-hunnu-2026/issues/7)

**目标（一句话）**：一次任务里并行派发 3 个只读子代理，主代理汇总后继续；TUI 出现 3 条子代理状态行。

### 3.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | 12-05 | 张家尧A | `pi install npm:pi-subagents`；项目 `.pi/settings.json` 的 `packages` 新增 `npm:pi-subagents@0.90.0`（全局 settings 同步） | `/reload` 后出现 subagents 命令 | 版本记录为 `0.90.0`，启动无报错 | S1-0 |
| 2 | 12-05 | 张家尧A | 派 3 个只读 reviewer（正确性 / 复杂度 / 测试覆盖），prompt 要求逐条引用并标注来源 | 3 条并行状态行 | runId `e6a9e8fb`、`93d3aceb`、`b261488e`；耗时 0.9 / 1.1 / 1.4 min | S1-1、S1-4 |
| 3 | 12-05 | 张家尧A | 默认并发上限 3，一次派 5 个任务 | 3 running + 2 queued，不报错 | 见 S1-3 截图 | S1-3 |
| 4 | 12-05 | 张家尧A | 主代理合并 3 份报告，按来源分段 | 汇总含 3 段来源，不混写 | 每条结论带来源 | S1-4 |
| 5 | 12-05 | 张家尧A | 5 个 reviewer 顺序跑 vs 并行一批 | 记录墙钟差异 | 并行 03:49:05 起 2.5 min 内全部结束（单 run 1.6–2.5 min）；顺序 04:10:48–04:24:57 约 14 min | S1-5 |

### 3.2 配置与产物

| 位置 | 内容 |
|---|---|
| `~/.pi/agent/settings.json`（全局，本机） | `packages` 含 `npm:pi-subagents`；`extensionChangelogVersions` 记 `0.90.0` |
| `.pi/settings.json`（项目级，随仓库提交） | `packages` 含 `npm:pi-subagents@0.90.0`；其他机器安装后同样生效 |
| 子代理任务 prompt | 只读；逐条引用并标注来源，不跨来源混写 |
| 并发上限 | 用扩展默认值 3，未写额外 config |

### 3.3 截图证明

![S1-0 安装 pi-subagents](pictures/S1-0.png)

![S1-1 三个子代理并行状态行](pictures/S1-1.png)

![S1-2 子代理任务与状态](pictures/S1-2.png)

![S1-3 第 4、5 个子代理排队](pictures/S1-3.png)

![S1-4 主代理按来源合并报告](pictures/S1-4.png)

![S1-5 5 个 reviewer 顺序与并行耗时](pictures/S1-5.png)

### 3.4 验收

- [x] 正常：一次派 3 个只读 reviewer → 3 条状态行 → 合并报告（S1-1、S1-4）
- [x] 边界：派 5 个时 3 running + 2 queued，不报错（S1-3）
- [x] 回归：`npm run build` / `npm run build:offline` 在 S4、S6 记录中退出 0；`/compact`、`/new`、`/fork` 与 9 个内置工具在 S3/S4 回归中通过

**证据**：S1-0 安装与版本、S1-1 三条并行状态行、S1-3 排队、S1-4 合并报告、S1-5 两种调度的墙钟对比。

### 3.5 交接 / 已知问题

- 给下一位的接口约定：子代理只读；写操作仍由主代理串行执行；prompt 必须要求来源标注，否则合并时无法追溯。
- 未解决：并发对比受 provider 缓存与限流影响，顺序组先跑、并行组后跑；要更严谨需各跑两轮并记录缓存命中。

---

## 4. S2 MCP 增强（管理面，不改协议层）

**元信息**：负责人 张家尧A ｜ 个人分支 `zhangjiayao-A`（S1+S2 共一条，最后 1 个 PR） ｜ 落点 项目级 `.pi/settings.json` 声明 `npm:pi-mcp-adapter@7.0.1` + 项目 `.mcp.json`（不改协议层） ｜ 关联 Issue [#8](https://github.com/superheror/pi-hunnu-2026/issues/8)

**目标**：`/mcp` 能看每个 server 的连接状态与工具列表；`/mcp-adapter tools` 可收窄暴露给模型的工具；配置错误时明确失败，而不是靠手写/猜 JSON。

### 4.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | 12-05 | 张家尧A | `pi install npm:pi-mcp-adapter`；项目 `.pi/settings.json` 的 `packages` 新增 `npm:pi-mcp-adapter@7.0.1`，并写 `extensions: ["-builtin:mcp"]` | `/reload` 后 `/mcp` 与 `/mcp-adapter` 可用 | 版本记录 `7.0.1`；启动提示 built-in `mcp` 未加载 | S2-0 |
| 2 | 12-05 | 张家尧A | 项目根建 `.mcp.json`，`filesystem` server：`cmd /c npx -y @modelcontextprotocol/server-filesystem .`，`lifecycle: lazy` | `/mcp` 显示 connected 与工具列表 | 见 S2-1、S2-2 | S2-1、S2-2 |
| 3 | 12-05 | 张家尧A | `/mcp-adapter tools` 查看工具；用 `includeTools` 收窄暴露面 | 未列出的工具不再出现在模型工具表 | 见 S2-3 | S2-3 |
| 4 | 12-05 | 张家尧A | `pi mcp list` 对错误配置做健康检查 | 失败时打印错误并以非 0 退出 | 见 S2-4 | S2-4 |

### 4.2 配置与产物

| 位置 | 内容 |
|---|---|
| `.pi/settings.json`（项目级，随仓库提交） | `packages` 含 `npm:pi-mcp-adapter@7.0.1`；`extensions: ["-builtin:mcp"]` 关闭内置 MCP |
| `~/.pi/agent/settings.json`（全局，本机） | 同样保留 `npm:pi-mcp-adapter`（7.0.1）与 `extensions: ["-builtin:mcp"]` |
| `pi-hunnu-2026/.mcp.json` | `mcpServers.filesystem`：`cmd` + `npx -y @modelcontextprotocol/server-filesystem .`，`lifecycle: lazy` |
| 全局配置 | 无 `~/.pi/agent/mcp.json`、无 `~/.config/mcp/mcp.json`，避免与项目配置双份 |

### 4.3 截图证明

![S2-0 安装 pi-mcp-adapter](pictures/S2-0.png)

![S2-1 写入项目 .mcp.json](pictures/S2-1.png)

![S2-2 /mcp 连接与工具列表（1）](pictures/S2-2-1.png)

![S2-2 /mcp 连接与工具列表（2）](pictures/S2-2-2.png)

![S2-3 工具暴露面收窄（1）](pictures/S2-3-1.png)

![S2-3 工具暴露面收窄（2）](pictures/S2-3-2.png)

![S2-4 错误配置的健康检查](pictures/S2-4.png)

### 4.4 验收

- [x] 正常：`/mcp` 列出 `filesystem` server 与工具，内置 MCP 已由 `-builtin:mcp` 让位（S2-2）
- [x] 边界：错误配置时 `pi mcp list` 打印错误并退出 1（S2-4）
- [x] 回归：适配器兼容 `pi mcp add` 生成的 `~/.pi/agent/mcp.json` 与 `.pi/mcp.json`（`pi-mcp-adapter` CHANGELOG 记录）；本项目只用 `.mcp.json`，未产生双份配置

**证据**：S2-0 安装与版本、S2-1 项目配置、S2-2 连接与工具数、S2-3 收窄、S2-4 失败退出。

### 4.5 交接 / 已知问题

- 与内置 `src/extensions/mcp/` 的边界：适配器整体替换内置 MCP（`-builtin:mcp`），不是再实现一遍协议；内置的 `/mcp` 面板被覆盖，行为以适配器文档为准，见 `docs/mcp.md` 与 `pi-mcp-adapter` README。
- 未解决：npx 首次拉包需要网络；`filesystem` 的根目录写成 `.`，因此必须从仓库根启动，否则暴露的是启动目录。

---

## 5. S3 btw 旁路对话

**元信息**：负责人 郭夏琪B ｜ 个人分支 `guoxiaqi-B`（S3+S4 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/btw/` ｜ 关联 Issue [#12](https://github.com/superheror/pi-hunnu-2026/issues/12)

**目标**：主任务运行中开隔离旁路会话，答完即走，不污染主上下文。

### 5.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | 2026-12-06 | 郭夏琪B | `pi.exec(process.execPath, [cli, "-p", "--mode", "json", "--session-dir", <独立目录>, "--no-extensions", ..., "--", question])` | 两路互不阻塞 | 主任务的 bash 工具运行到 `Elapsed 19.2s` 时，旁路已经完成：`旁路回答完成（in 1231 / out 458 tokens）`；旁路 JSONL 独立位于 `D:\soft\tmp\pi-btw-...\2026-...jsonl`；主会话文件未出现该问题 | S3-1 |
| 2 | 2026-12-06 | 郭夏琪B | `/btw <问题>`、`/btw panel`；`Ctrl+Alt+B` 快捷键；`ctx.ui.custom` overlay + 独立滚动 offset | 面板独立滚动 | `/btw panel` 打开浮层，PageDown 后 footer 为 `(17-49/49)`；`Ctrl+Alt+B` 打开输入框并完成一次旁路回答 | S3-2 |
| 3 | 2026-12-06 | 郭夏琪B | 主会话 assistant usage 求和；旁路子进程 `turn_end` usage 求和 | 主/旁 token 分开 | notify：`主会话 in/out 142/74，旁路 in/out 10.4k/1.1k`；面板 header：`[BTW] 主 in/out 142/74，旁 in/out 5.3k/1.8k` | S3-3 |
| 4 | 2026-12-06 | 郭夏琪B | `/btw merge` → `pi.sendMessage({customType:"btw-answer", display:true})`；默认不写主会话 | 不点则主历史无记录 | 合并前主 Session JSONL 不含旁路问题（`main polluted before merge: false`），合并后含 `btw-answer`；S3-4 主 transcript 只有主任务 | S3-4 |

### 5.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/btw/index.ts` | 独立 `pi -p --mode json` 子进程 + 独立 Session JSONL；`/btw` 子命令；`Ctrl+Alt+B`；overlay 面板与独立滚动；主/旁 token 统计；`/btw merge` 自定义消息；限流/失败提示 | 561 | `f8a5321cd` |

### 5.3 截图证明

![S3-1 主任务运行时开启旁路](pictures/S3-1-btw-while-running.png)

![S3-2 旁路面板独立回答](pictures/S3-2-btw-panel.png)

![S3-3 主/旁 token 分别计量](pictures/S3-3-token-split.png)

![S3-4 主会话历史未被污染](pictures/S3-4-main-context-clean.png)

### 5.4 验收

- [x] 正常：主任务不停，旁路 1 轮内给出回答
- [x] 边界：模型限流时旁路提示"稍后再试"，主任务不受影响
- [x] 回归：`/new`、`/fork`、`/compact` 行为不变

**证据**：

- 正常：主任务仍在执行 bash（`Elapsed 19.2s`）时旁路回答完成；`/btw panel` 可查看完整问答；主任务随后正常返回 `done`。
- 边界：用临时假 `cli.js` 返回 `429 rate limit exceeded` 模拟限流，notify 为 `旁路被模型限流，请稍后再试；主任务不受影响`，主任务仍返回 `done`；测试后恢复真实 `cli.js`。
- 回归：`/new` 后 `new_session: {"cancelled":false}`，旁路历史清零（`主会话 in/out 0/0 | 旁路 in/out 0/0`），新会话普通对话正常；`/compact` 在小会话上返回 `Nothing to compact (session too small)`，与插件无关；插件没有 hook `/fork`。
- 构建：`npm run build` 退出码 0（在 S4 阶段验证；S3 只改 `.pi/extensions/btw`，不参与 packages 构建）。

### 5.5 交接 / 已知问题

- 旁路子进程使用 `--no-extensions --no-skills --no-prompt-templates --no-mcp --no-context-files`，只带内置工具，不共享主会话上下文。
- 每次 `/btw` 在系统临时目录新建独立 Session JSONL；目前不自动清理，保留作为证据。
- 子进程启动约 3-6 秒，按"答完即走"设计，不支持旁路多轮追问；需要追加问题就再执行一次 `/btw`。
- 面板是 overlay：Up/Down、PgUp/PgDn、Home/End 滚动，`m` 或 `/btw merge` 合并最后一条，Esc 关闭。
- `Ctrl+Alt+B` 是快捷键（`Alt+B` 已被编辑器"向前删词"占用）。
- 主 token 为当前 Session 内 assistant usage 之和；旁 token 为子进程 `turn_end` usage 之和。
- 限流判断覆盖 `rate limit`、`429`、`quota`、`too many requests`、`limit exceeded`。

---

## 6. S4 plan mode

**元信息**：负责人 郭夏琪B ｜ 个人分支 `guoxiaqi-B`（S3+S4 共一条，最后 1 个 PR） ｜ 落点 `.pi/extensions/plan/` ｜ 关联 Issue [#13](https://github.com/superheror/pi-hunnu-2026/issues/13)

**目标**：`/plan <需求>` 进入只读规划态，输出结构化计划，`/plan approve` 后才解锁写工具。

### 6.1 实现步骤

| # | 日期 | 执行人 | 命令 / 改动文件 | 预期 | 实际输出（关键行） | 截图 |
|---|---|---|---|---|---|---|
| 1 | 2026-12-06 | 郭夏琪B | `pi.on("tool_call")` 白名单拦截；`pi.setActiveTools(["read","grep","find","ls"])` | 写工具被拒且给出原因 | plan 态可用工具只剩 read/grep/find/ls。要求写文件时模型回复：`I don't have a write tool available. My tools are limited to read, grep, find, and ls`；`file exists after blocked attempt: false` | S4-1 |
| 2 | 2026-12-06 | 郭夏琪B | `pi.appendEntry("plan-state", {...})` 保存 summary/files/steps/risks | 进程重启后计划还在 | Session JSONL 中 `customType:"plan-state"` 依次出现 `planning` → `awaiting_approval`，含 1 个文件、2 个步骤和风险字段；用 `--session <jsonl>` 重启后最后状态仍为 `awaiting_approval`，`/plan show` 重新输出计划 | S4-2 |
| 3 | 2026-12-06 | 郭夏琪B | `/plan approve`：恢复工具并发送执行指令 | 逐步执行有回显 | `plan-state` → `executing`；`write plan-test-output.txt` 写入 `hello from plan mode`；模型回复 `[DONE:1]`、`[DONE:2]`；全部步骤完成后 `plan-state` → `idle` | S4-3 |
| 4 | 2026-12-06 | 郭夏琪B | 与内置只读工具共存测试 | 不误拦只读工具 | plan 态 `ls .pi/extensions/plan` 成功返回 `index.ts`，`read index.ts` 调用被允许（会话退出时中止，不是被拦截）；write/edit/bash/tool-search/codemode 不在白名单，`setActiveTools` 隐藏，`tool_call` 钩子作第二层拦截 | S4-4 |

### 6.2 代码改动清单

| 文件 | 改动摘要 | 行数 | commit |
|---|---|---|---|
| `.pi/extensions/plan/index.ts` | `/plan <需求>` 只读规划、结构化计划解析、`/plan approve` / `show` / `cancel`、`appendEntry` 持久化、`tool_call` 写工具拦截；本轮修复 `agent_settled` 取完整消息、`[DONE:步骤N]` 解析、去 `any`/emoji | 842 | `6d17207f4`（初版）、`df6b3f0fe`（解析与步骤跟踪修复） |

### 6.3 截图证明

![S4-1 写工具在 plan 态被拒](pictures/S4-1-write-denied.png)

![S4-2 结构化计划输出；重启后 /plan show 仍能读出计划](pictures/S4-2-plan-output.png)

![S4-3 approve 后执行](pictures/S4-3-after-approve.png)

![S4-4 只读工具未被误拦](pictures/S4-4-readonly-ok.png)

### 6.4 验收

- [x] 正常：模糊需求先出计划，未 approve 前 0 次文件写入
- [x] 边界：approve 中途取消，状态回退且可重新 approve
- [x] 回归：非 plan 态写工具正常

**证据**：

- 正常：`/plan ...` 后 `plan-state=awaiting_approval`；要求写 `plan-test-output.txt` 时模型回复 `I don't have a write tool available`，`file exists: false`；`/plan approve` 后文件内容为 `"hello from plan mode"`，最后 `plan-state=idle`。
- 重启：`--session <jsonl>` 重启后状态仍为 `awaiting_approval`；写尝试仍被拒；再次 approve 后成功写入。
- 取消：`/plan cancel` 后 `plan-state=idle`，工具恢复；普通模式请求 `write` 成功创建 `plan-cancel-test.txt`；再次 `/plan ...` 回到 `awaiting_approval`。
- 构建：`npm run build` 退出码 0。

### 6.5 交接 / 已知问题

- S3 btw 尚未开始；按流程 S3+S4 都达到本地完成标准后才 push 并开 1 个 PR。
- plan 态用 `setActiveTools` 只暴露 read/grep/find/ls；`tool_call` 白名单是第二层，覆盖 codemode/嵌套调用。
- 计划解析挂在 `agent_settled` 而不是 `agent_end`：`agent_end` 只带单次底层运行的消息，工具调用场景会误判解析失败并提前退出 plan 态。
- 模型可能只在最后一条回复标 `[DONE:步骤N]`；计划按顺序执行，扩展把第 1..N 步都标记完成。
- 截图来自 Windows Terminal + DeepSeek `deepseek-v4-pro`；`/quit` 时仍在执行的 `read` 显示 aborted，属主动退出，不是拦截。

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
- S5/S6 合并 PR：[#11](https://github.com/superheror/pi-hunnu-2026/pull/11)。

---

## 9. S7 skill: playwright-cli

**负责人** 阳凌杰 D · **分支** `yanglingjie-D` · **关联任务 Issue** [#3](https://github.com/superheror/pi-hunnu-2026/issues/3)

**目标** 在一次浏览器会话中打开本地登录页，填表、点击、断言结算提示并截图。

### 9.1 实现与实测

| 步骤 | 命令或文件 | 实际结果 | 证据 |
|---|---|---|---|
| 加载项目 skill | 课程版 Pi 执行 `/reload` | `Reloaded keybindings, extensions, skills, prompts, themes, and context files`，资源列表包含两个 skill | S7-1 |
| 浏览器流程 | `node --test .agents/skills/playwright-cli/test/browser.test.mjs` | 动态页面返回 `matched: true` 和 `Checkout ready`，PNG 已生成 | S7-2、S7-4 |
| 缺浏览器 | 空浏览器缓存中运行 `cli.mjs check` | 退出 1，`Chromium is missing. Run: npm exec --prefix .agents/skills/playwright-cli -- playwright install chromium` | S7-3 |
| 边界与登录态 | 同一测试运行 404、点击超时和 `--storage-state` | `Step 1 (open): HTTP 404.`；`Step 2 (click): timed out after 5000 ms.`；`storage state: Signed in` | S7-2 |
| 本人交互自测 | 2026-12-05，完成 S8 后在同一 Pi 会话运行 `/skill:playwright-cli` | 打开本地模拟登录页返回 `HTTP 200`，结算文字断言 `matched: true`，生成有效的 `checkout.png` | S7-5 |

### 9.2 代码改动

- [SKILL.md](../.agents/skills/playwright-cli/SKILL.md) 说明触发、安装和示例。
- [cli.mjs](../.agents/skills/playwright-cli/scripts/cli.mjs) 在一次 `run` 中执行 JSON 步骤，支持有头模式、无头模式与已有登录态。账号密码使用环境变量。
- [browser.test.mjs](../.agents/skills/playwright-cli/test/browser.test.mjs) 启动本地模拟页面，覆盖操作、断言、截图、登录态、404 和超时。

### 9.3 截图证明

![S7-1 源码版 Pi 重载后列出两个 skill](pictures/S7-1-skill-loaded.png)

![S7-2 浏览器步骤和边界测试输出](pictures/S7-2-browser-shot.png)

![S7-3 缺少 Chromium 的安装提示](pictures/S7-3-missing-binary.png)

[S7-4 浏览器实际截图](pictures/S7-4-login-flow.png)

![S7-5 本人通过 Pi 触发浏览器流程，断言通过并生成截图](pictures/S7-5-interactive-login.png)

### 9.4 验收与复现

```powershell
npm ci --ignore-scripts --prefix .agents/skills/playwright-cli
npm exec --prefix .agents/skills/playwright-cli -- playwright install chromium
node .agents/skills/playwright-cli/scripts/cli.mjs check
node --test .agents/skills/playwright-cli/test/browser.test.mjs
node packages/coding-agent/dist/cli.js --no-session --verbose
```

确认信任小组项目后，在 Pi 中输入 `/reload`。模型演示可用 `/skill:playwright-cli` 并附本地页面、表单选择器和需要断言的内容。静态对照和动态登录使用同一个模拟页面，测试对比 HTTP 原始响应和交互后的 DOM。

使用 [附录 D 的本地样例](#附录-d-s7-与-s8-交互复验样例) 时，输入以下请求并核对 JSON 中的 `matched: true`：

```text
/skill:playwright-cli 打开 http://127.0.0.1:3187，用命令的环境变量传入测试账号 demo 与密码 demo-only，填入 #username 和 #password，点击 #login，断言 #checkout 包含 Checkout ready，截图存为 .artifacts/skill-demo/checkout.png。
```

- [x] CLI 正常：填表登录后得到截图和断言结果。
- [x] CLI 边界：缺 Chromium、404 和 5 秒超时均返回可读的 JSON 错误。
- [x] 回归：课程版内置 `read` 能读取普通 Markdown，`bash` 运行 `printf` 返回 `bash-regression-ok`。
- [x] 本人交互自测：完成 S8 后，在同一 Pi 会话执行浏览器登录、断言及截图。

---

## 10. S8 skill: markdown-converter

**负责人** 阳凌杰 D · **分支** `yanglingjie-D` · **关联任务 Issue** [#4](https://github.com/superheror/pi-hunnu-2026/issues/4)

**目标** 把 DOCX、PPTX、PDF、XLSX 转成可由 Pi 读取的同名 Markdown，输出相对图片引用和降级提醒。

### 10.1 实现与实测

| 步骤 | 命令或文件 | 实际结果 | 证据 |
|---|---|---|---|
| 加载项目 skill | 课程版 Pi 执行 `/reload` | `[Skills]` 列出 `markdown-converter/SKILL.md` | S7-1 |
| 四格式转换 | `python .agents/skills/markdown-converter/test/converter_test.py` | DOCX 输出 `# Sample title` 和 `Pencil` 表格行。PPTX 有标题与图片，XLSX 有单元格表格，PDF 有 `PDF sample text` 和相对图片引用。 | S8-2 |
| 资源检查 | 转换测试读取 Markdown 引用的图片 | DOCX、PPTX、PDF 的测试图片引用均可解析到磁盘文件 | S8-2 |
| 降级和边界 | 临时移除 Pandoc 的 PATH，另测加密 PDF、超过 25 MiB 的文件、已有输出 | `Pandoc is unavailable. MarkItDown converts the text and tables, with images listed separately.`；`Encrypted PDF. Supply an unlocked copy.`；`Input exceeds 25 MiB. Split the document first.`；已有输出被拒绝。 | S8-2 |
| 本人交互自测 | 2026-12-05，用 `/skill:markdown-converter` 转换 `report.docx`，再用 `read` 核对输出 | `report.md` 包含 `# S8 Demo Report`、`Pencil \| 2` 和相对图片引用 `report-assets/media/rId9.png`，图片实际存在 | S8-3 |

### 10.2 代码改动

- [SKILL.md](../.agents/skills/markdown-converter/SKILL.md) 说明格式、命令和保真限制。
- [convert.mjs](../.agents/skills/markdown-converter/scripts/convert.mjs) 启动指定 Python，有依赖缺失或超时时返回明确错误。
- [convert.py](../.agents/skills/markdown-converter/scripts/convert.py) 负责格式检查、转换、相对图片引用和输出发布。
- [converter_test.py](../.agents/skills/markdown-converter/test/converter_test.py) 生成四种格式的样例并校验输出。

### 10.3 截图证明

![S8-2 四格式转换、DOCX 表格和图片链接、加密和降级日志](pictures/S8-2-docx-to-md.png)

![S8-3 本人通过 Pi 转换 DOCX 并核对 Markdown 和图片](pictures/S8-3-interactive-conversion.png)

### 10.4 验收与复现

```powershell
python -m pip install -r .agents/skills/markdown-converter/requirements.txt
python .agents/skills/markdown-converter/test/converter_test.py
node .agents/skills/markdown-converter/scripts/convert.mjs "report.docx"
```

测试需要 PATH 上的 Pandoc 来生成 DOCX 样例。Pi 中可输入 `/skill:markdown-converter 将 report.docx 转成 Markdown 并读取结果`。可用 `--output "other.md"` 指定输出路径。移动 Markdown 时把同目录的图片文件夹一起移走。

使用 [附录 D 的本地样例](#附录-d-s7-与-s8-交互复验样例) 时，输入以下请求：

```text
/skill:markdown-converter 转换 .artifacts/skill-demo/report.docx，再用 read 核对生成的 Markdown 是否保留标题、Pencil 的数量 2 和可打开的相对图片引用。
```

- [x] CLI 正常：四格式样例转换通过。直接对 DOCX 调用 Pi 的 `read` 返回 `PK` 归档字节，转换后调用同一工具可读到标题与表格。
- [x] CLI 边界：加密 PDF、超大输入及已有目标文件给出具体原因。Pandoc 缺失时已实测 MarkItDown 回退。
- [x] 回归：同一 Pi 内置 `read` 可正常读取普通 Markdown。
- [x] 本人交互自测：由 Pi 调用转换脚本并读取生成的 Markdown，标题、表格和图片均已核对。

### 10.5 环境与检查

Windows，Node 24.18.0，Python 3.12，Pandoc 3.10，Playwright 1.65.2。在线 `npm run build` 在获取 Vercel AI Gateway 模型目录时连接超时。使用已有并通过仓库校验的模型数据运行 `npm run build:offline`，退出 0。补齐模型数据后 `npm run check` 退出 0。

Windows 上运行仓库全量 `./test.sh` 时，打包脚本测试遇到 `spawnSync npm ENOENT`，Git Bash 的 `tar` 也无法解析 Windows 盘符路径。S7 和 S8 的专项测试独立通过。

PDF 页面按文本抽取结果输出，复杂布局和表格需人工复核，扫描页文字需先 OCR。浏览器和转换测试都使用本地样例。两项本人交互自测已在配置模型的 Pi 会话完成。

---

## 11. 集成验收（2026-12-09 完成）

集成分支 `integration-test-S9`，环境为 Windows、Node 24.18.0、Pandoc 3.10；HEAD 与工作区见 `S9-0-git rev-parse HEAD.png`。8 项需求对应 2 个 npm 包、4 个项目扩展、2 个 skill，另加载 `pi-web-access@0.47.0`。

| 检查项 | 命令 / 操作 | 实际结果 | 截图 |
|---|---|---|---|
| 8 项同装后 `/reload` | 仓库根运行 `node packages/coding-agent/dist/cli.js`，执行 `/reload` | `[Extensions]` 显示 `extensions`（项目根入口，含 btw/plan/goal/workflows）、`pi-mcp-adapter@7.0.1`、`pi-subagents@0.90.0:bundle`、`pi-web-access:dist`；`[Skills]` 含 `markdown-converter`、`playwright-cli`；状态行显示 `Reloaded keybindings, extensions, skills, prompts, themes, and context files` 和 `MCP: 1 server enabled` | `S9-1-reload.png` |
| 构建 | `npm run build` | 退出 0；`Generated model data is valid.`；`Built packages\coding-agent\dist\bundle (84 files, 9.4 MiB)` | `S9-2-build-ok.png` |
| 冒烟 | `node packages/coding-agent/dist/cli.js -p "读取 README 第一行"` | 输出 `README.md 第一行内容: <p align="center">`；模型说明该行是 HTML 居中标签，不是文字标题；`[P4] Agent 即将请求模型` 出现 2 次，`[P4] 工具结果已加入上下文` 出现 1 次 | `S9-3-smoke.png` |
| 回归：`/compact` | 在 `/goal` 会话执行 `/goal status` → `/compact` → `/goal status` → `/goal resume` | 压缩前 `已暂停 · 1/2 轮`，文件仅 `round1`；显示 `Compacted from 10,394 tokens`；压缩后目标文字与 `1/2` 轮仍在；`/goal resume` 后第 2 轮追加 `round2`，`wc -l` 为 2 | `S9-4-compact.png` |
| 回归：`pi-web-access` 搜索 | `搜索 Pi Agent GitHub，列出前 3 条结果` | 按 GitHub stars 排序并筛掉无关仓库：`earendil-works/pi` 126,341、`can1357/oh-my-pi` 40,798、`Dicklesworthstone/pi_agent_rust` 2,057；回答说明了原始关键词会混入 `azure-pipelines-agent` 等无关结果 | `S9-5-websearch.png` |
| 单项崩溃隔离 | `node packages/coding-agent/dist/cli.js -ne -e .pi/extensions/index.ts -e .pi/extensions/zz-s9-crash.ts` | `Error: Failed to load extension "...zz-s9-crash.ts": Failed to load extension: S9 intentional crash`，随后 `Hint: Start without extensions using "pi -ne"`；进程退出 1，未进入 TUI。错误只指向崩溃文件，启动级隔离未达成 | `S9-5-crash-isolation.png`（文件名沿用 S9-5 前缀） |

### 11.1 四项功能抽查

| 功能 | 操作 | 实际结果 | 截图 |
|---|---|---|---|
| `/btw` 旁路 | `/btw 随机生成一个 8 位十六进制字符串，只回答字符串本身，不要解释` | 旁路面板显示 `[BTW] 主 in/out 0/0；旁 in/out 1.8k/150`，回答 `0e320ec9`；主会话未消耗 token，旁路结果未进入主上下文；底部提示 `/btw panel`、`/btw merge` | `S9-1a-btw.png`、`S9-1a-btw-tokens.png` |
| `/plan` | `/plan 写入 .artifacts/s9-plan.txt ...`，再 `/plan approve` | 批准前显示 `[WAIT] 等待批准`，计划只列一个文件和一个步骤；批准后写入 `S9-PLAN`、`plan-approved`、`2026-12-09` 三行，`3 行, LF 换行, 无 BOM、无行尾空格`，回复 `[DONE:1]`，未改其他文件 | `S9-1b-plan.png`、`S9-1b-plan-done.png` |
| `/goal` | `/goal set --rounds 2 分两轮写 .artifacts/s9-goal.txt ...` | 第 1 轮只写 `round1`，显示 `已暂停 · 1/2 轮`；`/goal resume` 后追加 `round2`，显示 `已达成 · 2/2 轮`，`wc -l` 为 2 | `S9-1c-goal.png`、`S9-1c-goal-done.png` |
| `/flow` | `/flow run fix-tests --test node --test .artifacts/s9-flow/add.test.mjs`，中断后 `-c` 恢复并 `/flow resume` | 从测试步续跑至 `fix-tests 已完成`，步骤为读需求 → 改代码 → 跑测试 → 汇总结果，回跳 `0/2`；`add.mjs` 已是 `return a + b;`，测试 `1 passed`，因此本次续跑未实际改文件 | `S9-1d-flow-resume.png` |

### 11.2 集成中发现的问题与处理

1. **项目扩展入口短路**：`.pi/extensions/index.ts` 存在时，`packages/coding-agent/src/core/package-manager.ts:632` 的 `collectAutoExtensionEntries()` 只返回根入口，不再扫描同级的 `btw/`、`plan/` 或 `zz-s9-crash.ts`。因此 `/btw`、`/plan` 起初未加载，崩溃文件也不会自动执行。处理：在 `.pi/extensions/index.ts` 显式 import 并调用 `btwExtension(pi)`、`planExtension(pi)`；崩溃隔离改用 `-ne -e` 显式加载两个入口。
2. **短会话无法压缩**：第一次 `/compact` 报 `Nothing to compact (session too small)`。原因是会话只有一个用户轮次，全部消息都落在默认 `keepRecentTokens = 20000` 的保留区，`compaction.ts:901` 的 `messagesToSummarize` 为空。处理：先发一句普通消息 `只回复 OK，不要调用任何工具，也不要修改任何文件。` 造出第二个用户轮次，并临时把 `keepRecentTokens` 调为 500；压缩成功后已恢复为 20000，该设置不提交。
3. **崩溃隔离的边界**：`loader.ts:665` 会逐项捕获扩展加载错误并继续收集其余扩展，但 `main.ts:985` 把任何扩展加载错误视为启动错误并 `process.exit(1)`。因此加载期崩溃会给出明确文件路径和错误，却不会留下可继续操作的 TUI；若要验证“其余 7 项仍可用”，需要在命令处理或事件钩子中制造运行期异常，而不是模块顶层 `throw`。

### 11.3 截图索引

`doc/pictures/` 下共 15 张 S9 截图：`S9-0-git rev-parse HEAD.png`、`S9-0-pandoc --version.png`、`S9-1-reload.png`、`S9-1a-btw.png`、`S9-1a-btw-tokens.png`、`S9-1b-plan.png`、`S9-1b-plan-done.png`、`S9-1c-goal.png`、`S9-1c-goal-done.png`、`S9-1d-flow-resume.png`、`S9-2-build-ok.png`、`S9-3-smoke.png`、`S9-4-compact.png`、`S9-5-websearch.png`、`S9-5-crash-isolation.png`。

---


## 附录 A：环境与启动（每次实验前照抄执行）

```powershell
cd <仓库根目录>\pi-hunnu-2026
git status -sb
git rev-parse HEAD
node -v
npm run build:offline   # 不抓 models.dev；联网构建见 03 报告的网络注意
node packages/coding-agent/dist/cli.js
```

说明：

- 必须用仓库源码构建出的 `dist/cli.js`，不要用全局 `pi`，否则测的不是小组改动。
- 构建前若要联网生成模型数据，先设代理变量；启动 Pi 前再清掉，避免 DeepSeek 接口被代理中间人导致证书错误（详见 04 报告）。
- 截图时把窗口标题或 `git status -sb` 一起截进去，便于证明是哪个分支。

## 附录 B：提交与 PR 对应关系

| 动作 | 时机 | 命令 |
|---|---|---|
| 本地提交（可多次） | 每完成一个步骤 | `git add <改动文件> doc/06-Process-Record.md doc/pictures/S1-*.png` → `git commit -m "feat(subagents): 并行派发与结果汇总\n\nRefs #7"` |
| 同步主干 | 推送前 | `git fetch origin` → `git merge origin/main`（已推送分支不 rebase） |
| 一次推送 | 两个需求都达标后 | `git push -u origin zhangjiayao-A` |
| 一个 PR | 推送后立即 | 标题 `feat(07): 接入 pi-subagents 与 pi-mcp-adapter 并记录 S1/S2 实测`；正文两段，各写演示路径 / Refs / 截图；实际 PR [#9](https://github.com/superheror/pi-hunnu-2026/pull/9) |

**禁止**：

- 不要做一半就 push + 开 PR；
- 不要为两条需求开两个 PR（评审看一个整体，回归也一起验）；
- 同一分支后续修复直接追加 commit 再 push，PR 自动更新，不要关掉重开。

## 检查核验修订记录

| 日期 | 修改人 | 说明 |
|---|---|---|
| 2026-12-09 | 张家尧A | 回填 S1–S8 的 Issue/PR 与合并状态、项目级 `.pi/settings.json`、S3/S4 的 Issue 编号、S5/S6 的 PR #11；勾选 S1/S2 回归；修正附录 A 路径与附录 B 的提交示例；集成验收保留待办说明。 |
| 2026-12-09 | 张家尧A | 按组内决定去除 S7/S8 的组员复验项，集成验收只保留 S9。 |
| 2026-12-09 | 张家尧A | 完成 S9 集成验收并补 §11：8 项同装、构建、冒烟、`/compact`、`pi-web-access`、崩溃隔离；记录扩展入口短路与短会话压缩的处理；临时 `keepRecentTokens` 已恢复为 20000。 |
