#!/usr/bin/env bash
# The handoff's one script: write the Virginia change set as a patch, prove it applies, or build the
# folder a state team would start from.
#
#   handoff/handoff.sh                 make handoff            write handoff/virginia.patch (git only)
#   handoff/handoff.sh --verify        make handoff-verify     apply it to a fresh clone of the IRS repository, in a
#                                                              temporary folder, and check the result (network)
#   handoff/handoff.sh <new folder>    make handoff-workspace  the same with all four IRS repositories, left in
#                                                              place with what to run next (network)
#
# THE PATCH turns IRS-Public/form-builder-examples' direct-file application, at the commit IRS_PINS.md pins,
# into virginia/direct-file as committed here. It is a diff of two trees, so it is relative to the
# application folder and knows nothing about this repository's layout. The IRS application is not a folder
# here: its tree is read from git history, from the squash commit that brought it in. So this needs the
# repository's full history (not a shallow clone), and it is commit-based: uncommitted edits are not in
# it. The patch is not kept in git (handoff/guide/4-taking-the-change-set.md says why).
#
# THE CHECK, in the other two modes: the IRS's repositories are cloned from GitHub at their pins, the patch
# is applied to the IRS's application, and the result must be the same git tree as virginia/direct-file
# at HEAD, to the byte. Nothing of this repository is copied in.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
APP=virginia/direct-file
PATCH=$ROOT/handoff/virginia.patch
export GIT_TERMINAL_PROMPT=0
NAME=handoff
die() { echo "$NAME: FAIL: $*" >&2; exit 1; }
pin() { awk -F'|' -v f="\`$1/\`" '$2 ~ f {gsub(/ /,"",$4); print $4}' IRS_PINS.md; }

[ $# -le 1 ] || die "usage: handoff/handoff.sh [--verify | <a new folder>]"
command -v git >/dev/null || die "git is not installed"

# 1. The patch, from what is committed here. The IRS's tree is the newest squash commit for the subtree
#    (`git subtree add --squash` writes "Squashed '…/' content"; a later pull writes "… changes").
PIN=$(pin form-builder-examples)
[ -n "$PIN" ] || die "no row for form-builder-examples in IRS_PINS.md"
SQUASH=$(git log --format=%H -E --grep="^Squashed 'form-builder-examples/' (content|changes)" | head -1)
[ -n "$SQUASH" ] || die "the commit that brought in form-builder-examples/ is not in this clone's history: is it a shallow clone? (git fetch --unshallow)"
git rev-parse -q --verify "HEAD:$APP" >/dev/null || die "no $APP in HEAD"
git diff --binary "$SQUASH:direct-file" "HEAD:$APP" > "$PATCH"
[ -s "$PATCH" ] || die "the patch is empty"
echo "handoff/virginia.patch ($(git diff --shortstat "$SQUASH:direct-file" "HEAD:$APP" | sed 's/^ *//')) on IRS-Public/form-builder-examples at $PIN"
[ $# -eq 1 ] || exit 0

# 2. Where the clones go.
if [ "$1" = --verify ]; then
  NAME=handoff-verify
  VERIFY=1
  REPOS="form-builder-examples"
  DIR=$(mktemp -d "${TMPDIR:-/tmp}/handoff-verify.XXXXXX")
  trap 'rm -rf "$DIR"' EXIT
else
  NAME=handoff-workspace
  VERIFY=0
  REPOS="fact-graph form-builder taxpert form-builder-examples"
  case "$1" in -*) die "unknown option $1" ;; "~"*) die "the shell did not expand '$1'; write the path out" ;; esac
  mkdir -p "$1"
  DIR=$(cd "$1" && pwd -P)
  [ -z "$(ls -A "$DIR")" ] || die "$DIR is not empty; give a new folder"
  case "$DIR/" in "$(pwd -P)/"*) rmdir "$DIR" 2>/dev/null || true; die "$DIR is inside this repository; give a folder outside it" ;; esac
fi

# 3. The IRS's repositories at their pins. A blobless clone has every commit, so the 12-character pin
#    resolves, and fetches only the files of the commit that is checked out.
for repo in $REPOS; do
  P=$(pin "$repo"); [ -n "$P" ] || die "no row for $repo in IRS_PINS.md"
  echo "==> IRS-Public/$repo at $P"
  git clone -q --filter=blob:none --no-checkout "https://github.com/IRS-Public/$repo.git" "$DIR/$repo" \
    || die "could not clone IRS-Public/$repo: no network, or GitHub is down"
  git -C "$DIR/$repo" checkout -q --detach "$P" || die "IRS-Public/$repo has no commit $P (is the pin on a branch upstream still has?)"
done

# 4. The change set, onto the IRS's application. A failure is a real difference between GitHub's copy of
#    the pin and the tree the patch was made from.
echo "==> git apply --directory=direct-file virginia.patch"
git -C "$DIR/form-builder-examples" apply --whitespace=nowarn --directory=direct-file --index "$PATCH" \
  || die "virginia.patch does not apply to IRS-Public/form-builder-examples at $PIN"

# 5. The proof: the patched application is the Virginia site, as one git tree hash.
GOT=$(git -C "$DIR/form-builder-examples" write-tree --prefix=direct-file/)
WANT=$(git rev-parse "HEAD:$APP")
[ "$GOT" = "$WANT" ] || die "the patched application ($GOT) is not $APP at HEAD ($WANT)"

if [ $VERIFY -eq 1 ]; then
  echo "handoff-verify: OK: virginia.patch applies to IRS-Public/form-builder-examples@$PIN, and the result is $APP at HEAD, byte for byte"
  exit 0
fi
cp "$PATCH" "$DIR/virginia.patch"
cat <<DONE

handoff-workspace: OK: $DIR
  fact-graph/  form-builder/  taxpert/        the IRS's libraries at their pins, untouched
  form-builder-examples/direct-file/          the IRS's application with the Virginia change set applied,
                                              identical to $APP here
                                              (staged, not committed: git -C form-builder-examples status)
  virginia.patch                              the change set that was applied

Next, with JDK 21, sbt and Node 22 installed (the quickstart in taxpert/ covers the toolchain):
  cd $DIR/form-builder-examples/direct-file
  make bootstrap        # once
  make dev              # then open http://localhost:3008/app/direct-file/your-taxes/virginia/virginia-intro/?demo=1
The Virginia README there, docs/virginia/README.md, has the four hand checks and every command.
DONE
