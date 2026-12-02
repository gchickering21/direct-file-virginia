# To change X, go here

Paths are inside the Virginia site, `virginia/direct-file/`, relative to
`src/main/resources/direct-file/` unless they start with `scripts/` or `workbench/`. After any
change, run `make check` at the root, about a minute.

| To change | Go to | Then |
|---|---|---|
| A tax-year figure: an amount, a threshold, a rate, a date | the Workbench, Values page; or `facts/virginiaConstants.xml` | the check fails on a figure in any other module or without a tax year |
| A rule: how a line is computed | the Workbench, click the line; or the fact in its module, `facts/virginia*.xml` | add a worked example in `workbench/examples/virginia.json`, a household in `scripts/virginia-cases.py`, and the row in `handoff/policy/policy-map.md` |
| A question the filer is asked | the Workbench, Questions asked; or a writable fact plus a screen in `flow/your-taxes-virginia.xml` | add the Spanish in `locales/virginia_es.yaml` |
| The words on a Virginia screen | the Workbench, Screens filers see; or the screen in `flow/your-taxes-virginia.xml` | `python3 scripts/merge-virginia-es.py` names the stale Spanish key; re-copy it |
| The Spanish | `locales/virginia_es.yaml`, keyed on the English text | |
| The words the Virginia scripts show (buttons, statuses) | `virginia.ui.*` in `locales/en.yaml` and `locales/es.yaml` | |
| A locality's code or use-tax rate, or a new locality | `facts/virginiaLocalities.xml`, both switches, no default | the check fails if a locality is missing from either switch |
| Which ZIP codes map to which locality | `scripts/build-virginia-zip-localities.py`, which writes `website-static/data/virginia-zip-localities.json` | |
| A demo household | `website-static/data/virginia-demos.json`, then `python3 scripts/virginia-demos.py build` | update the hand checks in `docs/virginia/README.md` |
| What Virginia's records hold for a demo (Lines 20 to 22) | `website-static/data/virginia-records.json`, keyed by last name and date of birth | |
| The start page | `website-static/start/index.html`; its cards are drawn from the demo manifest | `make a11y` scans it |
| The Virginia look: masthead, footer, step track, colours | `templates/fragments/va-masthead.html`, `usa-banner.html`, `usa-step-indicator.html`, `js-templates.html`; `website-static/styles/components/virginia.css` | `make a11y` |
| How a Virginia screen behaves in the browser | `website-static/js/virginia-*.js`; a new one is one import in `virginia.js` | `make -C virginia/direct-file validate-js` |
| A new section of rules | a new `facts/virginiaSomething.xml` module beside the others | nothing else: the checks and the Workbench find every `facts/virginia*.xml` |
| The independent model the households are checked against | `scripts/lib/virginia-model.cjs`, written from the Code, not from the XML | `make cases` with the site running |
| Which federal facts Virginia may read | nothing: only facts the federal return exports to states, enforced by `scripts/check-virginia-exports.py` | |
| Anything federal: a federal screen, a federal rule | do not. The one federal touch is `va` in the residence question | ADR-002 lists the IRS files the change set touches |
| Which commit of an IRS library is used | `IRS_PINS.md`, "Moving a pin" | `make bootstrap`, `make test`, `make handoff-verify` |

Once at the end of a round, not after every edit: `make test`, and with the site running,
`make cases` and `make a11y`. If a sentence in the docs carries a count (facts, screens,
households, questions), `make stats STATS=--check` says whether it still holds.
