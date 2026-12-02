# The change set

Everything the Virginia work changed in the IRS's application, in three forms. All three are
generated from the commits by `make handoff`; none is edited by hand.

| File | What | In git? |
|---|---|---|
| [CHANGELOG.md](CHANGELOG.md) | The commits that built the Virginia site, oldest first. Each names the rule, the law and the figure. Read it to follow how the return was built. | yes |
| [FILES.md](FILES.md) | Whose file is whose: the files this work added, the IRS's files it changed, and how many of the IRS's it left alone. | yes |
| `virginia.patch` | The whole change as one patch on IRS-Public/form-builder-examples at the pin. | no: `make handoff` writes it here |

## Why the patch is not in the repository

The patch is the difference between two folders that are both already here:
`form-builder-examples/direct-file/` (the IRS's) and `virginia/direct-file/` (the Virginia
site). Keeping a third copy of the same information in git cost more than it gave:

- It is four megabytes, too large for GitHub to display, so nobody reads it there.
- It goes out of date with every commit to the Virginia site, and each refresh is another
  four-megabyte commit.
- Nothing depends on the committed copy. `make handoff-verify` and `make handoff-workspace`
  both write a fresh one before they use it.

So the patch is built when it is wanted, which takes about a second:

```bash
make handoff               # writes virginia.patch, CHANGELOG.md and FILES.md here
make handoff-files         # prints FILES.md without writing anything
make handoff-check         # are the committed files here still current? (no network)
make handoff-verify        # does the patch apply to a fresh clone of the IRS repository? (network)
```

To apply it, see [Taking the change set](../guide/4-taking-the-change-set.md).

Everything here is commit-based: uncommitted edits are not in it.
