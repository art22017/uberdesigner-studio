#!/bin/sh
# Check Codex and Node.js without spending tokens.
if ! command -v node >/dev/null 2>&1; then echo "NEXT Install Node.js 23.6 or newer"; exit 2; fi
if ! node -e 'const [major,minor]=process.versions.node.split(".").map(Number); process.exit(major > 23 || (major === 23 && minor >= 6) ? 0 : 1)' >/dev/null 2>&1; then echo "NEXT Upgrade Node.js to 23.6 or newer"; exit 2; fi
if ! command -v codex >/dev/null 2>&1; then echo "NEXT Install Codex CLI: npm install -g @openai/codex"; exit 2; fi
if ! codex login status >/dev/null 2>&1; then echo "NEXT Sign in: codex login"; exit 2; fi
echo "READY $(codex --version), Node.js $(node --version)"
