# 2. Whose work is what

Most of the code in this repository is the IRS's, copied from GitHub and left alone. The
Virginia work is a thin layer on top. This page says which is which, and how to tell from a
path.

## The short version

| | What | Whose |
|---|---|---|
| **Copied, not changed** | The rules engine, the site generator and the developer workspace: three IRS repositories at pinned commits | the IRS's |
| **Copied, then changed** | One of the IRS's reference applications, the port of Direct File, from a fourth repository. A copy of it is the Virginia site: 324 files from the IRS, 304 of them exactly as published, 20 with an edit of ours | the IRS's files, our edits |
| **Written here** | The 152 files added to that copy (the Virginia rules, screens, scripts, checks, tests and the Workbench), and everything around it: the commands, the guides, this folder | ours |
| **Read, and cited** | The figures and rules of Virginia tax law, and the Census Bureau's table of ZIP codes | Virginia's and the Census Bureau's; our reading of them |

The counts are as of 2026-12-01. For the same line drawn file by file, ask git to compare the
IRS's application, which it holds in history, with the Virginia site. In the output, `A` is a file this work added and `M` is a file of the IRS's that it
changed; every file not listed is the IRS's, untouched.

```bash
IRS=$(git log --format=%H -E --grep="^Squashed 'form-builder-examples/' (content|changes)" | head -1)
git diff --name-status "$IRS:direct-file" HEAD:virginia/direct-file
```

## Copied from the IRS's GitHub, and never edited

These folders at the root of the repository are the IRS's published code, byte for byte, at
the commits `IRS_PINS.md` names. Nothing in them was designed or changed here. (The 2025
archive, IRS-Public/direct-file, the federal application as it ran, is not in the repository.)

| Folder | The IRS repository | What the IRS built |
|---|---|---|
| `fact-graph/` | IRS-Public/fact-graph | Fact Graph 3.1, the rules engine, and the XML format the rules are written in |
| `form-builder/` | IRS-Public/form-builder | the generator that turns flow XML and a fact dictionary into a static site |
| `taxpert/` | IRS-Public/taxpert | the developer workspace: the Scenario menu, Browse All, Author Mode, Fact Explorer |

They are in the repository because the IRS's build files expect them side by side.

A fourth IRS repository, IRS-Public/form-builder-examples, holds the IRS's reference
applications. It is not in this repository as a folder: the Virginia site is a changed copy of
its `direct-file/` application, and git history holds the original at the pinned commit.

## The Virginia site: the IRS's application, with our layer on it

`virginia/direct-file/` began as a copy of `direct-file/` in IRS-Public/form-builder-examples. Inside it the
three kinds of file sit together, and the path tells them apart.

**Ours, new.** Anything with Virginia in its name, and three whole folders:

| Path, under `virginia/direct-file/` | What |
|---|---|
| `src/main/resources/direct-file/facts/virginia*.xml` | the ten rule modules |
| `…/flow/your-taxes-virginia.xml`, `…/locales/virginia_es.yaml` | the screens and their Spanish |
| `…/website-static/js/virginia*.js`, `…/website-static/data/virginia-*.json`, `…/website-static/styles/components/virginia.css` | the browser scripts, the data and the look |
| `…/website-static/start/`, `…/website-static/proof/` | the start page and the proof page |
| `…/templates/fragments/va-masthead.html` | the Virginia masthead |
| `…/scenarios/virginia_demo_*.json` | the four demo households |
| `scripts/` (every file with `virginia` in its name, and `scripts/lib/`) | the checks, the 50 households, the independent model of the rules |
| `src/test/scala/gov/irs/directfile/VirginiaSpec.scala`, `src/test/resources/virginia-cases/` | the ScalaTest and its households |
| `workbench/` | the Rules Workbench, all of it |
| `docs/virginia/`, `docs/adr/` | the Virginia README and the four decision records |

**Ours, but starting from something of the IRS's.** These are new files in the application, so
the patch counts them as added, but they were not written from nothing:

- `templates/fragments/head.html` and `templates/fragments/js-templates.html` are copies of
  Form Builder's own templates with one change each (the IRS's analytics tag taken out; a
  Virginia footer added). `templates/fragments/usa-banner.html` and
  `templates/nodes/inputs/select.html` replace Form Builder's versions. Each file's first
  comment says what it changes and why.
- Riley and Morgan, among the demo households, are the IRS's saved scenario "Single 33k No
  Credits" with the residence, the birth date and the wages changed.

**The IRS's, with an edit of ours.** Twenty of the IRS's files carry a change. Most are a line
or two: `va` added to the list of states, the Virginia screens registered in the flow, one
import for the Virginia scripts, one for the stylesheet. The two large ones,
`locales/flow_en.yaml` and `locales/flow_es.yaml`, are generated files that hold every
screen's text, so the Virginia screens' text lands in them. The command above
lists all twenty, and ADR-002 in `virginia/direct-file/docs/adr/` says
what each change is and why.

**The IRS's, untouched.** Everything else in `virginia/direct-file/`: the federal rules (3,030
facts), the federal screens, the build, the page templates, the IRS's own tests.

## Around the site: ours

| Path, at the root | What |
|---|---|
| `Makefile`, `scripts/` | every command and the scripts behind them |
| `README.md`, `GETTING_STARTED.md`, `IRS_PINS.md`, `docs/` | the guides |
| `handoff/` | this folder |

## Read, not written: the law and the public data

The rules are our encoding of someone else's text, and the sources page keeps the two apart.

- **Virginia tax law.** Every figure, rate and date comes from the Code of Virginia, Title
  58.1, or the 2024 Form 760 and its instructions. [The sources](../policy/sources.md) give
  each with its URL and the date it was read. The reading is ours and has not been reviewed
  by Virginia Tax.
- **The ZIP code table.** `virginia-zip-localities.json` is built from the Census Bureau's
  2020 ZCTA-to-county file by `scripts/build-virginia-zip-localities.py`.
- **The federal facts the rules read.** The names, the meaning and the export flags are the
  IRS's, from its fact dictionary.

## What was designed here, and what was not

| Designed for this project | Designed by the IRS, used as published |
|---|---|
| Which lines of Form 760 to build, and how each rule reads the law | The Fact Graph engine and the fact dictionary format |
| The rule that Virginia reads only what the federal return exports | Which federal facts are exported to states |
| One module for every tax-year figure; localities with no default | Form Builder, the flow XML format, the page templates |
| Computing the return both ways to choose between a credit and the deductions it bars | The federal rules and the federal screens |
| The Virginia screens: what is prefilled, the correction round, the four questions, the return | The Scenario menu, Browse All, Author Mode, Fact Explorer |
| The stand-in for Virginia Tax's records, and the ZIP code lookup | The U.S. Web Design System the pages are drawn with |
| The Rules Workbench | |
| The checks, the 50 households and the independent model they are compared against | |
| The start page, the proof page, the Virginia masthead and footer | |

## Licence

The IRS code is a work of the United States government: public domain in the US and CC0
worldwide. Everything added here is CC0 as well (`LICENSE`), so there is nothing to negotiate.
Nothing is branded as, or endorsed by, the IRS or Virginia Tax. Every Virginia screen says
that it is a demonstration, and the four demo households are invented.

Next: [3. The design rules](3-the-design-rules.md)
