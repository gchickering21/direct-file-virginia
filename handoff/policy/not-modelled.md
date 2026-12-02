# Not modelled, and why

What the prototype leaves out of Form 760, with the reason for each. The rules it does have are
in [policy-map.md](policy-map.md); the same gaps, field by field, are the rows marked "gap" in
[form-760-field-map.md](form-760-field-map.md).

| What | Why |
|---|---|
| The Virginia Lottery subtraction, Schedule ADJ code 24 (§ 58.1-322.02(7)) | Removed. The Code subtracts only an amount "included therein", in federal AGI, from a prize under $600. Direct File has no gambling or other-income fact, so no prize is ever on Line 1, and a filer with one is outside Direct File's scope; a question could only subtract what was never added. The earlier version asked it; the comment at the subtractions block in `virginiaIncome.xml` records the removal |
| Line 19b, the spouse's withholding on a joint return | Which filer a W-2 belongs to is not among the exported facts. The total on Line 19 is right; the split is not derivable. A state would match each W-2's employee TIN (exported) against the filers' TINs |
| Line 6, the state income tax refund (§ 58.1-322.02(5)) | Direct File has no fact for a taxable state refund (Form 1040 Schedule 1 line 1); nothing to read |
| Interest on U.S. obligations (§ 58.1-322.02(1)) | Not yet. Direct File exports each 1099-INT's box 3 (`/interestReports/*/interestOnGovernmentBonds`) to states, so this is the next subtraction to take, the way the unemployment one was |
| Line 2, additions (Schedule ADJ) | Interest on other states' bonds and the federal deductions Virginia adds back; the demo households have none, and the conformity additions need Virginia Tax's reading of the year's conformity act |
| Line 17, the spouse tax adjustment | Needs each spouse's share of Virginia AGI; the federal per-filer wage facts are not exported |
| Itemized deductions (Line 10), the other Schedule ADJ deductions, Lines 24 and 25, Lines 29 to 32, part-year and nonresident returns, married filing separately (blocked on the first screen), Schedule VK-1 withholding, the carryforward of excess 529 contributions, a dependent's own income in family VAGI (taken as $0) | Out of scope for the prototype; the gap list in `virginia/direct-file/docs/virginia/README.md` orders them by size |
