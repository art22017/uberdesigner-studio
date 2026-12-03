# uberdesigner studio — Codex fork

A local visual editor for supported websites, adapted from [uberdesigner studio](https://github.com/bogdan239/uberdesigner-studio) to run changes through Codex CLI. It maps the site's sections as layers and offers direct editing, history, and AI changes.

## Requirements

- Node.js 23.6 or newer and Git.
- Codex CLI installed and signed in: `npm install -g @openai/codex`, then `codex login`. Verify with `codex --version` and `codex login status`.
- A supported site: static HTML/CSS/JS or Vite + React + TypeScript. Next.js and other frameworks are not currently supported.

## Install the skill

In PowerShell:

```powershell
git clone -b codex-port https://github.com/art22017/uberdesigner-studio.git "$HOME/.codex/skills/uberdesigner-studio"
```

Restart Codex so it discovers the skill. Open your site's folder with Codex, then ask: **Set up uberdesigner studio for this website using the uberdesigner-studio skill.** Codex will inspect the project, create its map, install the editor and provide the local address. The skill is for installing the editor into a website; cloning this repository alone does not start a site.

To use it in [bb](https://getbb.app/), open the site's folder in bb, choose Codex as the agent and make the same request. The editor uses the Codex CLI on the machine that runs the site server. This is not a native bb plugin.

## Current limitation

The whole-site mode requires a working Codex workspace-write sandbox. On the Windows development machine used for this fork, the sandbox runtime provisioning service was unavailable; the whole-site run could not edit files. Part changes were tested with the real Codex CLI, and server editing and history were tested with a mock CLI. Treat whole-site mode as experimental until it has been verified on your machine.

## How AI changes work

A part change sends the selected code and instructions to a separate `codex exec` process and applies its structured response. A whole-site change runs Codex with workspace-write sandbox access. Codex uses its configured default model and account; the effort selector is sent to Codex. The original Claude-specific spending limit is not available in this fork. Review changes and use History to restore them if needed.

The original Claude benchmark does not establish token savings for Codex. Your Codex configuration and enabled integrations can affect how a run behaves. Direct editing does not require Codex.

## Development

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build:panel
```

The project retains its upstream AGPL-3.0 license; see LICENSE and NOTICE.md.
