---
name: inspect-in-devtools
description: Use this skill to connect to the Chrome DevTools UI for interactive debugging, UI/UX review, Q&A, showing elements/network requests/panels to the user, inspecting the user's current DevTools selection, and addressing or watching for DevTools UI comment threads.
metadata:
  opencode/autoinvoke: false
---

# Debug, Review, and Q&A in DevTools

Use this skill to:

1. **Show a target to the user**: Open DevTools and reveal a panel, a DOM element, or a network request.
2. **Inspect the user's selection**: Read the element or network request that the user selected in DevTools.
3. **Address DevTools comments**: Check or watch for comment threads in `dev`, answer questions or apply fixes, and resolve the threads.

## Prerequisites

- **Chrome version**: Chrome M159 or later.
- **Headed browser**: Chrome must not run in `--headless` mode.
- **Page targeting**: All tools require a `pageId` from `list_pages` or `new_page`.

## Unsupported Chrome

This skill does not work on Chrome versions earlier than M159. If a tool returns `DevTools comments are not supported by the connected browser`:

1. Stop the workflow. Do not poll, retry, or call other DevTools comment tools.
2. Tell the user that this feature requires Chrome 159 or later, and that they can update Chrome or update `mcp.servers.chrome-devtools` in `opencode.jsonc` with a newer `--channel` (for example, `--channel=canary`); OpenCode reloads on save.
3. Do not tell the user that the page is ready for review in DevTools.

## OpenCode Comment Checking Behavior

In this OpenCode setup, subagents deny `chrome-devtools_*` tools, so never spawn a background watcher subagent for DevTools comments:

- **After `open_devtools` or `reveal_in_devtools`**: Do **not** block the main turn by polling inline. Tell the user the target is revealed in DevTools and invite them to ask when comments are ready or ask you to wait for comments.
- **One-shot check (default)**: Call `get_devtools_comments(pageId, timeout: 0)` once when checking existing comments.
- **Inline watching (opt-in only)**: Poll inline in `dev` with `get_devtools_comments(pageId, timeout: 10000)` only when the user explicitly asks you to wait while they add comments.

## Workflows

### 1. Open DevTools

Call `open_devtools` with `pageId`. Do this before calling `reveal_in_devtools`, `get_devtools_comments`, or `resolve_devtools_comment`.

### 2. Reveal a panel, element, or network request

Call `reveal_in_devtools` with `pageId` and these optional parameters:

- `panelName`: `"elements"`, `"network"`, `"sources"`, or `"console"`. Pass it alone to switch panels.
- `uid`: Element `uid` from `take_snapshot`. Reveals the element in the Elements panel. If the element may be below the fold, also scroll it into view on the page (for example with `evaluate_script`) so the user can see it in the viewport as well as the Elements tree.
- `reqid`: Request `reqid` from `list_network_requests`. Reveals the request in the Network panel.

`uid` and `reqid` are mutually exclusive.

### 3. Inspect the user's selection

- **DOM element**: Call `take_snapshot` with `verbose: true` when reading the element selected in the Elements panel, or whenever a non-accessibility node (`<div>`, wrapper, or decorative `<img>`) is omitted from a compact snapshot. Pass its `uid` to `get_css_styles`, `take_screenshot`, or `evaluate_script`.
- **Network request**: Call `get_network_request` and omit `reqid`. It returns the request selected in the Network panel.

### 4. Handle comment threads

#### Mode A: One-shot (default)

Use this mode whenever the user says comments are already in DevTools or asks to check comments without waiting.

1. Call `get_devtools_comments` once with `timeout: 0`.
2. Process and resolve each returned thread.
3. Post a brief summary in chat and end your turn without polling.

#### Mode B: Inline watch (explicit opt-in)

Use this mode only when the user explicitly asks you to wait while they debug, review, or add comments.

1. Call `get_devtools_comments(pageId, timeout: 10000)`. Keep `timeout: 10000` (never `timeout: 0` while waiting).
2. If it returns `DevTools comments are not supported by the connected browser`, stop immediately and inform the user.
3. While the result has no threads (`"Waited <n>ms for new DevTools comments."` or `"No open DevTools comments found."`), call `get_devtools_comments(pageId, timeout: 10000)` again without ending your turn early.
4. Stop after 12 consecutive empty 10s checks (about 2 minutes) or when the user asks you to stop. Never expire silently: tell the user in chat that watching paused and they can ask you to check again.
5. When threads appear, process and resolve them, reset the empty-check counter, and continue watching unless the user says they are done.

#### Process and resolve a thread

For each `### Thread: <id>`:

1. **Inspect the anchored target**:
   - `Related element uid`: Use `get_css_styles`, `take_snapshot` (with `verbose: true` if needed), or `take_screenshot` with the `uid`.
   - `Related network reqid`: Use `get_network_request` with the `reqid`.
   - Optionally call `reveal_in_devtools` to bring the user's eye to the target.
2. **Address the comment**:
   - For a code or styling request, apply the fix in the workspace and verify the page. Edits the user makes directly in DevTools (for example, CSS changes in the Styles pane) arrive as comment threads too; apply the same change to the workspace source files. Inspect the anchored element before any full reload (reloading invalidates `backendNodeId` / `uid`). DevTools comments survive page reloads in the Comments drawer (only closing DevTools clears them), while HMR/live updates preserve anchored DOM nodes cleanly without marking them `(removed)`. Prefer HMR when available; reload only when needed.
   - For a question or root-cause investigation, collect diagnostic data without making unnecessary code edits.
   - **Ambiguous comments**: `resolve_devtools_comment` replies and resolves in one action, and `get_devtools_comments` will not return the same thread again. If a comment is genuinely ambiguous and needs clarification, leave the thread unresolved, ask the user in chat, keep the `threadId`, and resolve the thread after the user answers.
3. **Resolve and summarize**:
   - Call `resolve_devtools_comment` with `pageId`, `threadId`, and a concise `replyText`: 1-2 sentences stating the change and file for fixes, or a direct root-cause answer for questions.
   - In chat, post a brief non-duplicative summary mentioning the resolved thread and files changed.
