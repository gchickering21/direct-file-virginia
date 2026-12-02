# How the pieces fit

Two diagrams: the layers, and the path from an edit to a screen.

## 1. The layers

The IRS's code is three libraries with a reference application built on them. The Virginia
work is one thin layer on top, beside the federal rules and not inside them.

```mermaid
flowchart TB
    subgraph VA["Virginia (ours): virginia/direct-file/, the diff from the IRS application"]
        direction LR
        rules["facts/virginia*.xml<br/>10 rule modules, 180 facts<br/>every figure in virginiaConstants.xml"]
        screens["flow/your-taxes-virginia.xml<br/>14 screens, English and Spanish"]
        js["website-static/js/virginia-*.js<br/>records stand-in, ZIP to locality,<br/>corrections, sign, demo links"]
        wb["workbench/<br/>the Rules Workbench, Node only, port 3011"]
        checks["scripts/, VirginiaSpec.scala<br/>export rule, constants rule, 50 households, axe"]
    end
    subgraph PORT["The port (IRS): direct-file/ from IRS-Public/form-builder-examples, copied to virginia/direct-file/"]
        fed["Direct File's federal interview, transpiled:<br/>facts/*.xml (3,030 facts), flow/*.xml (727 screens), locales, scenarios"]
    end
    subgraph LIBS["The libraries (IRS)"]
        fb["form-builder<br/>Scala: Flow XML + fact dictionary + YAML → static HTML (Thymeleaf),<br/>plus the flow runtime that runs in the browser"]
        fg["fact-graph 3.1<br/>Scala, cross-compiled: a JVM jar for the tests,<br/>a Scala.js bundle (factgraph-3.1.0.js) for the browser"]
        tp["taxpert<br/>the developer workspace: Scenario, Browse All,<br/>Author Mode, Fact Explorer"]
    end
    rules -. "reads only facts the federal return<br/>exports to states (19 paths), enforced by<br/>scripts/check-virginia-exports.py" .-> fed
    screens --> fed
    VA --> PORT
    PORT --> fb
    PORT -. "optional, built in with --auditMode" .-> tp
    fb --> fg
```

Bottom to top:

- **Fact Graph** is the rules engine. Each fact is a path like `/vaTax` with either a question
  or a formula over other facts. It is compiled twice, for the tests and for the browser, so the
  same rules give the same answers in both.
- **Form Builder** turns the flow XML, the fact dictionary and the locale files into a static
  site, one HTML file per page per language, and ships the script that runs the flow in the
  browser.
- **Taxpert** is the IRS's developer workspace around a built site: Scenario, Browse All,
  Author Mode and Fact Explorer.
- **The port** is the IRS's reference application: Direct File's federal rules and screens on
  Form Builder, untouched by the Virginia work.
- **Virginia** is ten rule modules, fourteen screens, a handful of browser scripts, the
  Workbench and the checks, all in the Virginia site.

The dotted line is the one design rule: a Virginia fact may read a federal fact only if the
federal return already exports it to states.

## 2. From an edit to a screen

There is no server at runtime: the site is files, and the engine runs in the browser.

```mermaid
flowchart LR
    subgraph EDIT["Change (one of three ways)"]
        direction TB
        wbx["the Workbench<br/>a value, a rule, a question or a sentence,<br/>in plain language, with approvals"]
        xml["an editor<br/>facts/virginia*.xml, flow/your-taxes-virginia.xml,<br/>locales/virginia_es.yaml"]
        am["Author Mode<br/>the flow XML, from the browser"]
    end
    src[("the source tree<br/>src/main/resources/direct-file/")]
    gen["the generator<br/>sbt run, inside Form Builder:<br/>parse the flow and the dictionary,<br/>render every page in every language,<br/>copy website-static/ and the scenarios"]
    out[("out/app/direct-file/<br/>static HTML + resources/:<br/>the engine bundle, the merged<br/>fact-dictionary.xml, the scripts, the data")]
    serve["served as files<br/>make dev: the in-process server<br/>make demo: nginx in Docker<br/>hosted: GitHub Pages or any static host"]
    browser["the browser<br/>loads the page, the engine and the dictionary;<br/>restores the graph from sessionStorage;<br/>evaluates conditions and shows the blocks that apply;<br/>a ?demo=N link seeds the graph from a scenario file"]
    wbx --> src
    xml --> src
    am --> src
    src --> gen --> out --> serve --> browser
    browser -- "an answer" --> browser
```

A change is written into the source tree through the Workbench, an editor or Author Mode. The
generator rebuilds the site (`make dev` does it on every save, in about twenty seconds). Any
static host can serve the folder (`docs/hosting.md`). The browser loads the engine and the
dictionary, restores the filer's answers from session storage, and renders the page.

## 3. What checks what

| Check | Runs where | Proves |
|---|---|---|
| `make check` | no JVM, a minute | the XML is valid; Virginia reads only exported federal facts; every figure is in the constants module; the Spanish keys match; the counts and fact paths in the docs are true; the Workbench's worked examples pass |
| `make test` | the JVM | the four demos' lines pinned exactly; 50 households through the full dictionary; the federal suites unchanged |
| `make cases` | the browser, site running | the same 50 households in the real pages, every line compared with an independent model written from the Code |
| `make a11y` | the browser, site running | axe over every Virginia screen in both languages |

## Where to read more

- The IRS's own architecture page for the stack: `taxpert/docs/architecture.md`.
- The decisions behind the Virginia layer: `virginia/direct-file/docs/adr/`.
- What each Virginia file is: the "What is here" section of
  `virginia/direct-file/docs/virginia/README.md`.
- To change X, go here: `docs/changing-the-return.md`. The admin pages: the last section of `docs/under-the-hood.md`.
