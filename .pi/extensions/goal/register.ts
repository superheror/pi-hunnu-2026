import { contentText } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { type Goal, goalType, instructions, settleRound, storedGoal, summary } from "./state.ts";

const defaultRounds = 5;
// A model can keep calling tools without ever producing its end-of-round report.
const maxToolTurnsPerReport = 16;
const usage = "/goal set [--rounds 轮数] <目标> · /goal status · /goal pause · /goal resume · /goal done";

export function registerGoal(pi: ExtensionAPI): void {
	let goal: Goal | undefined;
	let toolTurns = 0;

	function render(ctx: ExtensionContext) {
		ctx.ui.setStatus(
			"hunnu-goal",
			goal ? summary(goal).split("\n").slice(0, 3).join(" · ").replace(/\s+/g, " ") : undefined,
		);
	}

	function save(next: Goal, ctx: ExtensionContext) {
		pi.appendEntry(goalType, next);
		goal = next;
		render(ctx);
	}

	function restore(ctx: ExtensionContext) {
		toolTurns = 0;
		const entry = ctx.sessionManager
			.getBranch()
			.findLast((item) => item.type === "custom" && item.customType === goalType);
		goal = entry?.type === "custom" && storedGoal.Check(entry.data) ? entry.data : undefined;
		if (goal?.status === "active") {
			save({ ...goal, status: "paused", reason: "已恢复目标，等待确认续跑。" }, ctx);
		} else {
			render(ctx);
		}
	}

	pi.on("session_start", (_event, ctx) => restore(ctx));
	pi.on("session_tree", (_event, ctx) => restore(ctx));
	pi.on("session_compact", (_event, ctx) => render(ctx));

	pi.registerCommand("goal", {
		description: "管理当前会话分支的多轮目标。" + usage,
		handler: async (args, ctx) => {
			const command = args.trim();
			if (!command || command === "status") {
				return ctx.ui.notify(goal ? summary(goal) : "当前没有目标。" + usage, "info");
			}
			if (command === "pause" && goal?.status === "active") {
				save({ ...goal, status: "paused", reason: "用户暂停了目标。" }, ctx);
				if (!ctx.isIdle()) ctx.abort();
				return ctx.ui.notify(summary(goal), "info");
			}
			if (!ctx.isIdle()) return ctx.ui.notify("请等待当前任务结束，或先暂停正在执行的目标。", "warning");
			if (command === "done" && goal?.status === "paused") {
				save({ ...goal, status: "complete", reason: "用户已确认达成。", gap: "无" }, ctx);
				return ctx.ui.notify(summary(goal), "info");
			}
			if (command === "resume" && goal?.status === "paused") {
				save(
					{
						...goal,
						status: "active",
						reason: "",
						stalled: 0,
						limit: goal.round >= goal.limit ? goal.round + defaultRounds : goal.limit,
					},
					ctx,
				);
			} else if (/^set(?:\s|$)/.test(command)) {
				const input = command.slice(3).trim();
				const option = /^--rounds\s+(\d+)\s+([\s\S]+)$/.exec(input);
				const limit = option ? Number(option[1]) : defaultRounds;
				const objective = (option?.[2] ?? input).trim();
				if (!objective || (!option && /^--rounds\b/.test(input)) || !Number.isSafeInteger(limit) || limit < 1) {
					return ctx.ui.notify("用法：/goal set [--rounds 正整数] <目标>", "warning");
				}
				save(
					{
						objective,
						round: 0,
						limit,
						stalled: 0,
						evidence: [],
						status: "active",
						progress: "尚未开始",
						gap: "待核对",
						reason: "",
					},
					ctx,
				);
			} else {
				return ctx.ui.notify(usage, "info");
			}
			toolTurns = 0;
			pi.sendMessage(
				{ customType: "goal-start", content: "开始推进目标：" + goal!.objective, display: true },
				{ triggerTurn: true },
			);
		},
	});

	pi.on("before_agent_start", () => {
		if (goal?.status === "active") {
			return { message: { customType: "goal-instruction", content: instructions(goal), display: false } };
		}
	});

	// Automatic compaction may remove the latest instructions midway through a tool sequence.
	pi.on("context", (event) => {
		if (goal?.status !== "active") return;
		const content = instructions(goal);
		if (event.messages.some((m) => m.role === "custom" && m.content === content)) return;
		return { messages: [{ role: "user", content, timestamp: Date.now() }, ...event.messages] };
	});

	pi.on("turn_end", (event, ctx) => {
		if (goal?.status !== "active" || event.outcome !== "completed") return;
		if (event.toolResults.length) {
			if (++toolTurns >= maxToolTurnsPerReport) {
				save({ ...goal, status: "paused", reason: "连续 16 次工具轮次仍无本轮汇报。" }, ctx);
				ctx.ui.notify(summary(goal), "warning");
				ctx.abort();
			}
			return;
		}
		toolTurns = 0;
		if (event.message.role !== "assistant") return;
		save(settleRound(goal, contentText(event.message.content)), ctx);
		ctx.ui.notify(summary(goal), "info");
	});

	pi.on("agent_before_settle", (event, ctx) => {
		if (goal?.status !== "active") return;
		if (event.outcome !== "completed") {
			save({ ...goal, status: "paused", reason: "运行未成功结束，请检查后续跑。" }, ctx);
			ctx.ui.notify(summary(goal), "warning");
			return;
		}
		return {
			entries: [
				...event.entries,
				{
					type: "custom_message",
					customType: "goal-next",
					content: instructions(goal),
					display: false,
				},
			],
			continue: true,
		};
	});

	pi.on("agent_settled", (event, ctx) => {
		if (event.aborted && goal?.status === "active") {
			save({ ...goal, status: "paused", reason: "目标运行已中断。" }, ctx);
			ctx.ui.notify(summary(goal), "warning");
		}
	});
}
