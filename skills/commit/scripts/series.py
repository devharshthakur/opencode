#!/usr/bin/env python3
"""Check, show, and create one commit series.

  series.py propose <id> [--no-gate]   read the series JSON on stdin, check it, print the table
  series.py apply <id>                 re-check the proposed series, then create its commits
  series.py auto <id>                  propose and apply in one call, without a gate

Series JSON: {"commits": [{"message": str, "paths": [str]}], "leave": [str], "not_secret": [str], "max": int}
Every changed path must be in exactly one commit or in "leave"; "max" limits the paths per commit.
Set the checkout as workdir.
Exit status: 0 done, 2 usage error, 3 blocked. All output is Markdown for the user.
"""

import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

ENV = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
HEADER = re.compile(r"^([A-Za-z]+(?:\([^)]*\))?!?): (.+)$")
SECRET_FILE = re.compile(
    r"(^|/)(\.env(\.(?!example$|sample$|template$)[^/]+)?|[^/]+\.(pem|key|p12|pfx|ppk)"
    r"|id_(rsa|ed25519|ecdsa)|\.netrc|\.pypirc|\.aws/credentials)$"
)
SECRET_TEXT = [
    ("private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("AWS access key", re.compile(r"\b(AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("GitHub token", re.compile(r"\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})")),
    ("Slack token", re.compile(r"\bxox[abposr]-[A-Za-z0-9-]{10,}")),
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}")),
    ("API key", re.compile(r"\bsk-[A-Za-z0-9_-]{20,}")),
    (
        "credential assignment",
        re.compile(
            r"(?i)(api[_-]?key|secret|token|passw(or)?d|credential)[\w-]*[\"']?\s*[:=]\s*"
            r"[\"'](?!\{env:|\$\{|<)[^\"'\s]{16,}[\"']"
        ),
    ),
]


class Blocked(Exception):
    pass


def git(*args, stdin=None, check=True):
    result = subprocess.run(["git", "--no-pager", *args], input=stdin, capture_output=True, env=ENV)
    if check and result.returncode:
        raise Blocked(f"`git {args[0]}` failed: {result.stderr.decode(errors='replace').strip()}")
    return result


def literal(paths):
    # Per-path magic instead of GIT_LITERAL_PATHSPECS, which the user's hooks would inherit.
    return [f":(literal){path}" for path in paths]


def out(*args):
    return git(*args).stdout.decode(errors="surrogateescape")


def head():
    result = git("rev-parse", "--verify", "--quiet", "HEAD", check=False)
    return result.stdout.decode().strip() or None


def changes():
    """Changed path -> two-letter status; a rename is listed as a deletion plus an addition."""
    items = out("status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all").split("\0")
    return {item[3:]: item[:2] for item in items if item}


def digest(path):
    try:
        info = os.lstat(path)
    except FileNotFoundError:
        return "deleted"
    if stat.S_ISLNK(info.st_mode):
        return "link:" + os.readlink(path)
    if stat.S_ISDIR(info.st_mode):  # submodule
        return "commit:" + out("-C", path, "rev-parse", "HEAD").strip()
    executable = "x" if info.st_mode & stat.S_IXUSR else "-"
    return executable + hashlib.sha256(Path(path).read_bytes()).hexdigest()


def fingerprint():
    return {path: [status, digest(path)] for path, status in changes().items()}


def added_lines(path, status, base):
    if digest(path).startswith(("deleted", "commit:")):
        return []
    if status == "??" or base is None:
        text = os.readlink(path) if os.path.islink(path) else Path(path).read_bytes().decode(errors="replace")
        return list(enumerate(text.splitlines(), 1))
    lines, number = [], 0
    for line in out("diff", "--no-ext-diff", "--no-textconv", "--no-color", "--unified=0", "HEAD", "--", *literal([path])).splitlines():
        hunk = re.match(r"^@@ -\S+ \+(\d+)", line)
        if hunk:
            number = int(hunk[1])
        elif line.startswith("+") and number:
            lines.append((number, line[1:]))
            number += 1
    return lines


def secrets(path, status, base):
    if SECRET_FILE.search(path) and status.strip() != "D":
        yield f"`{path}` (secret file name)"
    for number, line in added_lines(path, status, base):
        for label, pattern in SECRET_TEXT:
            if pattern.search(line):
                yield f"`{path}:{number}` ({label})"


def validate(series):
    commits = series.get("commits") if isinstance(series, dict) else None
    if not isinstance(commits, list) or not commits:
        raise Blocked('the series needs a non-empty "commits" list')
    for commit in commits:
        if not isinstance(commit, dict) or not str(commit.get("message") or "").strip():
            raise Blocked("every commit needs a message")
        if not isinstance(commit.get("paths"), list) or not commit["paths"]:
            raise Blocked("every commit needs a list of paths")
        commit["message"] = commit["message"].strip()
    limit = series.get("max")
    if limit is not None and (type(limit) is not int or limit < 1):
        raise Blocked('"max" must be a positive integer')

    git_dir = Path(out("rev-parse", "--absolute-git-dir").strip())
    for name in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"):
        if (git_dir / name).exists():
            raise Blocked(f"a Git operation is in progress (`{name}`)")

    state, base = fingerprint(), head()
    leave, trusted = series.get("leave") or [], series.get("not_secret") or []
    assigned = [path for commit in commits for path in commit["paths"]] + leave
    problems = [f"`{path}` is assigned more than once" for path in sorted({p for p in assigned if assigned.count(p) > 1})]
    problems += [
        f"commit {number} has {len(commit['paths'])} files, over the limit of {limit}"
        for number, commit in enumerate(commits, 1)
        if limit and len(commit["paths"]) > limit
    ]
    problems += [f"`{path}` has no changes" for path in assigned if path not in state]
    problems += [f"`{path}` is not assigned to a commit" for path in state if path not in assigned]
    for path, (status, _) in state.items():
        if "U" in status or status in ("AA", "DD"):
            problems.append(f"`{path}` has a merge conflict")
        elif path.endswith("/"):
            problems.append(f"`{path}` is a nested Git repository")
        elif status != "??" and " " not in status:
            problems.append(f"`{path}` is partly staged")
        elif path in leave and status[0] not in " ?":
            problems.append(f"`{path}` is staged but outside this series")
        elif path not in leave and path not in trusted:
            problems += [f"possible secret in {item}" for item in secrets(path, status, base)]
    if problems:
        raise Blocked("<br>".join(problems))
    return {"head": base, "state": state, "commits": commits, "leave": leave, "not_secret": trusted}


def cell(text):
    # Escape Markdown and HTML outside code spans; a pipe always splits a table cell.
    parts = re.split(r"(`[^`]*`)", text)
    parts[::2] = [part.replace("<", "&lt;").replace("*", "\\*") for part in parts[::2]]
    return "".join(parts).replace("|", "\\|").replace("\n", "<br>")


def commit_table(rows):
    lines = ["| ID | Type | Subject | Body | Files |", "| ---: | --- | --- | --- | ---: |"]
    for number, (message, count) in enumerate(rows, 1):
        header, _, body = message.partition("\n")
        match = HEADER.match(header)
        kind, subject = match.groups() if match else ("-", header)
        lines.append(f"| {number} | {cell(kind)} | {cell(subject)} | {cell(body.strip()) or '-'} | {count} |")
    return "\n".join(lines)


def item_table(rows):
    return "\n".join(["| Item | Value |", "| --- | --- |", *(f"| {key} | {value} |" for key, value in rows)])


def store(series_id):
    # One file per session, checkout, and series ID, outside the repository.
    root = out("rev-parse", "--show-toplevel").rstrip("\n")
    os.chdir(root)
    key = hashlib.sha256(f"{os.environ.get('OPENCODE_SESSION_ID', '')}\0{root}".encode()).hexdigest()[:16]
    folder = Path(tempfile.gettempdir()) / "opencode" / "commit-series"
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    return folder / f"{key}-{series_id}.json"


def propose(series_id, file, gate):
    if not changes():
        print(item_table([("Result", "Nothing to commit.")]))
        return False
    try:
        series = json.load(sys.stdin)
    except ValueError as error:
        raise Blocked(f"the series JSON is invalid: {error}") from error
    record = validate(series)
    if file.exists() and json.loads(file.read_text()) != record:
        raise Blocked(f"`{series_id}` already names a different series; use the next ID")
    file.write_text(json.dumps(record))
    file.chmod(0o600)
    if gate is None:
        return True
    rows = [("Branch", f"`{out('branch', '--show-current').strip() or 'detached HEAD'}`"), ("Push / PR", "none")]
    if record["leave"]:
        rows.insert(1, ("Not included", "<br>".join(f"`{path}`" for path in record["leave"])))
    if record["not_secret"]:
        rows.insert(1, ("Confirmed not secret", "<br>".join(f"`{path}`" for path in record["not_secret"])))
    print(commit_table([(c["message"], len(c["paths"])) for c in record["commits"]]), item_table(rows), sep="\n\n")
    if gate:
        print(
            f"\nGate: commit {series_id}\n"
            "Ready to stage and create this exact series, without amend, push, or PR.\n"
            f"Reply `approve {series_id}` (or `/approve`) to proceed, or describe changes."
        )
    return True


def create(commit, record, pending):
    """Create one commit from exactly its paths. Other staged and unstaged work stays untouched."""
    paths, state = commit["paths"], record["state"]
    current = fingerprint()
    drift = sorted(p for p in pending | set(current) if current.get(p) != state.get(p) or p not in pending)
    if drift:
        raise Blocked("files changed since the proposal: " + ", ".join(f"`{path}`" for path in drift))
    new = [path for path in paths if state[path][0] == "??"]
    parent = head()
    if new:
        git("add", "--intent-to-add", "--", *literal(new))
    result = git("commit", "--quiet", "--cleanup=whitespace", "--file=-", "--", *literal(paths),
                 stdin=commit["message"].encode(), check=False)
    if result.returncode or head() == parent:
        if new:
            git("update-index", "--force-remove", "--", *new, check=False)
        detail = (result.stderr + result.stdout).decode(errors="replace").strip()[-1500:]
        raise Blocked("the commit or a hook failed: " + cell(detail or "no output"))
    pending -= set(paths)
    message = out("log", "-1", "--format=%B").strip()
    files = [p for p in out("show", "--format=", "--name-only", "--no-renames", "-z", "HEAD").split("\0") if p]
    if sorted(files) != sorted(paths):
        raise Blocked("a hook changed which files the last commit contains")
    return message, len(files)


def apply(series_id, file):
    if not file.exists():
        raise Blocked(f"no proposed series `{series_id}` in this session and checkout")
    record = json.loads(file.read_text())
    if head() != record["head"]:
        raise Blocked("`HEAD` moved since the proposal")
    done, blocked, pending, before = [], None, set(record["state"]), head()
    for commit in record["commits"]:
        try:
            done.append(create(commit, record, pending))
        except Blocked as error:
            blocked = str(error)
            break
    if not blocked or head() != before:
        file.unlink()  # A series is used once.
    left = [f"`{path}` ({status.strip()})" for path, status in changes().items()]
    remaining = "<br>".join(left[:20] + ([f"and {len(left) - 20} more"] if len(left) > 20 else [])) or "clean"
    tables = [commit_table(done)] if done else []
    if blocked:
        rows = [] if head() != before else [("Committed", "none")]
        rows += [("Blocked", blocked), ("Remaining", remaining)]
    else:
        rows = [("Checks", "every commit matches the approved paths; Git hooks ran"), ("Remaining", remaining)]
    print(*tables, item_table(rows), sep="\n\n")
    return 3 if blocked else 0


def main(argv):
    command, series_id = (argv + ["", ""])[:2]
    options = argv[2:]
    if (
        command not in ("propose", "apply", "auto")
        or not re.fullmatch(r"c\d+", series_id)
        or options not in ([], ["--no-gate"])
        or (options and command != "propose")
    ):
        print(__doc__, file=sys.stderr)
        return 2
    try:
        file = store(series_id)
        if command == "apply":
            return apply(series_id, file)
        if command == "propose":
            propose(series_id, file, gate=not options)
            return 0
        return apply(series_id, file) if propose(series_id, file, gate=None) else 0
    except Blocked as error:
        print(item_table([("Committed", "none"), ("Blocked", str(error))]))
        return 3


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
