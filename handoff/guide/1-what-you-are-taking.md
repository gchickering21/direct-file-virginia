# 1. What you are taking

A Virginia resident income tax return: Form 760 from Line 1 to Line 36 for a W-2 filer, single
or joint, in tax year 2024. It is built as prototype rules on the IRS's own port of Direct File
onto its maintained Fact Graph and Form Builder stack.

Everything in the table below was written for this project. It sits inside a copy of the IRS's
application, and [the next page](2-whose-work-is-what.md) draws the line between the two.

## The pieces

| Piece | What it is | Where, under `virginia/direct-file/` |
|---|---|---|
| **The rules** | Ten fact modules of XML, one per section of the return, 184 facts in all. Each fact cites its section of Va. Code Title 58.1 and its line of the 2024 Form 760 instructions, and every tax-year figure is in one module, `virginiaConstants.xml`. | `src/main/resources/direct-file/facts/virginia*.xml` |
| **The screens** | Fifteen screens in English and Spanish. | `flow/your-taxes-virginia.xml`, `locales/virginia_es.yaml` |
| **The records stand-in** | A stand-in for Virginia Tax's own records (Lines 20 to 22), keyed by last name and date of birth. | `website-static/data/virginia-records.json`, `website-static/js/virginia-records.js` |
| **The locality lookup** | A lookup from the federal ZIP code to the locality, so the filer confirms the locality, yes or no, instead of looking it up; the list of 133 appears only on No. | `website-static/js/virginia-locality.js`, `website-static/data/virginia-zip-localities.json` |
| **The Rules Workbench** | Policy staff change a figure or a rule in plain language, with a source for every number, watch fifteen worked examples rerun, and send the change for a policy approval and an engineering approval. Publishing writes the XML. It needs Node only, with no build step. | `workbench/` (`make workbench`, port 3011) |
| **The checks** | Six layers, listed below. | `scripts/`, `src/test/` |
| **The decisions** | Four decision records and the Virginia README, which has one entry per file. | `docs/adr/`, `docs/virginia/README.md` |

## What the rules cover

The modules cover the deductions and exemptions for both filers, the rate schedule, the
unemployment and military subtractions, the Commonwealth Savers deduction, the three
low-income credits weighed against the deductions they bar, the Virginia tax withheld on
W-2s and 1099s, the use tax by locality, and the amount owed or refunded.
[The policy map](../policy/policy-map.md) has one row per rule.

## What the filer sees

The screens show what is already known, grouped by where it came from; offer a correction
round; ask the four questions no one reports for the filer (locality, military service,
Commonwealth Savers, untaxed purchases); present the return, with a Change link on every
answer and print and download; and end with the signing.

## How the pieces fit together

```mermaid
flowchart TD
  FED["The federal return<br/>the IRS's rules and screens, unchanged"] -->|"only the facts the IRS exports to a state"| RULES
  REC["Virginia Tax's records<br/>a stand-in file, Lines 20 to 22"] --> RULES
  ASK["Four questions to the filer<br/>locality, military, Commonwealth Savers, purchases"] --> RULES
  RULES["The Virginia rules<br/>ten modules, facts/virginia*.xml"] --> SCREENS["The Virginia screens<br/>the return, line by line"]
  WB["The Rules Workbench<br/>policy staff, plain language"] -.->|"publishing writes the XML"| RULES
  CHECKS["The checks"] -.->|"hold the rules to the law, the docs and the export rule"| RULES
  ENGINE["The IRS's Fact Graph engine and Form Builder<br/>not changed"] --- RULES
```

The federal return feeds the Virginia rules through one narrow door, the facts the IRS already
exports to states ([the design rules](3-the-design-rules.md)). The engine that computes the
rules and the generator that draws the screens are the IRS's, used as published.

## The checks, in layers

- the schemas, the export rule, the constants module, the locality listing, the Spanish
  keys, the doc counts and the fact paths the docs cite (no JVM, about a minute);
- the workbench's worked examples;
- 50 households against an independent model of the rules, in the browser;
- a ScalaTest that pins the four demos and runs the same households through the engine;
- an axe pass over every Virginia screen;
- and the port's own suite.

## What it is not

A complete return, a filing system, or anything with identity in it.
[What is left](5-what-is-left.md) says what a state would still have to build.

Next: [2. Whose work is what](2-whose-work-is-what.md)
