// The start page: what the Workbench is for, what a person can do in it, a few small things to try,
// how it meets the IRS tools, and who does what, as five tabs (#/start/<tab>) so each fits a phone
// screen. It is the page the Workbench opens on. Every figure and link on it is read from the rules as
// they are loaded, so an example never points at a line or a household that is not there.

import { literalLabel } from '../model.js'
import { valueAt } from '../../lib/xml-edit.js'
import { S, STATIC, canEdit, esc } from '../state.js'

export function viewStart (tab) {
  const facts = [...S.model.facts.values()]
  const lines = facts.filter(f => f.line && f.kind !== 'options')
  const values = facts.filter(f => f.kind === 'value')
  const asked = facts.filter(f => f.kind === 'asked')
  const examples = S.data.examplesFile.examples
  const year = S.year
  const edit = canEdit()

  // What the examples below point at, each with a fallback to the list it would be found in.
  const line11 = lines.find(f => f.line.label === '11')
  const line11Href = line11 ? `#/rule/${encodeURIComponent(line11.path)}` : '#/lines'
  const single = figure(S.model.facts.get('/vaStandardDeductionSingle'), year)
  const married = figure(S.model.facts.get('/vaStandardDeductionMarried'), year)
  const senior = examples.find(x => x.id === 'senior-66') || examples[0]

  const does = [
    ['#/lines', 'Read how a line is worked out', `Each of the ${lines.length} Form 760 lines here, as an “if … then … otherwise” sentence beside the section of the Code of Virginia it comes from.`],
    ['#/values', 'See the figures, year by year', `The ${values.length} amounts, rates and thresholds the rules use, with a column per tax year and the source of each.`],
    ['#/questions', 'See what a filer is asked', `The ${asked.length} questions the Virginia return asks, and the screens that ask them, in English and Spanish.`],
    ['#/examples', 'Check the rules against households', `${examples.length} worked examples: a household, and what the law says its lines must be. They rerun in your browser.`],
    ['#/changes', 'Change a rule, with review', 'Draft a change to a value, a rule, a question or the words on a screen. It is published only after a policy reviewer and an engineer approve.'],
    ['#/coverage', 'Read the reports', 'Which lines are modelled and tested, which federal facts Virginia reads, what still needs Spanish, and what has been published.']
  ]

  const local = edit ? '' : '<span class="pill">For a policy author or an engineer</span>'
  // A sample change waiting for its engineering approval: the shortest way to see a publish.
  const waiting = S.data.changes.find(c => c.status === 'review' && /^Example:/.test(c.title) && c.approvals.some(a => a.kind === 'policy') && !c.approvals.some(a => a.kind === 'engineering'))
  const engineer = S.data.people.find(p => p.role === 'engineer' && p.id !== waiting?.author)

  const panels = {
    about: `
      <p class="start-p">A tax return is computed from rules: figures such as the standard deduction, the arithmetic of each line, the questions a filer answers, and the words on each screen. Those usually live in code that only engineers read, so a change in the law passes through several hands before it reaches the form, and policy staff cannot easily confirm that it arrived intact.</p>
      <p class="start-p">Here the same rules that run the Virginia return are laid out line by line. A change is drafted in plain language, tested against worked examples as it is typed, approved by a policy reviewer and an engineer (and a translator when words change), and only then written into the files the site is built from.</p>
      ${STATIC ? '<p class="start-note"><b>You can try it here.</b> Pick who you are in the top right, then change a value, a rule or a screen, send it for review, approve it and publish it. Everything you do is kept in this browser only: nobody else sees it, and “Start over” in the bar above undoes it.</p>' : '<p class="start-note"><b>It is a prototype.</b> There is no sign-in: pick who you are in the top right to see the Workbench as a policy author, a policy reviewer, an engineer or a translator.</p>'}`,
    do: `
      <div class="start-does">${does.map(([href, t, d]) => `<a href="${href}"><b>${esc(t)}</b><span>${esc(d)}</span></a>`).join('')}</div>`,
    try: `
      <div class="start-try">
        <section>
          <h3>Find out how the standard deduction is decided</h3>
          <ol>
            <li>Open <a href="${line11Href}">Line 11, standard deduction</a>.</li>
            <li>Read the rule: a filer someone else can claim as a dependent gets the smaller of the standard amount and their wages. Everyone else gets the standard amount${single && married ? `: ${esc(single)}, or ${esc(married)} for a married couple filing jointly` : ''}.</li>
            <li>Follow the “§ 58.1-…” link beside it to that section of the Code of Virginia.</li>
          </ol>
          <a class="btn sec sm" href="${line11Href}">Open Line 11 →</a>
        </section>
        <section>
          <h3>Check one household's return</h3>
          <ol>
            <li>Open <a href="#/examples">Worked examples</a>${senior ? ` and find “${esc(senior.title)}”` : ''}.</li>
            <li>Read the answers the household gave, and the lines the law says it must get.</li>
            <li>A green ✓ beside a line means the published rules give exactly what the law says.</li>
          </ol>
          <a class="btn sec sm" href="#/examples">Open the worked examples →</a>
        </section>
        <section>
          <h3>Look ahead to a later tax year</h3>
          <ol>
            <li>Open <a href="#/values">Values by year</a>. Each column is a tax year.</li>
            <li>A figure is either set by a law for that year or carried forward from the year before.</li>
            <li>Change “Tax year ${esc(String(year))}” in the top bar to read every page as of another year.</li>
          </ol>
          <a class="btn sec sm" href="#/values">Open values by year →</a>
        </section>
        ${waiting && engineer ? `<section>
          <h3>Publish a change that is waiting</h3>
          <ol>
            <li>Open <a href="#/change/${waiting.id}">change #${waiting.id}</a>. The policy reviewer has approved it.</li>
            <li>In the top right, pick ${esc(engineer.name)}, an engineer. Approve it, then publish it.</li>
            <li>Open <a href="#/values">Values by year</a>: the new figures are in their year's column.</li>
          </ol>
          <a class="btn sec sm" href="#/change/${waiting.id}">Open change #${waiting.id} →</a>
        </section>` : ''}
        <section class="${edit ? '' : 'later'}">
          <h3>Raise the standard deduction for next year ${local}</h3>
          <ol>
            <li>On <a href="#/values">Values by year</a>, type the new amount under tax year ${esc(String(S.data.siteYear + 1))}. That starts a draft.</li>
            <li>Say where the number comes from: the Act and the section.</li>
            <li>Watch the panel beside the table count the worked examples that now get a different result.</li>
            <li>Send it for review. It is published once a policy reviewer and an engineer approve.</li>
          </ol>
          ${edit ? '<a class="btn sec sm" href="#/values">Open values by year →</a>' : ''}
        </section>
        <section class="${edit ? '' : 'later'}">
          <h3>Start from a new law ${local}</h3>
          <ol>
            <li>On <a href="#/lines">Form 760 lines</a>, choose “Start a change from the law” and paste the text of an Act or a Tax Bulletin.</li>
            <li>The Workbench lists what it seems to touch: the values the Act cites, and the screens that quote those figures.</li>
            <li>If the law turns on something the return does not ask yet, add the question and write the rule that uses it in the same draft.</li>
          </ol>
          ${edit ? '<button class="btn sec sm" data-act="new-change">Start a change from the law →</button>' : ''}
        </section>
      </div>`,
    tools: `
      <p class="start-p">The Virginia return is built on three open-source IRS libraries: Fact Graph, Form Builder and the Taxpert developer workspace. The Workbench was written for this project and sits beside them. It already shares their files and their engine. “Could be” is what has not been built.</p>
      <div class="start-tools">${TOOLS.map(([t, what, now, next]) => `<section><h3>${t}</h3><p class="cite">${what}</p><p><b>Today.</b> ${now}</p><p><b>Could be.</b> ${next}</p></section>`).join('')}</div>`,
    roles: `
      <p class="start-p">A change needs more than one person. Pick who you are in the top right to see the Workbench as each of them.</p>
      <dl class="start-roles">
        <dt>Policy author</dt><dd>Drafts the change: sets values, edits rules, adds questions, edits the words, writes worked examples.</dd>
        <dt>Policy reviewer</dt><dd>Reads the plain summary and confirms it says what the law says.</dd>
        <dt>Engineer</dt><dd>Reads the change as code, approves it, publishes it, and builds what the return cannot model yet.</dd>
        <dt>Translator</dt><dd>Enters the Spanish for any words a change adds or changes.</dd>
      </dl>`
  }
  const at = TABS.findIndex(([k]) => k === tab)
  const cur = at < 0 ? 0 : at
  const next = TABS[cur + 1]

  return `
    <div class="start">
      <h1>Start here</h1>
      <p class="start-lede">The Workbench shows the rules behind Virginia's Form 760 in plain words, beside the law each one comes from, so the people who know the law can read them, check them and change them without reading code.</p>
      <nav class="start-tabs" aria-label="Start here">${TABS.map(([k, l], n) => `<a href="#/start/${k}" ${n === cur ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
      <h2 class="start-h">${TABS[cur][2]}</h2>
      ${panels[TABS[cur][0]]}
      <p class="start-next">${next ? `<a class="btn sec" href="#/start/${next[0]}">Next: ${next[1]} →</a>` : ''}<a class="btn" href="#/lines">Go to the Form 760 lines →</a></p>
    </div>`
}

/** The tabs of the start page: the route segment (#/start/try), the short label, the heading. */
const TABS = [
  ['about', 'About', 'What it is for'],
  ['do', 'What you can do', 'What you can do'],
  ['try', 'Try it', 'Small things to try'],
  ['tools', 'IRS tools', 'How it fits with the IRS tools'],
  ['roles', 'Who does what', 'Who does what']
]

// The IRS tools the Workbench sits beside: what each is, how the Workbench meets it today, and what
// a next step would be. The middle column is true of the code as it is; the last is not built.
const TOOLS = [
  ['Fact Graph', 'The rules engine',
    'The worked examples run in the same engine the site runs in the browser, and every rule here is stored as Fact Graph XML. A result here is computed the way the site computes it.',
    'Nothing more is needed. A newer engine is picked up by pointing the Workbench at the new bundle.'],
  ['Form Builder', 'Turns the rules, screens and words into the website',
    'Publishing a change writes the same three kinds of file Form Builder reads: the fact modules, the screen flow and the Spanish. The next site build carries the change.',
    'A publish could start that build itself and show the real page as the preview. Today the Workbench draws its own preview of a screen.'],
  ['The federal return', 'The IRS reference application: Direct File on Form Builder',
    'A Virginia rule may read a federal fact only if the federal return already hands it to states. The <a href="#/federal">federal facts</a> page lists the ones Virginia reads, and the <a href="#/exports">export contract</a> report checks each one.',
    'A request to engineering for a federal fact that is not exported could be raised with the IRS as a change to the federal return.'],
  ['Fact Explorer', 'Taxpert: every fact as one graph',
    'No link yet. The “Used by” tab on a rule shows one line\'s neighbours; the Explorer shows the whole graph.',
    'Each line here could open its node in the Explorer, and each node there could open its plain-language rule here.'],
  ['Scenario menu', 'Taxpert: load a saved household into the site',
    'No link yet. The worked examples are kept in their own file, as a short list of answers and not a whole federal return.',
    'A household saved from the site could be turned into a worked example, so a return someone questions becomes a permanent test.'],
  ['Browse All and Author Mode', 'Taxpert: every screen, and editing a screen from the browser',
    'Author Mode and the Workbench edit the same screen file. Author Mode saves straight to disk; the Workbench saves only after review.',
    'A screen here could open in Browse All, and an Author Mode edit could be sent through the same approvals as a Workbench change.']
]

/** A value's figure for a tax year, as it would be read aloud ("$8,500"); nothing if the fact is not there. */
function figure (f, year) {
  if (!f?.literal) return ''
  try { return literalLabel(f.literal.tag, f.schedule ? valueAt(f.schedule, year) : f.literal.value) } catch { return '' }
}
