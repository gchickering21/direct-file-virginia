# Pinned IRS repositories

Every IRS repository used here is held at one commit. Four are vendored as squashed git
subtrees; the fifth, the 2025 archive, is fetched on request. Moving a pin is a deliberate
commit that names the new commit in this table and re-runs the build and the Virginia checks.
Dates are the upstream commit dates.

| Folder | Upstream | Commit | Date | Role |
|---|---|---|---|---|
| `direct-file/` | IRS-Public/direct-file | e365f9f43446 | 2026-06-11 | the 2025 archive, the real federal application; the "before"; never modified. **Not vendored**: `make fetch-archive` puts it here (570 MB), git ignores it |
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

The archive is not vendored because it is 570 MB that the Virginia work never reads.
`make fetch-archive` clones it at the pin when someone wants the "before" or the port's
`make transpile`, and `.gitignore` keeps it out of the repository.

## Moving a pin

```bash
make bump-pin REPO=<repo> SHA=<40 characters>            # a dry run, with a drift report
make bump-pin REPO=<repo> SHA=<40 characters> APPLY=1    # does it
```

For the four vendored repositories this is a `git subtree pull --squash`. For the archive only
this table changes, and `make fetch-archive` then fetches the new commit. Afterwards run
`make bootstrap`, `make test` and `make handoff-verify`.
