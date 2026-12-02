# Working notes

Dated findings from standing the code up and reading it. Each one is a candidate
sentence in the report or a line in the contributor guide; move it there when used.

## 2026-10-19 standing up the stack

- **The archived repo needs a Docker newer than it says.** The compose file uses
  `additional_contexts` (Compose 2.17+, March 2023) and the Dockerfiles declare the
  `docker/dockerfile:1.7-labs` frontend. The IRS onboarding doc says only "make sure
  docker is up-to-date". On a 2017 Mac stuck on macOS 13, Docker Desktop 4.48.0
  (October 2025) is the last installable release and works; 4.49.0 requires macOS 14.
- **The state API no longer builds or runs as published.** Its development profile and
  its tests use a fake state's certificate, `fakestate.cer`, which expired on
  2025-08-30; a second fixture expired 2024-10-24. The unit test
  `CachedDataServiceTest.testRetrievePublicKeyFromCert_Success` fails with
  `E_CERTIFICATE_EXPIRED`, which fails `./mvnw package`, which fails the image build.
  Skipping tests (`MAVEN_OPTS=-DskipTests`) would build the image, but the development
  runtime reads the same expired certificate (`application-development.yaml`,
  `cert-location-override`), so the federal-to-state export would still refuse. This is
  the state integration path, the one states depended on. For the report: a public
  codebase with no maintainer decays on a schedule its fixtures set, and the first thing
  to rot was the part states used. For our build: not needed; the Virginia return lives
  inside the federal app, not behind the export.
- **The API and the login simulator build without changes.** Compose with
  `api csp-simulator` is the minimum stack for the pre-submit flows; `state-api` is
  optional and currently broken as above; the monitoring and email services are never
  needed for development.
- **The client pins Node 18.20.4** (`df-client/.nvmrc`); `npm install` is clean under
  it, with audit warnings only.
- **Resource footprint on the build machine:** the Docker VM needs several GB free for
  the Maven and sbt layers; the MDI stack's startup pinned a core while the build ran, so
  stop other stacks during a first build.
- **Two more things in the compose file have rotted, both fixed outside the IRS tree
  (`stack/overrides.yaml`, applied by the root `Makefile`).** (1) `localstack` is pulled
  by its floating `latest` tag; by October 2026 that image is a licensed product that
  exits with code 55 without a paid token. The newest 4.x community release runs the
  IRS init scripts unchanged. (2) Redis is published on the host at 6379 with no
  variable to move it, so it collides with any other Redis on the machine; the API only
  needs it on the compose network. For the report: an unpinned dependency is a promise
  someone else can break, and the IRS's own guide could not have warned about either.
- **Disk.** A first build of the API image left the Docker VM at 1.2 GB free (build
  cache for the Maven and sbt stages, plus two LocalStack images). `docker builder
  prune` reclaimed 2.3 GB afterwards. Budget 10 GB free for a first build.
- **One more rot item, in the client path.** The login simulator proxies to the Vite dev
  server on the host as `host.docker.internal`. Vite's January 2025 security fix
  (5.4.12) rejects any Host header it was not configured to allow, and the IRS config
  predates it. Vite allows every `*.localhost` name by default, so the override points
  the simulator at the host as `client.localhost` with a compose `extra_hosts` entry.
  Fourth item fixed outside the IRS tree; the tree is still byte-for-byte upstream.
- **The gate is passed (2026-10-19 evening).** Through the simulator: login with any
  email, the welcome page, the IRS data-import mock, the checklist, and the "About you"
  interview with facts saved to the API (the URL carries the primary filer's collection
  id). Driven by a Playwright script against `http://localhost:5000/df/file`; no server
  errors and no page errors. The federal app as published runs.
- **Trap: `docker compose up --build` after a cache prune rebuilds everything.** It
  re-ran the full Maven and sbt build and pushed the VM to 2.6 GB free before it was
  stopped. The Makefile's `stack-up` now builds only missing images; `stack-build`
  rebuilds on purpose.

## 2026-10-19 the engine was not archived with the app

Graham pointed at github.com/IRS-Public/fact-graph. It is the start of a thread that
changes the project's premise. As of October 2026 the IRS-Public organisation holds an
active ecosystem, all CC0, all citing the SHARE IT Act of 2024 (Pub. L. 118-187) as
authority:

| Repository | What it is | State |
|---|---|---|
| `direct-file` | the 2025 application | README: archived, not maintained; last push 2026-06-11 |
| `fact-graph` | Fact Graph 3.1, the rules engine as a standalone library (JVM + Scala.js), with a Fact Dictionary 3.1 specification and an ADR (June–Aug 2025) | created 2025-09-19, pushed 2026-09-01, IRS staff maintained ("development occurs in a private repository and approved changes are pushed in real time"); external PRs not accepted |
| `tax-withholding-estimator` | TWE 2.0, live on irs.gov 2026-02-27, rebuilt on the Fact Graph | maintained |
| `eitc-assistant` | live 2026-04-29, rebuilt on the Fact Graph | pushed today |
| `form-builder` | a Scala library: Flow XML + a fact dictionary + YAML locales → a static multi-language questionnaire site; the generalisation of TWE's and the EITC Assistant's presentation layer | active |
| `form-builder-template` | a cookiecutter that generates a new Form Builder application | active |
| `form-builder-examples` | Credit Assistant, TWE, a SNAP/Medicaid benefits-enrollment demo, and **a port of Direct File's entire `df-client-app` interview onto Form Builder, fact dictionary carried over unchanged, Flow XML generated by a transpiler** | active |
| `taxpert` | inspection tooling: Fact Explorer, Browse All, Author Mode, scenario mode | active; "experimentation over maintainability", not for production |

What this means:

- **The reusable part was extracted and kept.** The Fact Graph 3.1 ADR says in its own
  words that the engine "cannot currently be leveraged to support applications beyond its
  original consumer, Direct File" and sets out to fix that; TWE and the EITC Assistant are
  the proof. The IRS's own position, in the Taxpert ADR, is that the stack applies to "any
  application or government agency (federal, state, local, etc.) building questionnaire
  applications". The thesis "public code is reusable infrastructure" is no longer our
  claim alone; it is the IRS's stated practice, with a maintained toolchain behind it.
- **The archived app is now a historical artefact, and the IRS has re-expressed its
  interview on the maintained stack.** A state deciding today would not start from
  `direct-file`; it would start from `form-builder-template` or the ported Direct File,
  which needs no Spring Boot, no Postgres, no identity provider to run: it is static HTML
  plus the engine in the browser.
- **For the report:** question 3 gains the whole ecosystem; question 4 gains the SHARE IT
  Act as the primary legal source; question 5's "future developments" is now documented by
  the IRS itself. The repositories disclose that "artificial intelligence was used in
  generating portions of this codebase". The stack is labelled draft, not for production.
- **For the build, a decision (see the plan of that date, in git history):** keep the Virginia return inside the archived
  app as planned, move it onto the maintained stack (the ported Direct File plus a Virginia
  fact module and flow module), or do the fact module once and run it in both.

- **The federal-to-state contract is in the dictionary.** 57 facts across 9 modules carry
  `<Export stateSystems="true"/>` (names, dates of birth, relationships, residency
  durations, dependents' status, educator expenses, and so on); the state API exported
  those plus the MeF XML to a state's filing software. A Virginia module that depends only
  on those facts is one that the real export would have fed. That is the design rule for
  the integration half of the project, and a test can enforce it.

## 2026-10-19 standing up the IRS port of Direct File (Form Builder)

- **Homebrew is the wrong way to get a JDK on this Mac.** On macOS 13 Homebrew has no
  prebuilt bottles left, so `brew install openjdk@21` compiles the JDK and OpenSSL from
  source, hours on a 2017 machine. Prebuilt Temurin 21 and the sbt launcher zip, unpacked
  under `~/.dpi-toolchain`, took two minutes (`stack/toolchain.sh`). The IRS's own
  onboarding suggests coursier or SDKMAN for the same reason.
- **The port's bootstrap compiles in under a minute each** for fact-graph (JVM + Scala.js)
  and form-builder once sbt has its own dependencies. Far lighter than the archived app's
  Maven build.
- **One gap in the IRS quickstart:** the port's `make bootstrap` runs the Taxpert UI's
  build script, which imports `rolldown`, a dev dependency of the Taxpert package; a
  `file:` npm dependency does not install the dependency's dev dependencies, so the step
  fails on a fresh clone until `npm install` has been run inside `taxpert/packages/ui`.
  Our `make port-bootstrap` does that first.
- **Gate B3 passed (2026-10-19, late).** The IRS's port runs natively (`make port-dev`,
  http://localhost:3008/app/direct-file) with the Taxpert workspace: Product Experience,
  Path Mode, Browse All, Scenario modal (161 saved fact graphs, filterable by filing
  status, topic and source), Fact Inspector. Loading "Single 33k No Credits" and opening
  the amount pages shows the engine computing in the browser: AGI $34,333, standard
  deduction $14,600, taxable income $19,733, tentative tax $2,135, balance due $901. No
  page errors. That scenario is the candidate Virginia household.
- **Port build times:** fact-graph 13 s, form-builder 23 s, the port's own compile and
  727-screen site generation 30 s, all with sbt warm. The watcher regenerates on edit.

## 2026-10-19 the first Virginia rules compute

- **Hand check, household 1 ("Single 33k No Credits" as a Virginia resident):** federal AGI
  $34,333; no age deduction (born 1997); no Social Security; Line 9 VAGI $34,333, above
  the $11,950 threshold; Line 11 standard deduction $8,500; Line 12 exemptions 1 × $930;
  Line 15 taxable $24,903; Line 16 tax = $720 + 5.75% × ($24,903 − $17,000) = $720 +
  $454.42 = $1,174.42 → **$1,174**. The engine, through the port's summary page: AGI
  $34,333, age deduction $0, VAGI $34,333, standard deduction $8,500, exemptions $930,
  taxable $24,903, **tax $1,174**. Line for line.
- **What it took:** one fact module (`facts/virginia.xml`, 27 facts, every one citing its
  section of Va. Code Title 58.1), one flow module of two pages, `va` added to the federal
  state enum and the residence question, one line in `flow/index.xml`. Both XML files
  validate against the IRS's RELAX NG schemas unchanged. The engine, Form Builder and the
  federal facts were not touched. The watcher regenerated the 140-page site in 22 s.
- **The port's generated `locales/flow_en.yaml` picks up the Virginia strings** on its own;
  it is build output the IRS commits, so we commit it too.
- **Hand check, household 2** (same scenario, born 1955-05-05, wages $56,000): federal AGI
  $57,000; AFAGI $57,000; age deduction $12,000 − ($57,000 − $50,000) = $5,000; VAGI
  $52,000; standard deduction $8,500; exemptions $930 + $800 = $1,730; taxable $41,770;
  tax $720 + 5.75% × $24,770 = $2,144.28 → **$2,144**. Engine: $5,000 / $52,000 / $8,500 /
  $1,730 / $41,770 / **$2,144**.
- **The export check caught a real violation on its first run:** `/claimedDependentsCount`
  is derived inside the federal dictionary and not exported, so a state would never have
  received it. Virginia must count dependents from the per-dependent facts the export does
  carry. The rule is worth having precisely because it is easy to break by reaching for
  the convenient federal fact.

## 2026-10-20 what else was checked

- **Eleven edge households against an independent model of the rules** (a 30-line
  JavaScript oracle written from the Code, not from the XML), through the port's Scenario
  modal: below the filing threshold ($0 and the notice shown); each rate band ($51, $90,
  $370); born 1935 on $90,000 (the full $12,000 regardless of income); 65 on $70,000 (phased
  out to exactly $0); a Social Security filer from the IRS's own corpus (benefits
  subtracted on Line 5 and excluded from AFAGI); a claimable dependent on $3,000 of wages
  (standard deduction limited to $3,000); married filing jointly on $101,499 ($17,000,
  two exemptions, $4,494); blind ($1,128); and a California resident, who is sent past
  the Virginia pages whether loading the URL directly or clicking Next. All pass. Now in
  the port as `scripts/virginia-cases.py` and `scripts/virginia-cases.cjs`.
- **The Spanish site** generates the Virginia pages (English text) without breaking.
- **The port's parity check against Direct File passes with the Virginia module in place**
  (`make transpile-verify`): declaration order is navigation order across 175 scenarios and
  25,733 steps with 0 violations; every federal screen shows for exactly the taxpayers it
  shows for upstream across 161 scenarios and 89,329 decisions, 0 unexpected differences
  (the 7 known ones are the IRS's own list). Adding a module after the federal ones
  disturbed nothing.
- **The port's browser smoke suite cannot run on this Mac:** its Playwright (1.62) has no
  Chromium build for macOS 13 ("Playwright does not support chromium on mac13"), so all
  nine tests fail before opening a page. A teammate on macOS 14 or newer runs `make site &&
  make smoke` as written. On this machine the same checks were repeated by hand with
  Playwright 1.58 against the production build (below).
- **Smoke checks repeated with Playwright 1.58 against the dev build:** the engine boots with
  no page errors, both filers seed, typed answers read back, a required question blocks
  Continue, the first ten pages walk, the Spanish intro carries Direct File's Spanish. Two
  findings: the step indicator now counts 26 sections, so the port's smoke spec (which
  hard-codes 25) is updated in our change set; and the Spanish Virginia page was empty,
  because the generated Spanish locale file only knows federal keys. The two Virginia screens
  now carry hand-written Spanish, merged by a script that also fails if the English (and so
  the content-addressed keys) changed underneath it. The Spanish summary computes $1,174.

## 2026-10-20 the prepopulate-and-ask design, built

- Form 760 now runs Line 1 to Line 36 in the port: withholding from the W-2s (box 17),
  the three lines that are Virginia Tax's own records (writable placeholders here),
  the two Schedule ADJ items a filer must be asked about (lottery prizes under $600,
  Commonwealth Savers contributions with the $4,000 cap and the age-70 rule), the locality
  code (133 cities and counties, asked and confirmed) and the consumer's use tax at the
  locality's rate (5.3 / 6 / 6.3 / 7%). Facts: 49 in `virginia.xml`, 4 in
  `virginiaLocalities.xml`. Seven screens, in English and Spanish. Riley owes $873; Morgan
  owes $1,672; both match the hand math line for line, and all thirteen harness households
  pass against the extended independent model.
- **Design rule confirmed in code:** every federal fact the Virginia module reads is
  exported (the W-2's state withholding is in the MeF W-2), and the export check now treats
  our own modules as ours. The one thing a state would plug in is the three Virginia-records
  lines.
- **The mockup's correction screens are built (later the same day).** A correction round:
  "Is everything right?" → what needs correcting → correct the date of birth, or a W-2 as a
  whole document → "Your correction is saved. Here is what it changed", with what you owe now
  versus before, each item was → now, and the lines that moved. The inputs are ordinary
  fg-sets bound to the federal facts, so both returns change; the before/after view is a
  40-line app script that snapshots the lines when a correction screen opens. Verified on the
  real screens: Riley's date of birth to 1955 takes what he owes from $873 to $174, seven
  lines moved.
- **The 133-radio locality question became a searchable combo box** without touching Form
  Builder: Flow XML already has a `<select>` input and the runtime already handles it; this
  app overrides the select template to wrap it in a USWDS combo box, which filters as you
  type and fires `change` on the select. Typing "Charlottes" offers Charlottesville City, and
  the locality code on the summary follows.
- **Click-through verified on the real screens (2026-10-20):** load the IRS's "Single 33k No
  Credits", answer Virginia on the federal residence question, then Next through the
  Virginia intro, what-is-known, locality (Richmond City), lottery yes and $450, savers no,
  untaxed purchases yes and $400, to the summary: locality 760, Line 7 $450, tax $1,149,
  withheld $300, use tax $24, amount owed $873. No page errors. Each yes/no question's
  amount appears as its own screen only after a yes, which is the port's
  one-question-per-screen splitting doing the right thing. The Spanish pages carry the
  Spanish with no missing keys and the same $873. Port tests 12 of 12.

## 2026-10-20 evening: the state-side stub, more households, accessibility

- **Lines 20 to 22 now come from a stand-in for Virginia Tax's records**, a JSON file keyed
  by last name and date of birth, applied by a 30-line script on any Virginia screen. It is
  the state-side half of "the government already knows": Riley's $200 of estimated payments
  and Morgan's $150 carried-over overpayment appear before either sees the screen, and the
  amounts owed fall to $673 and $1,522. The facts stay correctable. In a state-run service
  the file is the state's own database.
- **Sixteen households pass** against the independent model: the 6.3% (Halifax, $63) and 7%
  (Williamsburg, $70) use-tax tiers and a refund after $2,000 of estimated payments joined
  the thirteen. The model accounts for the records stand-in the way the page does.
- **Accessibility: zero axe violations** (WCAG 2.0 and 2.1, A and AA) across the fourteen
  Virginia screens with a correction round open, main content scoped. The combo box and the
  correction view are USWDS markup and a plain table, which is why. Kept as
  `scripts/virginia-a11y.cjs`.
- **CONTRIBUTING** gained the port section: toolchain, targets, where things are, and the
  six things that cost time (the watcher, USWDS radios, the combo box, Playwright on macOS
  13, content-addressed locale keys, FlowSpec's naming rule).

## 2026-11-02 the rules corrected and extended, the screens finished, the tooling

- **Two rule corrections.** Withholding now counts only the W-2s whose box 15 names Virginia:
  the box 15 answer is not exported, but the W-2's MeF state code (`/formW2s/*/xmlStateCd`)
  is, and Direct File sets it from the residence answer whenever box 15 is filled in, so
  `/formW2s/*/vaStateIsVirginia` is "a resident return and a code present" and the ScalaTest
  asserts the strict `"VA"`. A W-2 with box 15 blank and an amount in box 17 (three IRS
  fixtures do this) no longer counts. And the lottery subtraction is gone: Va. Code
  § 58.1-322.02(7) subtracts only an amount "included therein", in federal AGI, and Direct
  File has no gambling income, so the October question could only subtract what was never
  added. Riley's Line 7 falls to $0 and what he owes rises from $673 to $698.
- **The spouse on a joint return** is in for Lines 4 and 12: `/vaSpouse` finds the filer whose
  exported `isPrimaryFiler` is false (the `/secondaryFiler` pointer is not exported), the four
  Section B boxes follow, and the age deduction is two halves. Assumption written into
  `/vaSpouseAgeDeductionAllowed`: each spouse's $12,000 is reduced by the same joint excess
  over $75,000; if Virginia Tax's worksheet reduces the combined $24,000 once, that one fact
  changes. Flagged for Virginia Tax in the policy map.
- **Military benefits capped by the 1099-Rs** (`/vaForm1099RTaxableAmounts`), since the
  subtraction is of an amount in federal AGI; basic pay stays capped at the household's wages
  because the per-filer wage facts are not exported.
- **Unemployment benefits subtracted with no question** (Schedule ADJ code 37): each exported
  1099-G's amount less what was repaid. Jordan's two $1,000 1099-Gs take Line 7 to $2,000, the
  family VAGI under the guideline, and the refund from $405 to $505; the refundable EITC still
  wins. The subdivision of § 58.1-322.02 is cited by section only; flagged.
- **The Form 760 line facts are Switches** over the with-credit and without-credit pairs
  (`/vaTotalSubtractions`, `/vaTotalDeductions`, `/vaIsBelowFilingThreshold` joined `/vaTax`),
  so Line 9 is Line 1 minus Line 8 by construction either way.
- **Two rules of shape, enforced** (`scripts/check-virginia-constants.py`): every tax-year
  figure, date and rate-schedule amount between `constants:begin` and `constants:end`, each
  with a `<TaxYear>`, and no date or dollar literal outside; both locality switches list all
  133 localities explicitly with no default, so an unlisted locality fails loudly instead of
  taking `""` or 5.3%.
- **The screens, finished.** A sign page with the declaration on a required checkbox and a
  "Send to Virginia Tax" button that sets `/vaDeclarationSigned` and says nothing was sent;
  the review page with a Change link on each answer, a federal-versus-Virginia side-by-side,
  "why these numbers" disclosures for Lines 4, 7, 12, 16, 23 and 33, and Print and Download;
  the what-is-known page honest about the records stand-in (a card says whether it matched)
  and a correction target for a payment on record, the fourteenth page; a running estimate on
  every question page; save to a file and resume from it on the intro; the combo box carrying
  the runtime's `aria-invalid` and `aria-describedby` onto the visible input; the Spanish
  re-merged for all fourteen pages. The question count is four again.
- **The workbench** gained what the rules round needed in its federal stand-ins (the spouse,
  the W-2 state code, the 1099-R and 1099-G amounts), an unemployment example in place of the
  lottery one, and reports; its oracle takes the model's input shape. Its README is its record.
- **Tooling.** `make doctor` says whether a machine is ready (Docker or JDK 21 +
  sbt, Node 22, python3, xmllint, ports, a reordered engine bundle); `make handoff-verify`
  clones the IRS repository at the pin, applies the patch series and runs the checks inside
  it; `make stats` prints the true counts and `--check` fails the docs that disagree;
  `make bump-pin` moves one IRS pin with a drift report; `check-virginia-docs.py` fails on a
  fact path the docs cite that does not exist; `make ci-local` runs the lot in one run.
- **Fifty households** (from 28) against the independent model, now in
  `scripts/lib/virginia-model.cjs`: every threshold and cap hit exactly on both sides, the
  spouse's items, a blank box 15, a 1099-G, benefits capped by the 1099-R. The same files are
  committed under `src/test/resources/virginia-cases/` and **VirginiaSpec** runs them through
  the full dictionary with the four demos pinned (before the records stand-in's payments) and
  the invariants of any Form 760 this module can produce.
- The docs were reconciled to all of the above: the Virginia README rewritten, the counts in
  DEVELOPERS.md, the handoff README and brief, and ADR-002 fixed, `virginia-stats.py --check`
  and `check-virginia-docs.py` both clean.
- The browser suites (the 50 households, axe) and ScalaTest were run once at the end of the
  round; the outcome is appended below.
- **The outcome, 2026-11-02 evening:** `make ci-local` passes (schemas, export rule, constants block, Spanish
  keys, doc counts, fact paths in the docs, 15 workbench examples). `make port-test`: 27 of 27, VirginiaSpec
  included. The site built with scenario mode (152 pages). `make virginia-a11y` against the static build:
  zero violations over 38 passes (every screen in English and Spanish, the locality error state, where
  focus now lands on the visible combo-box input, and the unsigned Send). `make virginia-cases`: 50 of 50
  against the independent model. Two things the run caught: the cases harness drove the Scenario toolbar,
  a dev-server surface, so it now seeds the graph through sessionStorage like the axe script and runs
  against any build; and a household that carries a corrected Line 20 has to carry `/vaRecordsKey` too,
  or the records stand-in rightly resets the line, so the generator sets it.

## 2026-11-02 the repository made easier to enter

- **Three guides instead of five.** `README.md` is the map: the question, `make demo`, three names
  (the Virginia site, the 2025 archive, the Workbench), where to go, what is ours and what is the
  IRS's. `GETTING_STARTED.md` is the Docker path, the native path, the four demo links, the checks
  and the port's troubleshooting table; `CONTRIBUTING.md` opens with the Virginia site rather than
  the 2025 archive. `DEVELOPERS.md` and `SETUP.md` are gone; the macOS 13 detours and the 2025
  archive moved to `docs/macos-13.md` and `docs/archive-2025.md`, so the optional "before" no longer
  sits in the main path.
- **Two tables a state team asked for in effect.** `docs/surfaces.md`: the site, Scenario, Browse
  All, Author Mode, Fact Explorer and the Workbench, what each is for, who it is for, how to open it,
  and which one when. `docs/changing-the-return.md`: to change X, go here, then run Y, one row per
  kind of change, ending with "anything federal: do not".
- **A link that loads a household.** `website-static/js/virginia-demo-link.js`, imported ahead of the
  runtime: `?demo=1` to `?demo=4` or `?scenario=<file name>` fetches the scenario into the
  sessionStorage slot the runtime rehydrates from (the same seeding the browser checks use) and
  reloads without the parameter. `make demo` runs doctor, builds and serves in Docker, waits for the
  site and prints the four links; `make demo-links` prints them again. Author Mode and the Workbench
  gained root targets (`make port-author`, `make workbench`, `make workbench-check`), and `virginia`
  at the root is a symlink into `form-builder-examples/direct-file/`, so the IRS's folder name stays
  (the handoff depends on it) and the listing still explains itself.
- The doc checks follow: `virginia-stats.py --check` and `check-virginia-docs.py` now read the new
  guides and `docs/`, skipping any that a clone of the IRS repository does not have.

## 2026-11-02 the Makefile cut to what a newcomer types

- **Plain verbs, three groups.** `make` now lists twenty targets under "run it", "check it" and
  "maintain it": `demo`, `dev`, `up`, `down`, `logs`, `author`, `workbench`, `bootstrap`; `check`,
  `test`, `cases`, `a11y`, `workbench-check`, `doctor`; `stats`, `handoff`, `handoff-verify`,
  `bump-pin`. The `port-` prefix is gone from the names a person types (nobody outside this repository
  knew what "port" meant); the old names are aliases at the end of the file so the dated notes, the
  handoff package and muscle memory still work.
- **The native path is one command.** `make dev` depends on a stamp (`stack/.bootstrapped`, ignored)
  that in turn depends on `IRS_PINS.md` and the two libraries' build files, so a fresh clone
  bootstraps itself and a pin bump bootstraps again without anyone remembering to. `make author` and
  `make test` share the stamp.
- **Gone or hidden.** `virginia-check` and `port-validate` (both subsets of `check`), `port-site` and
  `port-smoke` (pass-throughs to the IRS's own targets, and smoke does not run on macOS 13) are
  deleted; `browser-tools` is still there as a prerequisite but no longer listed. The 2025 archive's
  six targets and their compose override moved to `stack/archive.mk`, included by the root Makefile
  and named in one line at the foot of `make help` rather than in the listing.

## 2026-11-02 the layout for growth

The round after the entrance: what would make the next change cheaper, done. ADR-003 is the
record; this is the working note.

- **The rules are ten modules.** `facts/virginia.xml` (2,600 lines) became `facts/virginia*.xml`,
  cut along the section banners it already had, by a one-off script that also put
  `module="…"` on the 145 dependencies that now cross a file, the way the IRS's modules and the
  locality references already did. Form Builder merges every file in `facts/`, the schema is
  checked per file, and the engine saw no difference: all fifteen worked examples and the
  independent model agreed before and after. `virginiaConstants.xml` is the constants block as a
  file, so the markers are gone and the constants check works by module.
- **The workbench reads any number of modules** and applies an edit to whichever holds the fact,
  by path. Then the split that the hooks object had been avoiding: the page is `state`, `shell`,
  `draft`, `runner`, `chips`, `dialogs`, `events` and one module per view; the server is HTTP,
  `workflow`, `store`, `git`. Done by slicing the files by line range and generating the import
  lines from identifier use, which missed two shapes the first time (`$` as a name, and a name
  used in a spread) and nothing after a headless pass over every page.
- **One list of the demos** (`website-static/data/virginia-demos.json`): each is an IRS scenario
  plus 14 to 17 changed keys, which is what the generator writes out and the check holds the
  committed files to. The Spec reads the pins from it; the demo link, the harness and the axe pass
  read the file names; the stats check reads the result each page shows and fails if a doc quotes
  it wrong.
- **The a11y routes come from the flow**, cut as `PageSplitter` cuts them; the derived list
  matched the twenty directories of the generated site exactly. `vafacts.py` counts the same way.
- **Deleted:** the vendored 2025 archive (570 MB; `make fetch-archive` clones it at the pin when
  wanted), the vendor-drift script and its doctor warning (`copy-fg` keeps the vendored bundle
  when a build only reorders it), the hand copy of the sources list in `handoff/` (`export.sh`
  writes it), the mockups from the port (`report/mockups/`), the second inventory table in
  CONTRIBUTING, `virginia-check` and the hooks object.
- **Not done, on purpose:** a `STATE=` parameter. Everything says Virginia in one place each now,
  which is what makes a second state a mechanical move later and speculation today.

## 2026-11-05 the audit, and the Virginia site moved beside the IRS trees

- **A full read of the repository**, with three reviewers over the Workbench server, its page and
  the scripts. What they found and what was fixed: saving a rule edit in the Workbench threw (the
  operator list was never imported, and the operators the files already use were collected into a
  Set that `flatMap` does not spread, so the README's promise was false twice over); two drafts that
  only changed wording blocked each other; a draft save ran outside the change's lock; a UTF-8
  character split across two chunks was mangled; Cancel on the Approve dialog approved; the page
  preview showed raw tags; `make a11y BASE_URL=…` ignored the override; the handoff export would
  have broken after the first `make bump-pin`; the household generator keyed the records stand-in
  on the wrong filer's surname. Twenty-seven facts had no `<Description>`; every fact has one now
  and `check-virginia-constants.py` fails on a fact without one. `make check` and `make test` pass.
- **The Virginia site is `virginia/direct-file/`**, the IRS's `direct-file` application copied out
  of `form-builder-examples/` and changed there, and the four IRS trees are byte for byte the
  pinned commits (`git diff` against the squash is empty). Two levels deep so the IRS's `../../`
  paths still find the libraries: compose `config`, `make dev`, the npm `file:` link and every
  check resolve unchanged. The handoff is one patch (`git diff` of the two trees) and a changelog
  from the commits; applied to a fresh clone of the IRS repository at the pin today, with the
  schemas, the export rule, the constants and the Spanish keys passing inside it. ADR-004 is the
  record; the patch series of the earlier rounds is retired because the move changes every path.
  `make bump-pin`'s drift report is empty by construction now.

## 2026-12-01 the handoff folder restructured

- **The handoff is three folders by reader**, not six files side by side: `guide/` (five pages in
  order, for an engineer), `policy/` (for an analyst: the policy map, the hand checks, what is not
  modelled, the field map, local taxes, the sources) and `change-set/` (the diff). The policy map
  and the field map were split, rows word for word; the policy map's table is now grouped under the
  rule module that computes each row. `handoff/README.md` and `handoff/BRIEF.md` kept their paths,
  because the poster's page and the hosted start page link to them.
- **The patch is no longer in git.** It is the difference between two folders already in the
  repository, four megabytes that GitHub will not display, and four commits existed only to
  refresh it. `make handoff` writes it in a second into `handoff/change-set/`, where `.gitignore`
  holds it; the changelog stays committed beside it. Nothing read the committed copy:
  `handoff-verify` regenerates the patch before it applies it.
- **Whose work is what, as numbers.** The IRS's application has 324 files at the pin. The Virginia
  site leaves 304 of them exactly as published, changes 20, and adds 152. `export.sh` now writes
  that as `change-set/FILES.md` from `git diff --name-status` of the two trees, so it cannot
  drift; `guide/2-whose-work-is-what.md` says it in prose, with the caveats (four templates and
  two demo households start from the IRS's; the figures are Virginia's law, the ZIP table the
  Census Bureau's). For the report: the state's layer is 152 files on 324, and 20 edits.
- **Three targets added**, in a "Hand it off" group: `handoff-files` (prints the file list),
  `handoff-check` (no network: the links in `handoff/` resolve, the generated files are current)
  and `handoff-workspace DIR=…` (clones the four IRS repositories at their pins and applies the
  patch). The workspace took nine seconds against GitHub, and the tree it produced has the same
  git hash as `virginia/direct-file` at HEAD, which is the claim "a state never needs our
  repository" checked exactly.
- **Removed as unused the same day:** the support for running the 2025 archive (`stack/archive.mk`,
  `stack/fetch-archive.sh`, `stack/overrides.yaml`, `docs/archive-2025.md`, and the targets
  `fetch-archive`, `stack-up`, `stack-build`, `stack-down`, `stack-logs`, `stack-ps`, `client`);
  the eleven older target names (`port-dev`, `ci-local`, `virginia-cases` and the rest); and an
  unlinked screenshot. The archive's pin stays in `IRS_PINS.md` with the one `git clone` the
  port's `make transpile` would need. The earlier entries here that describe running the archive
  are a record of what was done, not of what the repository can still do.
- **Still to do after this commit:** `make publish`, since the hosted start page's links to the
  policy map and the field map point at the old paths until then.
