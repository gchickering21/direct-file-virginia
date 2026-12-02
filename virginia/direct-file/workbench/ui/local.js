// The try-it backend of the hosted copy. A static host has no server to save to, so on the hosted
// copy (window.WB_STATIC, written by workbench/snapshot.mjs) every call the page would make to the
// server is answered here, in the browser: a visitor can draft a change, send it for review, approve
// it as each person in turn and publish it, and see the lines, values and screens change.
//
// Nothing leaves the browser. What a visitor does is kept in localStorage under one key, beside the
// rules as they were built (api/state.json), which are never altered: a published change is applied
// again over them every time the page loads. "Start over" removes the key. When the site is rebuilt
// from a newer commit the key is dropped, since the changes in it were made against other rules.
//
// The rules of the workflow are the server's (lib/workflow.mjs), restated: who may edit, who may
// approve, what a draft needs before review, what stops a publish. What the browser cannot do is
// left out and the Checks panel does not claim it: the schema check (xmllint), the independent
// model, and the server's own check of every field. This file is only ever loaded on the hosted
// copy; the live Workbench talks to its server.

import { proposeParts } from '../lib/law.js'
import { applyBaselineEdits, applyChange, applyExampleEdits, fullyTranslated, lineDiff, revertEdits, translationNeeds } from '../lib/xml-edit.js'
import { run } from './runner.js'

const KEY = 'wb-try'
const BUILD = window.WB_STATIC?.commit || ''
const OPEN = ['draft', 'review', 'approved']
const now = () => new Date().toISOString()
const copy = x => JSON.parse(JSON.stringify(x))
const fail = (message, extra) => { const e = new Error(message); e.extra = extra; return e }

function read () {
  const empty = { build: BUILD, changes: [], requests: [], audit: [] }
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null')
    return d && d.build === BUILD ? { ...empty, ...d } : empty
  } catch { return empty }
}
const write = d => localStorage.setItem(KEY, JSON.stringify(d))

/** Whether this browser holds anything a visitor did. */
export const hasLocal = () => { const d = read(); return d.changes.length + d.requests.length > 0 }

/** Forget everything done in this browser: back to the copy as it was built. */
export function reset () {
  localStorage.removeItem(KEY)
  for (const k of Object.keys(localStorage)) if (k.startsWith('wb-active-')) localStorage.removeItem(k)
}

let basePromise
const base = () => (basePromise ??= fetch('api/state.json').then(r => r.json()))
/** The built list with this browser's own entries over it: an entry here replaces the built one of the same id. */
const merged = (built, mine) => [...built.filter(b => !mine.some(m => m.id === b.id)), ...mine].sort((a, b) => a.id - b.id)

/** What the server's GET /api/state answers: the rules as built, with every change published here applied, oldest first. */
export async function state () {
  const b = await base()
  const d = read()
  const changes = merged(b.changes, d.changes)
  let files = { facts: b.facts, flow: b.flow, es: b.es }
  let examples = b.examplesFile.examples
  let baseline = b.examplesFile.baseline
  for (const c of changes.filter(c => c.status === 'published' && c.published?.local).sort((x, y) => x.published.at.localeCompare(y.published.at))) {
    try {
      files = applyChange(files, c)
      examples = applyExampleEdits(examples, c)
      baseline = applyBaselineEdits(baseline, c)
    } catch { /* it applied when it was published; if it no longer does, the rules are shown without it */ }
  }
  return { ...b, facts: files.facts, flow: files.flow, es: files.es, examplesFile: { ...b.examplesFile, examples, baseline }, changes, requests: merged(b.requests, d.requests) }
}

const touchesWords = c => (c.edits || []).some(e => e.type === 'question' || e.type === 'text')
const required = c => ['policy', 'engineering', ...(touchesWords(c) ? ['translation'] : [])]
const overlapping = (c, changes) => { const mine = new Set((c.edits || []).filter(e => e.path).map(e => e.path)); return changes.filter(o => o.id !== c.id && OPEN.includes(o.status) && (o.edits || []).some(e => mine.has(e.path))) }

/** The server's verify(), with the examples run by the page's own worker. */
async function verify (c, st) {
  const src = { facts: st.facts, flow: st.flow, es: st.es }
  let files
  try { files = applyChange(src, c) } catch (e) {
    return e.code === 'CONFLICT' ? { ok: false, conflict: e.message, blocked: [] } : { ok: false, error: e.message, blocked: [] }
  }
  const examples = applyExampleEdits(st.examplesFile.examples, c)
  const baseline = applyBaselineEdits(st.examplesFile.baseline, c)
  const translations = translationNeeds(c, src)
  const blocked = (c.requestIds || []).map(id => st.requests.find(r => r.id === id)).filter(r => r && r.status !== 'done').map(r => r.id)
  const out = { files, src, blocked, count: examples.length, translations, untranslated: translations.filter(t => !t.es), required: required(c), season: { siteYear: st.siteYear, effectiveYear: c.law?.effectiveYear || null } }
  const r = await run(files, examples, baseline)
  if (r.error || !r.results) return { ...out, ok: false, error: r.error || 'The worked examples did not run.' }
  const failing = examples.filter(x => !r.results[x.id]?.pass).map(x => ({ id: x.id, title: x.title, ...r.results[x.id] }))
  return { ...out, ok: failing.length === 0 && blocked.length === 0, failing }
}

async function verifyReport (id) {
  const st = await state()
  const c = st.changes.find(x => x.id === Number(id))
  if (!c) throw fail('No such change.')
  const v = await verify(c, st)
  const changed = v.files ? [...Object.keys(v.files.facts).filter(k => v.files.facts[k] !== st.facts[k]).map(k => [k, lineDiff(st.facts[k], v.files.facts[k])]), ...['flow', 'es'].filter(k => v.files[k] !== undefined && st[k] !== undefined && v.files[k] !== st[k]).map(k => [k, lineDiff(st[k], v.files[k])])] : null
  return {
    local: true, ok: v.ok, conflict: v.conflict, error: v.error, failing: v.failing, blocked: v.blocked, count: v.count, oracle: null,
    translations: v.translations || [], untranslated: v.untranslated || [], required: v.required || required(c), season: v.season || { siteYear: st.siteYear, effectiveYear: c.law?.effectiveYear || null },
    overlaps: c.status === 'draft' ? overlapping(c, st.changes).map(o => ({ id: o.id, status: o.status, title: o.title })) : [],
    schema: null, flowSchema: null, diffs: changed ? Object.fromEntries(changed) : null,
  }
}

/** Load a change to work on, and the function that keeps it. */
async function open (id) {
  const st = await state()
  const found = st.changes.find(x => x.id === Number(id))
  if (!found) throw fail('No such change.')
  const c = copy(found)
  return { st, c, keep: () => { const d = read(); d.changes = [...d.changes.filter(x => x.id !== c.id), c]; write(d); return c } }
}

async function createChange (st, p, body) {
  if (!['policy-author', 'engineer'].includes(p.role)) throw fail('An author or an engineer starts a change; reviewers and translators review.')
  const law = body.law ? { kind: String(body.law.kind || ''), citation: String(body.law.citation || ''), text: String(body.law.text || ''), effectiveYear: Number(body.law.effectiveYear) || null, endsAfter: Number(body.law.endsAfter) || null } : null
  const c = {
    id: Math.max(0, ...st.changes.map(x => x.id)) + 1,
    title: String(body.title || law?.citation || 'Untitled change').slice(0, 200),
    summary: '', author: p.id, status: 'draft', created: now(), updated: now(),
    source: { citation: law?.citation || '', effective: law?.effectiveYear ? `taxable years beginning on or after January 1, ${law.effectiveYear}${law.endsAfter ? ` and ending with ${law.endsAfter}` : ''}` : '' },
    law, proposals: null, spanish: {}, edits: [], exampleEdits: [], requestIds: [], approvals: [], comments: [],
    history: [{ at: now(), by: p.id, what: law ? `started the draft from ${law.kind || 'the law'}: ${law.citation || 'no citation'}` : 'started the draft' }],
  }
  if (law && (law.text || law.citation)) {
    try { c.proposals = proposeParts(law, { facts: st.facts, flow: st.flow, es: st.es, federal: st.federal, examplesFile: st.examplesFile }, law.effectiveYear || st.siteYear) } catch (e) { c.proposals = { error: e.message } }
  }
  if (body.revertOf) {
    const orig = st.changes.find(x => x.id === Number(body.revertOf))
    if (!orig || orig.status !== 'published') throw fail('Only a published change can be reverted.')
    c.title = `Revert #${orig.id}: ${orig.title}`.slice(0, 200)
    c.edits = revertEdits(orig)
    c.exampleEdits = (orig.exampleEdits || []).filter(e => e.op === 'add').map(e => ({ op: 'remove', id: e.example.id }))
    c.source = { citation: `Reverts workbench change #${orig.id}`, effective: orig.source?.effective || '' }
    c.revertOf = orig.id
    c.history.push({ at: now(), by: p.id, what: `drafted the reversal of change #${orig.id}` })
  }
  const d = read(); d.changes.push(c); write(d)
  return c
}

async function updateChange (id, p, body) {
  const { c, keep } = await open(id)
  if (c.status !== 'draft') throw fail('Only a draft can be edited. Ask for changes to send it back.')
  if (p.id !== c.author && p.role !== 'engineer') throw fail('Only the author, or an engineer helping, can edit this draft.')
  if (!body.change || typeof body.change !== 'object') throw fail('Nothing to save.')
  for (const k of ['title', 'summary', 'source', 'edits', 'exampleEdits', 'requestIds', 'spanish']) if (k in body.change) c[k] = copy(body.change[k])
  c.updated = now()
  return keep()
}

async function act (id, p, body) {
  const { st, c, keep } = await open(id)
  const note = String(body.note || '').slice(0, 4000)
  const log = what => c.history.push({ at: now(), by: p.id, what })
  switch (body.action) {
    case 'comment':
      if (!note) throw fail('Write something first.')
      c.comments.push({ at: now(), by: p.id, text: note })
      break
    case 'submit': {
      if (c.status !== 'draft') throw fail('Only a draft can be sent for review.')
      if (p.id !== c.author) throw fail('The author sends their own draft for review.')
      if (!(c.edits.length || c.exampleEdits.length)) throw fail('There is nothing in this change yet.')
      if (c.edits.some(e => e.type === 'value' || e.type === 'schedule') && !c.source?.citation?.trim()) throw fail('Say where the new values come from (the source) before sending.')
      if (c.edits.some(e => e.type === 'rule' && !String(e.because || '').trim())) throw fail('Every rule edit needs a “because”.')
      if (c.edits.some(e => e.type === 'question' && !String(e.law || '').trim())) throw fail('Every new question needs the law it comes from.')
      const others = overlapping(c, st.changes)
      if (others.length) throw fail(`Change #${others[0].id} (${others[0].status}) already edits ${c.edits.find(e => others[0].edits.some(o => o.path === e.path)).path}. One change per fact at a time: wait for it, or take that fact out of this draft.`)
      const v = await verify(c, st)
      if (v.conflict) throw fail(v.conflict)
      if (v.blocked.length) throw fail(`This change waits on request${v.blocked.length > 1 ? 's' : ''} #${v.blocked.join(', #')}. It can go to review once engineering has built it.`)
      if (v.error) throw fail(v.error)
      if (v.failing.length) throw fail(`Worked examples do not match yet: ${v.failing.map(f => f.title).join(', ')}. Update the expected answer if the law now says so, or fix the rule.`, { failing: v.failing })
      c.status = 'review'
      c.approvals = []
      log('sent it for review')
      break
    }
    case 'approve': {
      if (c.status !== 'review') throw fail('Only a change in review can be approved.')
      if (p.id === c.author) throw fail('You cannot approve your own change. The engineering approval comes from an engineer who did not write it.')
      const kind = p.role === 'engineer' ? 'engineering' : p.role === 'policy-reviewer' ? 'policy' : p.role === 'translator' ? 'translation' : null
      if (!kind) throw fail('Approvals come from a policy reviewer, an engineer who is not the author, and a translator when words change.')
      if (kind === 'translation') {
        if (!touchesWords(c)) throw fail('This change touches no words on the screens, so it needs no translation approval.')
        if (!fullyTranslated(c, { facts: st.facts, flow: st.flow, es: st.es })) throw fail('Some words still have no Spanish. Enter it on the change page first.')
      }
      if (c.approvals.some(a => a.kind === kind)) throw fail(`This change already has its ${kind} approval.`)
      c.approvals.push({ kind, by: p.id, at: now(), note })
      if (note) c.comments.push({ at: now(), by: p.id, text: note })
      log(`approved it (${kind})`)
      if (required(c).every(k => c.approvals.some(a => a.kind === k))) c.status = 'approved'
      break
    }
    case 'spanish': {
      if (!['draft', 'review'].includes(c.status)) throw fail('Spanish is entered while a change is a draft or in review.')
      if (p.role !== 'translator' && p.id !== c.author && p.role !== 'engineer') throw fail('The translator, the author or an engineer enters the Spanish.')
      c.spanish = { ...(c.spanish || {}) }
      for (const [k, v] of Object.entries(body.spanish || {})) { if (String(v || '').trim()) c.spanish[k] = String(v); else delete c.spanish[k] }
      c.approvals = c.approvals.filter(a => a.kind !== 'translation')
      log('entered Spanish')
      break
    }
    case 'request-changes':
      if (!['review', 'approved'].includes(c.status)) throw fail('Only a change in review can be sent back.')
      if (p.id === c.author) throw fail('Withdraw it instead.')
      if (!note) throw fail('Say what needs to change.')
      c.status = 'draft'
      c.approvals = []
      c.comments.push({ at: now(), by: p.id, text: note })
      log('asked for changes')
      break
    case 'withdraw':
      if (p.id !== c.author) throw fail('Only the author can withdraw a change.')
      if (c.status === 'published') throw fail('A published change cannot be withdrawn; start a new one that undoes it.')
      c.status = body.discard ? 'discarded' : 'draft'
      c.approvals = []
      log(body.discard ? 'discarded it' : 'took it back to draft')
      break
    case 'publish': {
      if (c.status !== 'approved') throw fail(`A change needs ${required(c).length === 3 ? 'all three approvals' : 'both approvals'} before it is published.`)
      if (p.role !== 'engineer') throw fail('An engineer publishes.')
      const v = await verify(c, st)
      if (v.conflict) throw fail(v.conflict)
      if (!v.ok) throw fail(v.blocked.length ? `Waits on request #${v.blocked.join(', #')}; nothing was published.` : v.error || 'The checks do not pass, so nothing was published.', { failing: v.failing, blocked: v.blocked })
      if (v.untranslated?.length) throw fail(`${v.untranslated.length} string${v.untranslated.length === 1 ? ' has' : 's have'} no Spanish yet; nothing was published.`)
      const files = [...Object.keys(v.files.facts).filter(k => v.files.facts[k] !== st.facts[k]).map(k => st.paths.facts[k] || k), ...['flow', 'es'].filter(k => v.files[k] !== undefined && v.files[k] !== st[k]).map(k => st.paths[k]), ...(c.exampleEdits.length ? [st.paths.examples] : [])]
      c.status = 'published'
      c.published = { at: now(), by: p.id, files, examples: v.count, season: v.season, local: true }
      log(`published it in this browser; ${v.count} worked examples pass`)
      const d = read()
      d.audit.push({ at: c.published.at, by: p.id, name: p.name, change: c.id, title: c.title, files, commit: null, pr: null, examples: v.count, edits: c.edits.map(e => ({ type: e.type, path: e.path || e.route })) })
      write(d)
      break
    }
    default:
      throw fail(`Unknown action ${String(body.action).slice(0, 40)}`)
  }
  c.updated = now()
  return keep()
}

function createRequest (st, p, body) {
  const factPath = String(body.factPath || '').trim()
  if (factPath && !/^\/[A-Za-z0-9/*]+$/.test(factPath)) throw fail('The name in the code is a path like /vaSomethingNew: letters, digits and slashes.')
  const r = { id: Math.max(0, ...st.requests.map(x => x.id)) + 1, status: 'open', by: p.id, created: now(), law: String(body.law || '').slice(0, 8000), question: String(body.question || '').slice(0, 2000), answerType: ['dollar', 'boolean', 'enum', 'day'].includes(body.answerType) ? body.answerType : 'dollar', factPath, forChange: Number.isInteger(body.forChange) && body.forChange > 0 ? body.forChange : null, examples: String(body.examples || '').slice(0, 8000), comments: [] }
  if (!r.question.trim() || !r.law.trim()) throw fail('Say what the law says and what to ask.')
  const d = read(); d.requests.push(r); write(d)
  return r
}

function actRequest (st, p, id, body) {
  const found = st.requests.find(x => x.id === Number(id))
  if (!found) throw fail('No such request.')
  const r = copy(found)
  if (body.action === 'comment') r.comments.push({ at: now(), by: p.id, text: String(body.note || '').slice(0, 4000) })
  else if (body.action === 'done' || body.action === 'reopen') {
    if (p.role !== 'engineer') throw fail('Engineering marks a request built.')
    if (body.action === 'done' && r.factPath && !Object.values(st.facts).some(x => x.includes(`<Fact path="${r.factPath}">`))) throw fail(`${r.factPath} is not in the rules yet. Add the question first: publish a change that adds it.`)
    r.status = body.action === 'done' ? 'done' : 'open'
    r.comments.push({ at: now(), by: p.id, text: body.action === 'done' ? 'Built.' : 'Reopened.' })
  } else throw fail('Unknown action')
  const d = read(); d.requests = [...d.requests.filter(x => x.id !== r.id), r]; write(d)
  return r
}

/** Every call the page makes, answered here. `by` is who the visitor has picked. */
export async function api (method, url, body = {}, by) {
  let m
  if (method === 'GET') {
    if (url === '/api/state') return state()
    if ((m = url.match(/^\/api\/changes\/(\d+)\/verify$/))) return verifyReport(m[1])
    if ((m = url.match(/^\/api\/reports\/(\w+)$/))) {
      const res = await fetch(`api/reports/${m[1]}.json`)
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json.error) throw fail(json.error || res.statusText)
      // The history is the one report a visitor's own publishes show in, newest first.
      return m[1] === 'audit' ? { ...json, entries: [...read().audit].reverse().concat(json.entries || []).slice(0, 20) } : json
    }
    throw fail(`This copy has no ${url}.`)
  }
  const st = await state()
  const p = st.people.find(x => x.id === by)
  if (!p) throw fail('Pick who you are first.')
  if (url === '/api/changes' && method === 'POST') return createChange(st, p, body)
  if ((m = url.match(/^\/api\/changes\/(\d+)$/)) && method === 'PUT') return updateChange(m[1], p, body)
  if ((m = url.match(/^\/api\/changes\/(\d+)\/action$/))) return act(m[1], p, body)
  if (url === '/api/requests' && method === 'POST') return createRequest(st, p, body)
  if ((m = url.match(/^\/api\/requests\/(\d+)\/action$/))) return actRequest(st, p, m[1], body)
  throw fail(`This copy has no ${url}.`)
}
