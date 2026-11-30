#!/usr/bin/env python3
"""Write the three drawn figures of the report as SVG, beside this file.

  python3 report/figures/make_svgs.py     then     node report/figures/render.cjs   (see README.md)

Figure 1  the three layers of Direct File, which one was published, and what the prototype adds
Figure 2  where people were lost: the 2024 and 2025 funnels (IRS after-action reports)
Figure 4  how a filer's federal return moves today, and under the proposal

Colours carry meaning and are the same in all three: blue is the IRS's published technology,
copper is what is added (Virginia's layer, the proposed transfer), grey dashes are what is
missing or done by hand. Text is always ink, never a series colour.
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent
INK, INK2, RULE = "#191919", "#5c5c5c", "#c2c2c2"
BLUE, BLUE_FILL = "#347A9A", "#E3EEF3"
COPPER, COPPER_FILL = "#C47128", "#F7EADB"
GREY_FILL = "#F4F4F4"
FONT = 'font-family="system-ui, -apple-system, \'Segoe UI\', Helvetica, Arial, sans-serif"'


def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" {FONT}>\n'
            f'<rect width="{w}" height="{h}" fill="#ffffff"/>\n'
            '<defs>'
            f'<marker id="ab" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{BLUE}"/></marker>'
            f'<marker id="ac" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{COPPER}"/></marker>'
            f'<marker id="ag" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{INK2}"/></marker>'
            '</defs>\n' + body + '\n</svg>\n')


def text(x, y, s, size=22, weight=400, fill=INK, anchor="start", style=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {style}>{s}</text>'


def box(x, y, w, h, kind, title, lines, tag=None):
    """kind: 'blue' published and reused, 'copper' added, 'missing' not published or not built."""
    stroke, fill, dash = {"blue": (BLUE, BLUE_FILL, ""), "copper": (COPPER, COPPER_FILL, ""),
                          "missing": (INK2, GREY_FILL, 'stroke-dasharray="9 7"')}[kind]
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="2.5" {dash}/>']
    out.append(text(x + 22, y + 40, title, 25, 700))
    for i, line in enumerate(lines):
        out.append(text(x + 22, y + 72 + 28 * i, line, 20, 400, INK2))
    if tag:
        out.append(text(x + w - 20, y + 40, tag, 18, 700, INK, "end"))
    return "\n".join(out)


# ---------------------------------------------------------------- Figure 1
def figure1():
    W, H = 1300, 770
    lx, rx, bw, bh, gap = 30, 730, 540, 138, 18
    y0 = 78
    rows = [y0 + i * (bh + gap) for i in range(4)]
    b = []
    b.append(text(lx, 44, "IRS Direct File, 2024 and 2025", 27, 700))
    b.append(text(rx, 44, "Our Virginia prototype", 27, 700))
    # left: three layers, top row left empty
    b.append(box(lx, rows[1], bw, bh, "blue", "Tax rules and questions",
                 ["What to ask and how to compute the", "return, written as data, not buried in code"], "Published in 2025"))
    b.append(box(lx, rows[2], bw, bh, "missing", "Data exchange",
                 ["Wage records in, returns out to the IRS,", "and a hand-off to state filing tools"], "Not published"))
    b.append(box(lx, rows[3], bw, bh, "missing", "Identity",
                 ["Proving who the filer is before", "showing or sending anything"], "Not published"))
    # right: Virginia on top of the reused layer; the two rails missing
    b.append(box(rx, rows[0], bw, bh, "copper", "Virginia rules and screens",
                 ["180 Virginia facts and 14 screens, each rule", "cited to the Virginia Code"], "Added"))
    b.append(box(rx, rows[1], bw, bh, "blue", "IRS tax rules and questions",
                 ["3,829 federal facts and their screens,", "running in the visitor's browser"], "Reused unchanged"))
    b.append(box(rx, rows[2], bw, bh, "missing", "Data exchange",
                 ["A small file stands in for Virginia Tax's", "records. Nothing is sent anywhere"], "Not built"))
    b.append(box(rx, rows[3], bw, bh, "missing", "Identity",
                 ["Anyone opens it and picks an", "invented household"], "Not built"))
    # the one thing that crossed over
    ym = rows[1] + bh / 2
    b.append(f'<line x1="{lx + bw + 8}" y1="{ym}" x2="{rx - 10}" y2="{ym}" stroke="{BLUE}" stroke-width="3.5" marker-end="url(#ab)"/>')
    b.append(text((lx + bw + rx) / 2, ym - 22, "reused", 19, 700, INK, "middle"))
    # legend
    ly = rows[3] + bh + 46
    def swatch(x, kind, label):
        stroke, fill, dash = {"blue": (BLUE, BLUE_FILL, ""), "copper": (COPPER, COPPER_FILL, ""), "missing": (INK2, GREY_FILL, 'stroke-dasharray="6 5"')}[kind]
        return (f'<rect x="{x}" y="{ly - 20}" width="34" height="24" rx="5" fill="{fill}" stroke="{stroke}" stroke-width="2.5" {dash}/>'
                + text(x + 46, ly, label, 20, 400, INK))
    b.append(swatch(lx, "blue", "Published by the IRS and reused"))
    b.append(swatch(lx + 400, "copper", "Added for Virginia"))
    b.append(swatch(lx + 660, "missing", "Missing: a state running a service must supply it"))  # noqa
    return svg(W, H, "\n".join(b))


# ---------------------------------------------------------------- Figure 2
STAGES = ["Started the eligibility check", "Finished the eligibility check", "Signed in", "Started a return", "Submitted a return", "Return accepted"]
FUNNEL = {  # IRS (2024), Pub. 5969, p. 16, Figure 2; IRS (2025), Filing season 2025 report, p. 19, through April 20
    "2024": [3340500, 677663, 423450, 395483, 161042, 140803],
    "2025": [3872097, 1240190, 751235, 680407, 311530, 296531],
}


GAP = 40  # extra space between the third and fourth stages, where the tax questions begin


def figure2():
    W, H = 1300, 600
    label_w, panel_w, bar_max, row_h, bar_h = 330, 470, 250, 62, 30
    top = 96
    scale = bar_max / 4_000_000
    b = []
    for p, (year, vals) in enumerate(FUNNEL.items()):
        x0 = label_w + p * (panel_w + 16)
        b.append(text(x0, 44, f"{year} filing season", 26, 700))
        b.append(text(x0, 72, "people, and share of those who started", 18, 400, INK2))
        b.append(f'<line x1="{x0}" y1="{top - 8}" x2="{x0}" y2="{top + 6 * row_h - 12 + GAP}" stroke="{RULE}" stroke-width="1.5"/>')
        for i, v in enumerate(vals):
            y = top + i * row_h + (GAP if i >= 3 else 0)
            w = max(4, v * scale)
            # a bar anchored to the baseline, rounded at the data end only
            b.append(f'<path d="M{x0} {y} h{w - 4:.1f} a4 4 0 0 1 4 4 v{bar_h - 8} a4 4 0 0 1 -4 4 h-{w - 4:.1f} z" fill="{BLUE}"/>')
            share = v / vals[0]
            pct = "100%" if i == 0 else (f"{share * 100:.0f}%" if share >= 0.1 else f"{share * 100:.1f}%")
            b.append(f'<text x="{x0 + w + 10:.1f}" y="{y + 22}" font-size="20" fill="{INK}"><tspan font-weight="700">{v:,}</tspan><tspan dx="10" fill="{INK2}">{pct}</tspan></text>')
    for i, s in enumerate(STAGES):
        b.append(text(label_w - 18, top + i * row_h + 22 + (GAP if i >= 3 else 0), s, 21, 400, INK, "end"))
    # where the tax questions begin
    yd = top + 3 * row_h + 4
    b.append(f'<line x1="20" y1="{yd}" x2="{W - 20}" y2="{yd}" stroke="{INK2}" stroke-width="1.5" stroke-dasharray="7 6"/>')
    b.append(text(W - 20, yd - 8, "above this line: before a single tax question", 18, 700, INK, "end"))
    b.append(text(20, H - 22, "Sources: IRS (2024), p. 16; IRS (2025a), p. 19, counts through April 20, 2025.", 17, 400, INK2))
    return svg(W, H, "\n".join(b))


# ---------------------------------------------------------------- Figure 4
def node(x, y, w, h, title, sub=None, kind="plain"):
    stroke, fill = {"plain": (INK2, "#ffffff"), "copper": (COPPER, COPPER_FILL)}[kind]
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="2.5"/>',
           text(x + w / 2, y + (h / 2 + 8 if not sub else 36), title, 23, 700, INK, "middle")]
    if sub:
        out.append(text(x + w / 2, y + 64, sub, 18, 400, INK2, "middle"))
    return "\n".join(out)


def figure4():
    W, H, pw = 1300, 660, 620
    b = []
    for p, proposed in enumerate((False, True)):
        ox = 20 + p * (pw + 20)
        b.append(f'<rect x="{ox}" y="64" width="{pw}" height="{H - 84}" rx="12" fill="none" stroke="{RULE}" stroke-width="1.5"/>')
        b.append(text(ox, 44, "Proposed" if proposed else "Today", 27, 700))
        b.append(text(ox + (128 if proposed else 92), 44, "the filer can send the finished return on" if proposed else "the federal return stops at the IRS", 20, 400, INK2))
        cx = ox + pw / 2
        b.append(node(cx - 110, 92, 220, 62, "The filer"))
        b.append(node(cx - 170, 250, 340, 84, "Tax software", "any authorised product"))
        b.append(node(ox + 28, 490, 250, 84, "The IRS", "federal return filed"))
        b.append(node(ox + pw - 278, 490, 250, 84, "State filing tool",
                      "starts filled in" if proposed else "starts empty", "copper" if proposed else "plain"))
        # filer -> software, label on the left of the arrow
        b.append(f'<line x1="{cx}" y1="158" x2="{cx}" y2="244" stroke="{BLUE}" stroke-width="3.5" marker-end="url(#ab)"/>')
        b.append(text(cx - 16, 196, "enters federal", 18, 400, INK, "end") + text(cx - 16, 218, "information once", 18, 400, INK, "end"))
        # software -> IRS, label on the left of the arrow
        b.append(f'<line x1="{ox + 252}" y1="338" x2="{ox + 222}" y2="484" stroke="{BLUE}" stroke-width="3.5" marker-end="url(#ab)"/>')
        b.append(text(ox + 222, 400, "the federal return, in", 18, 400, INK, "end") + text(ox + 222, 422, "the standard e-file format", 18, 400, INK, "end"))
        if proposed:
            b.append(f'<line x1="{ox + pw - 252}" y1="338" x2="{ox + pw - 222}" y2="484" stroke="{COPPER}" stroke-width="4.5" marker-end="url(#ac)"/>')
            for k, line in enumerate(("the same finished", "return, same format,", "sent on with the", "filer's consent")):
                b.append(text(ox + pw - 206, 378 + 22 * k, line, 18, 700, INK))
        else:
            # the filer types it again: a dashed path down the right-hand side
            xr = ox + pw - 60
            b.append(f'<path d="M{cx + 114} 123 H{xr} V484" fill="none" stroke="{INK2}" stroke-width="3" stroke-dasharray="9 7" marker-end="url(#ag)"/>')
            b.append(text(xr - 14, 196, "types the same", 18, 700, INK, "end") + text(xr - 14, 218, "information again", 18, 700, INK, "end"))
            b.append(text(ox + pw - 250, 400, "no way to send the", 18, 400, INK2) + text(ox + pw - 250, 422, "finished return on", 18, 400, INK2))
    return svg(W, H, "\n".join(b))


for name, fn in (("figure-1-layers", figure1), ("figure-2-funnel", figure2), ("figure-4-data-flow", figure4)):
    (OUT / f"{name}.svg").write_text(fn())
    print("wrote", f"report/figures/{name}.svg")
