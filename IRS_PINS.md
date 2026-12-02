# Pinned IRS repositories

Every IRS repository used here is held at one commit. Four are vendored as squashed git
subtrees. The fifth, the 2025 archive, is not in the repository; its row records the commit
the report cites and the port's transpiler reads. Moving a pin is a deliberate
commit that names the new commit in this table and re-runs the build and the Virginia checks.
Dates are the upstream commit dates.

| Folder | Upstream | Commit | Date | Role |
|---|---|---|---|---|
| `direct-file/` | IRS-Public/direct-file | e365f9f43446 | 2026-06-11 | the 2025 archive, the real federal application; the "before". **Not in the repository** and not needed for the Virginia work (570 MB); git ignores the folder if you clone it there |
| `fact-graph/` | IRS-Public/fact-graph | 5599f75ba304 | 2026-09-01 | Fact Graph 3.1, the engine |
| `form-builder/` | IRS-Public/form-builder | c3396a683ea0 | 2026-09-01 | Flow XML + dictionary → static site |
| `taxpert/` | IRS-Public/taxpert | ce52fcc4e9f4 | 2026-09-02 | Fact Explorer, Browse All, Author Mode |
| `form-builder-examples/` | IRS-Public/form-builder-examples | 2eed6d4424f8 | 2026-09-02 | the IRS's reference applications, untouched; `direct-file/` inside it is the application the Virginia site (`virginia/direct-file/`) was copied from |

## Why they sit where they do

The five sit as siblings at the repository root because that is the layout the IRS's
Makefiles, Dockerfiles and compose files resolve against: `../../fact-graph` from inside an
example application, and `../../direct-file` for the port's transpiler. The Virginia site sits
two levels down, at `virginia/direct-file/`, for the same reason.

None of the four vendored trees is edited. The Virginia work is a copy of one application,
changed beside them (ADR-004 in `virginia/direct-file/docs/adr/`).

The archive is not vendored because it is 570 MB that the Virginia work never reads. Only the
port's `make transpile` needs it; for that, clone it at the pin beside the other four, and
`.gitignore` keeps it out of the repository:

```bash
git clone https://github.com/IRS-Public/direct-file.git && git -C direct-file checkout e365f9f43446
```

## Moving a pin

```bash
make bump-pin REPO=<repo> SHA=<40 characters>            # a dry run, with a drift report
make bump-pin REPO=<repo> SHA=<40 characters> APPLY=1    # does it
```

For the four vendored repositories this is a `git subtree pull --squash`. For the archive only
this table changes. Afterwards run
`make bootstrap`, `make test` and `make handoff-verify`.
