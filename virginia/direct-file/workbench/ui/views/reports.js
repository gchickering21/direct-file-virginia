// The four read-only reports the server computes from the files: coverage, the export contract,
// Spanish, history.

import { shortName } from '../model.js'
import { lineName } from '../chips.js'
import { published } from '../draft.js'
import { pages } from '../../lib/flow.js'
import { $, S, api, canEdit, cite, esc, explain, personName } from '../state.js'
import { at } from './rule.js'

export const REPORTS = {
  coverage: ['Coverage', 'Which lines the rules work out, and how many worked examples check each one.'],
  exports: ['Export contract', 'Virginia may read a federal fact only if the federal return already shares it with states. This checks each one. For engineers.'],
  spanish: ['Spanish', 'How much of each Virginia screen has Spanish.'],
  history: ['History', 'Every publish: who, when and what changed.'],
}

export function viewReport () {
  const [name] = S.route
  const [title, sub] = REPORTS[name]
  return `<h1>${title}</h1><p class="sub">${sub}</p><div id="report"><p class="muted"><span class="spin"></span> Reading the files…</p></div>`
}

export async function loadReport (name) {
  const box = $('#report')
  let r
  try { r = await api('GET', `/api/reports/${name === 'history' ? 'audit' : name}`) } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; return }
  if (!$('#report') || S.route[0] !== name) return
  box.innerHTML = { coverage: reportCoverage, exports: reportExports, spanish: reportSpanish, history: reportHistory }[name](r)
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
    ${r.uncovered.length ? `<p><b>No worked example checks:</b> ${r.uncovered.map(p => `<a href="#/rule/${encodeURIComponent(p)}">${esc(shortName(lineName(p)))}</a>`).join(' · ')}.${canEdit() ? ' <a href="#/examples">Add one →</a>' : ''}</p>` : '<p class="res-ok">Every line with a rule is checked by at least one worked example.</p>'}
    <table class="grid"><thead><tr><th class="num">Line</th><th>What it is</th><th>Comes from</th><th>Law</th><th class="num">Examples</th><th>Which</th></tr></thead><tbody>${group('Form 760')}${group('Schedule ADJ')}</tbody></table>`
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

function reportSpanish (r) {
  const pct = r.english ? Math.round((100 * r.translated) / r.english) : 0
  let titles = new Map()
  try { titles = new Map(pages(S.data.flow || '').map(p => [p.route, p.title])) } catch { /* the routes are shown instead */ }
  return `
    ${r.esMissing ? `<p class="pill warn" style="display:inline-block">${esc(r.files.es)} is not there.</p>` : ''}
    <div class="attn">
      <div class="${r.missing.length ? '' : 'ok'}"><b>${r.translated} of ${r.english} in Spanish</b><span class="cite">${pct}% of the pieces of text on the Virginia screens</span></div>
      <div class="${r.missing.length ? '' : 'ok'}"><b>${r.missing.length} missing</b><span class="cite">English with no Spanish yet</span></div>
      <div class="${r.stale.length ? '' : 'ok'}"><b>${r.stale.length} left over</b><span class="cite">Spanish whose English has since changed or gone</span></div>
    </div>
    <table class="grid"><thead><tr><th>Screen</th><th class="num">Pieces of text</th><th class="num">In Spanish</th><th>Missing</th></tr></thead><tbody>${r.routes.map(x => `<tr class="${x.missing.length ? 'changed' : ''}"><td>${titles.has(x.route) ? `<a href="#/screen/${encodeURIComponent(x.route)}">${esc(titles.get(x.route))}</a>` : `<code>${esc(x.route)}</code>`}</td><td class="num">${x.keys}</td><td class="num">${x.translated === x.keys ? `<span class="res-ok">${x.translated}</span>` : `<span class="res-bad">${x.translated}</span>`}</td><td class="cite">${x.missing.map(k => `<code>${esc(k)}</code>`).join(' ') || '—'}</td></tr>`).join('')}</tbody></table>
    ${r.stale.length ? `<h2>Left-over Spanish</h2><p class="cite">Spanish whose English has since changed or gone. For engineers: these are the keys.</p><ul>${r.stale.map(k => `<li><code>${esc(k)}</code></li>`).join('')}</ul>` : ''}`
}

function reportHistory (r) {
  return `
    ${r.entries.length ? `<table class="grid"><thead><tr><th>When</th><th>Change</th><th>By</th><th>Files</th><th>Commit</th></tr></thead><tbody>${r.entries.map(e => `<tr>
      <td class="cite">${esc(new Date(e.at).toLocaleString())}</td>
      <td><a href="#/change/${e.change}"><b>#${e.change}</b> ${esc(e.title)}</a><br><span class="cite">${(e.edits || []).map(x => `${x.type}: ${esc(lineName(x.path))}`).join(' · ')}${e.examples ? ` · ${e.examples} examples passing` : ''}</span></td>
      <td>${esc(e.name || personName(e.by))}</td>
      <td class="cite">${(e.files || []).map(f => `<code>${esc(f.split('/').pop())}</code>`).join(' ') || '—'}</td>
      <td class="cite">${e.commit ? `<code>${esc(e.commit.slice(0, 10))}</code>` : '—'}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-state">Nothing has been published yet.</div>'}`
}
