
import type { AgentMessage } from "@earendil-works/pi-agent-core";
import type { AssistantMessage } from "@earendil-works/pi-ai";
import type {
    CustomEntry,
    ExtensionAPI,
    ExtensionContext,
    SessionMessageEntry,
} from "@earendil-works/pi-coding-agent";

/**
 * 计划中的文件
 */
interface PlanFile {
    path: string;
    reason: string;
}

/**
 * 计划中的执行步骤
 */
interface PlanStep {
    id: number;
    action: string;
    files: string[];
    completed: boolean;
}

/**
 * 结构化计划
 */
interface Plan {
    summary: string;
    files: PlanFile[];
    steps: PlanStep[];
    risks: string[];
}

/**
 * 规划状态
 */
type PlanStatus =
    | "idle"
    | "planning"
    | "awaiting_approval"
    | "executing";

/**
 * 校验从 Session 读回的状态值
 *
 * 持久化条目是磁盘输入，类型系统无法保证
 * 旧版本或被手工编辑的条目仍然合法。
 */
function isPlanStatus(value: unknown): value is PlanStatus {
    return (
        value === "idle" ||
        value === "planning" ||
        value === "awaiting_approval" ||
        value === "executing"
    );
}

/**
 * 持久化状态
 */
interface PlanState {
    status: PlanStatus;
    requirement: string;
    plan: Plan | null;
    toolsBeforePlan: string[];
}

/**
 * Plan Mode 只读工具白名单
 *
 * 规划阶段只允许读取和搜索，
 * 不开放 bash、edit、write。
 */
const PLAN_MODE_TOOLS = [
    "read",
    "grep",
    "find",
    "ls",
];

/**
 * 判断是否为 Assistant 消息
 */
function isAssistantMessage(
    message: AgentMessage,
): message is AssistantMessage {
    return message.role === "assistant";
}

/**
 * 提取 Assistant 消息中的普通文本
 *
 * 不把 thinking 内容当作计划内容，
 * 避免从模型内部思考中误提取 JSON。
 */
function getAssistantText(message: AssistantMessage): string {
    return message.content
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n")
        .trim();
}

/**
 * 读取当前 Session 中最近的 Assistant 消息（最新在前）
 *
 * agent_settled 不带消息列表，agent_end 又只包含单次底层运行的消息，
 * 因此从已落盘的 Session 条目读取完整对话。
 */
function getRecentAssistantMessages(
    ctx: ExtensionContext,
    fromIndex: number,
): AssistantMessage[] {
    return ctx.sessionManager
        .getEntries()
        .slice(fromIndex)
        .filter(
            (
                entry,
            ): entry is SessionMessageEntry & {
                message: AssistantMessage;
            } =>
                entry.type === "message" &&
                entry.message.role === "assistant",
        )
        .map((entry) => entry.message)
        .reverse();
}

/**
 * 从文本中提取可能的 JSON 候选内容
 */
function extractJsonCandidates(text: string): string[] {
    const candidates: string[] = [];

    // 提取 Markdown 代码块
    const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)```/gi;

    for (const match of text.matchAll(codeBlockRegex)) {
        const candidate = match[1].trim();

        if (candidate) {
            candidates.push(candidate);
        }
    }

    // 兼容没有代码块包裹的原始 JSON
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");

    if (firstBrace !== -1 && lastBrace > firstBrace) {
        candidates.push(
            text.slice(firstBrace, lastBrace + 1).trim(),
        );
    }

    return [...new Set(candidates)];
}

/**
 * 验证并解析结构化计划
 */
function parsePlan(text: string): Plan | null {
    const candidates = extractJsonCandidates(text);

    for (const candidate of candidates) {
        try {
            const parsed: unknown = JSON.parse(candidate);

            if (
                typeof parsed !== "object" ||
                parsed === null ||
                Array.isArray(parsed)
            ) {
                continue;
            }

            const data = parsed as Record<string, unknown>;

            // 验证顶层字段
            if (
                typeof data.summary !== "string" ||
                !data.summary.trim() ||
                !Array.isArray(data.files) ||
                !Array.isArray(data.steps) ||
                !Array.isArray(data.risks)
            ) {
                continue;
            }

            // 验证计划文件
            const files: PlanFile[] = [];
            let valid = true;

            for (const item of data.files) {
                if (
                    typeof item !== "object" ||
                    item === null ||
                    Array.isArray(item)
                ) {
                    valid = false;
                    break;
                }

                const file = item as Record<string, unknown>;

                if (
                    typeof file.path !== "string" ||
                    !file.path.trim() ||
                    typeof file.reason !== "string"
                ) {
                    valid = false;
                    break;
                }

                files.push({
                    path: file.path,
                    reason: file.reason,
                });
            }

            if (!valid) {
                continue;
            }

            // 验证执行步骤
            const steps: PlanStep[] = [];

            for (const [index, item] of data.steps.entries()) {
                if (
                    typeof item !== "object" ||
                    item === null ||
                    Array.isArray(item)
                ) {
                    valid = false;
                    break;
                }

                const step = item as Record<string, unknown>;

                if (
                    typeof step.action !== "string" ||
                    !step.action.trim() ||
                    !Array.isArray(step.files) ||
                    !step.files.every(
                        (file: unknown) => typeof file === "string",
                    )
                ) {
                    valid = false;
                    break;
                }

                steps.push({
                    id: index + 1,
                    action: step.action,
                    files: step.files,
                    completed: false,
                });
            }

            if (!valid || steps.length === 0) {
                continue;
            }

            // 验证风险列表
            if (
                !data.risks.every(
                    (risk: unknown) => typeof risk === "string",
                )
            ) {
                continue;
            }

            return {
                summary: data.summary,
                files,
                steps,
                risks: data.risks,
            };
        } catch {
            // 当前候选不是有效 JSON，继续尝试下一个
        }
    }

    return null;
}

/**
 * 创建空闲状态
 */
function createIdleState(): PlanState {
    return {
        status: "idle",
        requirement: "",
        plan: null,
        toolsBeforePlan: [],
    };
}

export default function planExtension(pi: ExtensionAPI) {
    let state: PlanState = createIdleState();
    // 本轮规划开始时的 Session 条目数；只解析本轮新增的消息，
    // 避免模型没有产出 JSON 时误用历史对话里的旧计划。
    let planStartEntryCount = 0;

    /**
     * 保存状态到当前 Session
     */
    function saveState() {
        pi.appendEntry("plan-state", {
            ...state,
            toolsBeforePlan: [...state.toolsBeforePlan],
        });
    }

    /**
     * 更新 UI 状态
     */
    function updateUI(ctx: ExtensionContext) {
        if (state.status === "planning") {
            ctx.ui.setStatus(
                "plan-mode",
                ctx.ui.theme.fg("warning", "[PLAN] 正在规划"),
            );
        } else if (state.status === "awaiting_approval") {
            ctx.ui.setStatus(
                "plan-mode",
                ctx.ui.theme.fg("warning", "[WAIT] 等待批准"),
            );
        } else if (state.status === "executing") {
            ctx.ui.setStatus(
                "plan-mode",
                ctx.ui.theme.fg("success", "[EXEC] 正在执行计划"),
            );
        } else {
            ctx.ui.setStatus("plan-mode", undefined);
        }

        if (state.plan) {
            const lines = [
                `计划：${state.plan.summary}`,
                ...state.plan.steps.map((step) => {
                    const mark = step.completed ? "[x]" : "[ ]";
                    return `${mark} ${step.id}. ${step.action}`;
                }),
            ];

            ctx.ui.setWidget("plan-todos", lines);
        } else {
            ctx.ui.setWidget("plan-todos", undefined);
        }
    }

    /**
     * 开启只读模式
     */
    function enableReadOnlyMode() {
        // 进入规划模式之前保存原有工具列表
        if (state.toolsBeforePlan.length === 0) {
            state.toolsBeforePlan = pi.getActiveTools();
        }

        // 只开放明确允许的只读工具
        pi.setActiveTools(PLAN_MODE_TOOLS);
    }

    /**
     * 恢复进入规划模式前的工具
     */
    function restoreTools() {
        if (state.toolsBeforePlan.length > 0) {
            pi.setActiveTools(state.toolsBeforePlan);
        }

        state.toolsBeforePlan = [];
    }

    /**
     * 清理当前计划并恢复普通模式
     */
    function resetPlan(ctx: ExtensionContext) {
        restoreTools();

        state = createIdleState();

        saveState();
        updateUI(ctx);
    }

    /**
     * 开始规划
     */
    function startPlanning(
        requirement: string,
        ctx: ExtensionContext,
    ) {
        state = {
            status: "planning",
            requirement,
            plan: null,
            toolsBeforePlan: pi.getActiveTools(),
        };

        enableReadOnlyMode();

        saveState();
        updateUI(ctx);

        planStartEntryCount = ctx.sessionManager.getEntries().length;

        const prompt = `
请先分析当前项目，制定实施计划，不要修改任何文件。

用户需求：
${requirement}

请严格按照以下 JSON 格式输出计划。
JSON 必须放在一个 json 代码块中。

\`\`\`json
{
  "summary": "计划目标概述",
  "files": [
    {
      "path": "需要修改的文件路径",
      "reason": "为什么要修改这个文件"
    }
  ],
  "steps": [
    {
      "action": "具体执行步骤",
      "files": ["涉及的文件路径"]
    }
  ],
  "risks": [
    "可能存在的风险"
  ]
}
\`\`\`

要求：
1. 先阅读相关代码，再制定计划。
2. 明确列出需要新增或修改的文件。
3. 每个文件必须包含 path 和 reason。
4. 每个步骤必须包含 action 和 files。
5. risks 必须是字符串数组。
6. 步骤必须有先后顺序。
7. 标明可能影响现有功能的风险。
8. 现在只规划，不允许写入或修改文件。
9. 不要在 JSON 前后输出其他 JSON 对象。
`;

        pi.sendUserMessage(prompt);
    }

    /**
     * 显示计划内容
     */
    function showPlan(ctx: ExtensionContext) {
        if (!state.plan) {
            ctx.ui.notify("当前没有可查看的计划", "warning");
            return;
        }

        const plan = state.plan;

        const fileText = plan.files
            .map((file) => `- ${file.path}：${file.reason}`)
            .join("\n");

        const stepText = plan.steps
            .map(
                (step) =>
                    `${step.id}. ${step.action}\n   文件：${step.files.join(", ")}`,
            )
            .join("\n");

        const riskText = plan.risks
            .map((risk) => `- ${risk}`)
            .join("\n");

        ctx.ui.notify(
            `计划：${plan.summary}\n\n` +
            `修改文件：\n${fileText}\n\n` +
            `执行步骤：\n${stepText}\n\n` +
            `风险：\n${riskText}`,
            "info",
        );
    }

    /**
     * 批准计划并开始执行
     */
    function approvePlan(ctx: ExtensionContext) {
        if (
            state.status !== "awaiting_approval" ||
            !state.plan
        ) {
            ctx.ui.notify(
                "当前没有等待批准的计划，请先执行 /plan <需求>",
                "warning",
            );
            return;
        }

        state.status = "executing";

        // 用户明确批准后，恢复原有工具
        restoreTools();

        saveState();
        updateUI(ctx);

        const steps = state.plan.steps
            .map((step) => `${step.id}. ${step.action}`)
            .join("\n");

        const allowedFiles = state.plan.files
            .map((file) => file.path)
            .join("\n");

        ctx.ui.notify("计划已批准，开始执行", "info");

        pi.sendUserMessage(`
用户已经通过 /plan approve 批准以下计划。

请严格按照步骤顺序执行：

${steps}

计划允许涉及的文件：
${allowedFiles}

执行要求：
1. 按照计划修改对应文件。
2. 不要擅自扩大修改范围。
3. 不要修改计划文件列表之外的文件。
4. 每完成一个步骤，在回复中标记 [DONE:步骤编号]。
5. 如果发现计划存在重大风险或需要修改额外文件，先暂停并向用户说明。
6. 如果某个步骤无法完成，明确标记 [BLOCKED:步骤编号]。
`);
    }

    /**
     * 注册 /plan 命令
     */
    pi.registerCommand("plan", {
        description:
            "规划模式：/plan <需求>、/plan approve、/plan show、/plan cancel",

        handler: async (args, ctx) => {
            const input = args.trim();

            if (input === "approve") {
                approvePlan(ctx);
                return;
            }

            if (input === "show") {
                showPlan(ctx);
                return;
            }

            if (input === "cancel") {
                if (state.status === "idle") {
                    ctx.ui.notify("当前没有需要取消的计划", "info");
                    return;
                }

                resetPlan(ctx);

                ctx.ui.notify("已取消当前计划", "info");
                return;
            }

            if (!input) {
                ctx.ui.notify(
                    "用法：/plan <需求>、/plan approve、/plan show、/plan cancel",
                    "info",
                );
                return;
            }

            if (
                state.status === "planning" ||
                state.status === "awaiting_approval" ||
                state.status === "executing"
            ) {
                ctx.ui.notify(
                    "当前已有计划正在处理，请先完成或取消当前计划",
                    "warning",
                );
                return;
            }

            startPlanning(input, ctx);
        },
    });

    /**
     * 工具执行前拦截
     *
     * planning 和 awaiting_approval 状态下，
     * 只允许只读工具。
     */
    pi.on("tool_call", async (event, ctx) => {
        const isReadOnly =
            state.status === "planning" ||
            state.status === "awaiting_approval";

        // 普通模式和批准执行模式不拦截
        if (!isReadOnly) {
            return;
        }

        const toolName = event.toolName;

        // 只允许白名单中的工具
        if (PLAN_MODE_TOOLS.includes(toolName)) {
            return;
        }

        const reason =
            `Plan Mode 已拦截工具 ${toolName}。` +
            `当前状态：${state.status}。` +
            "请先输入 /plan approve 批准计划。";

        ctx.ui.notify(reason, "warning");

        return {
            block: true,
            reason,
            terminate: true,
        };
    });

    /**
     * 规划完成后提取结构化计划
     */
    pi.on("agent_settled", async (event, ctx) => {
        if (state.status !== "planning") {
            return;
        }

        if (event.aborted) {
            resetPlan(ctx);

            ctx.ui.notify(
                "规划已中止，已退出 Plan Mode 并恢复原有工具。",
                "warning",
            );

            return;
        }

        // 从本轮最新的 Assistant 消息开始反向查找
        const assistantMessages = getRecentAssistantMessages(
            ctx,
            planStartEntryCount,
        );

        let plan: Plan | null = null;

        // 先逐条尝试解析，避免无关消息干扰
        for (const message of assistantMessages) {
            const text = getAssistantText(message);

            if (!text) {
                continue;
            }

            plan = parsePlan(text);

            if (plan) {
                break;
            }
        }

        // 兼容 JSON 内容分布在多条文本消息中的情况
        if (!plan) {
            const combinedText = assistantMessages
                .map(getAssistantText)
                .filter(Boolean)
                .join("\n");

            plan = parsePlan(combinedText);
        }

        // 解析失败：恢复工具、清理状态
        if (!plan) {
            resetPlan(ctx);

            ctx.ui.notify(
                "计划解析失败，已退出 Plan Mode 并恢复原有工具。请重新执行 /plan <需求>",
                "warning",
            );

            return;
        }

        // 计划解析成功，进入等待批准状态
        state.plan = plan;
        state.status = "awaiting_approval";

        saveState();
        updateUI(ctx);

        showPlan(ctx);

        ctx.ui.notify(
            "计划已生成。检查计划后输入 /plan approve 才会开始修改文件。",
            "info",
        );
    });

    /**
     * 执行进度跟踪
     */
    pi.on("turn_end", async (event, ctx) => {
        if (
            state.status !== "executing" ||
            !state.plan
        ) {
            return;
        }

        if (!isAssistantMessage(event.message)) {
            return;
        }

        const text = getAssistantText(event.message);

        // 步骤按计划顺序执行。模型可能只在最后一条回复里标记最后一个步骤，
        // 因此报告第 N 步完成时，把它之前的步骤也视为完成。
        for (const match of text.matchAll(
            /\[DONE[^\]]*?(\d+)\]/gi,
        )) {
            const stepId = Number(match[1]);

            for (const step of state.plan.steps) {
                if (step.id <= stepId) {
                    step.completed = true;
                }
            }
        }

        updateUI(ctx);
        saveState();
    });

    /**
     * 执行完成后清理状态
     */
    pi.on("agent_settled", async (_event, ctx) => {
        if (
            state.status !== "executing" ||
            !state.plan
        ) {
            return;
        }

        const allCompleted = state.plan.steps.every(
            (step) => step.completed,
        );

        if (!allCompleted) {
            return;
        }

        ctx.ui.notify(
            "计划中的所有步骤已标记完成",
            "info",
        );

        state = createIdleState();

        saveState();
        updateUI(ctx);
    });

    /**
     * Session 恢复
     */
    pi.on("session_start", async (_event, ctx) => {
        ctx.ui.notify(
            "[Plan Mode] 当前扩展版本已加载",
            "info",
        );

        const entries = ctx.sessionManager.getEntries();

        const lastEntry = [...entries]
            .reverse()
            .find(
                (
                    entry,
                ): entry is CustomEntry<Partial<PlanState>> =>
                    entry.type === "custom" &&
                    entry.customType === "plan-state",
            );

        if (lastEntry?.data) {
            const saved = lastEntry.data;

            if (
                isPlanStatus(saved.status) &&
                typeof saved.requirement === "string" &&
                Array.isArray(saved.toolsBeforePlan)
            ) {
                state = {
                    status: saved.status,
                    requirement: saved.requirement,
                    plan: saved.plan ?? null,
                    toolsBeforePlan: saved.toolsBeforePlan,
                };
            }
        }

        // 新 Session 不会自动继续之前未完成的规划请求
        // 因此清理遗留 planning 状态，避免永久卡死
        if (state.status === "planning") {
            restoreTools();
            state = createIdleState();
            saveState();
        }

        // 恢复等待批准状态的只读权限
        if (state.status === "awaiting_approval") {
            enableReadOnlyMode();
        } else if (state.status === "executing") {
            // 执行状态恢复原工具权限
            restoreTools();
        }

        updateUI(ctx);
    });
}
