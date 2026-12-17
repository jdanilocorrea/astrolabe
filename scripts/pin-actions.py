#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# ///
"""Resolve e pina GitHub Actions em .github/workflows/*.yml por commit SHA imutavel de 40 chars."""

import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

USES_TAG_RE = re.compile(
    r"^(\s*(?:-\s*)?uses:\s+)([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)(/[A-Za-z0-9_./-]+)?@(v[0-9A-Za-z._-]+)\s*$"
)
USES_ANY_RE = re.compile(r"^\s*(?:-\s*)?uses:\s+([^\s#]+)")
SHA_40_RE = re.compile(r"@[0-9a-f]{40}$")


def _github_token() -> str | None:
    if token := os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN"):
        return token
    try:
        out = subprocess.check_output(["gh", "auth", "token"], text=True, stderr=subprocess.DEVNULL)
        return out.strip() or None
    except (OSError, subprocess.CalledProcessError):
        return None


def _api_get(url: str, token: str | None) -> dict[str, object]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "astrolabe-pin-actions",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def resolve_tag_commit_sha(repo: str, tag: str, token: str | None) -> str:
    ref = _api_get(f"https://api.github.com/repos/{repo}/git/ref/tags/{tag}", token)
    obj = ref["object"]
    assert isinstance(obj, dict)
    while obj.get("type") == "tag":
        obj_url = obj["url"]
        assert isinstance(obj_url, str)
        tag_obj = _api_get(obj_url, token)
        obj = tag_obj["object"]
        assert isinstance(obj, dict)
    sha = obj["sha"]
    assert isinstance(sha, str) and len(sha) == 40
    return sha


def main() -> None:
    token = _github_token()
    cache: dict[tuple[str, str], str] = {}
    workflows_dir = Path(".github/workflows")
    unpinned_errors: list[str] = []

    for wf in sorted(workflows_dir.glob("*.yml")):
        lines = wf.read_text(encoding="utf-8").splitlines()
        new_lines: list[str] = []
        changed = 0

        for line_no, line in enumerate(lines, start=1):
            match = USES_TAG_RE.match(line)
            if match:
                prefix, repo, subpath, tag = match.groups()
                subpath = subpath or ""
                key = (repo, tag)
                if key not in cache:
                    cache[key] = resolve_tag_commit_sha(repo, tag, token)
                sha = cache[key]
                new_lines.append(f"{prefix}{repo}{subpath}@{sha} # {tag}")
                changed += 1
                continue

            any_match = USES_ANY_RE.match(line)
            if any_match:
                ref = any_match.group(1)
                if not ref.startswith("./") and not SHA_40_RE.search(ref):
                    unpinned_errors.append(f"{wf}:{line_no} -> referencia nao pinada: {ref}")

            new_lines.append(line)

        if changed:
            wf.write_text("\n".join(new_lines) + "\n", encoding="utf-8")
            print(f"OK: {wf} -> {changed} action(s) pinadas por SHA de 40 caracteres")
        else:
            print(f"OK: {wf} ja esta 100% pinado")

    if unpinned_errors:
        for err in unpinned_errors:
            print(f"ERRO: {err}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
