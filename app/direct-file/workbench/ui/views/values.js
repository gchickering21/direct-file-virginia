// Values by tax year: a column per year, a figure set by a law for that year or carried forward;
// the source panel, the season panel, and the worked-examples impact panel the other views share.

import { feedsLines, formatResult, literalLabel, shortName } from '../model.js'
import { scheduleDerived, valueAt } from '../../lib/xml-edit.js'
import { lineName } from '../chips.js'
import { activeChange, draftFiles, ensureDraft, published, saveSoon } from '../draft.js'
import { differences, run } from '../runner.js'
import { render } from '../shell.js'
import { S, canSetValues, cite, esc, explain, normalizeAmount, toast, validAmount } from '../state.js'

const YEARS = () => { const y0 = S.data.siteYear; const set = new Set([y0, y0 + 1, y0 + 2, y0 + 3]); for (const f of S.model.facts.values()) for (const s of f.schedule?.steps || []) set.add(s.year); if (S.year) set.add(S.year); return [...set].sort() }
const yearLabel = y => `Tax year ${y}`
export const VALUES_ARE_POLICY = 'A policy author sets the values; an engineer reads them here.'
const seasonOf = y => `${y} season (opens Jan ${y + 1})`

export function impactPanelBody () {
  const I = S.impact
  const c = activeChange()
  if (!c) return `<div class="panel-h">Worked examples</div><div class="panel-b">${I?.base ? baseSummary(I.base) : '<span class="spin"></span> Running…'}</div>`
  if (!I || I.change !== c || I.pending || !I.draft) return '<div class="panel-h">Effect on worked examples <span class="pill blue">Live</span></div><div class="panel-b"><span class="spin"></span> Recalculating with your draft…</div>'
  if (I.conflict) return `<div class="panel-h">Effect on worked examples</div><div class="panel-b err">${esc(I.conflict)}</div>`
  if (I.draft.error) {
    const req = (c.requestIds || []).map(id => S.data.requests.find(r => r.id === id)).filter(r => r && r.status === 'open')
    // A requested question is not in the files yet, so the sandbox reports it as unknown. Say why
    // in the author's terms, and keep the raw error only for anything else.
    const pendingPaths = new Set(req.map(r => r.factPath))
    const onlyPending = I.draft.missing?.length && I.draft.missing.every(p => pendingPaths.has(p))
    return `<div class="panel-h">Effect on worked examples</div><div class="panel-b">${req.length ? `<p>The examples can run once engineering builds <a href="#/requests">request #${req.map(r => r.id).join(', #')}</a>. Your draft uses it, and it isn't in the rules yet.</p>` : ''}${onlyPending ? '' : `<p class="err">${esc(I.draft.error)}</p>`}</div>`
  }
  const diffs = differences(I.base, I.draft, I.examples)
  const failing = I.examples.filter(x => !I.draft.results[x.id]?.pass)
  return `<div class="panel-h">Effect on worked examples <span class="pill blue">Live</span></div><div class="panel-b">
    <div class="big">${diffs.length} of ${I.examples.length}</div>
    <div class="cite" style="margin-bottom:8px">examples get a different result from your draft</div>
    ${diffs.slice(0, 8).map(d => `<div class="impact"><span>${esc(d.ex.title)}</span><span class="n">${d.lines.length} line${d.lines.length === 1 ? '' : 's'}</span><span class="d">${d.lines.slice(0, 3).map(p => `${esc(lineName(p))}: ${esc(formatResult(d.before[p]))} → ${esc(formatResult(d.after[p]))}`).join('<br>')}</span></div>`).join('')}
    <p style="margin:10px 0 0">${failing.length ? `<span class="res-bad">${failing.length} example${failing.length === 1 ? '' : 's'} no longer match${failing.length === 1 ? 'es' : ''} what the law says.</span> <a href="#/examples">Confirm or fix →</a>` : '<span class="res-ok">Every example still matches what the law says.</span>'}</p>
  </div>`
}

function baseSummary (base) {
  if (base.error) return `<span class="err">${esc(base.error)}</span>`
  const ex = S.data.examplesFile.examples
  const pass = ex.filter(x => base.results[x.id]?.pass).length
  return `<div class="big">${pass} of ${ex.length}</div><div class="cite">examples match the published rules</div>`
}

export function viewYears () {
  const c = activeChange()
  const years = YEARS()
  const values = [...S.model.facts.values()].filter(f => f.kind === 'value')
  const draft = c ? draftFiles(c).files : null
  let section = null
  // One heading per section of the file, and none when every value sits under the same one.
  const sections = new Set(values.map(f => f.section)).size
  const rows = values.map(f => {
    const e = c?.edits.find(x => (x.type === 'schedule' || x.type === 'value') && x.path === f.path)
    const sched = e ? scheduleFromEdit(e, f) : f.schedule
    const head = sections > 1 && f.section !== section ? `<tr class="group"><td colspan="${years.length + 2}">${esc(f.section || 'Values')}</td></tr>` : ''
    section = f.section
    const cells = years.map((y, i) => {
      const v = valueAt(sched, y)
      const set = sched.steps.some(s => s.year === y) || (i === 0 && !sched.steps.some(s => s.year <= y))
      const setBefore = f.schedule.steps.some(s => s.year === y) || (i === 0)
      const changed = e && (valueAt(f.schedule, y) !== v || set !== setBefore)
      const prev = i > 0 ? valueAt(sched, years[i - 1]) : null
      const ends = prev !== null && Number(prev) !== 0 && Number(v) === 0 && set
      const label = literalLabel(sched.tag, v)
      return `<td class="num yr ${changed ? 'edited' : ''}">${canSetValues() ? `<input class="val ${changed ? 'edited' : ''} ${set ? 'set' : 'carry'}" data-act="year-cell" data-path="${esc(f.path)}" data-year="${y}" data-tag="${sched.tag}" value="${esc(set ? v : '')}" placeholder="${esc(set ? '' : '→ ' + label)}" aria-label="${esc(f.name)}, ${y}" title="${set ? 'Set for ' + y : 'Carried forward from the year before; type to set it'}">` : `<span class="${set ? 'set' : 'carry'}">${esc(label)}</span>`}${ends ? '<span class="ends">ends</span>' : ''}</td>`
    }).join('')
    return `${head}<tr class="${e ? 'changed' : ''}">
      <td><b>${esc(f.name)}</b>${e && canSetValues() ? `<br><button class="btn quiet sm" data-act="year-undo" data-path="${esc(f.path)}">undo</button>` : ''}<br><span class="cite">${[cite(f.citation), feedsLink(f)].filter(Boolean).join(' · ')}</span></td>
      ${cells}
      <td class="cite">${esc(f.literal.tag === 'Rational' ? 'rate' : f.literal.tag === 'Dollar' ? 'dollars' : f.literal.tag.toLowerCase())}</td>
    </tr>`
  }).join('')
  const eff = c?.law?.effectiveYear
  return `
    <div class="toolbar"><div><h1>Values by tax year</h1>
      <p class="sub" style="margin:0">The amounts, rates and limits the rules use, one column per tax year.${canSetValues() ? ' Type into a year to change a figure from that year on.' : ''}</p></div>
      <div class="acts">${eff ? `<span class="pill warn">This change: ${yearLabel(eff)} and after</span>` : ''}</div></div>
    ${valuesExample(values, years)}
    <div class="split">
      <div>
        <table class="grid years"><thead><tr><th>Value</th>${years.map(y => `<th class="num">${y}${y === S.data.siteYear ? '<br><span class="cite">live site</span>' : y === eff ? '<br><span class="cite">this change</span>' : ''}</th>`).join('')}<th>Kind</th></tr></thead><tbody>${rows}</tbody></table>
        ${canSetValues() ? '<p class="cite">Type a rate as a decimal (0.0575 for 5.75%) or a fraction. To end a value after a year, set the next year to 0.</p>' : ''}
      </div>
      <div class="stack">
        ${c ? sourcePanelFor(c) : canSetValues() ? '<div class="panel"><div class="panel-h">No draft open</div><div class="panel-b">Edit any value to start a change, or <button class="btn quiet sm" data-act="new-change">start one from the law</button>. Nothing is published until it is reviewed.</div></div>' : ''}
        ${seasonPanel(c)}
        <div class="panel" id="impact-panel">${impactPanelBody()}</div>
        ${c?.edits.some(e => e.type === 'schedule') ? `<div class="panel"><div class="panel-h">The same change as code <span class="pill">engineer's view</span></div><div class="panel-b">${c.edits.filter(e => e.type === 'schedule').slice(0, 1).map(e => `<p class="cite" style="margin:0 0 6px"><code>${esc(e.path)}</code></p><pre class="xml">${esc(scheduleDerived({ tag: e.tag, base: e.base, steps: e.steps }))}</pre>`).join('')}</div></div>` : ''}
      </div>
    </div>`
}

/** "feeds Line 11": the nearest Form 760 line a value reaches, as a link to that line's rule. */
function feedsLink (f) {
  const label = feedsLines(S.model, f.path, 1)[0]
  if (!label) return ''
  const line = [...S.model.facts.values()].find(x => x.line?.label === label && x.kind !== 'options')
  return line ? `<a href="#/rule/${encodeURIComponent(line.path)}">feeds Line ${esc(label)}</a>` : `feeds Line ${esc(label)}`
}

/** The example box: the first value, what it is this year, and what the next column means. */
function valuesExample (values, years) {
  const f = values[0]
  if (!f) return ''
  const [y0, y1] = years
  const now = literalLabel(f.schedule.tag, valueAt(f.schedule, y0))
  const carried = !f.schedule.steps.some(s => s.year === y1)
  const name = `“${esc(shortName(f.name))}”`
  const example = canSetValues()
    ? `To change ${name} for ${y1}, type the new amount in the ${y1} column of its row. ${y0} keeps ${esc(now)}.`
    : `${name} is ${esc(now)} for ${y0}. ${carried ? `No law has changed it for ${y1}, so ${y1} shows the same figure in grey.` : `A law sets a new figure for ${y1}.`}`
  return explain(example, '<span class="set">Bold</span>: set by a law for that year. <span class="carry">Grey</span>: carried forward from the year before.')
}

function sourcePanelFor (c) {
  const needs = c.edits.some(e => e.type === 'value' || e.type === 'schedule')
  // Read-only for whoever cannot set the figures: the source says where the figures come from.
  if (!canSetValues()) return c.source?.citation || c.source?.effective ? `<div class="panel"><div class="panel-h">Source for this change</div><div class="panel-b">${c.source.citation ? `<p style="margin:0 0 6px">${cite(c.source.citation)}</p>` : ''}${c.source.effective ? `<p class="cite" style="margin:0">Effective for ${esc(c.source.effective)}</p>` : ''}</div></div>` : ''
  return `<div class="panel"><div class="panel-h">Source for this change ${needs && !c.source?.citation ? '<span class="pill warn">Required</span>' : ''}</div><div class="panel-b">
    <div class="field-row"><label for="src-cite" style="font-size:13px">Where do the new values come from?</label><input type="text" id="src-cite" data-act="source" data-key="citation" value="${esc(c.source?.citation)}" style="width:100%" placeholder="e.g. 2026 Acts of Assembly, ch. 412"></div>
    <div class="field-row" style="margin:0"><label for="src-eff" style="font-size:13px">Effective for</label><input type="text" id="src-eff" data-act="source" data-key="effective" value="${esc(c.source?.effective)}" style="width:100%" placeholder="e.g. taxable years beginning on or after January 1, 2026"></div>
  </div></div>`
}

export function seasonPanel (c) {
  const y0 = S.data.siteYear
  const eff = c?.law?.effectiveYear || null
  const years = c ? [...new Set(c.edits.flatMap(e => e.type === 'schedule' ? e.steps.map(s => s.year) : []))].sort() : []
  const first = eff || years[0] || null
  return `<div class="panel"><div class="panel-h">When filers see it</div><div class="panel-b">
    <div class="seasons">
      <div class="season ${first && first <= y0 ? 'hot' : ''}"><b>${seasonOf(y0)} · live now</b>${first && first <= y0 ? 'This change is for the season that is live: publishing rebuilds the live site.' : `Filers doing ${y0} returns. ${c ? 'Unchanged by this change.' : ''}`}</div>
      <div class="season ${first && first > y0 ? 'hot' : ''}"><b>${first && first > y0 ? seasonOf(first) : seasonOf(y0 + 1)}</b>${first && first > y0 ? `Built from the ${first} column. This change goes in that build, whenever it is approved.` : 'Built from the next column when the season turns.'}</div>
    </div>
  </div></div>`
}

/** The schedule a draft edit means for a fact (the published one with the edit applied). */
function scheduleFromEdit (e, f) {
  if (e.type === 'schedule') return { tag: e.tag, base: e.base, steps: e.steps }
  return { tag: f.schedule.tag, base: e.to, steps: f.schedule.steps }
}

export async function yearCell (t) {
  if (!canSetValues()) { toast(VALUES_ARE_POLICY, true); render(); return }
  const f = S.model.facts.get(t.dataset.path)
  const year = Number(t.dataset.year)
  let v = t.value.trim()
  if (v && !validAmount(f.schedule.tag, v)) { toast('That is not a number this value can hold.', true); render(); return }
  if (v) v = normalizeAmount(f.schedule.tag, v)
  const c = await ensureDraft()
  if (!c) { render(); return }
  const prev = c.edits.find(x => (x.type === 'schedule' || x.type === 'value') && x.path === f.path)
  const cur = prev ? scheduleFromEdit(prev, f) : f.schedule
  const steps = cur.steps.filter(s => s.year !== year)
  let base = cur.base
  const firstYear = YEARS()[0]
  if (v === '') { /* cleared: carry forward */ } else if (year <= firstYear && !steps.some(s => s.year <= year)) base = v
  else steps.push({ year, value: v })
  c.edits = c.edits.filter(x => !((x.type === 'schedule' || x.type === 'value') && x.path === f.path))
  const same = base === f.schedule.base && steps.length === f.schedule.steps.length && steps.every(s => f.schedule.steps.some(o => o.year === s.year && o.value === s.value))
  if (!same) {
    if (!steps.length && !f.schedule.steps.length) c.edits.push({ type: 'value', file: f.file, path: f.path, from: f.schedule.base, to: base })
    else c.edits.push({ type: 'schedule', file: f.file, path: f.path, before: f.derivedText, tag: f.schedule.tag, base, steps: steps.sort((a, b) => b.year - a.year), fromBase: f.schedule.base, fromSteps: f.schedule.steps })
  }
  saveSoon(c)
  render()
}
