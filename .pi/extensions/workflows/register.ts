import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { contentText } from "@earendil-works/pi-ai";
import {
	createLocalBashOperations,
	createLocalPowerShellOperations,
	type ExtensionAPI,
	type ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { getKeybindings } from "@earendil-works/pi-tui";
import { goalType, storedGoal } from "../goal/state.ts";
import { describeFlow, fixTests, type Flow, flowType, instruction, storedFlow } from "./types.ts";

const usage = "/flow run fix-tests [--timeout 秒数] [--test 测试命令] · /flow status · /flow resume";
const shell = process.platform === "win32" ? createLocalPowerShellOperations() : createLocalBashOperations();
const artifactDir = (flow: Flow) => join(".artifacts", "flows", flow.id);

function artifact(flow: Flow, cwd: string, content: string): string[] {
	const directory = join(cwd, artifactDir(flow));
	mkdirSync(directory, { recursive: true });
	const file = `${flow.files.length + 1}-${flow.step}-${randomUUID().slice(0, 8)}.txt`;
	writeFileSync(join(directory, file), content + "\n", { encoding: "utf8", flag: "wx" });
	return [...flow.files, file];
}

export function registerWorkflows(pi: ExtensionAPI): void {
	let flow: Flow | undefined;
	let deadline: NodeJS.Timeout | undefined;
	let testing: AbortController | undefined;
	let unbind: (() => void) | undefined;

	function clearStep() {
		clearTimeout(deadline);
		testing?.abort();
		testing = undefined;
		unbind?.();
		unbind = undefined;
	}

	function save(next: Flow, ctx: ExtensionContext) {
		pi.appendEntry(flowType, next);
		flow = next;
		ctx.ui.setWidget("hunnu-flow", [describeFlow(next)]);
	}

	function stop(status: "paused" | "failed", reason: string, ctx: ExtensionContext) {
		if (flow?.status !== "active") return;
		clearStep();
		save({ ...flow, status, reason }, ctx);
		ctx.ui.notify(reason + (status === "paused" ? " 输入 /flow resume 继续。" : ""), "warning");
	}

	function arm(ctx: ExtensionContext) {
		clearStep();
		if (flow?.status !== "active") return;
		const current = flow;
		function interrupt(timedOut: boolean) {
			if (flow !== current) return;
			stop(timedOut ? "failed" : "paused", timedOut ? `步骤超时（${current.timeout} 秒）。` : "工作流已中断。", ctx);
			if (!ctx.isIdle()) ctx.abort();
		}
		deadline = setTimeout(() => interrupt(true), current.timeout * 1000);
		if (ctx.hasUI) {
			const keys = getKeybindings();
			unbind = ctx.ui.onTerminalInput((data) => {
				if (keys.matches(data, "app.clear") || keys.matches(data, "app.interrupt")) {
					interrupt(false);
					return { consume: true };
				}
				return undefined;
			});
		}
	}

	function restore(ctx: ExtensionContext) {
		clearStep();
		const previous = flow;
		const entry = ctx.sessionManager.getBranch().findLast((e) => e.type === "custom" && e.customType === flowType);
		flow = entry?.type === "custom" && storedFlow.Check(entry.data) ? entry.data : undefined;
		if (flow?.status === "active") stop("paused", "已恢复到上次未完成的步骤。", ctx);
		else if (flow || previous) ctx.ui.setWidget("hunnu-flow", flow ? [describeFlow(flow)] : undefined);
	}

	pi.on("session_start", (_event, ctx) => restore(ctx));
	pi.on("session_tree", (_event, ctx) => restore(ctx));
	pi.on("session_shutdown", (_event, ctx) => {
		stop("paused", "会话已关闭。", ctx);
		clearStep();
	});

	// Run only the command supplied by the user. Keep the test verdict independent of model text.
	async function advanceLocalSteps(ctx: ExtensionContext) {
		if (flow?.status !== "active") return;
		if (flow.step === fixTests.onFail.from) {
			const current = flow;
			const controller = new AbortController();
			testing = controller;
			const decoder = new StringDecoder("utf8");
			let tail = "";
			const signals = ctx.signal ? [controller.signal, ctx.signal] : [controller.signal];
			const signal = AbortSignal.any(signals);
			try {
				const { exitCode } = await shell.exec(current.command, ctx.cwd, {
					signal,
					onData: (data) => {
						tail = (tail + decoder.write(data)).slice(-12000);
					},
				});
				if (flow !== current) return;
				const feedback = `测试命令：${current.command}\n退出码：${exitCode}\n${tail}${decoder.end()}`;
				const files = artifact(current, ctx.cwd, feedback);
				if (exitCode !== 0 && current.retries >= fixTests.onFail.retry) {
					const reason = "测试仍失败，已用完两次回跳。";
					clearStep();
					save({ ...current, status: "failed", feedback, files, reason }, ctx);
					ctx.ui.notify(reason + " " + join(artifactDir(current), files[files.length - 1]), "error");
					return;
				}
				const step = exitCode === 0 ? "report" : fixTests.onFail.to;
				save({ ...current, step, retries: current.retries + (exitCode === 0 ? 0 : 1), files, feedback }, ctx);
				if (exitCode !== 0) ctx.ui.notify("测试失败，回到改代码。 " + describeFlow(flow), "warning");
				arm(ctx);
			} catch (error) {
				if (flow === current) stop(signal.aborted ? "paused" : "failed", String(error), ctx);
				return;
			}
		}
		if (flow?.status === "active" && flow.step === "report") {
			const report = [
				flow.requirement,
				flow.changes,
				flow.feedback,
				`回跳次数：${flow.retries}`,
				"各步记录：",
				...flow.files,
			].join("\n");
			const files = artifact(flow, ctx.cwd, report);
			clearStep();
			save({ ...flow, files, status: "complete" }, ctx);
			ctx.ui.notify("工作流已完成。报告：" + join(artifactDir(flow), files[files.length - 1]), "info");
		}
	}

	async function startStep(ctx: ExtensionContext) {
		arm(ctx);
		await advanceLocalSteps(ctx);
		if (flow?.status === "active")
			pi.sendMessage({ customType: "flow-step", content: instruction(flow), display: true }, { triggerTurn: true });
	}

	pi.registerCommand("flow", {
		description: "管理可恢复的测试修复工作流。" + usage,
		handler: async (args, ctx) => {
			const action = args.trim();
			if (!action || action === "status") {
				ctx.ui.notify(
					flow
						? [describeFlow(flow), flow.reason, "产物：" + artifactDir(flow)].filter(Boolean).join("\n")
						: usage,
					"info",
				);
				return;
			}
			if (!ctx.isIdle() || flow?.status === "active") return ctx.ui.notify("请等待当前任务结束。", "warning");
			const goal = ctx.sessionManager.getBranch().findLast((e) => e.type === "custom" && e.customType === goalType);
			if (goal?.type === "custom" && storedGoal.Check(goal.data) && goal.data.status === "active") {
				return ctx.ui.notify("请先暂停正在运行的 /goal。", "warning");
			}
			if (action === "resume") {
				if (flow?.status !== "paused") return ctx.ui.notify("当前没有可恢复的工作流。", "warning");
				save({ ...flow, status: "active", reason: "" }, ctx);
			} else {
				const match = /^run\s+fix-tests(?:\s+--timeout\s+(\d+))?(?:\s+--test\s+(.+))?$/.exec(action);
				if (!match) return ctx.ui.notify(usage, "warning");
				const timeout = Number(match[1] ?? 300);
				if (timeout < 1 || timeout > 3600) return ctx.ui.notify("超时范围为 1 到 3600 秒。", "warning");
				const command = (
					match[2] ?? (await ctx.ui.input("输入本次要修复的测试命令", "例如 node --test example.test.mjs"))
				)?.trim();
				if (!command) return ctx.ui.notify("需要测试命令才能启动。" + usage, "warning");
				save(
					{
						id: randomUUID(),
						status: "active",
						step: "read",
						command,
						timeout,
						retries: 0,
						files: [],
						requirement: "",
						changes: "",
						feedback: "",
						reason: "",
					},
					ctx,
				);
			}
			try {
				await startStep(ctx);
			} catch (error) {
				stop("failed", String(error), ctx);
			}
		},
	});

	pi.on("turn_end", async (event, ctx) => {
		if (flow?.status !== "active" || (flow.step !== "read" && flow.step !== "edit")) return;
		if (event.outcome !== "completed") return stop("paused", "Agent 本步未完成。", ctx);
		if (event.toolResults.length || event.message.role !== "assistant") return;
		try {
			const text = contentText(event.message.content).trim();
			if (!text) return stop("paused", "本步缺少结果。", ctx);
			const files = artifact(flow, ctx.cwd, text);
			const next = fixTests.steps[fixTests.steps.findIndex((step) => step.id === flow?.step) + 1];
			save(
				{
					...flow,
					step: next.id,
					files,
					requirement: flow.step === "read" ? text : flow.requirement,
					changes: flow.step === "edit" ? text : flow.changes,
				},
				ctx,
			);
			arm(ctx);
			await advanceLocalSteps(ctx);
			if (flow.status === "active") {
				return {
					entries: [
						...event.entries,
						{
							type: "custom_message" as const,
							customType: "flow-step",
							content: instruction(flow),
							display: true,
						},
					],
					continue: true,
				};
			}
		} catch (error) {
			stop("failed", String(error), ctx);
		}
	});

	pi.on("agent_settled", (event, ctx) => {
		if (event.aborted) stop("paused", "Agent 已中断。", ctx);
	});
}
