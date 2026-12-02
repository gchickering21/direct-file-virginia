# 5. What is left

## What a state would still have to build

The prototype is not a complete return, a filing system, or anything with identity in it. The
gap list in `virginia/direct-file/docs/virginia/README.md` says exactly what a state would
still have to build, in order of size. Two pages here give the same gaps from the form's side:

- [Not modelled, and why](../policy/not-modelled.md): each part of Form 760 the rules leave
  out, with the reason.
- [The Form 760 field map](../policy/form-760-field-map.md): every field on the form, marked
  built or gap.

## What needs Virginia Tax's own reading

What this work still needs is Virginia Tax's own reading of every figure and citation. The
policy map flags two places to start: the subdivision of § 58.1-322.02 for the unemployment
subtraction, and the joint-return reading of the age deduction phase-out.

The Virginia figures were read from the Code at law.lis.virginia.gov and from the 2024 Form
760 instructions, most of them on 2026-10-19 and 2026-10-20.
[The sources](../policy/sources.md) list each with its URL and the date it was verified.

## The stack underneath moves

The IRS labels the stack draft and changes it often; this work pins one commit of each
repository. `IRS_PINS.md` says how to move a pin, and `make handoff-verify` then says whether
the patch still applies.

Next: [6. From prototype to service](6-from-prototype-to-service.md)
