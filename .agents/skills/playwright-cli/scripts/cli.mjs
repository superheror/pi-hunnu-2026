import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const require = createRequire(import.meta.url);
const timeout = 5_000;
const actions = new Set(["open", "fill", "click", "text", "assert", "screenshot"]);
const installPackage = "npm ci --ignore-scripts --prefix .agents/skills/playwright-cli";
const installBrowser = "npm exec --prefix .agents/skills/playwright-cli -- playwright install chromium";

function loadChromium() {
	try {
		return require("playwright").chromium;
	} catch (error) {
		if (error.code !== "MODULE_NOT_FOUND") throw error;
		throw new Error(`Playwright is missing. Run: ${installPackage}`);
	}
}

function validateStep(step) {
	if (!step || !actions.has(step.action)) throw new Error("Unknown action.");
	const fields = {
		open: ["url"], fill: ["selector", "env"], click: ["selector"],
		text: ["selector"], assert: ["selector", "contains"], screenshot: ["path"],
	}[step.action];
	for (const field of fields) {
		if (typeof step[field] !== "string" || !step[field].trim()) {
			throw new Error(`${step.action}: ${field} is required.`);
		}
	}
	if (step.action === "open") {
		const url = new URL(step.url);
		if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
			throw new Error("Use an HTTP(S) URL without embedded credentials.");
		}
	}
	if (step.action === "fill" && !process.env[step.env]) {
		throw new Error("fill: the configured environment variable is empty or missing.");
	}
}

async function runStep(page, step) {
	const { action } = step;
	switch (action) {
		case "open": {
			const response = await page.goto(step.url, { waitUntil: "domcontentloaded" });
			const status = response?.status();
			if (status >= 400) throw new Error(`HTTP ${status}`);
			return { action, status };
		}
		case "fill":
			await page.locator(step.selector).fill(process.env[step.env]);
			return { action };
		case "click":
			await page.locator(step.selector).click();
			return { action };
		case "text":
			return { action, text: await page.locator(step.selector).innerText() };
		case "assert":
			await page.locator(step.selector).filter({ hasText: step.contains }).waitFor({ state: "visible" });
			return { action, matched: true };
		case "screenshot": {
			const path = resolve(step.path);
			await page.screenshot({ path, fullPage: true });
			return { action, path };
		}
	}
}

async function launchBrowser(options) {
	try {
		return await loadChromium().launch(options);
	} catch (error) {
		if (String(error.message).includes("Executable doesn't exist")) {
			throw new Error(`Chromium is missing. Run: ${installBrowser}`);
		}
		if (String(error.message).includes("Host system is missing dependencies")) {
			throw new Error(`Browser system libraries are missing. Run: ${installBrowser} --with-deps`);
		}
		throw error;
	}
}

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			headed: { type: "boolean" },
			"storage-state": { type: "string" },
			"executable-path": { type: "string" },
		},
	});
	const [command, path] = positionals;
	if ((command !== "run" && command !== "check") || (command === "run" && !path)
		|| positionals.length !== (command === "run" ? 2 : 1)) {
		throw new Error("Usage: cli.mjs check | run <steps.json> [--headed] [--storage-state <file>] [--executable-path <file>]");
	}
	const steps = command === "run" ? JSON.parse(await readFile(path, "utf8")) : [];
	if (!Array.isArray(steps) || (command === "run" && steps[0]?.action !== "open")) {
		throw new Error("The step list must start with open.");
	}
	steps.forEach(validateStep);
	const browser = await launchBrowser({
		headless: !values.headed,
		executablePath: values["executable-path"],
		timeout,
	});
	try {
		if (command === "check") return { ok: true, browser: browser.version() };
		const context = await browser.newContext({ storageState: values["storage-state"] });
		const page = await context.newPage();
		page.setDefaultTimeout(timeout);
		const completed = [];
		for (const [index, step] of steps.entries()) {
			try {
				completed.push(await runStep(page, step));
			} catch (error) {
				// Playwright traces can include values entered into login fields.
				const reason = error.name === "TimeoutError"
					? `timed out after ${timeout} ms`
					: /^HTTP \d{3}$/.test(error.message) ? error.message : "action failed";
				return { ok: false, steps: completed, error: `Step ${index + 1} (${step.action}): ${reason}.` };
			}
		}
		return { ok: true, steps: completed };
	} finally {
		await browser.close();
	}
}

try {
	const result = await main();
	console.log(JSON.stringify(result));
	if (!result.ok) process.exitCode = 1;
} catch (error) {
	console.log(JSON.stringify({ ok: false, error: error.message }));
	process.exitCode = 1;
}
