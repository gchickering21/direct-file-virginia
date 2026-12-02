# Pinned IRS repositories

Every IRS repository used here is held at one commit. Three are vendored as squashed git
subtrees: the libraries the build needs. Two are not in the repository, and their rows record
a commit only: `form-builder-examples`, which the Virginia site was copied from, and the 2025
archive, which the port's transpiler reads. Moving a pin is a deliberate
commit that names the new commit in this table and re-runs the build and the Virginia checks.
Dates are the upstream commit dates.

| Folder | Upstream | Commit | Date | Role |
|---|---|---|---|---|
| `direct-file/` | IRS-Public/direct-file | e365f9f43446 | 2026-06-11 | the 2025 archive, the real federal application; the "before". **Not in the repository** and not needed for the Virginia work (570 MB); git ignores the folder if you clone it there |
| `fact-graph/` | IRS-Public/fact-graph | 5599f75ba304 | 2026-09-01 | Fact Graph 3.1, the engine |
| `form-builder/` | IRS-Public/form-builder | c3396a683ea0 | 2026-09-01 | Flow XML + dictionary → static site |
| `taxpert/` | IRS-Public/taxpert | ce52fcc4e9f4 | 2026-09-02 | Fact Explorer, Browse All, Author Mode |
| `form-builder-examples/` | IRS-Public/form-builder-examples | 2eed6d4424f8 | 2026-09-02 | the IRS's reference applications. `direct-file/` inside it is the application the Virginia site (`virginia/direct-file/`) was copied from. **Not in the repository** since 2026-12-01: git history holds it at this commit, which is what `make handoff` diffs the Virginia site against |

## Why they sit where they do

The three libraries sit as siblings at the repository root because that is the layout the IRS's
Makefiles, Dockerfiles and compose files resolve against: `../../fact-graph` from inside an
example application, and `../../direct-file` for the port's transpiler. The Virginia site sits
two levels down, at `virginia/direct-file/`, for the same reason.

None of the three vendored trees is edited. The Virginia work is a copy of one application,
changed beside them (ADR-004 in `virginia/direct-file/docs/adr/`).

The archive is not vendored because it is 570 MB that the Virginia work never reads. Only the
port's `make transpile` needs it; for that, clone it at the pin beside the libraries, and
`.gitignore` keeps it out of the repository:

```bash
git clone https://github.com/IRS-Public/direct-file.git && git -C direct-file checkout e365f9f43446
```

## Moving a pin

For one of the three vendored repositories, with nothing uncommitted:

```bash
git subtree pull --prefix=<folder> https://github.com/IRS-Public/<repo>.git <40-character commit> --squash
```

Then change that repository's row in the table above to the new commit and its date, commit,
and run `make bootstrap`, `make test` and `make handoff-verify`. The last one says whether the
Virginia patch still applies at the new pin. For the archive only the table row changes.

`form-builder-examples` is different, because the Virginia site is a changed copy of it and not
a subtree. Moving that pin means merging the IRS's changes to its `direct-file` application
into `virginia/direct-file/` by hand, and `make handoff` would need a new baseline to diff
against. It has not been done.
