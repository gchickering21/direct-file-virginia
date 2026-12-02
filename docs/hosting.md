# Hosting the demo site, for free

The built site is a folder of HTML, JavaScript and data. There is no server: the rules engine
runs in the browser, and the filer's answers stay in that browser's session storage. So any
static host can serve it. This project uses GitHub Pages, which is free for a public repository.

```bash
make publish        # build the site under the hosted prefix, push it to the gh-pages branch
```

The hosted copy is a snapshot, not a live build. Run `make publish` again whenever it should
change.

## Publishing

1. **Build and push:** `make publish`. It needs JDK 21, sbt and Node 22 (`GETTING_STARTED.md`
   section 3) and takes a few minutes. It builds the site, runs the checks into the proof page,
   and force-pushes the result as a single commit to the `gh-pages` branch. The source history
   is untouched.
2. **Turn Pages on, once:** on GitHub, Settings, Pages, Source: *Deploy from a branch*, Branch:
   `gh-pages`, folder `/ (root)`, Save.
3. **Wait a minute,** then open
   https://gchickering21.github.io/direct-file-virginia/app/direct-file/resources/start/.
   The repository's root address redirects there.

Options: `PROOF=0` skips the checks, `PROOF_STRICT=0` publishes even if one fails, `REBUILD=0`
pushes what is already in `virginia/direct-file/out/`, and `FACT_EXPLORER=0` skips the Fact
Explorer.

**The route prefix.** A project site is served under `/<repository>/`, so every link in the
built pages has to start with it. The prefix, the branch and the site's address are in
`scripts/site.env`. If the repository is renamed, change them there and in the README's "See
it" link.

## What the hosted copy has

- **The site:** the four households and every screen in both languages, the Scenario menu and
  Browse All.
- **A try-it Workbench** at `/workbench/`. `workbench/snapshot.mjs` writes it at build time. A
  visitor can draft, review and publish a change there; it is kept in their own browser only.
- **The proof page** at `/resources/proof/`: what `make proof` found for that build.
- **The Fact Explorer** at `/fact-explorer/direct-file`, built by `scripts/fact-explorer.sh`.

It does not have the live Workbench (the one that writes the rule files) or Author Mode. Nothing
on the hosted site can write anywhere but the visitor's own browser.

## When something is wrong

| You see | It means | Do |
|---|---|---|
| a 404 at the repository's root address | Pages is not on, or still building | Settings, Pages: is the source `gh-pages`, `/ (root)`? Wait a minute and reload |
| the start page loads but every link 404s | the site was built with the wrong prefix | `SITE_BASE_PATH` in `scripts/site.env` must be `/<repository name>/app/direct-file`; `make publish` again |
| a household link opens but the return is empty | the scenario files were not built in | build with `make site-demo`, which copies them |
| `make publish` stops at "no start page" | the build failed before writing | scroll up for sbt's error; `make doctor` checks the tools |
