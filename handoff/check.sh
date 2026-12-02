#!/usr/bin/env bash
# `make handoff-check`: the two things about the handoff folder that go wrong quietly, checked without a network.
#
#   1. Every relative link in handoff/**/*.md, and every repository path the pages name in backticks under
#      handoff/, points at a file that exists.
#   2. The generated files that are committed (change-set/CHANGELOG.md, change-set/FILES.md)
#      match what the commits say now (export.sh --check).
#
# Exit 1 on either. `make handoff-verify` is the check that needs GitHub: does the patch apply.
set -euo pipefail
cd "$(dirname "$0")/.."

python3 - <<'PY'
import pathlib, re, sys
root = pathlib.Path("handoff")
link = re.compile(r"\[[^\]]*\]\(([^)#\s]+)(?:#[^)]*)?\)")
named = re.compile(r"`(handoff/[A-Za-z0-9_./-]+)`")
bad = n = 0
for md in sorted(root.rglob("*.md")):
    generated = md.name == "CHANGELOG.md"                    # commit messages: not ours to fix here
    for i, text in enumerate(md.read_text().splitlines(), 1):
        targets = [(t, md.parent / t) for t in link.findall(text) if "://" not in t and not t.startswith("mailto:")]
        if not generated:
            targets += [(t, pathlib.Path(t)) for t in named.findall(text)]
        for shown, path in targets:
            n += 1
            if shown.endswith("virginia.patch"):
                continue                                     # written on demand, not in git
            if not path.exists():
                print(f"{md}:{i}: {shown} does not exist"); bad += 1
print(f"handoff links: {n} checked, {bad} broken")
sys.exit(1 if bad else 0)
PY

handoff/export.sh --check
echo "handoff-check: OK"
