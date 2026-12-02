# Taking the Virginia work

This guide is for an engineering team at the Commonwealth of Virginia, or anyone else who
wants the Virginia return without the course project around it.

Everything added for Virginia is CC0 1.0, public domain, like the IRS code it sits on
(`LICENSE`).

## What you are taking

A Virginia resident income tax return: Form 760 from Line 1 to Line 36 for a W-2 filer, single
or joint, in tax year 2024. It is built as prototype rules on the IRS's own port of Direct File
onto its maintained Fact Graph and Form Builder stack. It consists of:

- **Ten fact modules** of XML rules (`facts/virginia*.xml`, one per section of the return),
  180 facts in all. Each fact cites its section of Va. Code Title 58.1 and its line of the 2024
  Form 760 instructions, and every tax-year figure is in one module, `virginiaConstants.xml`.
  The modules cover the deductions and exemptions for both filers, the rate schedule, the
  unemployment and military subtractions, the Commonwealth Savers deduction, the three
  low-income credits weighed against the deductions they bar, the Virginia tax withheld on
  W-2s and 1099s, the use tax by locality, and the amount owed or refunded.
- **Fourteen screens** in English and Spanish. They show what is already known, grouped by
  where it came from; offer a correction round; ask the four questions no one reports for the
  filer (locality, military service, Commonwealth Savers, untaxed purchases); present the
  return, with a Change link on every answer and print and download; and end with the signing.
- **A stand-in for your own records** (Lines 20 to 22), keyed by last name and date of birth.
- **A lookup from the federal ZIP code to the locality**, so the filer confirms the locality
  instead of looking it up when the ZIP lies in one city or county.
- **A rules workbench** (`virginia/direct-file/workbench/`, `make workbench`, port 3011).
  Policy staff change a figure or a rule in plain language, with a source for every number,
  watch fifteen worked examples rerun, and send the change for a policy approval and an
  engineering approval. Publishing writes the XML. It needs Node only, with no build step.
- **Checks**, in layers:
  - the schemas, the export rule, the constants module, the locality listing, the Spanish
    keys, the doc counts and the fact paths the docs cite (no JVM, about a minute);
  - the workbench's worked examples;
  - 50 households against an independent model of the rules, in the browser;
  - a ScalaTest that pins the four demos and runs the same households through the engine;
  - an axe pass over every Virginia screen;
  - and the port's own suite.

What it is not: a complete return, a filing system, or anything with identity in it. The gap
list in `virginia/direct-file/docs/virginia/README.md` says exactly what a state would still
have to build, in order of size.

## The one design rule

The Virginia modules read federal facts only through what the federal return already exports
to a state: the facts flagged for state systems in the IRS dictionary, and the Form 1040 XML
the state API delivered. `scripts/check-virginia-exports.py` enforces it. Today the modules
read 19 of the federal dictionary's exported paths.

The point of the rule is portability. If the federal service returned, the same modules would
be fed by the federal export, unchanged. Today, inside the port, they read the same facts from
the shared graph. The residency answer is the one exception: it gates the screens and computes
nothing.

Two more rules of the same kind hold inside the modules, and
`scripts/check-virginia-constants.py` enforces both:

- Every tax-year figure, date and rate sits in `virginiaConstants.xml`, so a new year is one
  edit in one file.
- The locality switches list every city and county with no default, so an unlisted locality
  fails loudly.

## How to take it

You do not need this repository. The change set is the difference between two folders: the
IRS's `direct-file` application at one pinned commit of `form-builder-examples`, and the
Virginia site. `export.sh` writes that difference as one patch, with the commits that built it
as a changelog beside it:

```bash
# in this repository
handoff/export.sh                     # writes handoff/patches/virginia.patch and CHANGELOG.md

# in a fresh clone of the IRS repository
git clone https://github.com/IRS-Public/form-builder-examples.git
cd form-builder-examples
git checkout 2eed6d4424f89680f48cb19290ddcb2a0147b09b   # the pin; see IRS_PINS.md
git apply --directory=direct-file --index ../path/to/handoff/patches/virginia.patch
```

`make handoff-verify` does exactly that against a fresh clone and runs the no-JVM checks
inside it. It ran clean on 2026-11-30.

The port builds against three other IRS repositories: `fact-graph`, `form-builder` and
`taxpert`. Clone them beside `form-builder-examples` at the commits in `IRS_PINS.md`. The
IRS's own quickstart in the `taxpert` repository covers the layout and the toolchain.

Then, from `direct-file/` in that clone:

```bash
make bootstrap        # once
make dev              # http://localhost:3008/app/direct-file
```

Open `/your-taxes/virginia/virginia-intro/?demo=1` (or Scenario → Virginia Demo 1 → Load
scenario) and step through to the return. Riley owes $698. The Virginia README in that folder,
`docs/virginia/README.md`, has the four hand checks and every command.

## Reading order

1. **The decision records**, in `virginia/direct-file/docs/adr/`:
   - `001-virginia-state-return.md`: what was added and left out, and why. One page.
   - `002-virginia-scope-extended.md`: the credits, the military and unemployment
     subtractions, the spouse, what was removed, and the IRS's own files that the change set
     touches.
   - `003-the-layout-for-growth.md`: why the rules are ten modules, where the single manifest
     of the demo households is, and what was deliberately not generalised.
   - `004-the-virginia-site-beside-the-irs-trees.md`: why the handoff is one patch against the
     IRS application at its pin.
2. **`handoff/POLICY_MAP.md`**: one row per rule, with the Form 760 line, the Virginia Code
   section, the facts, the federal facts they read and how those are exported, and the
   hand-check values. It also lists what is not modelled, with the reason.
3. **`handoff/FORM_760_FIELD_MAP.md`**: every field on the 2024 form and where it would come
   from in a prepopulated return: the federal return, a document, your own records, the
   filer, or arithmetic. The local-tax section explains why the only locality effects are
   the locality code and the use-tax rate.
4. **`CHANGELOG.md`** beside the patch: the commits that built the site, oldest first. Each
   names the rule, the law and the figure.
5. **`virginia/direct-file/docs/virginia/README.md`**: how to see it, the checks, and the gap
   list. `virginia/direct-file/workbench/README.md` covers the policy-staff tool.

## Licence and provenance

The IRS code is a work of the United States government: public domain in the US and CC0
worldwide. Everything added here is CC0 as well (`LICENSE`), so there is nothing to negotiate.
Nothing is branded as, or endorsed by, the IRS or Virginia Tax. Every Virginia screen says
that it is a demonstration, and the four demo households are invented.

The Virginia figures were read from the Code at law.lis.virginia.gov and from the 2024 Form
760 instructions, most of them on 2026-10-19 and 2026-10-20. `SOURCES.md` in this folder lists
each with its URL and the date it was verified (`export.sh` writes it from
`report/SOURCES.md`).

What this work still needs is Virginia Tax's own reading of every figure and citation. The
policy map flags two places to start: the subdivision of § 58.1-322.02 for the unemployment
subtraction, and the joint-return reading of the age deduction phase-out.

## Who to ask

Graham Chickering, Georgetown University, Digital Public Infrastructure, fall 2026.
