# 实践课 6 需求设计草案：把 Pi 扩展成「易开发、易操作」的 Agent
## 1. 基线与现状（任务一前半段）

| 项 | 值 | 取证方式 |
|---|---|---|
| 小组仓库 | `https://github.com/superheror/pi-hunnu-2026/`| GitHub仓库 |
| 基线 commit | c3cc91632d0a1950fb122605b190233f2aa0006e| `git rev-parse HEAD` |
| 工作区状态 | 没有任何输出，表示工作区干净 | `git status --short` |
| 已加载的第三方扩展 | `pi-web-access@0.47.0`、`pi-subagents@0.90.0`、`pi-mcp-adapter@7.0.1`（`~/.pi/agent/settings.json` 的 `packages`；S1/S2 另写入项目级 `.pi/settings.json`） | `cat ~/.pi/agent/settings.json`、`cat .pi/settings.json` |
| 内置功能模块 | `codemode`、`llama`、`mcp`、`tool-search`（产品自带，非用户插件） | `packages/coding-agent/src/extensions/` |
| 用户级扩展 / skill / 提示词模板 | 基线时 0 / 0 / 0（无 `~/.pi/agent/extensions/`、`skills/`、`prompts/`）；完成后项目级 `.pi/extensions/` 有 btw、plan、goal、workflows，skill 2 个 | 目录列举 |
| 内置工具 | 9 个：`bash`、`powershell`、`read`、`write`、`edit`、`edit-diff`、`find`、`grep`、`ls` | `src/core/tools/` |

**覆盖度判断**：

| 需求 | 基线现状（开工前） | 小组交付后的覆盖度 |
|---|---|---|
| sub-agents 并行子代理 | 原版无；装 `pi-subagents@0.90.0` 后 3 个 reviewer 并行约 1.4 min 完成，5 个 2.5 min，超 3 个排队 | 已补齐（S1）：用 `pi-subagents` 完成并行派发与主代理汇总 |
| MCP 能力 | **已内置**（`src/extensions/mcp/` + `/mcp`）；另装 `pi-mcp-adapter@7.0.1` 后由 `/mcp`、`/mcp-adapter` 接管，内置以 `-builtin:mcp` 关闭 | 已补齐（S2）：保留内置协议层，由 `pi-mcp-adapter` 提供管理面 |
| btw 旁路对话 | 无并发旁路；`/new`、`/fork` 是切换/分叉，不是“一边跑一边问” | 已补齐（S3）：项目扩展 `.pi/extensions/btw/` |
| plan mode | 同上，官方明确不做 | 已补齐（S4）：项目扩展 `.pi/extensions/plan/` |
| goal 多轮目标 | 无目标概念；`/compact` 只压缩，不保目标 | 已补齐（S5）：项目扩展 `.pi/extensions/goal/` |
| dynamic workflows | 扩展 API 有 `registerTool`/`sendMessage`/`setActiveTools`，但没有工作流编排 | 已补齐（S6）：项目扩展 `.pi/extensions/workflows/`，串行步骤 + 单条件跳转 |
| skill: playwright-cli | skill 机制完整（`docs/skills.md`），但无浏览器自动化 skill；`pi-web-access` 只有 HTTP 抓取 | 已补齐（S7）：`.agents/skills/playwright-cli/` |
| skill: markdown converter | 无；`read` 只读文本，PDF/Office 需外部工具 | 已补齐（S8）：`.agents/skills/markdown-converter/` |

> “基线现状”记录开工前的原版能力；“覆盖度”按 2026-12-09 的小组交付更新，S1–S8 的实测见 §7。

## 2. 需求场景表（任务一核心，三列）

> 第三列列出需求分析时识别出的缺口；S1–S8 的落地结果与实测见 §3、§7，当前覆盖度以 §1 为准。

| 用户想完成什么（具体场景与目标） | 原版如何操作、实际结果是什么（命令/输入/实测输出） | 哪些需求还无法完成、遇到什么问题 |
|---|---|---|
| **S1 sub-agents**：让 Pi 在一次任务里并行派发 3 个只读子代理（分别 grep 鉴权代码、读文档、查测试），主代理汇总后继续改代码。目标：把“一个人顺序读全部文件”变成“并行侦查 + 单点决策”。触发：自然语言“并行分析这三个目录”；可见效果：TUI 出现 3 条子代理状态行，结束时一份合并报告。 | 原版只能单个代理顺序执行：`pi -p "分析 src/core 与 src/extensions 的结构差异"`，代理逐个 `grep`/`read`，线性耗时；想“并行”只能人工开 3 个终端各跑一次 `pi -p`，三份输出还要手工拼接，且子代理看不到主会话上下文。实测（`pi-subagents` 生态方案）：3 个 reviewer 并行总墙钟约 1.4 min（单个 0.9 / 1.1 / 1.4 min）；5 个并行 2.5 min，顺序跑约 14 min。 | 缺少：①派生子代理的 API（`spawn`/`registerTool` 里起一个新 agent loop）；②子代理只读沙箱与结果回传协议；③并发写文件冲突无仲裁。需要额外做：子代理工具白名单、结果结构化（JSON）+ 主代理摘要注入、最大并发数与超时。 |
| **S2 MCP 增强**：让团队里的 MCP server（如公司内网检索、数据库）能“一条命令装上、按项目启用、工具可按需开关”。目标：把 MCP 从“手写 config JSON”变成“可发现、可管理”。触发：`/mcp add <server>` 或 `pi install` 一个 MCP 包；可见效果：`/mcp` 列表显示状态、工具数、最近一次调用耗时。 | 原版已内置 MCP：在 `settings.json` 或项目配置写 `mcpServers`，重启或 `/reload`，`/mcp` 查看连接。实测：项目 `.mcp.json` 接官方 `@modelcontextprotocol/server-filesystem`（`npx`，lazy），`/mcp` 显示 connected 与工具列表；错误配置时 `pi mcp list` 打印错误并以 1 退出。`pi-mcp-adapter@7.0.1` 已提供列表、工具收窄、审批与 `doctor`。结论是**能力已有，缺团队级默认配置与审计**。 | 缺少：①一键安装/健康检查/失败重试的可视化；②按会话临时禁用某个 MCP 工具（现只能整体开关或改配置）；③多 server 工具重名冲突提示。若只做“再实现一遍 MCP”，会与内置重复，必须在 06 写清差异化：**只做管理面，不改协议层**。 |
| **S3 btw 旁路对话**：AI 正在跑一个长任务（如全仓重构）时，用户想问一句“这个函数干嘛的”，不希望打断主任务、也不希望污染主上下文。目标：开一个隔离的旁路会话，答完即走。触发：`/btw 这个文件里的 retry 逻辑是什么` 或快捷键；可见效果：主任务状态栏继续转，旁路面板独立滚动，回答不进入主会话历史。 | 原版只能 `/new`（丢掉当前上下文）或 `/fork`（分叉后主任务停在那条分支）或另开终端 `pi -p`；都会打断心流。实测（原版）：没有并行入口，任务运行中只能等结束或另开终端；`/new` 切换会话、`/fork` 分叉当前分支，都不是“边跑边问”。装 btw 后主任务 bash 到 19.2s 时旁路已完成回答，主会话 JSONL 不含该问题。 | 缺少：①同一进程内双 agent loop 并行；②旁路会话独立存储与独立 token 计量；③旁路回答“可选合并回主会话”的入口。风险：token 翻倍、模型并发限流、UI 焦点抢占。 |
| **S4 plan mode**：给一个模糊需求（“给这个 CLI 加个 `--dry-run`”），先让 AI 产出可编辑的计划（改哪些文件、顺序、风险），用户确认后再执行。目标：把“边想边改”改成“先审后改”。触发：`/plan <需求>` 或 `Shift+Tab` 切模式；可见效果：进入只读规划态，输出结构化计划，`/plan approve` 才解锁写工具。 | 原版没有 plan mode（README 明示跳过）。替代做法：在提示词里手写“先给计划再动手”，但模型仍可能直接改文件；或人工要求“只输出计划”，再复制到新会话执行，上下文断裂。实测（原版）：没有工具级拦截，提示词要求“先给计划”时模型仍可能直接写文件；装 plan 后未 approve 前写入 0 次，approve 后写入 `hello from plan mode`。 | 缺少：①模式状态机与工具级拦截（写类工具在 plan 态直接拒绝）；②计划的结构化存储与“批准后按步骤执行”；③与 `tool-search`/`codemode` 的兼容。需要小改：`tool_execution_start` 钩子里拦截，比改核心安全。 |
| **S5 goal 多轮目标**：用户给出“把测试覆盖率提到 60%”这类跨多轮的目标，Pi 每轮结束自动对照目标决定下一步，直到达成或超轮次上限。目标：从“一问一答”升级为“带目标的持续工作”。触发：`/goal set <目标>`、`/goal status`；可见效果：状态栏常驻目标与进度，每轮末尾输出“本轮推进/剩余差距”。 | 原版无目标概念，只有会话与压缩：`/compact` 会把历史压掉，目标容易在压缩后丢失；用户只能每轮手打“继续，还差 XX”。实测（原版）：手动连续提醒到第 3 轮时模型把“S5”当成源码字样搜索并停在待确认，说明只靠对话无法稳定保住目标；装 goal 后 `/compact` 仍显示目标与 3/5 进度，`--rounds 2` 到上限自动暂停。 | 缺少：①目标的结构化存储（写进 session entry，压缩后仍可见）；②每轮 `before_agent_start` 注入目标与进度；③终止条件（达成/超预算/连续无进展）与人工确认。生态若有 `pi-goal` 包，先 `pi install npm:pi-goal` 验证，避免重复造。 |
| **S6 dynamic workflows**：把“读需求 → 改代码 → 跑测试 → 失败回修”固化成可复用工作流，步骤可条件跳转（测试失败回到改代码），并在 TUI 显示当前步骤。目标：长时间任务不跑偏、可中断可恢复。触发：`/flow run fix-tests`；可见效果：步骤条 + 每步产物落盘，重启后 `/flow resume`。 | 原版只能靠提示词约定流程，步骤状态全在模型脑子里；中断后只能 `/resume` 整段对话重来，无法“从第 3 步继续”。实测（原版）：`/resume` 只能恢复整段对话，说不清停在第几步；装 workflows 后测试步骤中断可 `/flow resume` 从该步续跑至 complete，回跳计数也落盘。 | 缺少：①工作流定义格式（YAML/TS）；②步骤状态持久化（`appendEntry`）；③条件跳转与重试上限；④与子代理/plan mode 的组合语义。工作量最大的一项，建议只做“串行 + 单条件跳转”的 MVP。 |
| **S7 skill: playwright-cli** | 用本地模拟登录页验证。对同一 URL 执行静态 HTTP 抓取，HTML 不含流程完成后的 `Checkout ready`。 | 小组版在同一浏览器上下文填表、点击、断言并截图。实测断言 `matched: true`，读取结果为 `Checkout ready`。 |
| **S8 skill: markdown converter** | 课程版内置 `read` 读取样例 DOCX 时返回以 `PK` 开头的归档字节，无法得到 Markdown 表格。 | 小组版接受 DOCX/PPTX/PDF/XLSX 并生成相邻 Markdown。实测 DOCX 保留标题、表格和相对图片路径。PDF 版式需复核，扫描页的文字需 OCR。 |

## 3. 初步实现思路（扩展接口 vs 小改现有功能）

优先全部走扩展接口，**不改 `packages/agent/src/agent-loop.ts` 与 `packages/ai/`**，避免与课程 04/05 的基线冲突。

| 需求 | 落点 | 关键 API / 钩子 | 是否改核心 |
|---|---|---|---|
| S1 sub-agents | `npm:pi-subagents` + 项目 `.pi/settings.json`（全局 settings 保留本机声明） | 现成 `/subagents-fleet`；只读 reviewer、默认并发 3；不改核心 | 否 |
| S2 MCP 增强 | `npm:pi-mcp-adapter` + 项目 `.pi/settings.json` + `.mcp.json` | 现成 `/mcp`、`/mcp-adapter tools`、`includeTools`、`approveTools` | 否 |
| S3 btw | `.pi/extensions/btw/` | 第二个 agent loop 实例、`ctx.ui.custom()` 面板、独立 JSONL | 否 |
| S4 plan mode | `.pi/extensions/plan/` | `tool_execution_start` 拦截写工具；`/plan` 命令；状态存 `appendEntry` | 否 |
| S5 goal | `.pi/extensions/goal/` | `before_agent_start` 注入；`turn_end` 结算；`/goal` 命令 | 否 |
| S6 workflows | `.pi/extensions/workflows/` | 步骤状态机 + `appendEntry` + `sendMessage` | 否 |
| S7 playwright skill | `.agents/skills/playwright-cli/` | `SKILL.md` + Playwright CLI。一次 `run` 依次执行 open/fill/click/text/assert/screenshot，输出 JSON。 | 否 |
| S8 converter skill | `.agents/skills/markdown-converter/` | `SKILL.md` + `convert.mjs`。DOCX 优先 Pandoc，缺失时用 MarkItDown。PPTX、PDF、XLSX 用 MarkItDown，PDF 图片与加密检测用 pypdf。 | 否 |

## 4. 四人分工（每人都有代码产出，按文件/接口切，不按阶段切）

| 成员 | 负责需求 | 主要文件 | 分支前缀 | 自测重点 |
|---|---|---|---|---|
| 张家尧A | **S1 sub-agents + S2 MCP 增强** | `.pi/settings.json`、`.mcp.json`、`doc/*`（先验证 npm 包，不写扩展代码；全局 settings 仅本机安装） | `feat/subagents`、`feat/mcp-plus` | 3 子代理并行不串结果；超过 3 个排队；内置 MCP 让位后仍可用 |
| 郭夏琪B | **S3 btw + S4 plan mode** | `.pi/extensions/btw/*`、`.pi/extensions/plan/*` | `feat/btw`、`feat/plan-mode` | 旁路不污染主上下文；plan 态写工具被拒 |
| 周丽C | **S5 goal + S6 workflows + 扩展入口 `index.ts`** | `.pi/extensions/goal/*`、`.pi/extensions/workflows/*`、`.pi/extensions/index.ts` | `feat/goal`、`feat/workflows` | 目标在 `/compact` 后仍可见；流程中断可恢复 |
| 阳凌杰D | S7/S8 两个 skill + 测试与文档 | `.agents/skills/playwright-cli/`、`.agents/skills/markdown-converter/`、`doc/` | `yanglingjie-D` | `/reload` 可发现，浏览器流程和四格式转换可复现，缺依赖有提示 |

**节奏**：D1 全体定契约（`types.ts` + 事件约定 + `index.ts` 骨架，先让 `/reload` 能列出 6 个空插件）；D2–D5 各自 MVP（每人每 2 天一次可演示提交）；D6 集成联调（`/reload` 一次装 8 项）；D7–D8 边界（超时、并发上限、无网络、无二进制）；D9 回归（内置 9 工具 + `/compact` + `pi-web-access` 搜索）；D10 文档与 Issue。

**协作约定**：`index.ts` 只由 C 改，其他人提 PR 前先 rebase；共享类型只加不改；每个插件独立目录、独立开关，任一崩溃不影响其他（捕获注册异常）。

**负载提示**：C 的 S5+S6 合计最重（S6 本身是八项里工作量最大的），因此 S6 只做「串行步骤 + 单条件跳转」的 MVP，其回归测试由 D 承担；若 C 仍吃紧，把 `index.ts` 的合并职责临时交给 D，但接口变更仍需 C 评审。

## 5. 验收标准（正常 / 边界 / 回归）

| 类型 | 验收点 |
|---|---|
| 正常 | 8 个需求各有 1 条“一句话触发 → 可见效果”的演示路径；`/reload` 后全部出现在命令/工具列表 |
| 边界 | 子代理超并发上限要排队而非报错；btw 在模型限流时给提示；plan 态被拒的写操作要有明确原因；skill 缺二进制时提示安装命令；goal 超轮次自动停止并汇总 |
| 回归 | `npm run build` 通过；`node packages/coding-agent/dist/cli.js -p "读取 README 第一行"` 正常；`/compact`、`/session`、`pi-web-access` 搜索、9 个内置工具均不受影响 |

## 6. 主要风险与对策

| 风险 | 对策 |
|---|---|
| S2 与内置 MCP 重复，被质疑“已有功能” | 用适配器整体替换内置（`-builtin:mcp`），只做管理面；06 现状表写清内置能力与差异 |
| 子代理并发写同一文件 | 子代理默认只读；写操作由主代理串行执行 |
| btw 双 loop 导致 token 翻倍、限流 | 旁路用更小模型 + 单轮上限 + 独立计量展示 |
| goal 无限循环烧 token | 最大轮次 + 连续两轮无进展即停 + 人工确认续跑 |
| Playwright 缺浏览器或系统库 | `cli.mjs check` 启动探测并返回安装命令。可另行读取静态 HTML，动态步骤需 Chromium。 |
| 转换 skill 缺依赖或版式有损失 | 输出安装提示或降级说明。Pandoc 缺失时按需回退 MarkItDown。PDF 阅读顺序、表格、扫描文字需复核。 |

## 7. 实测结果索引（已完成）

| 编号 | 场景 | 命令/操作 | 结果 | 截图 |
|---|---|---|---|---|
| M1 | 基线 | `git rev-parse HEAD`、`git status --short` | `c3cc916…`；`git status --short` 无输出 | — |
| M2 | 现状 | 启动 `pi`，看横幅与 `/reload`、`/session` | 基线 0 扩展 / 0 skill；完成后项目级 4 个扩展、2 个 skill、3 个 npm 包 | S0 |
| M3 | S1 | 装 `pi-subagents`，派 3 个只读 reviewer；再派 5 个 | 3 个 0.9 / 1.1 / 1.4 min；5 个 2.5 min，第 4/5 个排队 | S1 |
| M4 | S2 | 项目 `.mcp.json` 接 filesystem，`/mcp`、`pi mcp list` | connected 与工具列表；错误配置退出 1 | S2 |
| M5 | S3 | 长任务中 `/new` 或另开终端 | 原版无并行入口；`/new` 切会话、`/fork` 分叉 | S3 |
| M6 | S4 | 模糊需求直接对话 | 原版无拦截；装 plan 后未 approve 写入 0 次，approve 后成功 | S4 |
| M7 | S5 | 连续 5 轮手动提醒同一目标 | 第 3 轮停在待确认；`/compact` 后目标保留；2 轮上限停止 | S5 |
| M8 | S6 | 流程中途 Ctrl+C 后 `/resume` | 原版只能整段恢复；装 workflows 后 `/flow resume` 从测试步续跑 | S6 |
| M9 | S7 | 浏览器测试中的静态 HTTP 抓取与同一页面的 Chromium 流程 | 静态响应无结算确认文字，浏览器断言 `matched: true` | [S7 证据](06-Process-Record.md#93-截图证明) |
| M10 | S8 | 对照 Pi 的 `read` 与 `convert.mjs` 处理同一 DOCX | 直接读取返回归档字节，转换后能读取标题和表格 | [S8 证据](06-Process-Record.md#103-截图证明) |
| M11 | S9 集成 | 8 项同装后 `/reload`；`npm run build`；`-p` 冒烟；`/compact`；GitHub 搜索；崩溃隔离 | 扩展与 skill 列表完整，`/btw`、`/plan`、`/goal`、`/flow`、`/mcp` 可用；构建退出 0；README 首行为 `<p align="center">`；压缩 10,394 tokens 后目标保留；搜索前 3 条为 `earendil-works/pi`、`oh-my-pi`、`pi_agent_rust`；崩溃扩展报错并退出 1，加载级隔离部分达成 | [S9 证据](06-Process-Record.md) |

## 8. 一句话总结

> 我们的目标不是“再造一个 Pi”，而是把 Pi 从“能聊能改代码”推到“可编排、可管控、可长跑”：6 个插件补编排与管控，2 个 skill 补外部世界入口；全部走扩展接口，不改核心，保证课程 03–05 的基线可复现。

## 修订记录

| 日期 | 修改人 | 说明 |
|---|---|---|
| 2026-12-09 | 张家尧A | 回填 S3–S6 实测结果与 M1–M10 结果列；补项目级 `.pi/settings.json`；修正重复的 §7 标题。 |
| 2026-12-09 | 张家尧A | 增加 M11：S9 八项同装集成验收结果；记录构建、冒烟、压缩、搜索与崩溃隔离的实际输出。 |
| 2026-12-09 | 张家尧A | 将 §1 覆盖度改为 S1–S8 的实际交付状态，并补 §2 的缺口说明。 |