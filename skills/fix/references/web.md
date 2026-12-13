# Web diagnostic guidance

Read before diagnostic setup when the project involves browser applications,
web services, databases, or web storage. Core `fix` remains project-agnostic.

## Environment safety

- Identify the actual stack and documented commands; do not assume TypeScript,
  Vite, a package manager, port, database, or container runtime.
- Use disposable local databases, uploads, queues, caches, and storage. Inspect
  connection configuration before launching the app; a source copy can still
  point to production. Do not copy `.env` files or credentials automatically.
  Ask for sanitized configuration/data or explicitly scoped access when needed.
- Disable or locally substitute email, payments, webhooks, analytics, scheduled
  jobs, and other external writes. If safe configuration is uncertain, stop.
  Browser forms can mutate data; choose authorized disposable inputs.
- Do not treat a listening port as ownership proof. Identify existing services;
  never restart/stop them or silently test mutated diagnostics against the
  original app. A diagnostic service must run from the copied source with
  task-owned configuration/data and a local-only listener. Record identity/port.
- Account for browser cookies, sessions, local storage, service workers, and
  downloads. Prefer a separate task-owned browser context/profile when supported;
  a new tab alone is not isolated storage. `browse` MCP drives the user's real
  browser profile (real logins, cookies, and storage), so disclose the shared
  profile before testing sensitive sessions, use only task-opened tabs, close
  them when finished, and never clear the user's browser data for cleanup.

## Select methods only when needed

- Use `browser-check` (or a project-local `smoke-test` skill if the project defines
  one) for a broad, shallow browser pass. Follow its server reuse,
  connected browser (`browse` MCP, built-in `browser`, or Chrome DevTools MCP),
  evidence, and no-unrequested-repair rules. Its default ports are not proof the
  server belongs to this diagnostic environment; resolve a target mismatch before
  running it, rather than silently starting a second app.
- Use focused temporary requests/tests/harnesses to discriminate causes when a
  smoke pass cannot. Capture actual commands/results; do not equate a passing
  entry page with regression coverage.
- Use whichever browser tool is connected (`browse` MCP, built-in `browser`, or
  Chrome DevTools MCP) for browser investigation. Load `chrome-devtools` when
  using Chrome DevTools MCP, and `cookie-debugging`, `a11y-debugging`,
  `debug-optimize-lcp`, or `memory-leak-debugging` only for their specific
  symptoms. Load `troubleshooting` on Chrome DevTools MCP connection/target
  failures.
- Check current official library documentation before relying on external APIs
  or web framework behavior.

Verify the reported scenario, relevant console/network errors, and narrow causal
predictions. A passing smoke test alone does not establish the root cause.
Stop task-started services when idle during review; retain their safe setup
instructions and the environment for later reproduction.
