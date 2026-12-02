# 4. Taking the change set

You do not need this repository to run the Virginia return. The change set is the difference
between two folders: the IRS's `direct-file` application at one pinned commit of
`form-builder-examples`, and the Virginia site. `make handoff` writes that difference as one
patch, `virginia.patch`, with the commits that built it as a changelog beside it
([the change-set folder](../change-set/README.md)).

## The short way: one command

From a clone of this repository:

```bash
make handoff-workspace DIR=~/virginia-return
```

It clones the four IRS repositories from GitHub at the commits in `IRS_PINS.md`, side by side
in `DIR`, applies `virginia.patch` to the IRS's application, and prints what to run next. The
result has nothing of this repository in it: the IRS's code as published, plus the patch.

## The same thing, by hand

```bash
# in this repository
make handoff                          # writes handoff/change-set/virginia.patch

# in a fresh clone of the IRS repository
git clone https://github.com/IRS-Public/form-builder-examples.git
cd form-builder-examples
git checkout 2eed6d4424f89680f48cb19290ddcb2a0147b09b   # the pin; see IRS_PINS.md
git apply --directory=direct-file --index ../path/to/handoff/change-set/virginia.patch
```

The port builds against three other IRS repositories: `fact-graph`, `form-builder` and
`taxpert`. Clone them beside `form-builder-examples` at the commits in `IRS_PINS.md`. The
IRS's own quickstart in the `taxpert` repository covers the layout and the toolchain.

## Run it

From `direct-file/` in that clone:

```bash
make bootstrap        # once
make dev              # http://localhost:3008/app/direct-file
```

Open `/your-taxes/virginia/virginia-intro/?demo=1` (or Scenario → Virginia Demo 1 → Load
scenario) and step through to the return. Riley owes $698. The Virginia README in that folder,
`docs/virginia/README.md`, has the four hand checks and every command.

## Prove it

`make handoff-verify` clones the IRS repository at the pin, applies the patch there, and runs
the no-JVM checks inside the clone. It ran clean on 2026-12-01. `make handoff-check` is the
part of that which needs no network: the links in this folder resolve and the generated files
match what is committed.

Next: [5. What is left](5-what-is-left.md)
