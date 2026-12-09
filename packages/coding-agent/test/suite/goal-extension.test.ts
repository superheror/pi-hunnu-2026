import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai";
import { Type } from "typebox";
import { afterEach, describe, expect, it, vi } from "vitest";
import { goalType, storedGoal } from "../../../../.pi/extensions/goal/state.ts";
import teamExtensions from "../../../../.pi/extensions/index.ts";
import { SessionManager } from "../../src/core/session-manager.ts";
import { createHarness, createTestUiContext, type Harness } from "./harness.ts";

const report = (verdict: string, evidence: string, gap: string) =>
	fauxAssistantMessage(`结论：${verdict}\n本轮推进：${evidence}\n剩余差距：${gap}`);

describe("S5 多轮目标", () => {
	const harnesses: Harness[] = [];
	const dirs: string[] = [];
	const notify = vi.fn();

	async function setup(sessionManager?: SessionManager) {
		const h = await createHarness({
			extensionFactories: [teamExtensions],
			sessionManager,
			settings: { compaction: { keepRecentTokens: 1 } },
		});
		harnesses.push(h);
		await h.session.bindExtensions({ uiContext: createTestUiContext({ notify }) });
		return h;
	}

	function state(h: Harness) {
		const entry = h.sessionManager.getBranch().findLast((e) => e.type === "custom" && e.customType === goalType);
		return entry?.type === "custom" && storedGoal.Check(entry.data) ? entry.data : undefined;
	}

	async function command(h: Harness, text: string) {
		await h.session.prompt(`/goal ${text}`);
		await h.session.waitForIdle();
	}

	afterEach(() => {
		while (harnesses.length) harnesses.pop()?.cleanup();
		for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
		notify.mockClear();
	});

	it("delivers the latest objective and gap each round and stops on evidence of completion", async () => {
		const h = await setup();
		const prompts: string[] = [];
		h.setResponses(
			["51%", "56%", "60%"].map((value, i) => (ctx) => {
				prompts.push(JSON.stringify(ctx.messages));
				return report(i === 2 ? "达成" : "推进", value, i === 2 ? "无" : `还差 ${i === 0 ? "9%" : "4%"}`);
			}),
		);
		await command(h, "set 提高覆盖率至60%");
		expect(state(h)).toMatchObject({ status: "complete", round: 3, progress: "60%" });
		expect(prompts).toHaveLength(3);
		expect(prompts.every((text) => text.includes("提高覆盖率至60%"))).toBe(true);
		expect(prompts[1]).toContain("还差 9%");
		expect(prompts[2]).toContain("还差 4%");
	});

	it("pauses after two stale reports and continues only on explicit confirmation", async () => {
		const h = await setup();
		h.setResponses([
			report("推进", "覆盖率 50%", "10%"),
			report("推进", "覆盖率 50%", "10%"),
			fauxAssistantMessage("我准备修复"),
		]);
		await command(h, "set 提高覆盖率");
		expect(state(h)).toMatchObject({ status: "paused", stalled: 2, round: 3 });
		await command(h, "status");
		expect(notify.mock.calls.at(-1)?.[0]).toContain("/goal resume");
		h.setResponses([report("达成", "覆盖率 60%", "无")]);
		await command(h, "resume");
		expect(state(h)).toMatchObject({ status: "complete", round: 4 });
	});

	it("stops at the round cap and restores its last result after compaction and reopen", async () => {
		const dir = mkdtempSync(join(tmpdir(), "pi-s5-"));
		dirs.push(dir);
		const h = await setup(SessionManager.create(dir, dir));
		h.setResponses([report("推进", "新增一个用例", "两个用例待补"), report("推进", "第二个通过", "仍缺一个")]);
		await command(h, "set --rounds 2 补齐用例");
		expect(state(h)).toMatchObject({ status: "paused", round: 2, reason: "已达到轮数上限。" });
		h.setResponses([fauxAssistantMessage("压缩摘要"), fauxAssistantMessage("本轮摘要")]);
		await h.session.compact();
		const restarted = await setup(SessionManager.open(h.sessionManager.getSessionFile()!));
		await command(restarted, "status");
		expect(notify.mock.calls.at(-1)?.[0]).toContain("仍缺一个");
		expect(state(restarted)).toMatchObject({ objective: "补齐用例", round: 2, status: "paused" });
	});

	it("leaves ordinary chats alone and rejects an invalid limit", async () => {
		const h = await setup();
		await command(h, "set --rounds 0 bad");
		h.setResponses([
			(ctx) => {
				expect(JSON.stringify(ctx.messages)).not.toContain("本轮推进");
				return fauxAssistantMessage("hello");
			},
		]);
		await h.session.prompt("hi");
		expect(state(h)).toBeUndefined();
		expect(h.eventsOfType("turn_end")).toHaveLength(1);
	});

	it("waits for a human decision on subjective goals", async () => {
		const h = await setup();
		h.setResponses([report("待确认", "已生成两个排版版本", "请确认喜欢哪种")]);
		await command(h, "set 改善排版");
		expect(state(h)).toMatchObject({ status: "paused", round: 1 });
		await command(h, "done");
		expect(state(h)).toMatchObject({ status: "complete", reason: "用户已确认达成。" });
	});

	it("bounds tool-only work even if the model never submits a report", async () => {
		const h = await createHarness({
			extensionFactories: [teamExtensions],
			tools: [
				{
					name: "inspect",
					label: "Inspect",
					description: "Inspect a sample",
					parameters: Type.Object({}),
					execute: async () => ({ content: [{ type: "text", text: "same sample" }], details: {} }),
				},
			],
		});
		harnesses.push(h);
		await h.session.bindExtensions({ uiContext: createTestUiContext({ notify }) });
		h.setResponses(
			Array.from({ length: 17 }, () => fauxAssistantMessage(fauxToolCall("inspect", {}), { stopReason: "toolUse" })),
		);
		await command(h, "set 检查样例");
		expect(state(h)).toMatchObject({ status: "paused", round: 0 });
		expect(h.eventsOfType("tool_execution_end")).toHaveLength(16);
		expect(h.eventsOfType("agent_settled").at(-1)?.aborted).toBe(true);
	});
});
