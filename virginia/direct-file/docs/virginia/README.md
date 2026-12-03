# The Virginia return on this port

A Virginia resident return, computed from the federal return, as a set of prototype rules. This
README is written for a state engineering team as much as for the class that built it.

Four decision records sit beside it:

- [ADR-001](../adr/001-virginia-state-return.md): the scope and the integration rule.
- [ADR-002](../adr/002-virginia-scope-extended.md): the credits, the spouse, the military and
  unemployment subtractions, what was removed, and the IRS files the change set touches.
- [ADR-003](../adr/003-the-layout-for-growth.md): why the rules are modules, the single manifest
  of the demo households, and what was not generalised.
- [ADR-004](../adr/004-the-virginia-site-beside-the-irs-trees.md): why the Virginia site is a
  copy beside the IRS trees, and why the handoff is one patch.

## What is here

One section per file or group of files, in the order a reader meets them: the rules, the screens,
the chrome, the browser scripts, the data, the Spanish, then the checks and the tests. Paths are
under `src/main/resources/direct-file/` unless they start with `scripts/`, `src/test/` or `workbench/`.

### `facts/virginia*.xml`: the rules

Ten modules, 184 facts, one module per section of the return, loaded as one dictionary with the
federal modules. Nine of them hold the return (173 facts):

| Module | Holds |
|---|---|
| `virginiaConstants` | every tax-year figure |
| `virginiaFiler` | the gate, the filing status, the spouse |
| `virginiaIncome` | Lines 1 to 9 |
| `virginiaDeductions` | Lines 11 to 15 |
| `virginiaTax` | Line 16 |
| `virginiaCredits` | Line 23 |
| `virginiaPayments` | Lines 19a to 28 |
| `virginiaResult` | Lines 33, 35 and 36 |
| `virginiaScreens` | what the screens need and the return does not |

The tenth, `virginiaLocalities`, is the next section. A dependency into another module names it
with `module="…"` ([ADR-003](../adr/003-the-layout-for-growth.md)).

Together the modules compute Form 760 from Line 1 to Line 36 for a W-2 filer, single or joint,
tax year 2024:

- the deductions and exemptions for both filers. On a joint return the spouse's 65-or-older,
  blind and date-of-birth items are found from the exported `isPrimaryFiler`, because
  `/secondaryFiler` is not exported;
- the age deduction, in two halves;
- the rate schedule;
- withholding from the W-2s whose MeF state code names Virginia, and the Virginia tax withheld
  on 1099-Rs and 1099-Gs;
- the payments Virginia Tax holds;
- the unemployment and military subtractions;
- the Commonwealth Savers deduction;
- **the low-income credits** (Schedule ADJ Lines 10 to 17);
- the use tax, and the amount owed or refunded;
- the few facts the screens need (`/vaDeclarationSigned`, `/vaRecordsKey`, `/vaRecordsMatched`,
  the correction target).

Lines 4 to 16 are computed twice: once keeping the deductions the credits bar, and once giving
them up. The Form 760 line facts are Switches over the two, so the return claims whichever
leaves less tax, and Line 9 is Line 1 minus Line 8 either way (see "The low-income credits").

Every fact names its section of Va. Code Title 58.1 and its line of the 2024 Form 760
instructions. Every tax-year figure, date and rate-schedule amount sits in
`virginiaConstants.xml`, and no other module may carry a date or a dollar literal (see "Two
rules of shape").

### `facts/virginiaLocalities.xml`: the localities

11 facts: Virginia's 133 cities and counties, each with its 3-digit locality code and its
consumer's use tax rate (5.3%, 6%, 6.3% or 7%) from the 2024 instructions. Each locality is
listed explicitly in both switches, and there is no default case. An unlisted locality
therefore leaves the code and the rate incomplete; it does not silently take `""` or 5.3%.
Virginia has no local income tax, so locality enters the return only here.

### `flow/your-taxes-virginia.xml`: the screens

Fifteen screens, shown only to a filer who answered Virginia on the federal residence question.
In order:

1. **The handoff** from the federal answers to Virginia: the scope paragraph behind a
   disclosure, a "Start my Virginia return" lead, and "Resume from a file".
2. **What Virginia already has**, as cards by source: Virginia Tax's own records first (with a
   card saying whether the records stand-in found a match), then the W-2s the employer filed
   with Virginia and the IRS, then the federal return.
3. **A correction round**: is everything right? → what needs correcting → correct the date of
   birth, a whole W-2, or a payment Virginia's records show on Lines 20 to 22 → what it changed.
4. **The four questions no one reports**, counted 1 to 4:
   - the locality on January 1, never asked cold: the screen shows the city or county Virginia
     places the address in and asks whether it is right, and the list of 133 follows only on No, with
     its name, code and use-tax rate confirmed;
   - military basic pay and retirement;
   - Commonwealth Savers contributions;
   - untaxed purchases, priced at the rate for the named locality.

   Each amount question has a hint, and a note when the entry exceeds its cap. Every question
   screen has a running estimate panel.
5. **The return**: the amount owed or refunded first (only the row that applies), the four
   answers each with a Change link, a federal-versus-Virginia side-by-side, Line 1 to Line 36,
   a "why this number" disclosure for Lines 4, 7, 12, 16, 23 and 33 with the live sub-amounts,
   and Print and Download buttons.
6. **Signing to the Commonwealth**: the declaration on a required checkbox, and a "Send to
   Virginia Tax" button that sets `/vaDeclarationSigned` and shows that nothing was transmitted.

### The Virginia chrome

Files: `templates/fragments/usa-banner.html`, `va-masthead.html`, `usa-step-indicator.html` and
`js-templates.html`; `website-static/styles/components/virginia.css`;
`website-static/js/virginia-chrome.js`.

The `/your-taxes/virginia/` routes carry Virginia's own chrome in place of the federal one:

- **A navy masthead** ("Commonwealth of Virginia", with a dogwood emblem drawn for the
  prototype, not the seal), a standing demonstration strip, a translated language switcher, and
  a five-step Virginia track. These replace the U.S. government banner, the IRS logo band and
  the 25-segment federal step indicator.
- **A navy footer** that says the prototype is not Virginia Tax's, in place of the IRS
  identifier. It is drawn from `js-templates.html`, the first overridable fragment after the
  scaffold's inline footer. The same fragment renders the `<template id="va-strings">` that the
  Virginia scripts read their words from, per language.
- **The page title.** `virginia-chrome.js` gives the scaffold's hidden page `<h1>` the
  masthead's name on these routes.

Navy carries the page and orange only punctuates it. The stylesheet also stacks the handoff
under 480px, wraps the track at 320px, and carries the print rules that make the summary a
readable return.

### The locality picker: `templates/nodes/inputs/select.html`, `website-static/js/virginia-combo-box.js`

This app's override of Form Builder's select input: the same `<select>` inside a USWDS combo
box, so the filer types into the 133-locality question and the list filters. USWDS keeps the
select in sync and fires `change` on it, which is what the runtime listens for. The script
covers what USWDS and the runtime cannot see in each other:

- it sets the visible text from the fact after USWDS enhances the select and on every
  `fg-update`, so a value filled in from the address shows without a reload;
- it mirrors the runtime's `aria-invalid` and `aria-describedby` from the hidden select onto
  the visible input, and moves focus there;
- it marks the locality callout and the ZIP notes `aria-live="polite"`.

### Corrections: `website-static/js/virginia-corrections.js`, `website-static/js/virginia-strings.js`

The "here is what it changed" view. When a correction screen opens, the script snapshots the
Form 760 lines and the correctable facts. The snapshot is tagged with the identity and the
graph it came from, and dropped when either changes. The corrections screen then shows what you
owe now versus before, each corrected item as was → now (cents kept, names escaped), and the
lines that moved. Every word comes from the `virginia.ui.*` locale keys through
`virginia-strings.js`, and amounts and dates are formatted for the page's language.
Presentation only; it writes no fact.

### The one federal touch: `facts/constants.xml`, `flow/you-and-your-family-about-you.xml`

`va` is added to `/scopedStateOptions` and to the residence question. It is the change the IRS
made whenever a state joined, and it is the only federal touch on the rules.

The residence question is transpiler output, so the option is added by `PORT_STATES` in
`codemod/emit.ts` and survives `make transpile`. That run also keeps
`flow/your-taxes-virginia.xml` (as it keeps any flow module without the GENERATED banner) and
its place in `index.xml`, and `make export-scenarios` keeps `scenarios/virginia_*.json`.

ADR-002 has the full list of the IRS's own files the change set touches: the chrome, the
locales, the smoke test's section count.

### The demo households: `website-static/data/virginia-demos.json`, `scripts/virginia-demos.py`, `scenarios/virginia_demo_1_…` to `scenarios/virginia_demo_4_…`

The four hand-checked households are described once, in the manifest: the IRS scenario each
starts from, the dozen keys that change, the lines the engine must compute, and the result the
page shows. `virginia-demos.py build` writes them out as scenario files, and `check` fails if
one drifts.

They are fictional Virginians (names, addresses and employers invented), loadable from the
Scenario menu as **Virginia Demo 1** to **Virginia Demo 4**. Demos 3 and 4 leave the locality
unanswered, so it is filled in from the address: Norfolk City for the third, and Williamsburg City for
the fourth, whose ZIP crosses three localities and whose address names that city. Lines 20 to 22
are $0 in the files; the records stand-in fills them on the page.

### ZIP code to locality: `website-static/js/virginia-locality.js`, `website-static/data/virginia-zip-localities.json`, `scripts/build-virginia-zip-localities.py`

A state knows where its residents' addresses are, so the locality screen does not ask the filer
to find their city or county in a list. It shows the one Virginia has and asks "Did you live
there on January 1, 2025?". The list of 133 is a second screen, reached only by answering No (or
when the address could not be placed at all).

The stand-in for the state's lookup is the federal ZIP code (`/address/postalCode`, exported to
MeF). The table has 907 Virginia ZIPs from the Census Bureau's 2020 ZCTA-to-county relationship
file. Form 760's locality codes are the FIPS codes, so the join is direct.

- 619 ZIPs lie in one city or county, and that is the locality shown.
- 288 cross a line by at least 1% of their land. The screen shows the independent city the
  address names when it is one of them ("Williamsburg" in 23185 is Williamsburg City), and
  otherwise the locality holding most of the ZIP's land, and names the others beside it.
- A ZIP that is not in the table leaves nothing to confirm (`/vaLocalityIsKnown` is false), and
  the list is asked directly.

The script writes what it found (`/vaLocalityFromAddress` and its name, `/vaLocalityIsKnown`,
`/vaAddressZipIsSplit`, `/vaAddressZipLocalityNames`) and keeps the answer on the return,
`/vaLocality`, in step with the confirmation, `/vaLocalityIsRight`: filled in from the address
until the filer answers; set to the address's locality on Yes; emptied on No, so the list starts
blank and must be answered. A locality chosen from the list is never overwritten, and a Yes that
no longer matches because the address has since changed is withdrawn, so the screen asks again.
`/vaLocalityCanBeConfirmed` gates the confirmation and `/vaLocalityNeedsChoosing` the list. A state would geocode the street address instead.

### The records stand-in: `website-static/data/virginia-records.json`, `website-static/js/virginia-records.js`

A stand-in for Virginia Tax's own records, and the state-side half of "the government already
knows". It fills Lines 20 to 22 (estimated payments, last year's overpayment, extension
payments) on any Virginia screen, matched by last name and date of birth.

It is applied once per identity. `/vaRecordsKey` remembers who the stand-in was last applied
for, and the lines are written (the record, or $0 when there is none) only when that changes.
So a correction the filer makes on the correct-records screen is kept. `/vaRecordsMatched`
drives the card on the what-is-known screen.

### The entry point: `website-static/js/virginia.js`, `website-static/js/virginia-graph.js`

`virginia.js` is the one entry point `fg-components.js` imports; it imports the scripts below in
order. `virginia-graph.js` holds the two helpers they share: read a fact as a string, and save
and announce an update.

### Demo links: `website-static/js/virginia-demo-link.js`

Handles a `?demo=1` to `?demo=4` link (from the manifest) or a `?scenario=<file name>` link. It
fetches that file from `resources/scenarios/`, stores it where the runtime keeps the graph
(`sessionStorage`, as the browser checks seed it), and reloads without the parameter. These are
the links `make demo` prints. Presentation only; it writes no fact.

### Back to the start page: `website-static/js/virginia-start-link.js`

While the session is a demo household's (the demo link leaves a mark in `sessionStorage`), every
screen, federal and Virginia, carries a "Back to the start page" link at the top of the page. Its
words come from `virginia.ui.back-to-start` through a template in `fragments/js-templates.html`.
A page reached any other way has no such link. Presentation only; it writes no fact.

### Sign, save, resume: `website-static/js/virginia-sign.js`, `website-static/js/virginia-save.js`

The sign screen's "Send to Virginia Tax" button refuses without the declaration box checked.
Otherwise it sets `/vaDeclarationSigned`, the one fact it writes; nothing leaves the browser.
"Download your answers" on the summary writes the serialized Fact Graph (what the Scenario modal
copies) as a file, and "Resume from a file" on the intro loads one back through the runtime's
`loadFactGraph()`.

### The Spanish: `locales/virginia_es.yaml`, `scripts/merge-virginia-es.py`, `locales/en.yaml` and `locales/es.yaml` (`virginia.*`)

Spanish for the fifteen Virginia screens, hand-written. It is merged into the generated
`flow_es.yaml`; `make transpile-es` reseeds that file from Direct File's Spanish and then
re-merges this one as its last step. Keys are content-addressed on the English text: change the
English, re-copy the key. The chrome's words and everything the Virginia scripts show
(`virginia.ui.*`) live in the app's own `en.yaml` and `es.yaml` instead.

### The library under the checks: `scripts/lib/vafacts.py`

The four check scripts share this library. It reads the modules, every fact with where it sits,
each dependency resolved the way the engine resolves it, the federal export flags, and the split
routes. Each script is then only its rule.

### The export rule: `scripts/check-virginia-exports.py`

Fails if a Virginia module reads a federal fact the federal return does not export to a state
(see "The integration rule"). It follows relative (`../x`), Find and Filter dependencies. It
also fails if `workbench/federal-inputs.json` lacks a stand-in for one of them, or stands in one
nothing reads.

### The two rules of shape: `scripts/check-virginia-constants.py`

Enforces two rules (see "Two rules of shape"):

- every tax-year figure is in `virginiaConstants.xml`, each with a `<TaxYear>`, and no `<Day>`
  or non-zero `<Dollar>` literal appears in any other module;
- every locality is listed exactly once in each locality switch, with no default.

And a third, smaller one: every fact has a `<Description>`, so none is a placeholder.

### The docs against the code: `scripts/check-virginia-docs.py`, `scripts/virginia-stats.py`

Two scripts hold the docs to the code.

- `check-virginia-docs.py` fails if a fact path a document cites is not a fact in any module.
  It reads this README, the ADRs, the handoff's policy map, field map, README and brief, and
  the guides at the repository root and in its `docs/`. It warns if a Form 760 line a fact names
  has no row in the policy map.
- `virginia-stats.py` prints the true counts (facts, screens, questions, demos, households,
  axe routes, workbench examples). With `--check` it fails on any number in the prose that
  disagrees. At the repository root these are `make stats` and `make stats STATS=--check`.

### The 50 households: `scripts/virginia-cases.py`, `scripts/virginia-cases.cjs`, `scripts/lib/virginia-model.cjs`, `src/test/resources/virginia-cases/`

The generator, `virginia-cases.py`, writes each household as a scenario file, with a `meta.json`
that holds the model's inputs. The Playwright driver, `virginia-cases.cjs`, loads each one into
the site and compares every Form 760 line with `virginia-model.cjs`. That model is written from
the Code and the instructions, not from the XML, so the two can disagree. The same files are
committed under `src/test/resources` for VirginiaSpec.

### The ScalaTest: `src/test/scala/gov/irs/directfile/VirginiaSpec.scala`

Run by `make test`. It checks three things:

- the four demos' lines, as the manifest's `expect` pins them. These are the lines before the
  records stand-in's payments, which the scenario files do not carry;
- every generated household, loaded through the port's full dictionary;
- the invariants of any Form 760 this module can produce: owe or refund but never both; tax
  never negative; Line 9 = Line 1 − Line 8; Line 15 from Lines 9 and 14; a credit claimed only
  when it beats keeping the deductions; withholding exactly box 17 of the W-2s whose MeF state
  code is `VA`, plus the state tax withheld on the 1099s; the spouse's items only on a joint
  return.

### The axe pass: `scripts/virginia-a11y.cjs`

axe-core, WCAG 2.0 and 2.1 A and AA, over the twenty-one Virginia screens in English and in Spanish
(`/es/`). The routes are read from the flow and cut the way the one-question-per-page build cuts
them, so a new screen is scanned without a list to edit.

The scan runs with a correction round open and every amount question answered yes. It also
covers the locality page in its error state (Continue with the confirmation unanswered) and the sign page
after an unsigned Send. The whole document is scanned; violations inside the IRS scaffold's or
the workspace's own chrome (the `OUTSIDE` list in the script) are reported separately and do
not count. Run it against `make dev`, which serves the split routes the script lists.

### The Workbench: `workbench/`

The rules workbench for policy staff; see "The workbench" below and [`../../workbench/README.md`](../../workbench/README.md).

## See it

```bash
make bootstrap   # once
make dev         # http://localhost:3008/app/direct-file
```

1. Open `/your-taxes/virginia/virginia-intro/?demo=1`, which loads Riley's household and lands on
   the Virginia intro (`?demo=2` to `?demo=4` for the others; `?scenario=<file name>` for any file in
   `scenarios/`). Or click **Scenario**, choose **Virginia Demo 1 Riley Rappahannock Single 33k**
   under Existing scenarios, **Load scenario**.
2. Open `/your-taxes/virginia/virginia-summary/`, or step forward to the "Your Virginia
   return" section. **Browse All** lists the fifteen Virginia screens with the federal ones.
3. Load **Virginia Demo 2 Morgan Shenandoah Age 65 56k** to see the age deduction and its
   phase-out.
4. Load **Virginia Demo 3 Jordan Elizabeth Hoh 20k Eitc** to see the unemployment benefits
   subtracted and the Refundable Virginia Earned Income Credit claimed, neither asked for, and
   the locality filled in from the address (ZIP 23504), to confirm.
5. Load **Virginia Demo 4 Taylor York Single 27k Military** for the military basic pay
   subtraction, and a ZIP (23185) that crosses three localities, so the screen names the one
   the address points to, Williamsburg City, and the other two beside it.

The Virginia screens are gated on `/vaIsResident`. With no scenario loaded, or with a resident
of another state, the flow runtime skips them and you land on the next federal page. The page
is not missing; the gate is doing its job.

## The four hand checks

| | Household 1 | Household 2 | Household 3 | Household 4 |
|---|---|---|---|---|
| Filer | Riley Rappahannock (fictional), Richmond City (locality 760); single, born 1997-10-03, wages $33,333 and $1,000 of interest, $300 withheld; Virginia's records show $200 of estimated payments | Morgan Shenandoah (fictional), Charlottesville City (540); single, born 1955-05-05, wages $56,000 and $1,000 of interest, $300 withheld; Virginia's records show $150 of last year's overpayment applied | Jordan Elizabeth (fictional), Norfolk City (710, from ZIP 23504); head of household, born 1975-07-19, blind, one foster child claimed; wages $20,000, $200 withheld; two 1099-Gs of $1,000 each for unemployment benefits; $500 of student loan interest; a $4,213 federal earned income credit | Taylor York (fictional), Williamsburg ZIP 23185 (crosses three localities; Taylor chooses); single, born 1997-10-03, on active duty; wages $27,000 from DFAS and $1,000 of interest, $650 withheld |
| Their answers | no military pay; no 529; $400 of untaxed purchases | no military pay; $3,000 into a Commonwealth Savers account; nothing untaxed | no to all four | $24,000 of basic pay; no to the rest |
| Line 1 federal AGI | $34,333 | $57,000 | $21,500 | $28,000 |
| Line 4 age deduction (§ 58.1-322.03(5)) | $0 | $12,000 − ($57,000 − $50,000) = $5,000 | $0 | $0 |
| Line 7 Schedule ADJ subtractions (codes 37, 38; § 58.1-322.02) | $0 | $0 | $2,000 unemployment benefits (code 37, from the 1099-Gs on the federal return) | $15,000 − ($24,000 − $15,000) = $6,000 basic pay (code 38) |
| Line 9 Virginia AGI | $34,333 | $52,000 | $19,500 | $22,000 |
| Line 11 standard deduction (§ 58.1-322.03(1)(b)) | $8,500 | $8,500 | $8,500 | $8,500 |
| Line 12 exemptions (§ 58.1-322.03(2)) | $930 | $930 + $800 = $1,730 | $930 × 2 = $1,860 (the $800 blind exemption given up for the credit) | $930 |
| Line 13 Commonwealth Savers deduction (§ 58.1-322.03(7)) | $0 | $3,000 (under the $4,000 cap) | $0 | $0 |
| Line 15 taxable income | $24,903 | $38,770 | $9,140 | $12,570 |
| Line 16 tax (§ 58.1-320) | $720 + 5.75% × $7,903 = $1,174.42 → **$1,174** | $720 + 5.75% × $21,770 = $1,971.78 → **$1,972** | $120 + 5% × $4,140 = **$327** | $120 + 5% × $7,570 = $498.50 → **$499** |
| Line 19a withheld (W-2 box 17, box 15 Virginia) | $300 | $300 | $200 | $650 |
| Lines 20, 21, from Virginia's records | $200 estimated | $150 overpayment applied | — | — |
| Line 23 low-income credit (§ 58.1-339.8) | $0 | $0 | **$632** refundable (below) | $0 |
| Line 27 tax you owe, or Line 28 overpayment | owe $674 | owe $1,522 | overpaid $505 | overpaid $151 |
| Line 33 use tax | $400 × 6% (Central Virginia region) = $24 | $0 | $0 | $0 |
| Line 35 amount you owe, or Line 36 refund | **owe $698** | **owe $1,522** | **refund $505** | **refund $151** |

Household 3's credit, Schedule ADJ Lines 10 to 17, works out like this:

- Family VAGI of $19,500 is under the $20,440 poverty guideline for two, so the Credit for
  Low-Income Individuals is $300 × 2 = $600, nonrefundable.
- 20% of $4,213 is $843, nonrefundable and so worth only the $327 of tax.
- 15% of $4,213 is $632, refundable. $632 wins.

Claiming any of the three gives up the blind exemption (Va. Code § 58.1-339.8(D)(4)), which
would have made the tax $287. That is $287 against $327 − $632 = −$305, so the return claims
the credit.

The engine returns exactly these on the summary page. VirginiaSpec pins the same lines before the
records stand-in's payments (Household 1 owes $898 and Household 2 $1,672 in the engine alone).

## The low-income credits

Form 760 has three credits for people with low incomes, and a filer may claim one (Va. Code
§ 58.1-339.8, Schedule ADJ Lines 10 to 17): the Credit for Low-Income Individuals, $300 a person
when family VAGI is at or under the poverty guideline; the Virginia Earned Income Credit, 20% of
the federal one; and the Refundable Virginia Earned Income Credit, 15% of the federal one, paid
even past the tax. The first two cannot exceed the tax. All three come from the federal return
(the EITC from Form 1040 line 27, exported to MeF), so the filer is asked nothing; the summary
says which one was claimed and why.

The complication is § 58.1-339.8(D). A return that claims the age deduction, the 65 or older
or blind exemption, or the military basic pay subtraction, for either filer, cannot claim any
of the credits, and the instructions tell the filer to take whichever helps more.

Fact graphs have no cycles, so the choice is computed in three steps:

1. The income, deductions and tax modules compute Lines 4 to 16 both ways
   (`/vaWithoutCredit…`, `/vaWithCredit…`).
2. The credits module compares the tax less the credit with the tax keeping the deductions
   (`/vaClaimsLowIncomeCredit`).
3. The Form 760 lines (`/vaTotalSubtractions`, `/vaTotalDeductions`,
   `/vaIsBelowFilingThreshold`, `/vaTax` and the rest) are Switches over the two. Each line is
   the winner's, and the arithmetic between lines holds whichever way the return files.

The summary names what was given up or, when keeping a deduction was worth more, the credit
that was passed over.

Out of scope: a dependent's own income in family VAGI (taken as $0); married filing separately
(not computed at all: see `/vaReturnIsOffered`); and the National Guard and federal and state
employee subtractions, which bar the credits too.

## The spouse on a joint return

The federal `/secondaryFiler` pointer is not exported to states, so `/vaSpouse` finds the filer
whose exported `isPrimaryFiler` is false, and the spouse's exported date of birth, 65-or-older and
blind facts give the four Section B boxes on Line 12 (`/vaSpouseAge65OrOlder`, `/vaSpouseIsBlind`)
and the spouse's half of Line 4 (`/vaSpouseAgeDeductionAllowed` beside
`/vaPrimaryFilerAgeDeductionAllowed`; `/vaAgeDeductionAllowed` is their sum). When both spouses
claim the income-based deduction, the joint excess over $75,000 comes off their combined $24,000
once and each spouse's fact holds half, which is how the instructions' Age 65 and Older Deduction
Worksheet computes it (lines 12 to 15): a couple at $80,000 subtracts $19,000, not $14,000. The
credit comparison weighs both filers' items. Not built for the spouse: the spouse
tax adjustment (Line 17) and the spouse's share of withholding (Line 19b), both in the gap list.

## What the federal return feeds without a question

Two amounts come straight from exported federal documents:

- **Withholding, Line 19a.** The sum of box 17 across the W-2s whose box 15 names Virginia, plus
  the state tax withheld on each 1099-R (box 14) and each 1099-G for unemployment (box 11), which
  the instructions put on the same line ("W-2, 1099 and VK-1 form(s)"). For the W-2s: the
  box 15 answer itself (`/formW2s/*/state`) is not exported, but the W-2's MeF state code
  (`/formW2s/*/xmlStateCd`, the StateAbbreviationCd a state receives) is, and Direct File sets it
  from the residence answer whenever box 15 is filled in, knocking the return out when a W-2 is
  from another state. So `/formW2s/*/vaStateIsVirginia` tests "a resident return and a state code
  present", which equals "the code is VA" on every return this module can see; VirginiaSpec asserts
  the strict form. A W-2 with box 15 blank and an amount in box 17 (three of the IRS's own fixtures
  do this) is excluded.
- **Unemployment benefits, Schedule ADJ code 37.** Direct File exports each 1099-G's amount and
  the amount repaid in the year, and `/vaUnemploymentCompensationSubtraction` is their difference,
  rounded as the federal `/unemploymentCompensation` is. The subdivision of § 58.1-322.02 is cited
  by section only; Virginia Tax should confirm it.

The lottery subtraction (code 24, § 58.1-322.02(7)) was built in October and then removed. The
Code subtracts only an amount "included therein", in federal AGI, from a prize under $600.
Direct File has no gambling or other-income fact, so no prize is ever on Line 1, and the
question could only subtract what was never added. A comment at the subtractions block in
`virginiaIncome.xml` records this.

## Military pay

Two Schedule ADJ subtractions, asked behind one gate question:

- **Basic pay** (code 38, § 58.1-322.02(15)): up to $15,000 of basic pay for extended active
  duty, phased out dollar for dollar between $15,000 and $30,000. It is capped at the
  household's exported `/wages`, because the per-filer wage facts are not exported.
- **Military benefits** (code 60, § 58.1-322.02(18)): up to $30,000 of military retirement and
  survivor benefits for 2024. It is capped at the sum of the return's exported 1099-R taxable
  amounts (`/vaForm1099RTaxableAmounts`), since the subtraction is of an amount in federal AGI.

Both have to be asked. A military W-2 reports box 1, which includes special pays, not basic
pay. And the federal 1099-R screen already asks "is this distribution from a military
retirement plan" (`/form1099Rs/*/writableIsDistributionFromMilitaryRetirementPlan`), but does
not export the answer to states. Exporting that one flag would retire the second question.

The basic pay subtraction is one of the deductions a low-income credit replaces.

## Corrections

A correction is made with ordinary `<fg-set>` inputs bound to the facts, so where the fact is
federal it reaches both returns. Three things can be corrected:

- the date of birth, as one fact;
- a W-2 as a whole document (employer, boxes 1, 2, 16, 17), the way Direct File's own W-2
  screen edits it;
- one of the three payments Virginia's records show on Lines 20 to 22. The records stand-in
  does not overwrite a correction.

Calculated amounts are never editable. The engine does not keep a "before", so
`virginia-corrections.js` snapshots the lines when a correction screen opens (once per round; a
round starts on "Is everything right?") and compares them on the corrections screen.

Try it: load Virginia Demo 1, answer "No, something needs correcting", choose the date of
birth, and enter May 5, 1955. The next screen says what you owe now versus before, lists the
item as was → now, and folds the lines that moved.

## The integration rule

The state API delivered two things to a state's software after a federal return was
accepted: the MeF Form 1040 XML, and an enriched JSON of facts flagged
`<Export stateSystems="true"/>` in this dictionary. The Virginia module reads federal
facts only from those two sets, so the same module would be fed by the export unchanged
if the federal service returned; today, inside this port, it reads them from the federal
graph directly. The residency answer is the one exception: it gates the screens and
computes nothing. `python3 scripts/check-virginia-exports.py` enforces this (19 exported
federal paths read today).

The rule has shaped the code in three places. The check caught the federal
`/claimedDependentsCount`, which is derived internally and never exported, so Virginia counts
dependents from the exported per-dependent facts instead. It is why the spouse is found by a
flag and not by the federal pointer. And it is why Line 19b is not split out.

## Two rules of shape

`scripts/check-virginia-constants.py` enforces two rules the policy-staff tool depends on.
Every tax-year figure, date and rate-schedule amount sits in `virginiaConstants.xml`, one fact
each with a `<TaxYear>`, and a rule in another module refers to it by
`<Dependency module="virginiaConstants" …>`; a `<Day>` or a non-zero `<Dollar>` literal in any
other module fails, so a new year is one edit in one file. And the two locality
switches in `virginiaLocalities.xml` (`/vaLocalityCode`, `/vaUseTaxRate`) list every option of
`/vaLocalityOptions` exactly once and have no default case, so an unlisted locality fails loudly.

## The workbench

`workbench/` is where policy staff and engineers change the return together. Start it with
`make workbench` in this folder and open http://localhost:3011. It needs Node only: no build
and no JVM.

- A change starts from the law or from a line.
- Values are set by tax year, with a source for every figure.
- Rules change in plain language.
- The worked examples (15, each also run through the independent model) rerun on every edit.
- Publishing writes the module that holds each fact, the flow and the Spanish. It happens only
  after a policy reviewer and an engineer who is not the author approve, with a translator's
  approval when words change.
- What the return cannot model becomes a request to engineering.

The full description is in [`../../workbench/README.md`](../../workbench/README.md).
`make workbench-check` runs the examples from the command line.

## Checks

From this folder unless marked; `make check` at the repository root runs everything that
needs no built site, in one run, and `make stats` prints the counts the prose is checked
against.

```bash
make validate-xml                          # every XML module against the RELAX NG schemas
python3 scripts/check-virginia-exports.py  # the integration rule
python3 scripts/check-virginia-constants.py # the constants module and the locality listing
python3 scripts/virginia-demos.py check    # the demo scenario files match website-static/data/virginia-demos.json
python3 scripts/merge-virginia-es.py --check # Spanish keys still match the English (without --check, merge them)
python3 scripts/virginia-stats.py --check  # the counts in the docs against the code
python3 scripts/check-virginia-docs.py     # the fact paths the docs cite exist
make workbench-check                       # the workbench's worked examples
make test                                  # the port's ScalaTest suite, including FlowSpec and VirginiaSpec
make -C ../.. cases                        # 50 households against an independent model of the rules (site running)
make -C ../.. a11y                         # axe over the twenty-one Virginia screens, English and Spanish (site running)
python3 scripts/build-virginia-zip-localities.py <tab20_zcta520_county20_natl.txt>   # rebuild the ZIP lookup
```

"Site running" means `make dev` or `make demo` at the repository root.

The 50 households are chosen to hit the edges of the rules:

- **The rate schedule:** below the filing threshold, each rate band, and the top of each
  bracket exactly.
- **Age and exemptions:** the full and the phased-out age deduction and both edges of the
  phase-out, the 1939 and 1960 birth-date cutoffs, Social Security, a claimable dependent,
  blind, blind and 65.
- **Joint returns:** married filing jointly with a spouse 65 or blind, and with both spouses
  born before 1939.
- **The credits:** the Credit for Low-Income Individuals at the guideline exactly, a blind
  filer trading the exemption for it, a 65-year-old keeping the age deduction instead, and the
  refundable EITC with a child.
- **Military pay:** basic pay at $15,000 and $30,000 exactly, phased, and tied (kept); military
  benefits capped by the 1099-R.
- **Everything else:** Commonwealth Savers at the cap and uncapped at 70, a 1099-G, a second
  W-2 with a blank box 15, a non-resident, the 6.3% and 7% use-tax tiers, a refund after
  estimated payments, and the four demos.

The two browser checks run from the repository root with this folder's own Playwright and an
axe-core installed beside it, with Chromium, on first use.
The scripts still run on their own (`CASES=… node scripts/virginia-cases.cjs`, with
`PLAYWRIGHT_MODULE` and `AXE_PATH` naming any other Playwright and axe).

`make handoff-verify` at the root clones the IRS repository at the pin, applies the change set
as one patch, and confirms the result is this folder, byte for byte.

## What a state would still have to build

In rough order of size:

1. **The rest of Form 760.** Itemized deductions and Virginia Schedule A; the Schedule ADJ
   additions, subtractions and deductions beyond the ones here (the subtraction for interest on
   U.S. obligations, code 20, is the next to take: `/interestReports/*/interestOnGovernmentBonds`
   is exported); Line 2, the additions; the Schedule CR credits and the credit for tax paid to
   another state; Line 17, the spouse tax adjustment; Line 19b, the spouse's share of withholding,
   which needs a per-filer W-2 link the export does not carry (a state would match each W-2's
   `/formW2s/*/usedTin` to the filers' TINs); Schedule VK-1 withholding; married filing separately, which the
   first screen turns away because its age deduction and low-income credit need the other
   spouse's income;
   part-year (760PY) and nonresident (763) returns; the carryforward of excess 529 contributions;
   penalties and interest; voluntary contributions; direct deposit.
2. **A live connection to Virginia Tax's records.** Lines 20 to 22 are the state's own
   figures; here they come from a JSON stand-in keyed by name and date of birth.
3. **Identity.** Direct File authenticated through ID.me and Login.gov. This port has no
   login at all; it is a static site with the engine in the browser.
4. **Submission.** Nothing here files anything: the Send button sets one fact and says so. A
   state return has to enter the state's revenue system, and a federal return still has to reach
   the IRS's MeF system, which only the IRS or an authorized provider can transmit to.
5. **The federal data path.** If the federal service were running, the facts this module
   reads would arrive through the state API's export rather than from a shared graph; the
   module is written so that only the plumbing changes.
6. **Spanish.** The fifteen Virginia screens carry Spanish (`locales/virginia_es.yaml`), written
   by the project, not reviewed by a translator; Virginia Tax's own Spanish wording would replace it.
7. **Accessibility verification by people.** axe covers the fifteen screens in both languages,
   the combo box, the correction view, the locality error state and the unsigned Send, and finds
   nothing. A screen-reader and keyboard review is still owed.
8. **Virginia Tax's review** of every figure and citation against its own reading of the Code,
   starting with the two readings flagged above: the joint-return age deduction and the
   unemployment subdivision.
9. **Maintenance.** The IRS stack this sits on is labelled draft and changes weekly; this
   repository pins one commit of each library (its `IRS_PINS.md` says how to move one).

Nothing here is branded as, or endorsed by, the IRS or Virginia Tax. Every Virginia screen
says that it is a demonstration.
