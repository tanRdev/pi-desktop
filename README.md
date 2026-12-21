<!-- prettier-ignore -->
<div align="center">

<img src="docs/assets/logo.svg" alt="Pi Desktop" height="80" />

<h1>Pi Desktop</h1>

<p>A native macOS desktop for the <a href="https://github.com/mariozechner/pi-coding-agent">Pi</a> coding agent—repos, worktrees, terminals, and chat in one place.</p>

<p>
  <a href="https://www.electronjs.org"><img src="https://img.shields.io/badge/Electron-41-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://github.com/tanRdev/pi-desktop/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanRdev/pi-desktop/ci.yml?branch=main&style=flat-square&label=CI" alt="CI"></a>
  <a href="https://github.com/tanRdev/pi-desktop/releases"><img src="https://img.shields.io/github/v/release/tanRdev/pi-desktop?style=flat-square" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square" alt="License"></a>
</p>

<p><a href="#install">Install</a> · <a href="#quick-start">Quick start</a> · <a href="#features">Features</a> · <a href="#architecture">Architecture</a> · <a href="#development">Development</a> · <a href="#contributing">Contributing</a></p>

</div>

Pi Desktop includes Pi for chat. Sign in once to use your Pi accounts across threads. Each thread keeps its own conversation.

## Install

You need a Mac with Apple silicon.

1. Download `Pi-Desktop-<version>-arm64.dmg` from the [latest release](https://github.com/tanRdev/pi-desktop/releases/latest), open it, and drag **Pi Desktop** into Applications.
2. If macOS blocks a build without a Developer ID signature, run this in Terminal after installing it:

   ```bash
   xattr -dr com.apple.quarantine "/Applications/Pi Desktop.app"
   ```

3. Open Pi Desktop, add a repository and sign in above the message box.

Open **Settings → Updates** to see which update method your build supports. For manual updates, repeat the installation steps. Developer ID builds support background downloads with your consent. Downloaded updates install when you quit.

### Existing installations

Pi Desktop reads existing Pi accounts and conversations. Updating the system `pi` command no longer changes the default chat runtime. Package management still uses the system command. Set `PI_CLI_PATH` to an absolute executable path to override the bundled runtime. Set `PI_DESKTOP_AGENT_MODE=mock` for simulated replies.

### From source

```bash
git clone https://github.com/tanRdev/pi-desktop.git
cd pi-desktop
bun install
bun run build
bun run --filter @pi-desktop/desktop dist:mac   # optional packaged build
```

**Requirements:** macOS 12+, Bun 1.3+, Node.js 24.13.1+. After Electron upgrades, run `bun install` so native modules (e.g. `node-pty`) rebuild.

## Quick start

```bash
bun install
bun run build
bun run dev
```

Add a repository and open a thread. To try the interface without sending prompts to a provider, use `PI_DESKTOP_AGENT_MODE=mock bun run dev`.

## Features

- Manage Git repositories and worktrees with an integrated terminal.
- Chat with Pi and review file changes in the workspace.
- Reopen the selected thread and resume unsent text drafts.
- Browse and install Pi packages with the optional system CLI.

## Architecture

Monorepo with a hard Electron security boundary:

```
pi-desktop/
├── apps/desktop/          # Electron main, preload, React renderer
└── packages/
    ├── contracts/         # IPC channels + Effect Schema (single source of truth)
    ├── shared/            # Domain models and shared utilities
    ├── agent-host/        # Mock / CLI / SDK agent runtimes
    ├── shell-model/       # Pure shell + agent-feed state
    └── ui/                # Geist tokens, glass shell, shared primitives
```

- **Main** owns catalogs (versioned JSON persistence), git, terminals, windows, and the agent-host process.
- **Preload** exposes a typed Contracts client via `contextBridge`—no Node in the renderer.
- **Renderer** is React 19 + Zustand + Tailwind; all native work goes through IPC.
- **Agent host** runs in an isolated session-server child; context switches cancel stale setups so only the latest thread wins.

## Development

| Command | Purpose |
|---------|---------|
| `bun install` | Install deps, hooks, native rebuild |
| `bun run dev` | Electron + hot reload |
| `bun run build` | Build all workspaces |
| `bun run lint` | Biome |
| `bun run typecheck` | Typecheck all workspaces |
| `bun run test` | Vitest (unit + integration) |
| `bun run test:e2e` | Send a simulated prompt and reopen saved history with bundled Pi |
| `bun run lint:contracts` | IPC Contract coverage gate |

```bash
# Packaged macOS build
bun run release:mac
PI_DESKTOP_E2E_EXECUTABLE="$PWD/dist/release/mac-arm64/Pi Desktop.app/Contents/MacOS/Pi Desktop" bun run test:e2e
# → dist/release/Pi Desktop-<version>-arm64.{dmg,zip}
```

Pre-commit hooks live in `.githooks/` and are wired by `prepare` on install.

## Contributing

MIT-licensed. [Issues](https://github.com/tanRdev/pi-desktop/issues) and PRs welcome.

1. Fork and branch from `main`
2. Keep changes focused; add tests where they earn their keep
3. Run `bun run lint && bun run typecheck && bun run test` before opening a PR

## License

[MIT](LICENSE)
