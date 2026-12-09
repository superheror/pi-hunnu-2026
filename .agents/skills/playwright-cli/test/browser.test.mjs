import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../scripts/cli.mjs", import.meta.url));
const fixture = `<!doctype html><title>Local checkout demo</title>
<style>
  body { max-width: 520px; margin: 80px auto; padding: 0 30px; font: 20px system-ui; color: #183144; }
  main { font-size: 32px; font-weight: 700; }
</style>
<h1>Local checkout demo</h1>
<form id="form">
  <label>Demo account <input id="username"></label>
  <label>Demo password <input id="password" type="password"></label>
  <button id="login">Sign in</button>
</form>
<main id="checkout"></main>
<script>
  document.querySelector("#form").onsubmit = (event) => {
    event.preventDefault();
    if (document.querySelector("#username").value === "demo"
        && document.querySelector("#password").value === "demo-only") {
      document.querySelector("#form").remove();
      document.querySelector("#checkout").textContent = ["Check", "out ready"].join("");
    }
  };
</script>`;

function run(args, env = process.env) {
	return new Promise((resolve, reject) => {
		const browserPath = process.env.PI_TEST_CHROMIUM;
		const browserArgs = browserPath ? ["--executable-path", browserPath] : [];
		const child = spawn(process.execPath, [cli, ...args, ...browserArgs], { env });
		let output = "";
		child.stdout.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
		child.on("error", reject);
		child.on("close", (status) => {
			try {
				resolve({ status, result: JSON.parse(output) });
			} catch (error) {
				reject(error);
			}
		});
	});
}

test("one browser context signs in, asserts rendered text, and screenshots the checkout", async (t) => {
	const server = createServer((request, response) => {
		if (request.url === "/private") {
			const authorized = request.headers.cookie === "session=demo-state";
			response.writeHead(authorized ? 200 : 401, { "Content-Type": "text/html" });
			response.end(authorized ? '<main id="profile">Signed in</main>' : "Unauthorized");
			return;
		}
		response.writeHead(request.url === "/" ? 200 : 404, { "Content-Type": "text/html" });
		response.end(fixture);
	});
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	t.after(() => server.close());
	const url = `http://127.0.0.1:${server.address().port}`;
	const dir = await mkdtemp(join(tmpdir(), "pi-s7-"));
	t.after(() => rm(dir, { recursive: true, force: true }));
	const image = process.env.PI_TEST_CHECKOUT_PNG || join(dir, "checkout.png");
	const plan = join(dir, "steps.json");
	const steps = [
		{ action: "open", url },
		{ action: "fill", selector: "#username", env: "PI_TEST_USERNAME" },
		{ action: "fill", selector: "#password", env: "PI_TEST_PASSWORD" },
		{ action: "click", selector: "#login" },
		{ action: "assert", selector: "#checkout", contains: "Checkout ready" },
		{ action: "text", selector: "#checkout" },
		{ action: "screenshot", path: image },
	];
	assert.doesNotMatch(await (await fetch(url)).text(), /Checkout ready/);
	await writeFile(plan, JSON.stringify(steps));
	const result = await run(["run", plan], { ...process.env, PI_TEST_USERNAME: "demo", PI_TEST_PASSWORD: "demo-only" });
	assert.equal(result.status, 0, JSON.stringify(result.result));
	assert.deepEqual(result.result.steps.slice(-3), [
		{ action: "assert", matched: true },
		{ action: "text", text: "Checkout ready" },
		{ action: "screenshot", path: image },
	]);
	assert.equal((await readFile(image)).subarray(1, 4).toString(), "PNG");
	t.diagnostic(JSON.stringify(result.result));

	const state = join(dir, "state.json");
	await writeFile(state, JSON.stringify({
		origins: [],
		cookies: [{
			name: "session", value: "demo-state", domain: "127.0.0.1", path: "/",
			expires: -1, httpOnly: true, secure: false, sameSite: "Lax",
		}],
	}));
	await writeFile(plan, JSON.stringify([
		{ action: "open", url: `${url}/private` },
		{ action: "assert", selector: "#profile", contains: "Signed in" },
	]));
	const authenticated = await run(["run", plan, "--storage-state", state]);
	assert.equal(authenticated.status, 0, JSON.stringify(authenticated.result));
	assert.deepEqual(authenticated.result.steps.at(-1), { action: "assert", matched: true });
	t.diagnostic("storage state: Signed in");

	await writeFile(plan, JSON.stringify([{ action: "open", url: `${url}/missing` }]));
	const missing = await run(["run", plan]);
	assert.equal(missing.status, 1);
	assert.equal(missing.result.error, "Step 1 (open): HTTP 404.");
	t.diagnostic(missing.result.error);

	await writeFile(plan, JSON.stringify([{ action: "open", url }, { action: "click", selector: "#missing" }]));
	const timeout = await run(["run", plan]);
	assert.equal(timeout.status, 1);
	assert.equal(timeout.result.error, "Step 2 (click): timed out after 5000 ms.");
	t.diagnostic(timeout.result.error);
});
