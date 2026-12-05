import { type Static, Type } from "typebox";
import { Compile } from "typebox/compile";

const stepId = Type.Union([Type.Literal("read"), Type.Literal("edit"), Type.Literal("test"), Type.Literal("report")]);
type StepId = Static<typeof stepId>;

interface Workflow {
	name: string;
	steps: { id: StepId; label: string }[];
	onFail: { from: StepId; to: StepId; retry: number };
}

function defineWorkflow(definition: Workflow): Workflow {
	const ids = definition.steps.map((step) => step.id);
	const { from, to, retry } = definition.onFail;
	if (
		new Set(ids).size !== ids.length ||
		ids.indexOf(to) < 0 ||
		ids.indexOf(from) <= ids.indexOf(to) ||
		!Number.isSafeInteger(retry) ||
		retry < 0
	) {
		throw new Error("工作流步骤或回跳配置无效");
	}
	return definition;
}

export const fixTests = defineWorkflow({
	name: "fix-tests",
	steps: [
		{ id: "read", label: "读需求" },
		{ id: "edit", label: "改代码" },
		{ id: "test", label: "跑测试" },
		{ id: "report", label: "汇总结果" },
	],
	onFail: { from: "test", to: "edit", retry: 2 },
});

export const flowType = "hunnu-flow-v1";
const schema = Type.Object({
	id: Type.String({ pattern: "^[0-9a-f-]{36}$" }),
	step: stepId,
	status: Type.Union([
		Type.Literal("active"),
		Type.Literal("paused"),
		Type.Literal("failed"),
		Type.Literal("complete"),
	]),
	command: Type.String({ minLength: 1 }),
	timeout: Type.Integer({ minimum: 1, maximum: 3600 }),
	retries: Type.Integer({ minimum: 0, maximum: fixTests.onFail.retry }),
	requirement: Type.String(),
	changes: Type.String(),
	feedback: Type.String(),
	files: Type.Array(Type.String()),
	reason: Type.String(),
});
export type Flow = Static<typeof schema>;
export const storedFlow = Compile(schema);

export function describeFlow(flow: Flow): string {
	const labels = { active: "执行中", paused: "已暂停", failed: "已停止", complete: "已完成" };
	const bar = fixTests.steps.map(({ id, label }) => (id === flow.step ? `【${label}】` : label)).join(" → ");
	return `${fixTests.name} · ${labels[flow.status]} · ${bar} · 回跳 ${flow.retries}/${fixTests.onFail.retry}`;
}

export function instruction(flow: Flow): string {
	const action =
		flow.step === "read"
			? "结合本会话的需求和测试命令，读取相关测试和源码。只做分析，给出预期行为、故障位置及修复范围。"
			: "先核对工作区已有改动，然后按需求修复。完成本步后，列出修改文件和原因。扩展随后会运行测试。";
	return [describeFlow(flow), action, "测试命令：" + flow.command, flow.requirement, flow.feedback]
		.filter(Boolean)
		.join("\n");
}
