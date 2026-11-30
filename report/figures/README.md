# Figures for the report

Four figures for the body of the report, as PNG at 2,600 pixels wide (1,800 for Figure 3), ready
to place in a document. Suggested captions and sources are below; the caption states the point,
the source line says where the numbers or the screen came from.

| File | Suggested caption | Source line |
|---|---|---|
| `figure-1-layers.png` | Figure 1. Direct File had three layers. Only the tax rules were published; our prototype adds Virginia's rules on top of them and has neither of the other two. | Authors' diagram. Layers after IRS (2024), pp. 35-38; the published code, IRS (2025b). |
| `figure-2-funnel.png` | Figure 2. Most people who tried Direct File were lost before a single tax question: at the eligibility check and at sign-in. | IRS (2024), p. 16; IRS (2025a), p. 19, counts through April 20, 2025. |
| `figure-3-jordan.png` | Figure 3. The prototype's result for a low-income working family (an invented household): the refundable credit is claimed for the filer, and the screen says what was given up to claim it. | Three excerpts of one screen of the authors' prototype, demonstration household 3. |
| `figure-4-data-flow.png` | Figure 4. Today a finished federal return goes to the IRS and no further. If the filer could send it on, a state tool would start filled in, whoever prepared the federal return. | Authors' diagram of the proposal in section 4.4. |

Colours mean the same thing in Figures 1, 2 and 4: blue is the IRS's published technology and
its data, copper is what is added or proposed, grey dashes are what is missing or done by hand.

## Rebuilding them

```bash
python3 report/figures/make_svgs.py        # Figures 1, 2 and 4 as SVG (edit the words and numbers there)
. stack/toolchain.sh && PLAYWRIGHT_MODULE=$PWD/stack/browser-tools/node_modules/playwright-core \
  node report/figures/render.cjs           # all four PNGs; add 3 to re-take only the screenshot
```

`make cases` or `make a11y` installs the pinned browser the second command uses, if it is not
there yet. Figure 3 is taken from the hosted prototype (`BASE_URL=...` points it at another
copy); the inspection toolbar and its highlighting are hidden for the capture, because they
belong to the IRS's audit mode and not to what a filer would see.

The funnel's numbers are in `make_svgs.py` under `FUNNEL`. The 2025 report prints two figures
for "finished the eligibility check" (1,240,190 on p. 19 and 1,249,190 on p. 24); the figure uses
p. 19's, which is the funnel table.
