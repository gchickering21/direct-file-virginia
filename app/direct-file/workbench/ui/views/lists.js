// The read-only lists: the federal facts Virginia uses, and every fact.

import { feedsLines } from '../model.js'
import { S, answerWord, cite, esc, explain } from '../state.js'

export function viewFederal () {
  const first = i => feedsLines(S.model, i.path, 1)[0]
  const eg = S.data.federal.inputs.find(i => i.path === '/agi' && first(i)) || S.data.federal.inputs.find(first)
  return `<h1>Federal facts Virginia uses</h1><p class="sub">Virginia's return starts from the federal one. These are the federal answers the Virginia rules read, and nothing else is read.</p>
    ${eg ? explain(`${esc(eg.label)} comes from ${esc(eg.source)} and is first used by Line ${esc(first(eg))} of Form 760.`) : ''}
    <table class="grid"><thead><tr><th>Federal answer</th><th>From</th><th>Kind</th><th>First used by</th></tr></thead><tbody>${S.data.federal.inputs.map(i => `<tr><td><b>${esc(i.label)}</b></td><td>${esc(i.source)}</td><td>${esc(answerWord(i.type))}</td><td class="cite">${first(i) ? 'Line ' + esc(first(i)) : '—'}</td></tr>`).join('')}</tbody></table>`
}

export function viewAll () {
  const facts = [...S.model.facts.values()]
  return `<div class="toolbar"><div><h1>Every fact</h1><p class="sub" style="margin:0">All ${facts.length} facts in the Virginia rules, for engineers. A value is a figure, asked is a question, a rule is worked out from the others.</p></div><div class="acts"><input type="search" id="line-search" placeholder="Filter…" aria-label="Filter" value="${esc(S.search || '')}"></div></div>
    <div class="explain"><b>Where this connects.</b> These are the facts the IRS <b>Fact Graph</b> engine computes the Virginia return from: the same list, read from the same files the site is built from. The IRS <b>Fact Explorer</b> draws these facts as one graph; this page lists them, and each name opens its rule in plain words. There is no link between the two yet. <a href="#/start/tools">How the Workbench fits with the IRS tools →</a></div>
    <table class="grid" id="line-list"><thead><tr><th>Fact</th><th>Kind</th><th>Section</th></tr></thead><tbody>${facts.map(f => `<tr data-search="${esc((f.name + ' ' + f.path + ' ' + f.section).toLowerCase())}"><td><a href="#/${f.kind === 'value' ? 'values' : 'rule/' + encodeURIComponent(f.path)}">${esc(f.name)}</a><br><code class="cite">${esc(f.path)}</code></td><td><span class="ty ${f.kind === 'rule' ? 'calc' : f.kind}">${esc(f.kind)}</span></td><td class="cite">${esc(f.section)}</td></tr>`).join('')}</tbody></table>`
}
