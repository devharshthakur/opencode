---
name: browser-check
description: Use this skill for a quick browser verification pass of a web application in a connected browser (`browse` MCP, built-in `browser`, or Chrome DevTools MCP) when no project-local `smoke-test` skill defines the full procedure.
metadata:
  opencode/autoinvoke: false
---

# Browser check

A generic browser verification pass proves the running UI is alive: the entry page loads and the requested paths reach their expected screens without runtime errors. It is a broad, shallow check, not full regression coverage.

If the active project defines a project-local `smoke-test` skill (such as `.opencode/skills/smoke-test/SKILL.md`), prefer that for full project smoke tests (API + UI flows, auth, fixtures, and project-specific procedures).

## Run the check

1. **Check for a running server first**: assume the app is already up. Check any port configured in the project's dev script or docs first, then check default ports with `lsof -nP -iTCP:<port> -sTCP:LISTEN` in this order:
   - `5173` — the Vite dev server, the normal case.
   - `3000` — another common dev server port.
   - `4173` — `vite preview` of a production build, only when the request targets the production build.

   When a port is listening, use it and start no server. Only when none of the relevant ports is listening, start one with the repository's documented command under `workflow` Resources (record its identity and port, and stop it when finished). A listening server whose pages fail is a failure to report, not a reason to start a second server.
2. **Target**: identify the critical browser paths from the request or repository docs.
3. **Drive the browser**: use whichever browser tool is connected in this session:
   - **`browse` MCP**: open a background tab with `navigate` (without `tab`), pass that returned `tab` to every call, take a `snapshot` for element refs before acting, verify after actions with a fresh `snapshot` or `screenshot`, and close task-opened tabs when finished. Use only tabs you opened or were given.
   - **Built-in `browser` tool** (OpenCode Desktop): follow its advertised tab, snapshot, and interaction flow.
   - **Chrome DevTools MCP**: load `chrome-devtools` with the `skill` tool, select or create a page, navigate, take a snapshot for element UIDs, and interact using those UIDs, refreshing the snapshot when the page changes.

   If no browser tool is connected or available, report the exact blocker rather than silently switching to a CLI tool.
4. **Check each path**: the page loads, the expected content appears, and interactions reach the next screen.
5. **Check for errors**: use the active browser tool to review console errors and failed network requests on every visited page; inspect relevant details as needed. If the active tool cannot inspect console or network output, state that gap rather than claiming zero errors.
6. **Report**: list each path as pass or fail with the observed evidence, such as a screenshot path, console error, or failed request. Fix nothing unless asked.

Use a local or explicitly authorized environment; browser checks can create data through real forms. When driving the user's real browser profile (such as `browse` MCP), logins, cookies, and storage are shared and not isolated: avoid unrelated user tabs, hand off logins/2FA/payments instead of bypassing them, close task-opened tabs when done, and never clear the user's browser data.

**Done when:** every targeted path has a pass or fail result with evidence, task-opened tabs are closed, any task-started server is stopped and verified gone (leaving pre-existing servers untouched), or the app or browser is unreachable and the exact blocker is reported.

## Related skills

Load these only when their specific backend or task arises; they do not replace a connected browser tool for interactive browser checks.

- `chrome-devtools`: Chrome DevTools MCP browser automation and inspection (load when using Chrome DevTools MCP).
- `chrome-devtools-cli`: shell-based browser automation and inspection for separate CLI tasks.
- `a11y-debugging`: accessibility audits, semantics, focus, keyboard navigation, tap targets, or contrast.
- `cookie-debugging`: cookie, session, authentication, or consent diagnosis.
- `debug-optimize-lcp`: slow page loads, Largest Contentful Paint, or Core Web Vitals optimization.
- `inspect-in-devtools`: interactive DevTools UI review, user selections, or comment threads.
- `memory-leak-debugging`: memory growth, out-of-memory errors, or heap snapshot analysis.
- `troubleshooting`: Chrome DevTools MCP connection, target, or server initialization failures.
