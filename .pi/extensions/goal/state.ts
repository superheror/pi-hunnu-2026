import { type Static, Type } from "typebox";
import { Compile } from "typebox/compile";

export const goalType = "hunnu-goal-v1";
const count = Type.Integer({ minimum: 0 });
const schema = Type.Object({
	objective: Type.String(),
	status: Type.Union([Type.Literal("active"), Type.Literal("paused"), Type.Literal("complete")]),
	round: count,
	limit: Type.Integer({ minimum: 1 }),
	stalled: count,
	evidence: Type.Array(Type.String()),
	progress: Type.String(),
	gap: Type.String(),
	reason: Type.String(),
});

export type Goal = Static<typeof schema>;
export const storedGoal = Compile(schema);

export function summary(goal: Goal): string {
	const label = { active: "进行中", paused: "已暂停", complete: "已达成" }[goal.status];
	const lines = [
		"目标：" + goal.objective,
		label + " · " + goal.round + "/" + goal.limit + " 轮",
		"本轮推进：" + goal.progress,
		"剩余差距：" + goal.gap,
	];
	if (goal.reason) lines.push(goal.reason);
	if (goal.status === "paused") lines.push("输入 /goal resume 确认续跑。");
	return lines.join("\n");
}

export function instructions(goal: Goal): string {
	return [
		summary(goal),
		"执行目标的下一步，使用必要的工具核验实际结果。结束本轮时用以下三行汇报，不加 Markdown 标记。",
		"结论：推进 / 达成 / 停滞 / 待确认（只选一个）",
		"本轮推进：可核对的新证据，例如文件、用例或实测数值；只有计划或重复旧结果时写「无」。",
		"剩余差距：下一步要补的具体差距；仅在已有证据满足整个目标时写「无」。",
		"主观结果需要人工判断时选「待确认」。",
	].join("\n");
}

export function settleRound(previous: Goal, text: string): Goal {
	const report = text
		.trim()
		.match(
			/(?:^|\n)结论[：:]\s*(推进|达成|停滞|待确认)[ \t]*\r?\n本轮推进[：:][ \t]*([^\n]+)\r?\n剩余差距[：:][ \t]*([^\n]+)$/,
		);
	const verdict = report?.[1];
	const progress = report?.[2].trim() || "未收到可核对的进展报告";
	const gap = report?.[3].trim() || previous.gap;
	const evidence = progress.replace(/\s+/g, " ").trim();
	const supported = Boolean(report && evidence && evidence !== "无");
	const advanced = supported && (verdict === "推进" || verdict === "达成") && !previous.evidence.includes(evidence);
	const goal: Goal = {
		...previous,
		round: previous.round + 1,
		progress,
		gap,
		evidence: advanced ? [...previous.evidence, evidence] : previous.evidence,
		stalled: advanced ? 0 : previous.stalled + 1,
	};

	if (verdict === "达成" && supported && gap === "无") {
		return { ...goal, status: "complete", reason: "目标已达成。" };
	}
	if (verdict === "待确认") return { ...goal, status: "paused", reason: "需要人工核验结果。" };
	if (goal.stalled >= 2) return { ...goal, status: "paused", reason: "连续两轮无新进展。" };
	if (goal.round >= goal.limit) return { ...goal, status: "paused", reason: "已达到轮数上限。" };
	return goal;
}
