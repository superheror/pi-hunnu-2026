import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerGoal } from "./goal/register.ts";
import { registerWorkflows } from "./workflows/register.ts";

export default function (pi: ExtensionAPI) {
	registerGoal(pi);
	registerWorkflows(pi);
}
