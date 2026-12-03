import { useState } from "react";
import type { ClaudeStatus } from "./claudeStatus";
import styles from "./Inspector.module.css";

// What Regenerate needs: Codex installed on this computer, and signed in. Setup settles that in the person's chat
// with Claude (SKILL.md step 0), so this box is the fallback for a setup that put it off or a sign-in that ran out: it
// sends them back to the chat first, and keeps the terminal commands folded underneath. Shown in place of the
// Regenerate controls until both are true; once ready, one quiet line says which account pays for the requests.

const INSTALL = "npm install -g @openai/codex";
const LOGIN = "codex login";
function Command({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={styles.command}>
      <code>{text}</code>
      <button
        type="button"
        className={styles.ghost}
        onClick={() => {
          void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

type Props = { status: ClaudeStatus | null; ready: boolean; failed: boolean; onCheck: () => void };

export function ClaudeConnection({ status, ready, failed, onCheck }: Props) {
  if (failed) {
    return (
      <div className={styles.setup}>
        <strong>Can't reach the dev server</strong>
        <p>Regenerate works only while <code>pnpm dev</code> is running.</p>
      </div>
    );
  }

  if (!status) return <p className={styles.phone}>Checking Codex…</p>;

  if (ready) {
    return (
      <p className={styles.connected}>
        <i /> Codex {status.version} · {status.method}
        {status.account ? ` · ${status.account}` : ""}
      </p>
    );
  }

  return (
    <div className={styles.setup}>
      <strong>{status.installed ? "Sign in to Codex" : "Connect Codex"}</strong>
      <p>
        Regenerate sends your change to Codex through the CLI on this computer, on your own ChatGPT plan. It isn't{" "}
        {status.installed ? "signed in" : "installed"} yet.
      </p>
      <details className={styles.moreLog}>
        <summary>Or do it yourself in a terminal</summary>
        <ol>
          {!status.installed && (
            <li>
              Install it:
              <Command text={INSTALL} />
              Then open a new terminal window.
            </li>
          )}
          <li>
            Sign in with your ChatGPT account. It opens your browser; finish there.
            <Command text={LOGIN} />

          </li>
        </ol>
        <button type="button" className={styles.ghost} onClick={onCheck}>
          Check again
        </button>
      </details>
    </div>
  );
}
