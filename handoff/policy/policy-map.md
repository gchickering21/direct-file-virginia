# Policy map: Virginia Form 760 lines → law → facts → federal facts → hand checks

Written for a Virginia policy analyst or engineer. One row per rule the prototype
implements. Tax year 2024. Fact paths are in the Virginia modules,
`virginia/direct-file/src/main/resources/direct-file/facts/virginia*.xml`
(one per section of the return; every tax-year figure in `virginiaConstants.xml`, the
localities in `virginiaLocalities.xml`); the Virginia screens are in
`flow/your-taxes-virginia.xml`. "Federal facts read" names what the rule consumes from the
federal return, and how the federal return exports it to a state: **MeF** (in the Form 1040
XML) or **state systems** (the state API's enriched JSON). `scripts/check-virginia-docs.py`
fails if a path named here is not a fact in the XML, and warns if a Form 760 line a fact
names has no row here; `scripts/check-virginia-exports.py` fails if a rule reads a federal
fact that is not exported.

The hand-check column gives the four demo households in order: Riley (Demo 1), Morgan
(Demo 2), Jordan (Demo 3), Taylor (Demo 4). The households are worked line by line in
[hand-checks.md](hand-checks.md), and what the prototype leaves out is in
[not-modelled.md](not-modelled.md).

The rules are our work: each row is a rule written for this project from the law cited in its
Law column. The federal facts a rule reads are the IRS's, as its fact dictionary publishes them.

The table is in the order of the return, one section per rule module, so a row and the XML
that computes it are easy to find from each other.

| Section | Form 760 | Module |
|---|---|---|
| [Who is filing](#who-is-filing) | no line | `virginiaFiler.xml` |
| [The year's figures](#the-years-figures) | no line | `virginiaConstants.xml` |
| [Income to Virginia adjusted gross income](#income-to-virginia-adjusted-gross-income-lines-1-to-9) | Lines 1 to 9 | `virginiaIncome.xml` |
| [Deductions and taxable income](#deductions-and-taxable-income-lines-11-to-15) | Lines 11 to 15 | `virginiaDeductions.xml` |
| [The tax](#the-tax-line-16) | Line 16 | `virginiaTax.xml` |
| [Withholding and payments](#withholding-and-payments-lines-19a-to-22) | Lines 19a to 22 | `virginiaPayments.xml` |
| [The low-income credits](#the-low-income-credits-line-23) | Line 23 | `virginiaCredits.xml` |
| [Total payments, tax owed, overpayment](#total-payments-tax-owed-overpayment-lines-26-to-28) | Lines 26 to 28 | `virginiaPayments.xml` |
| [The locality and the use tax](#the-locality-and-the-use-tax-the-header-and-line-33) | the header and Line 33 | `virginiaLocalities.xml`, with the questions for Line 33 in `virginiaResult.xml` |
| [The result](#the-result-lines-35-and-36) | Lines 35 and 36 | `virginiaResult.xml` |
| [The correction round](#the-correction-round) | no line | `virginiaScreens.xml` |

## Who is filing

Module: `virginiaFiler.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| Gate | Resident of Virginia for the whole year | Form 760 is the resident return; 760PY and 763 are out of scope | `/vaIsResident` | `/filerResidenceAndIncomeState` (gate only; a state knows its residents) | all four |
| Filing status | Federal joint return → Filing Status 2; single and head of household → Status 1; married filing separately → Status 3, which the prototype does not compute: `/vaReturnIsOffered` is false, the first screen says so, and no other Virginia screen shows (the Status 3 age deduction and low-income credit turn on the other spouse's income, which a separate federal return does not carry) | 2024 Form 760 instructions, Filing Status | `/vaIsFilingStatus2`, `/vaIsFilingStatus3`, `/vaReturnIsOffered` | `/filingStatus` (MeF) | Status 1 on all four (Jordan files head of household federally) |
| Spouse | On a joint return, the spouse is the filer who is not the primary filer; their 65-or-older, blind and date-of-birth facts feed Line 4 and Line 12 | instructions, Exemptions Section B and the Age Deduction Worksheet | `/filers/*/vaIsSpouse`, `/vaSpouse`, `/vaSpouseAge65OrOlder`, `/vaSpouseIsBlind`, `/vaSpouseBornOnOrBefore1939` | `/filers/*/isPrimaryFiler`, `/filers/*/age65OrOlder`, `/filers/*/isBlind`, `/filers/*/dateOfBirth` (MeF, state systems); the federal `/secondaryFiler` pointer is not exported, so the spouse is found from the flag | no demo is joint; harness households AD, AE, AF, AQ |

## The year's figures

Module: `virginiaConstants.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| Figures | Every tax-year figure, date and rate-schedule amount sits in `virginiaConstants.xml`, each stamped with its tax year and source; a `<Day>` or non-zero `<Dollar>` literal anywhere else fails the build | one edit per year | `/vaStandardDeductionSingle`, `/vaStandardDeductionMarried`, `/vaPersonalExemptionAmount`, `/vaAgedOrBlindExemptionAmount`, `/vaAgeDeductionMaximum`, `/vaAgeDeductionFullAmountBirthDateCutoff`, `/vaAgeDeductionIncomeThresholdSingle`, `/vaAgeDeductionIncomeThresholdMarried`, `/vaFilingThresholdSingle`, `/vaFilingThresholdMarried`, `/vaRateScheduleBracket1Top`, `/vaRateScheduleBracket2Top`, `/vaRateScheduleBracket3Top`, `/vaRateScheduleTaxAtBracket1Top`, `/vaRateScheduleTaxAtBracket2Top`, `/vaRateScheduleTaxAtBracket3Top`, `/vaRateScheduleRate1`, `/vaRateScheduleRate2`, `/vaRateScheduleRate3`, `/vaRateScheduleRate4`, `/vaLowIncomeCreditPerExemption`, `/vaPovertyGuidelineFirstPerson`, `/vaPovertyGuidelineEachAdditionalPerson`, `/vaEarnedIncomeCreditRate`, `/vaRefundableEarnedIncomeCreditRate`, `/vaMilitaryBasicPayMaximum`, `/vaMilitaryBenefitsMaximum`, `/vaCommonwealthSaversCap`, `/vaCommonwealthSaversAge70BirthDateCutoff` | none; `scripts/check-virginia-constants.py` enforces the block | |

## Income to Virginia adjusted gross income: Lines 1 to 9

Module: `virginiaIncome.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 1, 3 | Federal adjusted gross income; additions out of scope, so Line 3 equals Line 1 | Va. Code § 58.1-322 | `/vaFederalAdjustedGrossIncome` | `/agi` (MeF, 1040 line 11) | $34,333; $57,000; $21,500; $28,000 |
| 4 | Age deduction, the primary filer's half plus the spouse's on a joint return: $12,000 each if born on or before 1939-01-01; otherwise, if 65 or older, $12,000 less $1 for each $1 of AFAGI over $50,000 single / $75,000 married. When both spouses claim the income-based deduction, the excess comes off their combined $24,000 once and each gets half, as the instructions' Age 65 and Older Deduction Worksheet does it (lines 12 to 15); so a couple at $80,000 subtracts $19,000, and the deduction ends at $99,000. $0 on Line 4 when the return claims a low-income credit instead (Line 23) | § 58.1-322.03(5)(a), (b); § 58.1-339.8(D)(5); instructions Line 4 and the Age Deduction Worksheet | `/vaAgeDeduction`, `/vaAgeDeductionAllowed`, `/vaPrimaryFilerAgeDeductionAllowed`, `/vaSpouseAgeDeductionAllowed`, `/vaPrimaryFilerBornOnOrBefore1939`, `/vaPrimaryFilerQualifiesForIncomeBasedAgeDeduction`, `/vaSpouseQualifiesForIncomeBasedAgeDeduction`, `/vaAgeDeductionIncomeThreshold`, `/vaAgeDeductionReduction`, `/vaAdjustedFederalAdjustedGrossIncome` | `/filers/*/dateOfBirth` (MeF, state systems), `/filers/*/age65OrOlder` (MeF), `/agi`, `/taxableSocialSecurityBenefits` (MeF) | $0 (born 1997); $5,000 (born 1955; AFAGI $57,000 − $50,000 = $7,000 reduction); $0; $0 |
| 5 | Taxable Social Security subtracted | § 58.1-322.02(3) | `/vaTaxableSocialSecurityBenefits` | `/taxableSocialSecurityBenefits` (MeF, 1040 line 6b) | $0 on all four |
| 7 | Unemployment benefits subtraction, Schedule ADJ code 37: every 1099-G's box 1 less what was repaid in the year, the way the federal return puts it into AGI; no question asked. (The subdivision of § 58.1-322.02 is not confirmed from the repository's sources; Virginia Tax should name it) | § 58.1-322.02; instructions, Schedule ADJ code 37 | `/vaUnemploymentCompensationSubtraction` | `/form1099Gs/*/amount`, `/form1099Gs/*/amountPaidBackForBenefitsInTaxYear` (state systems) | $0; $0; $2,000; $0 |
| 7 | Military basic pay subtraction, Schedule ADJ code 38: asked behind the military gate question; all basic pay up to $15,000, then $15,000 less $1 for each $1 over, nothing at $30,000; capped at W-2 wages (the household's, because the per-filer wages are not exported, so loose by the spouse's wages on a joint return); $0 when the return claims a low-income credit | § 58.1-322.02(15); § 58.1-339.8(D)(2); instructions, code 38 | `/vaHasMilitaryIncome`, `/vaHasMilitaryBasicPay`, `/vaMilitaryBasicPay`, `/vaMilitaryBasicPaySubtractionAllowed`, `/vaMilitaryBasicPayPhasedOut`, `/vaMilitaryBasicPaySubtraction` | `/wages` (MeF) as the cap; asked: a military W-2 reports box 1, not basic pay | $0; $0; $0; $15,000 − ($24,000 − $15,000) = $6,000 |
| 7 | Military benefits subtraction, Schedule ADJ code 60: asked behind the same gate; up to $30,000 for 2024 at any age, and never more than the taxable amount on the return's 1099-Rs (the subtraction is of an amount in federal AGI). Does not bar the low-income credits | § 58.1-322.02(18)(c), (d); instructions, code 60 | `/vaHasMilitaryRetirement`, `/vaMilitaryRetirementIncome`, `/vaForm1099RTaxableAmounts`, `/vaMilitaryBenefitsSubtraction` | `/form1099Rs/*/taxableAmount` (MeF, box 2a) as the cap; asked: the federal "military retirement plan" answer is not exported | $0 on all four; harness household AP is capped by its 1099-R |
| 7 | Schedule ADJ Line 7, the sum of the three | instructions, Schedule ADJ | `/vaScheduleAdjSubtractions` | | $0; $0; $2,000; $6,000 |
| 8, 9 | Total subtractions; Virginia AGI. Computed both ways, with and without the age deduction and basic pay subtraction a low-income credit replaces, and the claimed way selected, so Line 9 is always Line 1 minus Line 8 | § 58.1-322; § 58.1-339.8(D)(2), (5) | `/vaTotalSubtractions`, `/vaAdjustedGrossIncome`, `/vaSubtractionsEitherWay`, `/vaWithoutCreditTotalSubtractions`, `/vaWithCreditTotalSubtractions`, `/vaWithoutCreditAdjustedGrossIncome`, `/vaWithCreditAdjustedGrossIncome` | | Line 8 $0 → Line 9 $34,333; $5,000 → $52,000; $2,000 → $19,500; $6,000 → $22,000 |
| 9 note | No tax below the filing threshold, tested on whichever Line 9 the return files | § 58.1-321(A): $11,950 single, $23,900 married | `/vaFilingThreshold`, `/vaIsBelowFilingThreshold`, `/vaWithoutCreditIsBelowFilingThreshold`, `/vaWithCreditIsBelowFilingThreshold` | `/filingStatus` | not below on any of the four |

## Deductions and taxable income: Lines 11 to 15

Module: `virginiaDeductions.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 11 | Standard deduction, $8,500 single / $17,000 married; limited to earned income if claimable as a dependent | § 58.1-322.03(1)(b); instructions Line 11 | `/vaStandardDeduction`, `/vaStandardDeductionForFilingStatus` | `/filingStatus`, `/filers/*/canBeClaimed` (MeF), `/wages` (MeF) | $8,500 on all four |
| 12 | Exemptions. Section A: $930 each for you, your spouse on a joint return, and each claimed dependent. Section B, four boxes: $800 each for you 65 or older, you blind, spouse 65 or older, spouse blind. Section B is given up when the return claims a low-income credit | § 58.1-322.03(2)(a), (b); § 58.1-339.8(D)(4); instructions Exemptions A and B | `/vaExemptions`, `/vaPersonalExemptionCount`, `/vaPersonalExemptions`, `/vaAgedOrBlindExemptionCount`, `/vaAgedOrBlindExemptionsAllowed`, `/vaWithoutCreditExemptions` | `/filingStatus`, the dependents' `/familyAndHousehold/*/isClaimedDependent` (state systems), `/filers/*/age65OrOlder`, `/filers/*/isBlind` (MeF), the spouse's through the Spouse row | $930; $930 + $800 = $1,730; $930 × 2 = $1,860 (the $800 blind exemption given up for the credit); $930 |
| 13 | Commonwealth Savers (Virginia529) contributions, asked; capped at $4,000 per account unless the contributor has attained 70 (born on or before 1954-12-31) | § 58.1-322.03(7)(a), (b) | `/vaHasCommonwealthSaversContributions`, `/vaCommonwealthSaversContributions`, `/vaCommonwealthSaversDeduction`, `/vaPrimaryFilerAge70OrOlder`, `/vaCommonwealthSaversCap`, `/vaCommonwealthSaversAge70BirthDateCutoff` | asked: the plan reports nothing to the IRS; `/filers/*/dateOfBirth` (MeF, state systems) for the age test | $0; $3,000; $0; $0 |
| 14, 15 | Total deductions; Virginia taxable income, not below zero; both computed both ways and the claimed way selected | | `/vaTotalDeductions`, `/vaWithoutCreditTotalDeductions`, `/vaWithCreditTotalDeductions`, `/vaTaxableIncome`, `/vaWithoutCreditTaxableIncome`, `/vaWithCreditTaxableIncome` | | Line 14 $9,430 → Line 15 $24,903; $13,230 → $38,770; $10,360 → $9,140; $9,430 → $12,570 |

## The tax: Line 16

Module: `virginiaTax.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 16 | Tax: 2% to $3,000; 3% to $5,000; 5% to $17,000; 5.75% above, as the cumulative schedule the instructions print ($60, $120, $720); $0 below the filing threshold; rounded to the dollar. Line 17 is out of scope, so Line 18 equals Line 16 | § 58.1-320 | `/vaTax`, `/vaWithoutCreditTax`, `/vaWithCreditTax`, `/vaWithoutCreditTaxFromRateSchedule`, `/vaWithCreditTaxFromRateSchedule`, the `/vaRateSchedule…` figures | | **$1,174**; **$1,972**; **$327**; **$499** |

## Withholding and payments: Lines 19a to 22

Module: `virginiaPayments.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 19a | Virginia tax withheld, "W-2, 1099 and VK-1 form(s)": the sum of box 17 over the W-2s whose box 15 names Virginia, plus the state tax withheld on the 1099-Rs (box 14) and the 1099-Gs for unemployment (box 11); another state's 1099 is a federal knockout, as another state's W-2 is. Schedule VK-1 is out of scope. The federal return exports each W-2's MeF state code, set whenever box 15 is filled in on a resident return (a W-2 from another state is a federal knockout), so the per-W-2 test is "resident return and a state code present"; the ScalaTest asserts the strict `"VA"`. Line 19b (the spouse's share) is folded in: which filer a W-2 belongs to is not exported; a state would match each W-2's employee TIN | instructions, Line 19a; W-2 boxes 15 and 17; 1099-R box 14; 1099-G box 11 | `/formW2s/*/vaStateIsVirginia`, `/formW2s/*/vaWithholding`, `/form1099Rs/*/vaWithholding`, `/form1099Gs/*/vaWithholding`, `/vaWithholding` | `/formW2s/*/xmlStateCd`, `/formW2s/*/stateWithholding`, `/form1099Rs/*/stateTaxWithheld` (MeF, in each form; the payer files the same form with Virginia), `/form1099Gs/*/stateTaxWithheld` (state systems) | $300; $300; $200; $650; harness household AN has a second W-2 with box 15 blank and $100 in box 17, excluded; AP has $100 withheld on a 1099-R and AO $120 on a 1099-G, both counted |
| 20, 21, 22 | Estimated payments, last year's overpayment applied, extension payments: Virginia Tax's own records, which a state-run filer fills from its books. Here a JSON stand-in (`website-static/data/virginia-records.json`), matched by last name and date of birth on any Virginia screen; the facts stay writable, so the filer can correct them; $0 when no record matches | Form 760 | `/vaEstimatedPayments`, `/vaPriorYearOverpaymentApplied`, `/vaExtensionPayments`, `/vaPaymentsMade` | `/filers/*/dateOfBirth` and the last name, as the key | $200 estimated; $150 overpayment applied; none; none. VirginiaSpec pins the demos before these payments (Riley $874 owed on Line 27, Morgan $1,672), since the stand-in runs on the page |

## The low-income credits: Line 23

Module: `virginiaCredits.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 23 | The three credits for low incomes, computed from the federal return with no question: the Credit for Low-Income Individuals, $300 for each Section A exemption when family VAGI (Line 9 with no age deduction or basic pay subtraction) is at or under the poverty guideline ($15,060 for one, $5,380 each more); the Virginia Earned Income Credit, 20% of the federal EIC; the Refundable Virginia Earned Income Credit, 15% of it for 2024, paid past the tax. The nonrefundable ones cannot exceed the tax; the filer takes whichever is worth more | § 58.1-339.8(B)(1), (2), (3)(a), (C); instructions, Schedule ADJ Lines 10 to 17 and the Poverty Guideline Table | `/vaPovertyGuideline`, `/vaQualifiesForCreditForLowIncomeIndividuals`, `/vaCreditForLowIncomeIndividuals`, `/vaFederalEarnedIncomeCredit`, `/vaEarnedIncomeCredit`, `/vaRefundableEarnedIncomeCredit`, `/vaGreaterNonrefundableCredit`, `/vaNonrefundableCreditUsable`, `/vaCreditIsRefundable`, `/vaBestLowIncomeCredit` | `/earnedIncomeCredit` (MeF, 1040 line 27), `/familyAndHousehold/*/isClaimedDependent` for the family size | Jordan: family VAGI $19,500 ≤ $20,440, so $600; 20% of $4,213 = $843, usable only to the $327 of tax; 15% = $632 refundable wins |
| 23 | The bar: no credit for a filer claimed as a dependent on another return; and a return on which the filer or the spouse claims the age deduction, a Section B exemption or the basic pay subtraction cannot claim any of the three (the National Guard and government-employee subtractions, which bar them too, are out of scope) | § 58.1-339.8(B)(1), (D)(2), (4), (5); Schedule ADJ eligibility | `/vaCanClaimLowIncomeCredit` | `/filers/*/canBeClaimed` (MeF) | none of the four is claimable |
| 23 | The election: fact graphs have no cycles, so Lines 4 to 16 are computed both ways (`/vaWithoutCredit…`, `/vaWithCredit…`); the return claims a credit when there is one and the tax less the credit is lower than the tax keeping everything § 58.1-339.8(D) says both filers would give up. The summary names what was given up, or the credit passed over | instructions, Line 4 ("claim the deduction or subtraction that gives you the greatest tax benefit") and Schedule ADJ Line 17 | `/vaWithCreditTaxAfterCredit`, `/vaClaimsLowIncomeCredit`, `/vaLowIncomeCredit`, `/vaClaimsRefundableEarnedIncomeCredit`, `/vaClaimsCreditForLowIncomeIndividuals`, `/vaClaimsNonrefundableEarnedIncomeCredit`, `/vaCreditReplacedAgeDeduction`, `/vaCreditReplacedAgedOrBlindExemptions`, `/vaCreditReplacedMilitaryBasicPay`, `/vaCreditDeclinedForADeduction` | | $0; $0; **$632** (keeping the blind exemption would make the tax $287; $327 − $632 = −$305 beats it); $0 |

## Total payments, tax owed, overpayment: Lines 26 to 28

Module: `virginiaPayments.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 26, 27, 28 | Total payments and credits (Lines 24 and 25 out of scope); tax you owe; overpayment | Form 760 | `/vaTotalPayments`, `/vaTaxYouOwe`, `/vaOverpayment` | | $500, owe $674; $450, owe $1,522; $832, overpaid $505; $650, overpaid $151 |

## The locality and the use tax: the header and Line 33

Module: `virginiaLocalities.xml`, with the questions for Line 33 in `virginiaResult.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| Header | Locality code, where the filer lived on January 1, 2025: shown from the address and confirmed, yes or no; the list of localities is asked only on No. The ZIP code on the federal address is looked up in a table built from the Census Bureau's 2020 ZCTA-to-county file (907 Virginia ZIPs); when the ZIP lies in one locality that is the one shown, and when it crosses a line (288 ZIPs) the city the address names is shown, or else the locality with most of the ZIP's land, with the others named beside it. One case per locality and no default: an unlisted locality leaves the code incomplete, and the constants check fails the build | instructions page 14, the list from page 45 | `/vaLocality`, `/vaLocalityOptions`, `/vaLocalityCode`, `/vaLocalityFromAddress`, `/vaLocalityIsKnown`, `/vaLocalityIsRight`, `/vaAddressZipIsSplit`, `/vaAddressZipLocalityNames`, `/vaLocalityMatchesAddress`, `/vaLocalityDiffersFromAddress` (all in `virginiaLocalities.xml`); the two screen gates `/vaLocalityCanBeConfirmed` and `/vaLocalityNeedsChoosing` (in `virginiaScreens.xml`) | `/address` (MeF), its ZIP, read by `website-static/js/virginia-locality.js`; a state would geocode the street address | 760 Richmond City; 540 Charlottesville City; 710 Norfolk City, filled in from ZIP 23504; Taylor's ZIP 23185 crosses three localities, and the address names Williamsburg City (830) |
| 33 | Consumer's use tax on untaxed purchases, asked, at the rate where the filer lives: 5.3% (4.3% state + 1% local, 94 localities, each listed); 6% in Northern Virginia, Hampton Roads and Central Virginia (+0.7% regional); 6.3% in Danville and Charlotte, Gloucester, Halifax, Henry, Northampton, Patrick and Pittsylvania counties (+1% local option); 7% in the Historic Triangle (Williamsburg, James City, York). No default tier; rounded to the dollar. The instructions' lookup table under $1,000 is not reproduced | instructions Line 33 and the page 20 rate lists; Va. Code § 58.1-604 | `/vaUseTax`, `/vaUseTaxRate` (`virginiaLocalities.xml`), `/vaHasUntaxedPurchases`, `/vaUntaxedPurchases` | asked: no seller reports it | $400 × 6% = $24; $0; $0; $0 |

## The result: Lines 35 and 36

Module: `virginiaResult.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| 35, 36 | Amount you owe (Line 27 plus the use tax, less any overpayment); your refund (Line 28 less the use tax). Lines 29 to 32 and 34's other parts are out of scope | Form 760 | `/vaAmountYouOwe`, `/vaRefund` | | **owe $698**; **owe $1,522**; **refund $505**; **refund $151** |

## The correction round

Module: `virginiaScreens.xml`.

| Form 760 line | Rule | Law | Fact(s) | Federal facts read | Hand check |
|---|---|---|---|---|---|
| Correction round (no line) | Flow control for the correction screens: is everything right; what to correct (the date of birth, or a W-2 as a whole document); calculated amounts are never editable | | `/vaEverythingRight`, `/vaWantsToCorrect`, `/vaCorrectionTargetOptions`, `/vaCorrectionTarget`, `/vaCorrectionTargetIsDateOfBirth`, `/vaCorrectionTargetIsW2` | the correction writes the federal fact itself, so it reaches both returns | |
