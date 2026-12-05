---
name: playwright-cli
description: Open a web page in Chromium, fill and click controls, read or assert visible DOM text, and capture screenshots. Use for browser tasks such as checking a JavaScript-rendered local demo or walking through an authorized login.
---

# Playwright CLI

Run these commands from the repository root to install the pinned dependencies and Chromium.

```sh
npm ci --ignore-scripts --prefix .agents/skills/playwright-cli
npm exec --prefix .agents/skills/playwright-cli -- playwright install chromium
node .agents/skills/playwright-cli/scripts/cli.mjs check
```

On Linux, use `playwright install chromium --with-deps` if the browser reports missing system libraries. On a host with a compatible Chromium executable, pass `--executable-path <file>` to `check` and `run`. If Chromium is unavailable, report the setup error. Static HTML can still be read separately, but it cannot verify a click or rendered DOM.

When asked to operate the browser, write a JSON array in the current project and run it once with `node .agents/skills/playwright-cli/scripts/cli.mjs run <steps.json>`. One invocation keeps the same page and browser context for all actions. Add `--headed` to show the browser or `--storage-state <file>` to seed it from a private Playwright state file. Ordinary runs start a fresh context.

```json
[
  { "action": "open", "url": "http://localhost:3000" },
  { "action": "fill", "selector": "#username", "env": "DEMO_USERNAME" },
  { "action": "fill", "selector": "#password", "env": "DEMO_PASSWORD" },
  { "action": "click", "selector": "#login" },
  { "action": "assert", "selector": "#checkout", "contains": "Checkout" },
  { "action": "text", "selector": "#checkout" },
  { "action": "screenshot", "path": "checkout.png" }
]
```

Adapt the URL, selectors, and expected text to the user's page. Each action is limited to five seconds. The runner returns JSON with completed actions and the failed step, if any. Report the assertion result and actual screenshot path. Credentials for `fill` come from preconfigured environment variables. Keep their values and storage-state files out of plans, logs, commits, and screenshots.
