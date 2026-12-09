/**
 * BTW extension - isolated side conversations while the main task keeps running.
 *
 * /btw <question>   ask in a separate pi process with its own session JSONL
 * /btw panel        open the scrollable side-conversation panel
 * /btw merge        merge the last answer into the main session
 * /btw tokens       show main and side token usage
 * /btw clear        clear the side-conversation history
 * Ctrl+Alt+B        ask through an input dialog
 */

import { existsSync, mkdtempSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import {
    Key,
    matchesKey,
    truncateToWidth,
    wrapTextWithAnsi,
    type Component,
    type TUI,
} from "@earendil-works/pi-tui";

type Theme = ExtensionContext["ui"]["theme"];

interface TokenUsage {
    input: number;
    output: number;
}

interface BtwEntry {
    question: string;
    answer: string;
    usage: TokenUsage;
    sessionFile: string | null;
    createdAt: number;
}

const BTW_TIMEOUT_MS = 180_000;
const WIDGET_ANSWER_LINES = 6;

/**
 * 子进程 stdout 是外部输入，JSON 形状只能运行时校验。
 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function emptyUsage(): TokenUsage {
    return { input: 0, output: 0 };
}

function addUsage(target: TokenUsage, source: TokenUsage): void {
    target.input += source.input;
    target.output += source.output;
}

function formatTokens(value: number): string {
    return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

function formatUsage(label: string, usage: TokenUsage): string {
    return `${label} in/out ${formatTokens(usage.input)}/${formatTokens(usage.output)}`;
}

class BtwPanel implements Component {
    private readonly tui: TUI;
    private readonly theme: Theme;
    private readonly entries: BtwEntry[];
    private readonly mainUsage: TokenUsage;
    private readonly done: (result: string | null) => void;
    private offset = 0;
    private maxOffset = 0;

    constructor(
        tui: TUI,
        theme: Theme,
        entries: BtwEntry[],
        mainUsage: TokenUsage,
        done: (result: string | null) => void,
    ) {
        this.tui = tui;
        this.theme = theme;
        this.entries = entries;
        this.mainUsage = mainUsage;
        this.done = done;
    }

    private viewportRows(): number {
        return Math.max(3, Math.floor(this.tui.terminal.rows * 0.6) - 5);
    }

    private buildLines(width: number): string[] {
        const lines: string[] = [];

        for (const entry of this.entries) {
            lines.push(this.theme.fg("accent", `Q: ${entry.question}`));
            lines.push(...wrapTextWithAnsi(entry.answer, width));
            lines.push(
                this.theme.fg(
                    "muted",
                    `旁 in/out ${entry.usage.input}/${entry.usage.output} | ${entry.sessionFile ?? "无独立 JSONL"}`,
                ),
            );
            lines.push("");
        }

        return lines;
    }

    /**
     * 浮层不会自动清屏，每行必须铺满背景色，
     * 否则下面的主对话文字会从行尾透出来。
     */
    private paint(text: string, width: number): string {
        return this.theme.bg("customMessageBg", truncateToWidth(text, width, "", true));
    }

    render(width: number): string[] {
        const lines = this.buildLines(width);
        const rows = this.viewportRows();
        this.maxOffset = Math.max(0, lines.length - rows);
        this.offset = Math.min(this.offset, this.maxOffset);

        const visible = lines.slice(this.offset, this.offset + rows);
        const position =
            lines.length > rows
                ? `${this.offset + 1}-${Math.min(lines.length, this.offset + rows)}/${lines.length}`
                : "全部";

        const header = this.theme.fg(
            "accent",
            `[BTW] ${formatUsage("主", this.mainUsage)} | ${formatUsage("旁", sumEntryUsage(this.entries))}`,
        );

        return [
            this.paint(header, width),
            this.paint("", width),
            ...visible.map((line) => this.paint(line, width)),
            this.paint("", width),
            this.paint(
                this.theme.fg(
                    "dim",
                    `Up/Down 滚动  PgUp/PgDn 翻页  m 合并最后一条  Esc 关闭  (${position})`,
                ),
                width,
            ),
        ];
    }

    handleInput(data: string): void {
        if (matchesKey(data, "escape")) {
            this.done(null);
            return;
        }

        if (matchesKey(data, "m")) {
            this.done("merge");
            return;
        }

        const rows = this.viewportRows();
        let next = this.offset;

        if (matchesKey(data, "up")) {
            next -= 1;
        } else if (matchesKey(data, "down")) {
            next += 1;
        } else if (matchesKey(data, "pageUp")) {
            next -= rows;
        } else if (matchesKey(data, "pageDown")) {
            next += rows;
        } else if (matchesKey(data, "home")) {
            next = 0;
        } else if (matchesKey(data, "end")) {
            next = this.maxOffset;
        } else {
            return;
        }

        const clamped = Math.max(0, Math.min(this.maxOffset, next));
        if (clamped === this.offset) {
            return;
        }

        this.offset = clamped;
        this.tui.requestRender();
    }

    invalidate(): void {}
}

function sumEntryUsage(entries: BtwEntry[]): TokenUsage {
    const usage = emptyUsage();
    for (const entry of entries) {
        addUsage(usage, entry.usage);
    }
    return usage;
}

export default function btwExtension(pi: ExtensionAPI): void {
    const entries: BtwEntry[] = [];
    let running = 0;
    let lastError: string | undefined;
    let generation = 0;

    function sumMainUsage(ctx: ExtensionContext): TokenUsage {
        const usage = emptyUsage();
        for (const entry of ctx.sessionManager.getEntries()) {
            if (entry.type !== "message") {
                continue;
            }
            const message = entry.message;
            if (message.role !== "assistant") {
                continue;
            }
            addUsage(usage, {
                input: message.usage.input,
                output: message.usage.output,
            });
        }
        return usage;
    }

    function tokenLine(ctx: ExtensionContext): string {
        return `${formatUsage("主会话", sumMainUsage(ctx))} | ${formatUsage("旁路", sumEntryUsage(entries))}`;
    }

    function updateStatus(ctx: ExtensionContext): void {
        if (running > 0) {
            ctx.ui.setStatus("btw", ctx.ui.theme.fg("accent", "[BTW] 旁路思考中..."));
        } else {
            ctx.ui.setStatus("btw", undefined);
        }
    }

    function showWidget(ctx: ExtensionContext): void {
        const last = entries[entries.length - 1];

        if (!last) {
            if (lastError) {
                ctx.ui.setWidget("btw", [ctx.ui.theme.fg("warning", lastError)]);
            } else {
                ctx.ui.setWidget("btw", undefined);
            }
            return;
        }

        const main = sumMainUsage(ctx);
        const answerLines = wrapTextWithAnsi(last.answer, 80).slice(0, WIDGET_ANSWER_LINES);
        const lines = [
            ctx.ui.theme.fg(
                "accent",
                `[BTW] ${formatUsage("主", main)} | ${formatUsage("旁", sumEntryUsage(entries))}`,
            ),
            ctx.ui.theme.fg("muted", `Q: ${last.question}`),
            ...answerLines,
        ];

        if (lastError) {
            lines.push(ctx.ui.theme.fg("warning", lastError));
        }

        lines.push(ctx.ui.theme.fg("dim", "/btw panel 查看全部，/btw merge 合并回主会话"));
        ctx.ui.setWidget("btw", lines);
    }

    /**
     * 找到当前可用的 pi CLI。优先使用仓库构建产物，
     * 这样源码启动时也不会把 TS 入口交给子进程。
     */
    function getCliPath(ctx: ExtensionContext): string {
        const built = join(ctx.cwd, "packages", "coding-agent", "dist", "cli.js");
        if (existsSync(built)) {
            return built;
        }
        return process.argv[1] ?? "pi";
    }

    function findSessionFile(dir: string): string | null {
        try {
            const files = readdirSync(dir)
                .filter((name) => name.endsWith(".jsonl"))
                .map((name) => join(dir, name))
                .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
            return files[0] ?? null;
        } catch {
            return null;
        }
    }

    /**
     * 解析子进程的 JSONL 输出。只取 assistant 的 turn_end，
     * 最后一轮有文本的回复是最终答案。
     */
    function parseBtwOutput(stdout: string): {
        answer: string;
        usage: TokenUsage;
        error: string | null;
    } {
        let answer = "";
        let error: string | null = null;
        const usage = emptyUsage();

        for (const line of stdout.split("\n")) {
            if (!line.trim()) {
                continue;
            }

            let record: unknown;
            try {
                record = JSON.parse(line);
            } catch {
                continue;
            }

            if (!isRecord(record) || record.type !== "turn_end") {
                continue;
            }

            const message = record.message;
            if (!isRecord(message) || message.role !== "assistant") {
                continue;
            }

            const content = message.content;
            if (Array.isArray(content)) {
                const text = content
                    .filter(
                        (item): item is { type: "text"; text: string } =>
                            isRecord(item) &&
                            item.type === "text" &&
                            typeof item.text === "string",
                    )
                    .map((item) => item.text)
                    .join("\n")
                    .trim();

                if (text) {
                    answer = text;
                }
            }

            if (message.stopReason === "error" && typeof message.errorMessage === "string") {
                error = message.errorMessage;
            }

            const value = message.usage;
            if (isRecord(value)) {
                if (typeof value.input === "number") {
                    usage.input += value.input;
                }
                if (typeof value.output === "number") {
                    usage.output += value.output;
                }
            }
        }

        return { answer, usage, error };
    }

    function isRateLimited(message: string): boolean {
        return /rate.?limit|429|quota|too many requests|limit exceeded/i.test(message);
    }

    async function runBtw(question: string, ctx: ExtensionContext): Promise<void> {
        const startedGeneration = generation;
        running += 1;
        updateStatus(ctx);

        const sessionDir = mkdtempSync(join(tmpdir(), "pi-btw-"));

        try {
            const result = await pi.exec(
                process.execPath,
                [
                    getCliPath(ctx),
                    "-p",
                    "--mode",
                    "json",
                    "--session-dir",
                    sessionDir,
                    "--no-extensions",
                    "--no-skills",
                    "--no-prompt-templates",
                    "--no-mcp",
                    "--no-context-files",
                    "--name",
                    `btw-${Date.now()}`,
                    "--",
                    question,
                ],
                { cwd: ctx.cwd, timeout: BTW_TIMEOUT_MS },
            );

            const parsed = parseBtwOutput(result.stdout);
            if (parsed.error) {
                throw new Error(parsed.error);
            }
            if (!parsed.answer) {
                const detail = result.stderr.trim().slice(0, 300);
                throw new Error(detail || `旁路进程退出码 ${result.code}`);
            }

            if (startedGeneration !== generation) {
                return;
            }

            entries.push({
                question,
                answer: parsed.answer,
                usage: parsed.usage,
                sessionFile: findSessionFile(sessionDir),
                createdAt: Date.now(),
            });
            lastError = undefined;
            showWidget(ctx);
            ctx.ui.notify(
                `旁路回答完成（in ${parsed.usage.input} / out ${parsed.usage.output} tokens）`,
                "info",
            );
        } catch (error) {
            if (startedGeneration !== generation) {
                return;
            }

            const message = error instanceof Error ? error.message : String(error);
            lastError = isRateLimited(message)
                ? "旁路被模型限流，请稍后再试；主任务不受影响"
                : `旁路请求失败：${message.slice(0, 300)}`;
            showWidget(ctx);
            ctx.ui.notify(lastError, "warning");
        } finally {
            running -= 1;
            if (startedGeneration === generation) {
                updateStatus(ctx);
            }
        }
    }

    function mergeLast(ctx: ExtensionContext): void {
        const last = entries[entries.length - 1];
        if (!last) {
            ctx.ui.notify("没有可合并的旁路回答，先使用 /btw <问题>", "warning");
            return;
        }

        pi.sendMessage({
            customType: "btw-answer",
            content: `[BTW 合并]\n问题：${last.question}\n回答：${last.answer}`,
            display: true,
        });

        ctx.ui.notify("已把最后一条旁路回答合并回主会话", "info");
    }

    async function openPanel(ctx: ExtensionContext): Promise<void> {
        if (entries.length === 0) {
            ctx.ui.notify("还没有旁路对话，先使用 /btw <问题>", "info");
            return;
        }

        if (ctx.mode !== "tui") {
            ctx.ui.notify(tokenLine(ctx), "info");
            return;
        }

        const mainUsage = sumMainUsage(ctx);
        const result = await ctx.ui.custom<string | null>(
            (tui, theme, _keybindings, done) => {
                return new BtwPanel(tui, theme, entries, mainUsage, done);
            },
            {
                overlay: true,
                overlayOptions: {
                    anchor: "center",
                    width: "80%",
                    maxHeight: "60%",
                    margin: 1,
                },
            },
        );

        if (result === "merge") {
            mergeLast(ctx);
        }
    }

    pi.registerCommand("btw", {
        description:
            "旁路对话：/btw <问题>、/btw panel、/btw merge、/btw tokens、/btw clear",

        handler: async (args, ctx) => {
            const input = args.trim();

            if (input === "panel") {
                await openPanel(ctx);
                return;
            }

            if (input === "merge") {
                mergeLast(ctx);
                return;
            }

            if (input === "tokens") {
                showWidget(ctx);
                ctx.ui.notify(tokenLine(ctx), "info");
                return;
            }

            if (input === "clear") {
                entries.length = 0;
                lastError = undefined;
                showWidget(ctx);
                ctx.ui.notify("已清空旁路记录，主会话未受影响", "info");
                return;
            }

            if (!input) {
                ctx.ui.notify(
                    "用法：/btw <问题>、/btw panel、/btw merge、/btw tokens、/btw clear",
                    "info",
                );
                return;
            }

            // 不 await：旁路子进程运行时，主任务和输入都继续可用。
            void runBtw(input, ctx);
        },
    });

    pi.registerShortcut(Key.ctrlAlt("b"), {
        description: "旁路提问（独立会话，不污染主上下文）",
        handler: async (ctx) => {
            if (ctx.mode !== "tui") {
                ctx.ui.notify("旁路快捷键需要交互模式", "warning");
                return;
            }

            const question = await ctx.ui.input(
                "BTW 旁路提问",
                "输入问题；回答只进入旁路，不进入主会话",
            );
            const trimmed = question?.trim();
            if (trimmed) {
                void runBtw(trimmed, ctx);
            }
        },
    });

    // /new、/fork、/resume、/reload 时清掉旁路 UI 和内存历史。
    pi.on("session_start", (_event, ctx) => {
        generation += 1;
        entries.length = 0;
        lastError = undefined;
        ctx.ui.setWidget("btw", undefined);
        ctx.ui.setStatus("btw", undefined);
    });
}
