# Contributing

This guide covers how to change the Virginia return. Get the site running first with
`GETTING_STARTED.md`.

## Where things are

Everything Virginia lives in the Virginia site, `virginia/direct-file/`: the IRS's `direct-file`
application, copied out of `form-builder-examples/` and changed here. Nothing under
`form-builder-examples/`, `fact-graph/`, `form-builder/` or `taxpert/` is ever edited (ADR-004).
The 2025 archive (`direct-file/`) is never modified either; it is the "before", and
`docs/archive-2025.md` says how to run it.

Paths in this guide are inside the Virginia site, relative to its
`src/main/resources/direct-file/` unless they start with `scripts/`, `workbench/` or `docs/`.

| What | Where |
|---|---|
| The rules | ten modules, `facts/virginia*.xml`, one per section of the return. Every tax-year figure is in `virginiaConstants.xml`; the localities are in `virginiaLocalities.xml` |
| The screens | `flow/your-taxes-virginia.xml`, with their Spanish in `locales/virginia_es.yaml` |
| The browser scripts | `website-static/js/virginia-*.js`, behind the one entry point `virginia.js` |
| The demo households | one manifest, `website-static/data/virginia-demos.json` |
| The Workbench | `workbench/` |
| The checks | `scripts/`, on the shared library `scripts/lib/vafacts.py` |
| The independent model of the rules | `scripts/lib/virginia-model.cjs`, written from the Code and deliberately not on that library |
| The tests | `VirginiaSpec.scala` and the browser checks |
| The decisions | `docs/adr/` |
| The maps a state reads | `handoff/POLICY_MAP.md` and `handoff/FORM_760_FIELD_MAP.md`, at the repository root |

The full inventory, one entry per file, is the "What is here" section of the Virginia README,
`docs/virginia/README.md`. That README ships in the handoff, so it is the only copy.

Two more guides go with this one. `docs/changing-the-return.md` is a table of "to change X, go
here, then run Y". `docs/surfaces.md` says what each page and tool is for: the Scenario menu,
Browse All, Author Mode, Fact Explorer and the Workbench.

## Three rules the code keeps

1. **Virginia reads only what the federal return exports to states.** The facts flagged for
   state systems in the IRS dictionary, and the Form 1040 XML the state API delivered.
   `scripts/check-virginia-exports.py` fails on anything else. The residency answer is the one
   exception: it gates the screens and computes nothing.
2. **Every tax-year figure sits in the constants module**, `facts/virginiaConstants.xml`, each
   with a tax year, and no date or dollar literal appears in any other module. Every locality
   is listed exactly once in each locality switch, with no default, so an unlisted locality
   fails loudly. `scripts/check-virginia-constants.py` enforces both.
3. **Every rule names its law.** A fact that computes a line or a figure cites its section of
   Va. Code Title 58.1 and its line of the Form 760 instructions in its `<Description>`; a helper
   (a rate as a percent for a sentence, a screen's gate) says which rule or screen it serves.
   A fact with no `<Description>` at all fails `scripts/check-virginia-constants.py`.

## Making a change

- One policy concept per commit, on a branch, rebased onto `main` before merging. Never
  force-push `main`.
- The commit subject names the rule. The body cites the law, the form line, the figure and its
  source, and says what the test proves. The commit log becomes the handoff's changelog, which a
  state engineer reads to follow how the return was built, so it has to read as a narrative.
  `report/PLAN.md` §9 is the full statement of what "done" means.
- A new fact gets a `<Name>`, a `<Description>` with its citation, and a row in
  `handoff/POLICY_MAP.md`. A changed figure gets a source. A changed sentence on a screen gets
  its Spanish re-keyed (the merge script names the stale key).
- The federal screens stay what they were. The one federal touch on the rules is `va` in the
  residence question; ADR-002 lists every other IRS file the change set touches, and a change
  to any of them is a reason to pause.
- Before committing anything that touched the Virginia site:

```bash
make check                          # the no-JVM checks, about a minute
```

- Once at the end of a round, not after every edit: `make test`, and with the site running,
  `make cases` and `make a11y`. Then `make stats STATS=--check` if a count in the prose may
  have moved.
- Before sharing the handoff package: `make handoff` rewrites the patch and its changelog from
  what is committed, and `make handoff-verify` proves the patch still applies to a fresh clone
  of the IRS repository at the pin.
- `make bump-pin` moves one IRS pin. Without `APPLY=1` it is a dry run that prints a drift
  report: the IRS files this repository's commits touched, and what moved in them upstream.
  ADR-004 explains why that list should now be empty.

## Things that cost us time

Each of these was learned the slow way. They are listed so the next person can skip the lesson.

- **The watcher regenerates on every save**, including saves our own scripts make. A browser
  check that starts during a regeneration sees half a site; wait for `[success]`.
- **USWDS radios are visually hidden inputs.** In Playwright, click the label, not the input.
  The combo box is driven by typing into `.usa-combo-box__input` and clicking a list option.
- **`page.waitForURL` and `networkidle` never settle** on the dev server because of live
  reload; wait for an element or a fixed delay.
- **The port's own Playwright (1.62) has no Chromium build for macOS 13.** The Virginia checks
  carry a pinned Playwright in `stack/browser-tools/` for that reason.
- **Form Builder content-addresses locale keys on the English text.** Change a sentence and
  its Spanish key changes; the merge script fails naming the stale key so no page shows
  `??placeholder??`.
- **FlowSpec wants `{category}-{subcategory}.xml` and matching routes**, and counts the five
  federal categories. A new module goes under one of them, and the step indicator then counts
  26 sections, which `tests/smoke.spec.js` says.
- **A Scala.js build reorders the engine bundle.** Every `make dev` and `make site` rebuilds
  `vendor/fact-graph/factgraph-3.1.0.js` in a different order with no change of meaning, so
  `make copy-fg` keeps the vendored copy when only the order differs. A diff in that file is a
  real rebuild.
- **The counts in the prose are checked.** `make check` fails on a stale "N facts" or "N
  households" sentence, on a demo's result quoted wrong, and on a `/va…` path the docs cite
  that the XML no longer has.
- **The demo households are generated.** Edit `website-static/data/virginia-demos.json`, then
  `python3 scripts/virginia-demos.py build`; `make check` fails if a scenario file drifts from it.
