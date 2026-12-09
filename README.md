# pi-hunnu-2026

《系统分析与设计》实践课 6 小组仓库。基于 [Pi](https://github.com/earendil-works/pi) 源码，分析 Pi 已有的扩展、skill 与工具能力，按“缺口分析 → 需求设计 → 扩展实现 → 集成验收”的流程，完成 6 项插件能力和 2 个 skill，并在同一个 Pi 会话中做集成测试。

本仓库不修改 Pi 核心：能装现成包的就装包，需要新能力的写项目级扩展或 skill；上游源码、构建与开发命令保留在文末折叠区。

## 项目目标

- 先核对原版能力，避免把已有功能重做一遍（S2 的 MCP 就是例子：内置协议层保留，只补管理面）。
- 用项目级配置、扩展和 skill 落地，保证换机器后执行 `/reload` 仍可复现。
- 每项都有可演示的触发方式、可见效果和截图证据；最后 8 项同装，做 S9 集成验收。

## 交付内容

| 编号 | 能力 | 实现方式 | 位置 |
|---|---|---|---|
| S1 | sub-agents 并行子代理 | `pi-subagents@0.90.0` | `.pi/settings.json` |
| S2 | MCP 管理面 | `pi-mcp-adapter@7.0.1` | `.pi/settings.json`、`.mcp.json` |
| S3 | btw 旁路对话 | 项目扩展 | `.pi/extensions/btw/` |
| S4 | plan mode | 项目扩展 | `.pi/extensions/plan/` |
| S5 | goal 多轮目标 | 项目扩展 | `.pi/extensions/goal/` |
| S6 | dynamic workflows | 项目扩展 | `.pi/extensions/workflows/` |
| S7 | playwright-cli 浏览器自动化 | skill | `.agents/skills/playwright-cli/` |
| S8 | markdown-converter 文档转换 | skill | `.agents/skills/markdown-converter/` |

## 小组成员与分工

| 成员 | 个人分支 | 主要负责 | 代码/配置落点 | 任务 Issue | PR |
|---|---|---|---|---|---|
| 张家尧A | `zhangjiayao-A` | 基线取证、S1 sub-agents、S2 MCP 增强、06 文档汇总 | `.pi/settings.json`、`.mcp.json`、`doc/06-*.md` | [#2](https://github.com/superheror/pi-hunnu-2026/issues/2)、[#7](https://github.com/superheror/pi-hunnu-2026/issues/7)、[#8](https://github.com/superheror/pi-hunnu-2026/issues/8) | [#1](https://github.com/superheror/pi-hunnu-2026/pull/1)、[#9](https://github.com/superheror/pi-hunnu-2026/pull/9) |
| 郭夏琪B | `guoxiaqi-B` | S3 btw 旁路对话、S4 plan mode | `.pi/extensions/btw/`、`.pi/extensions/plan/` | [#12](https://github.com/superheror/pi-hunnu-2026/issues/12)、[#13](https://github.com/superheror/pi-hunnu-2026/issues/13) | [#14](https://github.com/superheror/pi-hunnu-2026/pull/14) |
| 周丽C | `zhouli-C` | S5 goal 多轮目标、S6 dynamic workflows、扩展入口整合 | `.pi/extensions/goal/`、`.pi/extensions/workflows/`、`.pi/extensions/index.ts` | [#6](https://github.com/superheror/pi-hunnu-2026/issues/6)、[#10](https://github.com/superheror/pi-hunnu-2026/issues/10) | [#11](https://github.com/superheror/pi-hunnu-2026/pull/11) |
| 阳凌杰D | `yanglingjie-D` | S7 playwright-cli、S8 markdown-converter、测试与文档 | `.agents/skills/playwright-cli/`、`.agents/skills/markdown-converter/`、`doc/` | [#3](https://github.com/superheror/pi-hunnu-2026/issues/3)、[#4](https://github.com/superheror/pi-hunnu-2026/issues/4) | [#5](https://github.com/superheror/pi-hunnu-2026/pull/5) |

S9 集成验收由全员在 `integration-test-S9` 分支完成，无单独任务 Issue；8 项同装、构建、冒烟、`/compact`、搜索与崩溃隔离的结果见过程记录 §11，共 15 张截图。

## 文档导航

| 文档 | 内容 | 建议读法 |
|---|---|---|
| [06-Pi-Agent-plugin-proposal.md](doc/06-Pi-Agent-plugin-proposal.md) | 需求设计：基线、场景表、实现思路、四人分工、验收标准与 M1–M11 实测索引 | 先读 §1–§2 看“原版有什么、还缺什么”，再读 §3–§4 看方案和分工，最后用 §7 对结果。 |
| [06-Process-Record.md](doc/06-Process-Record.md) | 过程证据：S1–S8 的命令、输出、截图，S9 集成验收 | 先看 §1 接力总表，再按需跳到 §3–§10；S9 直接看 §11；截图在 `doc/pictures/`。 |

## 快速开始

```bash
npm install --ignore-scripts
npm run build:offline
node packages/coding-agent/dist/cli.js
```

`build:offline` 不刷新 models.dev 模型目录，适合本仓库已带模型数据的场景；需要更新模型目录时再用 `npm run build`。进入 TUI 后先 `/reload`，再用 `/btw`、`/plan`、`/goal`、`/flow`、`/mcp` 验证。

## 上游项目

- 上游仓库：[earendil-works/pi](https://github.com/earendil-works/pi)
- 上游文档：[pi.dev/docs](https://pi.dev/docs/latest)、[coding-agent docs](packages/coding-agent/docs)
- 本仓库是课程实践 fork，不是 Pi 官方仓库；上游 issue 请到上游反馈。

<details>
<summary>上游 Pi README（安装、包结构、开发命令）</summary>

# Pi

Pi is a minimal, extensible agent harness that you can make your own.

Adapt Pi to your workflows, not the other way around. Customize Pi with [extensions](packages/coding-agent/docs/extensions.md), [skills](packages/coding-agent/docs/skills.md), [prompt templates](packages/coding-agent/docs/prompt-templates.md), and [themes](packages/coding-agent/docs/themes.md). Bundle them as [Pi packages](packages/coding-agent/docs/packages.md) and share via npm or git.

Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way.

Use Pi [interactively](packages/coding-agent/docs/usage.md), automate it in [print or JSON mode](packages/coding-agent/docs/cli.md), control it over [RPC](packages/coding-agent/docs/rpc.md), or build apps with the [Pi TypeScript SDK](packages/coding-agent/docs/sdk.md). See [OpenClaw](https://github.com/OpenClaw/OpenClaw) for a real-world integration.

## Getting started

Install the command-line interface:

```bash
curl -fsSL https://pi.dev/install.sh | sh
```

On Windows:

```shell
powershell -c "irm https://pi.dev/install.ps1 | iex"
```

The installer pins all dependencies and updates Pi with `pi update`. Alternatively, install directly with npm, which does not pin transitive dependencies:

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
```

Pi requires Node.js 22.19 or newer. The macOS, Linux, and Windows installers can install it if needed. Pi does not require dependency lifecycle scripts for a normal npm installation.

Start Pi in the directory where you want it to work:

```bash
cd /path/to/project
pi
```

For a built-in AI provider, run `/login` inside Pi to connect a subscription or API key. Then give Pi a task.

See the [documentation](https://pi.dev/docs/latest) for full setup and usage instructions, or [visit pi.dev](https://pi.dev) for demos.

## Run with Nix

```bash
nix run github:earendil-works/pi/stable
```

`stable` points at the latest release. Install it with `nix profile add github:earendil-works/pi/stable` and update with `nix profile upgrade pi`. Use a release tag such as `github:earendil-works/pi/v1.0.0` to pin a version, or `github:earendil-works/pi` for unreleased changes on `main`. Nix builds Pi from source.

Supports ARM64 and x86-64 on Linux and macOS. Use `nix build .` or `nix run .` to build or run your checkout.

Nix builds are offline, so the bundled model data comes from a pi.dev model catalog revision pinned in `nix/model-catalog.json`. At runtime, Pi still overlays newer catalog data from pi.dev as usual. The Nix workflow replaces the pin on `main` when it no longer matches the checkout, for example after a provider is added or gains a new model type. To refresh it by hand:

```bash
npm run update:model-catalog-pin
```

## Packages

This monorepo contains the Pi CLI and its supporting libraries.

| Package | Description |
|---------|-------------|
| **[@earendil-works/chord](packages/chord)** | Object runtime for apps across processes: contracts, documents, a store, links, plugins with hot reload, HTTP, workers, web and terminal clients |
| **[@earendil-works/pi-telemetry](packages/telemetry)** | Vendor-neutral telemetry contracts, reference adapter, conformance tests, and typed schemas |
| **[@earendil-works/pi-ai](packages/ai)** | Unified multi-provider LLM API (OpenAI, Anthropic, Google, etc.) |
| **[@earendil-works/pi-durable](packages/durable)** | Durable conversation, task, and document runtime |
| **[@earendil-works/pi-agent-core](packages/agent)** | Agent runtime with tool calling and state management |
| **[@earendil-works/pi-coding-agent](packages/coding-agent)** | Interactive coding agent CLI |
| **[@earendil-works/pi-tui](packages/tui)** | Terminal UI library with differential rendering |

For Slack/chat automation and workflows see [earendil-works/pi-chat](https://github.com/earendil-works/pi-chat).

## Permissions & Containerization

Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default, it runs with the permissions of the user and process that launched it.

If you need stronger boundaries, containerize or sandbox Pi. See [packages/coding-agent/docs/containerization.md](packages/coding-agent/docs/containerization.md) for three patterns:

- **Gondolin extension**: keep `pi` and provider auth on the host while routing built-in tools and `!` commands into a local Linux micro-VM.
- **Plain Docker**: run the whole `pi` process in a local container for simple isolation.
- **OpenShell**: run the whole `pi` process in a policy-controlled sandbox.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and [AGENTS.md](AGENTS.md) for project-specific rules (for both humans and agents).  Longer term plans for Pi can also be found in [RFCs](https://rfc.earendil.com/keyword/pi).

## Development

```bash
npm install --ignore-scripts  # Install all dependencies without running lifecycle scripts
npm run build         # Refresh model data, then build all packages
npm run build:offline # Rebuild using existing model data without network access
npm run check         # Lint, format, and type check
./test.sh            # Run tests (skips LLM-dependent tests without API keys)
./pi-test.sh         # Run pi from sources (can be run from any directory)
```

### Using local packages outside the monorepo

Build every public package into one coherent local artifact set:

```bash
npm run pack:packages -- --out .artifacts/pi-packages
```

This refreshes model data before building `pi-ai`. To avoid network access when
model data is already hydrated, pass `--offline-model-data`.

Then configure an external project to consume one package and resolve all of
its Pi dependencies from the same artifact set. npm is the default:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/pi-packages/manifest.json \
  --consumer ../my-project \
  --package @earendil-works/pi-durable \
  --package @earendil-works/pi-agent-core
cd ../my-project
npm install --ignore-scripts
```

For a pnpm project, point `--consumer` at the workspace root:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/pi-packages/manifest.json \
  --consumer ../my-project \
  --package @earendil-works/pi-agent-core \
  --package-manager pnpm
cd ../my-project
pnpm install --ignore-scripts
```

Repeat `--package` for each direct dependency. The command updates the
consumer's `package.json` with content-addressed local `file:` references. It
writes transitive overrides to `package.json` for npm or `pnpm-workspace.yaml`
for pnpm. Keep the artifact directory available while installing or updating
the consumer. Re-run both commands after changing Pi source.

## Building standalone binaries from release source

GitHub releases include a versioned source archive covered by the release's `SHA256SUMS` file. Extract it and run the same build script used for the official standalone binaries:

```bash
VERSION="<release-version>"
tar -xzf "pi-${VERSION}-source.tar.gz"
cd "pi-${VERSION}"
./scripts/build-binaries.sh --offline-model-data --platform linux-x64 --out "$PWD/out"
```

The archive includes release model data and native prebuilds. `--offline-model-data` uses that model data without refreshing provider catalogs. The script installs dependencies and builds the executable with its runtime assets; pass `--skip-install` if dependencies are already provided.

## Supply-chain hardening

We treat npm dependency changes as reviewed code changes.

- Direct external dependencies are pinned to exact versions. Internal workspace packages remain version-ranged.
- `.npmrc` sets `save-exact=true` and `min-release-age=2` to avoid same-day dependency releases during npm resolution.
- `package-lock.json` is the dependency ground truth. Pre-commit blocks accidental lockfile commits unless `PI_ALLOW_LOCKFILE_CHANGE=1` is set.
- `npm run check` verifies pinned direct deps, native TypeScript import compatibility, and the generated coding-agent install lock.
- The pi.dev installer installs from `packages/coding-agent/install-lock/`, generated from the root lockfile, to pin transitive deps. The npm package does not pin transitive deps.
- Local release smoke tests and npm publication use the same tarball packer; npm publishes the validated tarballs rather than repacking workspace directories.
- Local release installs, documented npm installs, and `pi update --self` use `--ignore-scripts` where supported.
- CI installs with `npm ci --ignore-scripts`, and a scheduled GitHub workflow runs `npm audit --omit=dev` plus `npm audit signatures --omit=dev`.
- Install lock generation has an explicit allowlist for dependency lifecycle scripts; new lifecycle-script deps fail checks until reviewed.

## Share your OSS coding agent sessions

If you use Pi or other coding agents for open source work, please share your sessions.

Public OSS session data helps improve coding agents with real-world tasks, tool use, failures, and fixes instead of toy benchmarks.

For the full explanation, see [this post on X](https://x.com/badlogicgames/status/2037811643774652911).

To publish sessions, use [`badlogic/pi-share-hf`](https://github.com/badlogic/pi-share-hf). Read its README.md for setup instructions. All you need is a Hugging Face account, the Hugging Face CLI, and `pi-share-hf`.

You can also watch [this video](https://x.com/badlogicgames/status/2041151967695634619), where I show how I publish my `pi-mono` sessions.

I regularly publish my own `pi-mono` work sessions here:

- [badlogicgames/pi-mono on Hugging Face](https://huggingface.co/datasets/badlogicgames/pi-mono)

</details>

## License

MIT

<p align="center">
  <a href="https://pi.dev">pi.dev</a> domain graciously donated by
  <br /><br />
  <a href="https://exe.dev"><img src="packages/coding-agent/docs/images/exy.png" alt="Exy mascot" width="48" /><br />exe.dev</a>
</p>
