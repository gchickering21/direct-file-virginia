# The policy pages

For a policy analyst, or an engineer checking a rule against the law. Tax year 2024. None of
these pages needs the code open beside it.

Every rule here is our reading of the Code of Virginia and the Form 760 instructions. It has
not been reviewed by Virginia Tax.

| Page | The question it answers |
|---|---|
| [policy-map.md](policy-map.md) | For each line of Form 760 the prototype computes: what is the rule, which section of the Code is it from, and which facts compute it? One row per rule, in the order of the return. |
| [hand-checks.md](hand-checks.md) | What should the return come to? Four households worked by hand, line by line, to the amount owed or refunded. |
| [not-modelled.md](not-modelled.md) | What does the prototype leave out, and why? |
| [form-760-field-map.md](form-760-field-map.md) | For every field on the form, built or not: where would its value come from in a prepopulated return? The federal return, a document, Virginia's own records, the filer, or arithmetic. |
| [local-taxes.md](local-taxes.md) | Why are the locality code and the use-tax rate the only places a city or county touches the return? |
| [sources.md](sources.md) | Where was each figure read, and on what date? The report cites this page too; it is the only copy. |

## A good order to read them in

1. One household in [hand-checks.md](hand-checks.md), with the 2024 Form 760 beside you. Riley
   is the plainest.
2. The rows of [policy-map.md](policy-map.md) for the lines that household touched.
3. [not-modelled.md](not-modelled.md), to see the edges.
4. [form-760-field-map.md](form-760-field-map.md), for the larger argument: how much of the
   form a state can fill in before it asks the filer anything.

## Two places to start a review

The policy map flags two readings Virginia Tax should confirm first: the subdivision of
§ 58.1-322.02 for the unemployment subtraction, and the joint-return reading of the age
deduction phase-out.

## Keeping these pages true

`make check` fails if a fact path named on these pages is not a fact in the XML, and warns if
a Form 760 line a fact names has no row in the policy map. A new fact gets a row in
[policy-map.md](policy-map.md).
