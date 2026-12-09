import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai";
import { getKeybindings, setKeybindings } from "@earendil-works/pi-tui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { goalType, storedGoal } from "../../../../.pi/extensions/goal/state.ts";
import teamExtensions from "../../../../.pi/extensions/index.ts";
import { flowType, storedFlow } from "../../../../.pi/extensions/workflows/types.ts";
import type { TerminalInputHandler } from "../../src/core/extensions/types.ts";
import { KeybindingsManager } from "../../src/core/keybindings.ts";
import { SessionManager } from "../../src/core/session-manager.ts";
import { createHarness, createTestUiContext, type Harness } from "./harness.ts";

describe("S6 fix-tests", () => {
	const previousKeys = getKeybindings();
	const harnesses: Harness[] = [];
	const dirs: string[] = [];
	const notify = vi.fn();
	const setWidget = vi.fn();
	let key: TerminalInputHandler | undefined;

	async function setup(manager?: SessionManager) {
		setKeybindings(new KeybindingsManager());
		const h = await createHarness({ extensionFactories: [teamExtensions], sessionManager: manager });
		harnesses.push(h);
		await h.session.bindExtensions({
			uiContext: createTestUiContext({
				notify,
				setWidget,
				onTerminalInput: (handler) => {
					key = handler;
					return () => {
						key = undefined;
					};
				},
			}),
		});
		return h;
	}

	function state(h: Harness) {
		const last = h.sessionManager.getBranch().findLast((e) => e.type === "custom" && e.customType === flowType);
		return last?.type === "custom" && storedFlow.Check(last.data) ? last.data : undefined;
	}

	async function run(h: Harness, command: string) {
		await h.session.prompt(command);
		await h.session.waitForIdle();
	}

	afterEach(() => {
		while (harnesses.length) harnesses.pop()?.cleanup();
		for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
		setKeybindings(previousKeys);
		vi.clearAllMocks();
		key = undefined;
	});

	it("finishes once and records each step and the real test output", async () => {
		const h = await setup();
		h.setResponses([fauxAssistantMessage("核查加法的返回值"), fauxAssistantMessage("修复 add.js")]);
		await run(h, '/flow run fix-tests --test node -e "console.log(42)"');
		const flow = state(h);
		expect(flow, flow?.reason).toMatchObject({ status: "complete", retries: 0, step: "report" });
		expect(flow?.files).toHaveLength(4);
		if (!flow) throw new Error("缺少状态");
		const files = flow.files.map((name) =>
			readFileSync(join(h.tempDir, ".artifacts", "flows", flow.id, name), "utf8"),
		);
		expect(files[1]).toContain("add.js");
		expect(files[2]).toContain("退出码：0");
		expect(files[3]).toContain("42");
		expect(files[3]).toContain("add.js");
		h.setResponses([fauxAssistantMessage("结论：达成\n本轮推进：最终报告显示 42\n剩余差距：无")]);
		await run(h, "/goal set 核对最终报告");
		const goal = h.sessionManager
			.getBranch()
			.findLast((entry) => entry.type === "custom" && entry.customType === goalType);
		expect(goal?.type === "custom" && storedGoal.Check(goal.data) && goal.data.status).toBe("complete");
		expect(state(h)).toEqual(flow);
		expect(setWidget.mock.calls.map((c) => c[1]?.[0]).join("\n")).toContain("【跑测试】");
	});

	it("uses failed test output to drive a successful repair", async () => {
		const h = await setup();
		writeFileSync(join(h.tempDir, "answer.cjs"), "module.exports = 0");
		writeFileSync(
			join(h.tempDir, "test.cjs"),
			'require("node:assert").strictEqual(require("./answer.cjs"), 42, "expected 42")',
		);
		h.setResponses([
			fauxAssistantMessage("读需求"),
			fauxAssistantMessage("第一版"),
			(ctx) => {
				expect(JSON.stringify(ctx.messages)).toContain("expected 42");
				return fauxAssistantMessage(fauxToolCall("write", { path: "answer.cjs", content: "module.exports = 42" }), {
					stopReason: "toolUse",
				});
			},
			fauxAssistantMessage("已修复 answer.cjs"),
		]);
		await run(h, "/flow run fix-tests --test node test.cjs");
		expect(state(h)).toMatchObject({ status: "complete", retries: 1 });
	});

	it("stops after the third failed test even when the model claims success", async () => {
		const h = await setup();
		h.setResponses(Array.from({ length: 4 }, () => fauxAssistantMessage("测试已通过")));
		await run(h, "/flow run fix-tests --test exit 1");
		expect(state(h)).toMatchObject({ status: "failed", retries: 2, step: "test" });
		expect(state(h)?.files).toHaveLength(7);
	});

	it("kills a timed-out test without initiating a repair", async () => {
		const h = await setup();
		h.setResponses([fauxAssistantMessage("读需求"), fauxAssistantMessage("改代码")]);
		await run(h, '/flow run fix-tests --timeout 1 --test node -e "setTimeout(()=>{},30000)"');
		expect(state(h)).toMatchObject({ status: "failed", step: "test", retries: 0 });
		expect(state(h)?.reason).toContain("超时");
	}, 12000);

	it("interrupts a running test and resumes the third step from the saved session", async () => {
		const dir = mkdtempSync(join(tmpdir(), "s6-resume-"));
		dirs.push(dir);
		const h = await setup(SessionManager.create(dir, dir));
		writeFileSync(
			join(h.tempDir, "run.cjs"),
			'require("fs").writeFileSync("started","yes");setTimeout(()=>{},30000)',
		);
		h.setResponses([fauxAssistantMessage("需求 A"), fauxAssistantMessage("改动 B")]);
		const pending = run(h, "/flow run fix-tests --test node run.cjs");
		await vi.waitFor(() => expect(existsSync(join(h.tempDir, "started"))).toBe(true), { timeout: 8000 });
		expect(key?.("\x03")).toMatchObject({ consume: true });
		await pending;
		expect(state(h)).toMatchObject({ status: "paused", step: "test" });
		const restarted = await setup(SessionManager.open(h.sessionManager.getSessionFile()!));
		writeFileSync(join(restarted.tempDir, "run.cjs"), 'console.log("resumed")');
		await run(restarted, "/flow resume");
		expect(state(restarted)).toMatchObject({ status: "complete", requirement: "需求 A" });
		expect(restarted.eventsOfType("turn_end")).toHaveLength(0);
	}, 15000);

	it("leaves ordinary chats alone and rejects malformed commands", async () => {
		const h = await setup();
		await run(h, "/flow run fix-tests --timeout 0 --test exit 0");
		h.setResponses([fauxAssistantMessage("hello")]);
		await run(h, "hello");
		expect(state(h)).toBeUndefined();
		expect(setWidget).not.toHaveBeenCalled();
		expect(h.eventsOfType("turn_end")).toHaveLength(1);
	});
});
