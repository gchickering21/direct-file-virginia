# Hosting the demo site, for free

The built site is a folder of HTML, JavaScript and data. There is no server: the rules engine
runs in the browser, and the filer's answers live in that browser's session storage. So any
static host can serve it, and the free tier of any of them is more than enough for a class
project. Nothing here costs money.

```bash
make publish        # build the site under the hosted prefix, push it to the gh-pages branch
```

The first time, one setting on GitHub turns the branch into a site. After that, run
`make publish` again whenever the site should change. The hosted copy is a snapshot, not a
live build.

## The recommended way: GitHub Pages, from this repository

The site lives beside the code, on the same account, with nothing new to sign up for.

1. **Build and push:** `make publish`. It needs the native toolchain (`GETTING_STARTED.md`
   section 3), because sbt generates the site, and it takes a few minutes. It builds with the
   route prefix in `stack/site.env`, copies the result into a fresh single-commit branch called
   `gh-pages` with a root redirect to the start page, and force-pushes that branch. The source
   history is untouched.
2. **Turn Pages on, once:** on GitHub, Settings, Pages, "Build and deployment", Source: *Deploy
   from a branch*, Branch: `gh-pages`, folder `/ (root)`, Save.
3. **Wait a minute,** then open the address in `stack/site.env`:
   https://gchickering21.github.io/direct-file-virginia/app/direct-file/resources/start/.
   The repository's root address redirects there too.
4. **The README's "See it" link is that address.** Change it there too if the repository is renamed.

Two things to know:

- **GitHub Pages is free for a public repository.** For a private one it needs GitHub Pro
  (which the GitHub Student Developer Pack gives students free, education.github.com/pack) or
  Team. The code is CC0 and written to be shared, so making the repository public is the
  simplest answer, and it is what this project does. If the source has to stay private, there
  are two other routes: claim the Student Pack, or push the site to a separate public
  repository that holds only the built files. For the second, create the repository empty (say
  `direct-file-virginia-site`), add it as a remote (`git remote add site git@github.com:…`),
  and set `SITE_REMOTE=site` and the repository name in `SITE_BASE_PATH` and `SITE_URL` in
  `stack/site.env`.
- **The route prefix.** A project site is served under `/<repository>/`, so every link in the
  built pages has to start with it. The build therefore runs with
  `-Dsite.basePath=/direct-file-virginia/app/direct-file`. That value is `SITE_BASE_PATH` in
  `stack/site.env`; `Main.scala` in the Virginia site reads it and defaults to
  `/app/direct-file`. The output folder does not move. It is `out/app/direct-file/` either way,
  because the host puts its own prefix in front of the branch. If the repository is renamed,
  change the two values in `site.env`.

## What the hosted copy has

- **The site itself:** the four households and every screen in both languages, the Scenario
  menu, Browse All and the fact dictionary. The build passes the same developer flags as
  `make demo`, minus the two AI features, which would call a model.
- **A read-only copy of the Workbench** at `/workbench/`: the lines, the values by year, the
  questions, the screens, the worked examples (run in the browser, as in the live one), the
  changes and requests as they were on the publishing machine, and the four reports.
  `workbench/snapshot.mjs` writes it at build time. It saves the page, its scripts and the
  engine, plus every answer the live server gives to a read, as JSON files. The page then
  refuses every save with a message that names `make workbench`.
- **The proof page** at `/resources/proof/`, which shows what the checks found for that build.
  `make publish` runs `make proof`: the fifty households against the independent model, axe
  over every route in both languages, and the ScalaTest suite. Each writes its result as JSON
  beside the page. A failing check stops the publish unless `PROOF_STRICT=0`, and `PROOF=0`
  skips the checks.
- **The Fact Explorer**, the IRS's graph of the whole dictionary, at
  `/fact-explorer/direct-file`. `stack/fact-explorer.sh` builds the IRS's Vite app over this
  site's flow and dictionary with the Explorer's own generator, rewrites the root-relative
  paths in the built output for the host's prefix, and places it beside the site. No IRS file
  is edited. `FACT_EXPLORER=0` skips it.
- **The three design mockups** from `report/mockups/`, copied in under `/mockups/`, and links
  to the write-up as GitHub renders it.

The Fact Explorer entry in the workspace bar on every screen points at the built copy too. The
link is derived from the base path (`templates/fragments/taxpert-config.html`). Only on
localhost, with no built copy beside the site, does it fall back to the taxpert stack's own
server on port 5180.

What the hosted copy does not have: the live Workbench (drafts, approvals, publishing) and
Author Mode. Nothing on the hosted site can write anywhere.

## Other free hosts, if GitHub Pages does not suit

All serve at the root of their own domain, so the build keeps its normal prefix: `make site-demo`
(no `SITE_BASE_PATH`), then upload `virginia/direct-file/out/`. The start page is then
at `<their address>/app/direct-file/resources/start/`.

| Host | Free tier | How | Notes |
|---|---|---|---|
| **Cloudflare Pages** | unlimited bandwidth, 500 deploys a month | `npx wrangler pages deploy virginia/direct-file/out --project-name direct-file-virginia` after `npx wrangler login` | a Cloudflare account; no git connection needed, the folder is uploaded as is; 20,000 files per deploy |
| **Netlify** | 100 GB a month | drag the `out/` folder onto app.netlify.com/drop, or `npx netlify-cli deploy --dir virginia/direct-file/out --prod` | a Netlify account; the drop needs no CLI at all |
| **Surge** | unlimited basic sites | `npx surge virginia/direct-file/out direct-file-virginia.surge.sh` | the simplest; an email address is the account |

Any of these is fine for a demo. GitHub Pages is recommended only because it needs no second
account and the address outlives the course.

## Size

The site is a few thousand small files: every page in two languages, the engine bundle, the
dictionary, the data. `make publish` prints the count and the size before it pushes. GitHub
Pages allows a gigabyte; Cloudflare twenty thousand files. Both hold it comfortably.

## When something is wrong

| You see | It means | Do |
|---|---|---|
| a 404 at the repository's root address | Pages is not on, or still building | Settings, Pages: is the source `gh-pages`, `/ (root)`? Wait a minute and reload |
| the start page loads but every link 404s | the site was built with the wrong prefix | `SITE_BASE_PATH` in `stack/site.env` must be `/<repository name>/app/direct-file`; `make publish` again |
| a household link opens but the return is empty | the scenario files were not built in | `make site-demo` passes `--scenarioMode`, which copies them; a plain `make site` does not |
| `make publish` stops at "no start page" | the build failed before writing | scroll up for sbt's error; `make doctor` for the toolchain |
| "Pages is not available for private repositories" | the account is a free one | make the repository public, claim the Student Pack, or push to a separate public repository (above) |
