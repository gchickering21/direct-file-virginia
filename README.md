# A Virginia state return on IRS Direct File's public code

The IRS built Direct File, ran it in 25 states, published its source code into the public
domain, and suspended it in 2025. This repository asks one question of that code: could a state
that has an income tax, but no free filing tool of its own, pick it up and build one?

Virginia is the test case. We added a Virginia return (Form 760) to the IRS's own port of Direct
File, traced every rule to the Virginia Code, and kept the change small enough for a state team
to take as a single patch.

This is a class project for Digital Public Infrastructure at Georgetown, fall 2026. It is a
demonstration: nothing is filed, nothing is endorsed by the IRS or Virginia Tax, and the
households are invented.

## See it

**Hosted, nothing to install:** https://gchickering21.github.io/direct-file-virginia/app/direct-file/resources/start/

Open it and pick a household. `make publish` rebuilds the hosted copy, and
[docs/hosting.md](docs/hosting.md) explains how it is hosted for free.

**On your own machine,** with Docker Desktop installed and running:

```bash
make demo        # checks the machine, builds and serves the site, then prints the link to the start page
```

Then open http://localhost:3008/app/direct-file/resources/start/ and pick a household. Riley
Rappahannock, a single filer in Richmond, owes $698. The first build takes 10 to 20 minutes.
[GETTING_STARTED.md](GETTING_STARTED.md) covers the rest, including the native toolchain for
anyone who will edit rules all day.

The commands you will use, all from the root of the repository (`make` alone lists every one):

| Command | What it does |
|---|---|
| `make doctor` | checks the machine: Docker, disk space, free ports |
| `make demo` | Docker: builds and serves the site, waits for it, prints the links to the four households |
| `make logs` | Docker: follows the build and the site's logs |
| `make down` | Docker: stops the site |
| `make dev` | without Docker (JDK 21, sbt, Node 22): the same site, rebuilt on every edit |
| `make workbench` | the Rules Workbench at http://localhost:3011 (Node only) |
| `make check` | every check that needs no running site, about a minute |

[![The start page: four households as cards, what to look for, and the admin pages](docs/images/start-page.png)](https://gchickering21.github.io/direct-file-virginia/app/direct-file/resources/start/)

| Riley's return, Form 760 line by line | The Rules Workbench, Form 760 with the statute beside each line |
|---|---|
| ![Riley's Virginia return on the summary screen](docs/images/return.png) | ![The Rules Workbench's home page](docs/images/workbench.png) |

## Who you are

| You are | Start here | Then |
|---|---|---|
| **a classmate, the professor, or curious** | the start page above: the four households, the return, the Workbench | [docs/under-the-hood.md](docs/under-the-hood.md), a walk through each link on the start page and how to open each page locally; [docs/architecture.md](docs/architecture.md), one page with two diagrams; [handoff/BRIEF.md](handoff/BRIEF.md), the one-page argument |
| **an engineer** who wants to read or change the rules | [GETTING_STARTED.md](GETTING_STARTED.md), then [CONTRIBUTING.md](CONTRIBUTING.md) | [docs/changing-the-return.md](docs/changing-the-return.md) (to change X, go here), the decision records in [virginia/direct-file/docs/adr/](virginia/direct-file/docs/adr/) |
| **policy staff**, or anyone who wants to change a figure without reading XML | the read-only Workbench on the hosted site, under "Look under the hood" on the start page; to change anything, `make workbench`, then http://localhost:3011 | [the Workbench README](virginia/direct-file/workbench/README.md) |
| **a state team** taking the change set | [handoff/README.md](handoff/README.md) | [the guide](handoff/guide/), five pages in order; [the policy pages](handoff/policy/README.md), with the policy map and the Form 760 field map; [the change set](handoff/change-set/README.md) |

The course material (the dated notes, the report figures) is in
[report/](report/).

## Two names

These two names are used the same way in every guide.

| Name | Means |
|---|---|
| **the Virginia site** | `virginia/direct-file/`. The IRS's port of Direct File onto Fact Graph and Form Builder, copied out of `form-builder-examples/` and changed here. The Virginia return is added to it: ten small rule modules (`facts/virginia*.xml`), fourteen screens, the scripts and the checks. It is a static site with the engine in the browser, no login and no database, served at http://localhost:3008/app/direct-file/. |
| **the Workbench** | `virginia/direct-file/workbench/`. Where policy staff change a figure, a rule, a question or the words on a screen in plain language. Each change is tested against worked examples and approved before anything is written into the XML. Port 3011, Node only. |

## What is in this folder

Ours:

| Path | What |
|---|---|
| `virginia/direct-file/` | the Virginia site: the IRS's `direct-file` application, copied out of `form-builder-examples/` at the pin and changed here. It sits two levels deep so the IRS's `../../` paths to its sibling libraries still resolve |
| `Makefile`, `stack/` | every command, and the scripts behind them: the machine check, the toolchain, the Docker overlays, the pinned browser tools. `make` alone lists the targets |
| `GETTING_STARTED.md`, `CONTRIBUTING.md`, `docs/` | the guides: how to run it and how to change it, plus how the pieces fit (with diagrams), hosting the site for free, the change table, and the macOS 13 detours |
| `handoff/` | the package for a state: the brief, a five-page guide, the policy pages (the policy map, the hand checks, the Form 760 field map, the sources), the change set, and the scripts that write it and prove it applies |
| `report/` | course material: the dated working notes, the figures |
| `IRS_PINS.md` | which commit of each IRS repository is used here, and how to move one |

The IRS's, at the commits in `IRS_PINS.md`, vendored as squashed subtrees:

| Path | What |
|---|---|
| `form-builder-examples/` | the IRS's reference applications, untouched. `direct-file/` inside it is the application the Virginia site was copied from; the difference between the two is the change set |
| `fact-graph/` | Fact Graph 3.1, the rules engine |
| `form-builder/` | Flow XML and a fact dictionary to a static site |
| `taxpert/` | the developer workspace: the Scenario menu, Browse All, Author Mode, Fact Explorer |

[Whose work is what](handoff/guide/2-whose-work-is-what.md) draws the line between the IRS's code
and ours in full, down to the file.

You will not need to open any of them to work on the Virginia return, and nothing in them is
ever edited
([ADR-004](virginia/direct-file/docs/adr/004-the-virginia-site-beside-the-irs-trees.md)). They
are here for two reasons: the IRS's build files expect them as siblings, and a state team
should start from exactly the IRS's tree.

## Licence

The IRS code is a work of the United States government: public domain
in the US and CC0 worldwide. Everything added here is CC0 as well ([LICENSE](LICENSE)).

Nothing here is branded as, or endorsed by, the IRS or Virginia Tax. Every Virginia screen says
that it is a demonstration, and the demo households are invented.

## Contact

Graham Chickering, Georgetown University, Digital Public Infrastructure, fall 2026.
