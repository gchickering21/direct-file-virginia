# Under the hood: what is behind each link

This page is for anyone who scanned the poster and opened the start page. Each section is one
link on that page, in the same order: what you are looking at and what builds it. The last
section says how to open each page on your own machine. The diagrams are in
[architecture.md](architecture.md).

**The one idea.** The IRS published the code behind Direct File, and then three pieces of it as
libraries anyone can build on: **Fact Graph**, the rules engine; **Form Builder**, which turns
rules and screens written as XML into a static website; and **Taxpert**, a developer workspace.
It also published Direct File's federal return rebuilt on those pieces. This project adds a
Virginia return (Form 760) as a thin layer beside that federal return and publishes the result
as a website with no server behind it. Everything that computes runs in your browser.

## 1. The return: "Pick a household" and "Riley's return"

**What you see.** A start page with four invented Virginia filers, and behind each one the
federal screens followed by the Virginia ones, one question per page, in English or Spanish.
Riley Rappahannock, single, Richmond, owes $698.
Jordan Elizabeth, head of household, Norfolk, gets a $505 refund.

**What builds it.**

- **Every screen is a file.** Form Builder reads the flow XML, the fact dictionary and the
  locale files, and writes one HTML page per screen per language. There is no application
  server: GitHub Pages serves the folder.
- **The rules run in your browser.** Every page loads the Fact Graph engine and the dictionary,
  in which each fact is a path like `/vaTax` with either a question behind it or a formula over
  other facts. Answers are kept in the browser's session storage from page to page. Nothing is
  sent anywhere.
- **A household is a saved scenario.** A link ending in `?demo=1` loads one of the IRS's own
  saved scenarios with a dozen values changed. The manifest of the four is
  [virginia-demos.json](../virginia/direct-file/src/main/resources/direct-file/website-static/data/virginia-demos.json).
- **The Virginia layer** is what was written for this project inside the site: ten rule modules
  ([facts/virginia*.xml](../virginia/direct-file/src/main/resources/direct-file/facts/), 180 facts), fourteen screens in
  [flow/your-taxes-virginia.xml](../virginia/direct-file/src/main/resources/direct-file/flow/your-taxes-virginia.xml), the Spanish, and a dozen
  browser scripts that stand in for what a state would get from its own systems.
- **The one design rule.** A Virginia fact may read a federal fact only if the federal return
  already exports it to states; a script fails the build otherwise. The decision records in
  [virginia/direct-file/docs/adr/](../virginia/direct-file/docs/adr/) say why.

**Where.** [virginia/direct-file/](../virginia/direct-file/), a copy of the IRS's reference
application, changed here. The difference between the IRS's original and this folder is the
whole change set.

## 2. The Rules Workbench

**What you see.** Form 760 line by line with the statute beside each line, the values by tax
year, the questions the return asks, the screens, fifteen worked examples, and four reports.
On the hosted site a visitor can try a change; it stays in their browser.

**What builds it.** The live Workbench is a small Node application with no build step and no
database ([virginia/direct-file/workbench/](../virginia/direct-file/workbench/), port 3011).
Policy staff change a figure, a rule in plain language, a question or the words on a screen;
the worked examples rerun as they type; a policy reviewer, an engineer and, when words change, a
translator approve; and only then is the change written into the XML. The hosted copy is a
snapshot of the same tool that keeps a visitor's changes in their own browser and writes no file. The
[Workbench README](../virginia/direct-file/workbench/README.md) has the full description.

## 3. Test results: the proof page

**What you see.** What the checks found for the build you are looking at, with the commit it ran
on: the households, the accessibility scans and the test suite, each green or red.

**What builds it.** `make proof` ([scripts/proof.sh](../scripts/proof.sh)) writes three results
beside the page every time the site is published:

- **The households.** Fifty filers, the four demos among them, are loaded into the real pages
  in a headless browser. Every Virginia line is compared with an independent model of the
  return, [virginia-model.cjs](../virginia/direct-file/scripts/lib/virginia-model.cjs), written
  from the Code of Virginia rather than from the XML, so that the two can disagree.
- **The screens.** axe-core, checking WCAG 2.1 A and AA, over every Virginia route in English
  and Spanish.
- **The test suite.** The same households through the engine on the JVM, each demo's lines
  pinned to the cent, and the IRS's federal suites, unchanged.

## 4. The Fact Explorer

**What you see.** The whole dictionary, federal and Virginia, drawn as one graph: every fact,
what it reads and who reads it. Search for `va` to find the Virginia facts, or open `/vaTax`
and follow its inputs down to the federal income it starts from. It is a large page.

**What builds it.** This is the IRS's own tool, unmodified, in
[taxpert/packages/fact-explorer/](../taxpert/packages/fact-explorer/). For the hosted site,
[scripts/fact-explorer.sh](../scripts/fact-explorer.sh) points it at the Virginia site's flow
and dictionary and places the built page beside the site.

## 5. How the site is hosted

One command, `make publish`, generates the site, builds the Explorer and the Workbench snapshot
beside it, runs the checks into the proof page, and pushes the folder to a branch that GitHub
Pages serves as files. There is no server-side code, no database and no cost.
[hosting.md](hosting.md) has the details.

## 6. The code

The repository holds three of the IRS's published libraries at pinned commits, never edited
([IRS_PINS.md](../IRS_PINS.md)). The Virginia work is one of the IRS's reference applications,
copied and changed beside them, plus the Makefile, the scripts and the write-up. The
[README](../README.md) says where to start by who you are, and
[handoff/BRIEF.md](../handoff/BRIEF.md) is the one-page argument for a state. Everything written
for this project is public domain under CC0, like the IRS's code.

## 7. The same pages on your own machine

There are eight ways to look at or change the Virginia return. The start page, the proof page
and the Workbench were built for this project. Scenario, Browse All, Author Mode and Fact
Explorer are the IRS's developer workspace, shipped with the site. All eight run from this
repository, and the last column says how to open each one.

| Surface | What it shows | Who it is for | How to open it |
|---|---|---|---|
| **The start page** | The front door, section 1 above. | everyone; the link to give someone | `make demo` prints it: http://localhost:3008/app/direct-file/resources/start/ (and the hosted site, `docs/hosting.md`) |
| **The proof page** | What the checks found, section 3 above. | reviewers, the class | the start page, "The proof"; on the hosted site at `/resources/proof/` |
| **The site** | The interview itself: the federal screens, then the fourteen Virginia screens for a Virginia resident. One question per page. | everyone; the filer's view | `make demo` or `make dev`, then http://localhost:3008/app/direct-file/ |
| **Scenario** (top bar) | Load a saved household into the browser's Fact Graph, or copy the current one out. The four Virginia demos are under Existing scenarios. | anyone who wants a filled-in return | the Scenario button; or a `?demo=1` to `?demo=4` link, which loads the household without the menu |
| **Browse All** (top bar) | Every screen in the flow, federal and Virginia, grouped by section, with its conditions. The place to see where the Virginia screens sit and what gates them. | engineers, reviewers | the Browse All button; also `/all-screens/` |
| **Author Mode** | Edit the flow XML in place from the browser: the words, the order, the conditions on a screen. Saves to disk through its own API on port 3009. Works on the un-split pages, so it is off in the one-question-per-page builds. | engineers changing screens | `make -C virginia/direct-file dev-author` (JDK 21, sbt and Node on your PATH), then the pencil in the top bar |
| **Fact Explorer** | The whole dictionary as one graph, section 4 above. | engineers, the report | the Fact Explorer entry in the top bar, or the start page. Built beside the site by `make site-demo` and `make publish` (`scripts/fact-explorer.sh`), so the hosted copy has it at `/fact-explorer/direct-file`; under `make dev` or `make demo` it is the IRS's `taxpert/` stack on port 5180, which `make register-explorer` inside the Virginia site sets up |
| **The Workbench** | Form 760 line by line with the statute beside each, section 2 above. | policy staff, with an engineer and a translator | `make workbench`, then http://localhost:3011. A try-it copy (changes stay in the visitor's browser) is built into the hosted site at `/workbench/` (`docs/hosting.md`) |

**Which one when**

- **"Show me the Virginia return."** The start page, then a household; or a demo link.
- **"Where does this screen appear, and why not for me?"** Browse All, then the conditions on
  the screen.
- **"Change the words on a screen."** The Workbench (Screens filers see), which also keeps the
  Spanish in step; or Author Mode for the raw XML.
- **"A figure changed for next year."** The Workbench (Values), which writes the new figure as
  a rule on the tax year with its source.
- **"Add a question the return does not ask."** The Workbench (Questions asked).
- **"What does this fact depend on?"** Fact Explorer, on the hosted site or a `make site-demo`
  build; otherwise the Workbench's rule editor shows one line's inputs.
- **"Does the change still compute right?"** The Workbench's worked examples as you edit, then
  `make check`, then `make cases` once at the end.
