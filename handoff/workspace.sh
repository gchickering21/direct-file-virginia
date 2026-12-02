#!/usr/bin/env bash
# `make handoff-workspace DIR=<folder>`: build the folder a state team would start from.
#
# Clones the four IRS repositories from GitHub, side by side in <folder>, each at the commit IRS_PINS.md
# pins, then applies the Virginia change set (virginia.patch, written fresh by export.sh) to the IRS's
# direct-file application. Nothing of this repository is copied in: the result is the IRS's code as
# published, plus the patch.
#
#   handoff/workspace.sh ~/virginia-return      # needs network (GitHub) and git
#
# The folder must not exist yet, or must be empty, and must be outside this repository.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
export GIT_TERMINAL_PROMPT=0
die() { echo "handoff-workspace: FAIL: $*" >&2; exit 1; }

[ $# -eq 1 ] || die "usage: handoff/workspace.sh <a new folder>"
command -v git >/dev/null || die "git is not installed"
case "$1" in "~"*) die "the shell did not expand '$1'; write the path out" ;; esac
mkdir -p "$1"
DIR=$(cd "$1" && pwd -P)
[ -z "$(ls -A "$DIR")" ] || die "$DIR is not empty; give a new folder"
case "$DIR/" in "$(pwd -P)/"*) rmdir "$DIR" 2>/dev/null || true; die "$DIR is inside this repository; give a folder outside it" ;; esac

pin() { awk -F'|' -v f="\`$1/\`" '$2 ~ f {gsub(/ /,"",$4); print $4}' IRS_PINS.md; }

# 1. The patch, from what is committed here.
handoff/export.sh
PATCH=$ROOT/handoff/change-set/virginia.patch
[ -s "$PATCH" ] || die "export.sh wrote no patch"

# 2. The IRS's four repositories at their pins. A blobless clone has every commit, so the 12-character
#    pin resolves, and fetches only the files of the commit that is checked out.
for repo in fact-graph form-builder taxpert form-builder-examples; do
  PIN=$(pin "$repo"); [ -n "$PIN" ] || die "no row for $repo in IRS_PINS.md"
  echo "==> IRS-Public/$repo at $PIN"
  git clone -q --filter=blob:none --no-checkout "https://github.com/IRS-Public/$repo.git" "$DIR/$repo" \
    || die "could not clone IRS-Public/$repo: no network, or GitHub is down"
  git -C "$DIR/$repo" checkout -q --detach "$PIN" || die "IRS-Public/$repo has no commit $PIN"
done

# 3. The change set, onto the IRS's application.
echo "==> git apply --directory=direct-file virginia.patch"
git -C "$DIR/form-builder-examples" apply --whitespace=nowarn --directory=direct-file --index "$PATCH" \
  || die "virginia.patch does not apply at the pin (make handoff-verify says more)"
cp "$PATCH" "$DIR/virginia.patch"

cat <<DONE

handoff-workspace: OK: $DIR
  fact-graph/  form-builder/  taxpert/        the IRS's libraries at their pins, untouched
  form-builder-examples/direct-file/          the IRS's application with the Virginia change set applied
                                              (staged, not committed: git -C form-builder-examples status)
  virginia.patch                              the change set that was applied

Next, with JDK 21, sbt and Node 22 installed (the quickstart in taxpert/ covers the toolchain):
  cd $DIR/form-builder-examples/direct-file
  make bootstrap        # once
  make dev              # then open http://localhost:3008/app/direct-file/your-taxes/virginia/virginia-intro/?demo=1
The Virginia README there, docs/virginia/README.md, has the four hand checks and every command.
DONE
