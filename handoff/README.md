# Taking the Virginia work

This folder is for an engineering team at the Commonwealth of Virginia, or anyone else who
wants the Virginia return without the course project around it.

The Virginia return is Form 760, Line 1 to Line 36, for a W-2 filer, single or joint, in tax
year 2024. It is built as prototype rules on the IRS's own port of Direct File. It is a
demonstration: it files nothing.

Everything added for Virginia is CC0 1.0, public domain, like the IRS code it sits on
(`LICENSE`).

## Start here

| You are | Read | Time |
|---|---|---|
| **An official** deciding whether this is worth a look | [BRIEF.md](BRIEF.md) | one page |
| **An engineer** taking the code | [guide/](guide/), pages 1 to 6 in order | half an hour |
| **A policy analyst** checking the rules against the law | [policy/](policy/README.md) | as long as the review takes |
| **A reviewer** who wants the diff | `make handoff`, then `handoff/virginia.patch` ([guide page 4](guide/4-taking-the-change-set.md)) | |

## What is ours and what is the IRS's

| | What | Whose |
|---|---|---|
| **Copied, not changed** | the rules engine, the site generator, the developer workspace | the IRS's, from its public GitHub repositories at pinned commits |
| **Copied, then changed** | one reference application, the port of Direct File: 20 of its 324 files carry an edit | the IRS's files, our edits |
| **Written here** | the Virginia rules, screens, checks, tests and Workbench (152 files), and the guides and commands around them | ours |

[Whose work is what](guide/2-whose-work-is-what.md) has the detail and says how to tell from a
path, and gives the command that lists every file.

## What is in this folder

```
handoff/
├── README.md                     this page
├── BRIEF.md                      one page for an official: the question, what was built, what it proves
│
├── guide/                        for the engineering team, in reading order
│   ├── 1-what-you-are-taking.md      the pieces and how they fit together
│   ├── 2-whose-work-is-what.md       the IRS's code, our code, and the line between them
│   ├── 3-the-design-rules.md         the design rules, and the decision records
│   ├── 4-taking-the-change-set.md    apply the patch to the IRS's repository and run it
│   ├── 5-what-is-left.md             what a state would still have to build and review
│   └── 6-from-prototype-to-service.md  the infrastructure a real service needs around the rules
│
├── policy/                       for a policy analyst: the law behind each line
│   ├── README.md                     which page answers which question
│   ├── policy-map.md                 one row per rule: the line, the Code section, the facts
│   ├── hand-checks.md                four households worked by hand
│   ├── not-modelled.md               what is left out, and why
│   ├── form-760-field-map.md         every field on the form and where it would come from
│   ├── local-taxes.md                the two places a locality touches the return
│   └── sources.md                    every figure's source and the date it was read
│
│
├── handoff.sh                    the one script behind the three commands below
└── virginia.patch                the whole change as one patch (written by `make handoff`, not in git)
```

## How the folder fits together

```mermaid
flowchart LR
  IRS["The IRS's application<br/>form-builder-examples at the pin"] -->|"plus virginia.patch"| SITE["The Virginia site<br/>virginia/direct-file/"]
  LAW["Va. Code Title 58.1<br/>2024 Form 760 instructions"] -->|"policy/sources.md"| MAP["policy/policy-map.md<br/>one row per rule"]
  MAP -->|"each row names its facts"| SITE
  SITE -->|"policy/hand-checks.md<br/>four households to the dollar"| PROOF["The checks"]
  GUIDE["guide/"] -.->|"explains"| SITE
```

The policy pages say what the rules should be and where the law says so. The change set is
those rules as code, expressed as a difference from the IRS's application. The guide walks an
engineer from one to the other.

## The commands

Run from the root of the repository. `make` alone lists every target.

| Command | What it does | Needs |
|---|---|---|
| `make handoff` | writes `handoff/virginia.patch` | git |
| `make handoff-verify` | clones the IRS repository at the pin, applies the patch, and confirms the result is the Virginia site, byte for byte | network |
| `make handoff-workspace DIR=…` | builds a state team's starting point in `DIR`: the IRS's four repositories at their pins with the patch applied | network |

To see the return itself first, with nothing but Docker: `make demo`.

## Who to ask

Graham Chickering, Georgetown University, Digital Public Infrastructure, fall 2026.
