// The two read-only reports the server computes from the files: coverage and the export contract.

import { shortName } from '../model.js'
import { lineName } from '../chips.js'
import { $, S, api, canEdit, cite, esc, explain } from '../state.js'
import { at } from './rule.js'

export const REPORTS = {
  coverage: ['Coverage', 'Which lines the rules work out, and how many worked examples check each one.'],
  exports: ['Export contract', 'Virginia may read a federal fact only if the federal return already shares it with states. This checks each one. For engineers.'],
}

export function viewReport () {
  const [name] = S.route
  const [title, sub] = REPORTS[name]
  return `<h1>${title}</h1><p class="sub">${sub}</p><div id="report"><p class="muted"><span class="spin"></span> Reading the files…</p></div>`
}

export async function loadReport (name) {
  const box = $('#report')
  let r
  try { r = await api('GET', `/api/reports/${name}`) } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; return }
  if (!$('#report') || S.route[0] !== name) return
  box.innerHTML = { coverage: reportCoverage, exports: reportExports }[name](r)
}

function reportCoverage (r) {
  const STATUSES = { modelled: ['Rule', 'ok'], 'records stand-in': ['From records', 'blue'], 'filer question': ['Asked', 'warn'], other: ['Other', ''] }
  const title = id => S.data.examplesFile.examples.find(x => x.id === id)?.title || id
  const eg = r.lines.find(l => l.examples.length > 1)
  const row = l => `<tr class="${l.examples.length === 0 && l.status === 'modelled' ? 'changed' : ''}"><td class="num">${esc(l.line)}</td><td><a href="#/rule/${encodeURIComponent(l.path)}">${esc(shortName(l.name))}</a></td><td><span class="pill ${STATUSES[l.status][1]}">${STATUSES[l.status][0]}</span></td><td class="cite">${cite(l.citation)}</td><td class="num">${l.examples.length ? `<b>${l.examples.length}</b>` : '<span class="res-bad">0</span>'}</td><td class="cite">${l.examples.map(id => esc(title(id))).join(', ')}</td></tr>`
  const group = form => { const ls = r.lines.filter(l => l.form === form); return ls.length ? `<tr class="group"><td colspan="6">${form}</td></tr>${ls.map(row).join('')}` : '' }
  return `
    <div class="attn">
      <div><b>${r.counts.modelled || 0} worked out by a rule</b><span class="cite">From other lines, values and answers</span></div>
      <div class="wait"><b>${r.counts['records stand-in'] || 0} from records</b><span class="cite">Payments Virginia Tax already holds</span></div>
      <div class="wait"><b>${r.counts['filer question'] || 0} asked of the filer</b><span class="cite">The filer types the amount</span></div>
      <div class="${r.uncovered.length ? '' : 'ok'}"><b>${r.uncovered.length} with no example yet</b><span class="cite">A rule that no worked example checks</span></div>
    </div>
    ${eg ? explain(`${esc(eg.form === 'Form 760' ? 'Line ' + eg.line : shortName(eg.name))}, ${esc(shortName(eg.name).toLowerCase())}, is checked by ${eg.examples.length} worked examples. A line with 0 has a rule, but nothing yet proves the rule right.`) : ''}
    ${r.uncovered.length ? uncoveredPanel(r) : '<p class="res-ok">Every line with a rule is checked by at least one worked example.</p>'}
    <table class="grid"><thead><tr><th class="num">Line</th><th>What it is</th><th>Comes from</th><th>Law</th><th class="num">Examples</th><th>Which</th></tr></thead><tbody>${group('Form 760')}${group('Schedule ADJ')}</tbody></table>`
}

// The lines with a rule and no worked example, as a short list under each form: the line number,
// then what the line is. A fact that is on no form goes under "Other".
function uncoveredPanel (r) {
  const byPath = new Map(r.lines.map(l => [l.path, l]))
  const groups = new Map()
  for (const p of r.uncovered) {
    const l = byPath.get(p)
    const form = l?.form || 'Other'
    const m = (l?.name || '').match(/^(?:Form 760|Schedule ADJ)\s+((?:Lines?|code)\s+[^,]+),\s*(.*)$/i)
    const label = m ? `<b>${esc(m[1][0].toUpperCase() + m[1].slice(1))}</b><span>${esc(m[2][0].toUpperCase() + m[2].slice(1))}</span>` : `<b></b><span>${esc(l?.name || shortName(lineName(p)))}</span>`
    if (!groups.has(form)) groups.set(form, [])
    groups.get(form).push(`<li><a href="#/rule/${encodeURIComponent(p)}">${label}</a></li>`)
  }
  const n = r.uncovered.length
  return `<details class="panel uncovered" open><summary class="panel-h">${n} line${n === 1 ? ' has' : 's have'} a rule but no worked example</summary><div class="panel-b">
    ${[...groups].map(([form, items]) => `<h3>${esc(form)}</h3><ul>${items.join('')}</ul>`).join('')}
    ${canEdit() ? '<p style="margin:10px 0 0"><a class="btn sec sm" href="#/examples">Add a worked example →</a></p>' : ''}
  </div></details>`
}

function reportExports (r) {
  const bad = r.rows.filter(x => x.problems.length)
  return `
    ${r.federalDictionary ? '' : '<p class="pill warn" style="display:inline-block">No federal dictionary beside this copy of the facts, so export flags are not checked; only the stand-ins are.</p>'}
    <p>${bad.length ? `<span class="res-bad">${bad.length} of ${r.rows.length} federal facts have a problem.</span>` : `<span class="res-ok">All ${r.rows.length} federal facts Virginia reads are exported to states (or are the residency gate) and have a stand-in of the right type.</span>`}</p>
    <table class="grid"><thead><tr><th>Federal fact</th><th>Module</th><th>Exported</th><th>Type</th><th>Sandbox stand-in</th><th>Read by</th></tr></thead><tbody>${r.rows.map(x => `<tr class="${x.problems.length ? 'changed' : ''}">
      <td><code>${esc(x.path)}</code>${x.gate ? ' <span class="pill">gate</span>' : ''}${x.problems.length ? `<br><span class="res-bad">${x.problems.map(esc).join('; ')}</span>` : ''}</td>
      <td>${esc(x.module)}</td>
      <td>${!r.federalDictionary ? '<span class="muted">?</span>' : x.exported ? '<span class="res-ok">yes</span>' : x.gate ? '<span class="pill">gate, computes nothing</span>' : '<span class="res-bad">no</span>'}${x.exportAttrs !== null ? `<br><code class="cite">&lt;Export${esc(x.exportAttrs ? ' ' + x.exportAttrs : '')}/&gt;</code>` : ''}</td>
      <td class="cite">${esc(x.federalType || '—')}</td>
      <td>${x.standIn ? `${esc(x.standIn.label)}<br><span class="cite">${esc(x.standIn.type)} · ${esc(x.standIn.source)}</span>` : x.problems.some(p => /stand-in/.test(p)) ? '<span class="res-bad">none</span>' : '<span class="muted">not needed</span>'}</td>
      <td class="cite">${x.files.join(', ')}</td></tr>`).join('')}</tbody></table>
    ${r.unused.length ? `<p class="cite" style="margin-top:10px">Stand-ins nothing reads any more (drop them from federal-inputs.json): ${r.unused.map(esc).join(', ')}</p>` : ''}`
}
