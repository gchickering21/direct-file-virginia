# 3. The design rules

Three rules shape the Virginia modules. Each is enforced by a script, so a change that breaks
one fails `make check`. The rules are ours; the export flags the first one relies on are the
IRS's.

## The one design rule: read only what the federal return exports

The Virginia modules read federal facts only through what the federal return already exports
to a state: the facts flagged for state systems in the IRS dictionary, and the Form 1040 XML
the state API delivered. `scripts/check-virginia-exports.py` enforces it. Today the modules
read 19 of the federal dictionary's exported paths.

The point of the rule is portability. If the federal service returned, the same modules would
be fed by the federal export, unchanged. Today, inside the port, they read the same facts from
the shared graph. The residency answer is the one exception: it gates the screens and computes
nothing.

## Two rules of shape

Two more rules of the same kind hold inside the modules, and
`scripts/check-virginia-constants.py` enforces both:

- Every tax-year figure, date and rate sits in `virginiaConstants.xml`, so a new year is one
  edit in one file.
- The locality switches list every city and county with no default, so an unlisted locality
  fails loudly.

## Where the reasoning is

The decision records, in `virginia/direct-file/docs/adr/`:

- `001-virginia-state-return.md`: what was added and left out, and why. One page.
- `002-virginia-scope-extended.md`: the credits, the military and unemployment
  subtractions, the spouse, what was removed, and the IRS's own files that the change set
  touches.
- `003-the-layout-for-growth.md`: why the rules are ten modules, where the single manifest
  of the demo households is, and what was deliberately not generalised.
- `004-the-virginia-site-beside-the-irs-trees.md`: why the handoff is one patch against the
  IRS application at its pin.

Next: [4. Taking the change set](4-taking-the-change-set.md)
