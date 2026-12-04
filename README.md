# uberdesigner studio — Codex fork

A local visual editor for supported websites, adapted from [uberdesigner studio](https://github.com/bogdan239/uberdesigner-studio) to run changes through Codex CLI. It maps the site's sections as layers and offers direct editing, history, and AI changes.

## Requirements

- Node.js 23.6 or newer and Git.
- Codex CLI installed and signed in: `npm install -g @openai/codex`, then `codex login`. Verify with `codex --version` and `codex login status`.
- A supported site: static HTML/CSS/JS, Vite + React, or a custom static build configured with `inspector.build.json`. React JSX/Babel builds and other static builders can use the custom connector. Server-rendered frameworks still need a separate adapter.

## Install the skill

In PowerShell:

```powershell
git clone -b codex-port https://github.com/art22017/uberdesigner-studio.git "$HOME/.codex/skills/uberdesigner-studio"
```

Restart Codex so it discovers the skill. Open your site's folder with Codex, then ask: **Set up uberdesigner studio for this website using the uberdesigner-studio skill.** Codex will inspect the project, create its map, install the editor and provide the local address. The skill is for installing the editor into a website; cloning this repository alone does not start a site.

To use it in [bb](https://getbb.app/), open the site's folder in bb, choose Codex as the agent and make the same request. The editor uses the Codex CLI on the machine that runs the site server. This is not a native bb plugin.

## How AI changes work

A part change sends the selected code and instructions to a separate `codex exec` process and applies its structured response. A whole-site change runs Codex with unrestricted local access and no approval prompts. The model selector reads visible models and their supported reasoning efforts from the installed Codex model catalog. You can also use the model from Codex settings or enter an exact model ID. Model and effort selections are remembered in the browser. If the saved catalog is missing, open Codex to refresh it or enter a model ID manually. The original Claude-specific spending limit is not available in this fork. Review changes and use History to restore them if needed.

The original Claude benchmark does not establish token savings for Codex. Your Codex configuration and enabled integrations can affect how a run behaves. Direct editing does not require Codex.

## Development

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build:panel
```

The project retains its upstream AGPL-3.0 license; see LICENSE and NOTICE.md.

## Custom builds

See SKILL.md for the `inspector.build.json` format. Configure the actual executable and arguments, served output directory, source directories, build inputs and exclusions. In-place Babel builds are supported: exclude generated bundles and watch only original sources. The preview waits for a successful rebuild and returns build errors rather than serving an old bundle. Every AI part change also runs this build check. This connector does not implement framework-specific server rendering or backend APIs.
