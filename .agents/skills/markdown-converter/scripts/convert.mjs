import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const script = fileURLToPath(new URL("./convert.py", import.meta.url));
const python = process.env.PI_CONVERTER_PYTHON || (process.platform === "win32" ? "python" : "python3");
const result = spawnSync(python, [script, ...args], { stdio: "inherit", windowsHide: true, timeout: 120_000 });

if (result.status === null) {
	const error = result.error?.code === "ENOENT"
		? "Python 3.10+ is required. Install Python or set PI_CONVERTER_PYTHON to its executable."
		: result.error?.code === "ETIMEDOUT" ? "Conversion timed out after 120 seconds." : "The converter process stopped.";
	console.log(JSON.stringify({ ok: false, error }));
}
process.exitCode = result.status ?? 1;
