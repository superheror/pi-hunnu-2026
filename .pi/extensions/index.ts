import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import btwExtension from "./btw/index.ts";
import { registerGoal } from "./goal/register.ts";
import planExtension from "./plan/index.ts";
import { registerWorkflows } from "./workflows/register.ts";

export default function (pi: ExtensionAPI) {
	btwExtension(pi);
	planExtension(pi);
	registerGoal(pi);
	registerWorkflows(pi);
}
