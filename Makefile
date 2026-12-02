# Run from this repository's root. `make` lists the targets in three groups: run it, check it, hand it off.
#
#   make demo     Docker only: build and serve the Virginia site, then print the links that open a demo household
#   make dev      without Docker (JDK 21, sbt and Node 22 on your PATH): the same site, rebuilt in about 20 seconds on every
#                 edit; bootstraps the two IRS libraries itself the first time
#   make check    every check that needs no built site, about a minute
#   make publish  build the demo site and push it to GitHub Pages, so nobody has to install anything (docs/hosting.md)
#   make handoff  write the change set a state team takes: one patch on the IRS's application
#
# Every target drives the Virginia site: virginia/direct-file/, the IRS's port of Direct File on Form
# Builder, copied from IRS-Public/form-builder-examples and changed here (the IRS trees are never edited).
PORT      := virginia/direct-file
BROWSER   := $(PORT)/node_modules/.virginia-browser
STAMP     := scripts/.bootstrapped

# Variables the browser checks take, each overridable on the command line (make cases CASES_DIR=/somewhere):
#   BASE_URL   the site the two browser checks drive, no trailing slash
#   CASES_DIR  where the households are written and read (the port's .gitignore ignores the default)
BASE_URL  ?= http://localhost:3008/app/direct-file
SITE      := $(BASE_URL)/
CASES_DIR ?= $(PORT)/target/va-cases
# The native targets use the java, sbt and node on PATH. These two say so in plain words when one is
# missing or the wrong version, before a recipe fails on "command not found". `make doctor` has the fixes.
REQUIRE_NODE := @node --version 2>/dev/null | grep -q '^v22\.' || { echo "==> Node 22 is not on your PATH (found: $$(node --version 2>/dev/null || echo none)). In this terminal: nvm use 22. Then try again; make doctor lists everything this needs."; exit 1; }
REQUIRE_JVM  := @{ java -version 2>&1 | grep -q 'version "21' && command -v sbt >/dev/null; } || { echo "==> JDK 21 and sbt are not both on your PATH (java: $$(java -version 2>&1 | head -1 | grep -o '"[^"]*"' || echo none); sbt: $$(command -v sbt || echo none)). Put them on PATH in this terminal, then try again; make doctor lists everything this needs."; exit 1; }
REQUIRE_SITE := @curl -sfo /dev/null $(SITE) || { echo "==> nothing at $(SITE): start it first (make demo, or make dev)"; exit 1; }

# The Docker path's three compose files: the IRS's two, then scripts/port-override.yaml, which has the watcher
# split the questions one per page as `make dev` does, so both paths serve the same site.
PORT_COMPOSE := docker compose --project-directory $(PORT) -f $(PORT)/docker-compose.yml -f $(PORT)/docker-compose.override.yml -f $(CURDIR)/scripts/port-override.yaml

.PHONY: help demo dev down logs workbench bootstrap \
        check test cases a11y doctor \
        stats handoff handoff-verify handoff-workspace browser-tools site-demo proof publish

help:
	@awk 'BEGIN { FS = ":.*## " } /^##@/ { printf "\n%s\n", substr($$0, 5) } /^[a-z0-9-]+:.*## / { printf "  %-18s %s\n", $$1, $$2 }' Makefile

##@ Run it
demo: ## Docker only: check the machine, build and serve the Virginia site, wait for it, print the demo links
	scripts/doctor.sh
	$(PORT_COMPOSE) up -d --build
	@echo "==> waiting for $(SITE): 10 to 20 minutes the first time, seconds after that (make logs in another terminal to watch)"
	@for i in $$(seq 1 360); do curl -sfo /dev/null $(SITE) && break; sleep 5; done
	@curl -sfo /dev/null $(SITE) || { echo "==> nothing at $(SITE) after 30 minutes: make logs"; exit 1; }
	@python3 $(PORT)/scripts/virginia-demos.py links $(BASE_URL)

dev: $(STAMP) ## native: serve http://localhost:3008/app/direct-file/ with a rebuild on every edit; bootstraps itself the first time
	$(REQUIRE_JVM)
	$(REQUIRE_NODE)
	$(MAKE) -C $(PORT) dev

down: ## Docker: stop the site
	$(PORT_COMPOSE) down

logs: ## Docker: follow the site's logs (the watcher's sbt output is the one to read)
	$(PORT_COMPOSE) logs -f

workbench: ## the Virginia Rules Workbench for policy staff at http://localhost:3011 (Node only; docs/under-the-hood.md)
	$(REQUIRE_NODE)
	$(MAKE) -C $(PORT) workbench

site-demo: $(STAMP) ## native: build the demo site once into virginia/direct-file/out (the demo surfaces, no AI, the read-only Workbench, the Fact Explorer); SITE_BASE_PATH=… for a host, FACT_EXPLORER=0 to skip the Explorer
	$(REQUIRE_JVM)
	$(REQUIRE_NODE)
	$(MAKE) -C $(PORT) copy-fg copy-shared-ui copy-uswds
	cd $(PORT) && sbt $(if $(SITE_BASE_PATH),-Dsite.basePath=$(SITE_BASE_PATH)) 'run --auditMode --allScreens --scenarioMode --singleQuestionPerScreen'
	node $(PORT)/workbench/snapshot.mjs $(PORT)/out/app/direct-file/workbench
	$(if $(filter 0,$(FACT_EXPLORER)),@echo "==> the Fact Explorer skipped (FACT_EXPLORER=0)",scripts/fact-explorer.sh $(or $(SITE_BASE_PATH),/app/direct-file) $(patsubst %/app/direct-file,%,$(or $(SITE_BASE_PATH),/app/direct-file))/fact-explorer $(PORT)/out/fact-explorer)
	@echo "==> built: $(PORT)/out/app/direct-file/, links under $(or $(SITE_BASE_PATH),/app/direct-file)  (serve it: cd $(PORT)/out && python3 -m http.server 3008)"

proof: browser-tools ## run the households, the axe pass and the test suite against the built site and write the proof page's data (docs/hosting.md)
	$(REQUIRE_JVM)
	$(REQUIRE_NODE)
	scripts/proof.sh

publish: ## build the demo site under the hosted prefix, run the checks into the proof page, push it to the gh-pages branch (docs/hosting.md; PROOF=0 skips the checks, REBUILD=0 pushes out/ as it is)
	$(REQUIRE_JVM)
	$(REQUIRE_NODE)
	scripts/publish-pages.sh

bootstrap: ## native, once (make dev runs it for you): publish the two IRS libraries, npm installs, vendor assets
	$(REQUIRE_JVM)
	$(REQUIRE_NODE)
	npm --prefix taxpert/packages/ui ci   # ci, not install: install rewrites the IRS's package-lock.json, and the IRS trees stay at their pins
	$(MAKE) -C $(PORT) bootstrap
	@touch $(STAMP)

# The stamp says the native toolchain has been bootstrapped. It is older than any of these when a pin moves or
# a library's build changes, and then `make dev` and `make test` bootstrap again before running.
$(STAMP): IRS_PINS.md fact-graph/build.sbt form-builder/build.sbt taxpert/packages/ui/package.json $(PORT)/package.json
	$(MAKE) bootstrap

##@ Check it
check: ## every check that needs no built site, in one run: schemas, export rule, constants, Spanish keys, doc counts, fact paths, demo households, workbench examples
	$(REQUIRE_NODE)
	$(MAKE) -C $(PORT) validate-xml
	python3 $(PORT)/scripts/check-virginia-exports.py
	python3 $(PORT)/scripts/check-virginia-constants.py
	python3 $(PORT)/scripts/merge-virginia-es.py --check
	python3 $(PORT)/scripts/virginia-stats.py --check
	python3 $(PORT)/scripts/check-virginia-docs.py
	python3 $(PORT)/scripts/virginia-demos.py check
	node $(PORT)/workbench/check.mjs

test: $(STAMP) ## the ScalaTest suite, VirginiaSpec included (native toolchain)
	$(REQUIRE_JVM)
	$(MAKE) -C $(PORT) test

cases: browser-tools ## 50 households against an independent model of the rules, in the browser (site must be running)
	$(REQUIRE_SITE)
	python3 $(PORT)/scripts/virginia-cases.py $(abspath $(CASES_DIR))
	CASES=$(abspath $(CASES_DIR)) BASE_URL=$(BASE_URL) node $(PORT)/scripts/virginia-cases.cjs

a11y: browser-tools ## axe over every Virginia screen, English and Spanish (site must be running)
	$(REQUIRE_SITE)
	BASE_URL=$(BASE_URL) PORT_DIR=$(PORT) AXE_PATH=$(CURDIR)/$(PORT)/node_modules/axe-core/axe.min.js node $(PORT)/scripts/virginia-a11y.cjs

stats: ## the true counts (facts, screens, questions, demos, households, a11y routes, workbench examples); STATS=--check against the docs
	python3 $(PORT)/scripts/virginia-stats.py $(STATS)

doctor: ## is this machine ready? Docker or JDK 21 + sbt, Node 22, python3, xmllint, disk, ports
	scripts/doctor.sh

##@ Hand it off
handoff: ## write the change set from what is committed: one patch on the IRS's application (handoff/virginia.patch)
	handoff/handoff.sh

handoff-verify: ## clone the IRS repo at the pin, apply the patch there, confirm the result is the Virginia site byte for byte (needs network)
	handoff/handoff.sh --verify

handoff-workspace: ## a state team's starting point: make handoff-workspace DIR=~/virginia-return clones the four IRS repos at their pins and applies the patch (needs network)
	@[ -n "$(DIR)" ] || { echo "usage: make handoff-workspace DIR=<a new folder, outside this repository>"; exit 1; }
	handoff/handoff.sh "$(DIR)"

# ── Plumbing, not listed ──────────────────────────────────────────────────────────────────────────
# The two browser checks drive the Virginia site's own Playwright (its package.json's @playwright/test) and
# axe-core, which is installed beside it without being written into the IRS's package.json or lock file.
browser-tools: $(BROWSER)

$(BROWSER):
	$(REQUIRE_NODE)
	npm --prefix $(PORT) install --no-save --no-audit --no-fund axe-core@4.14.0
	cd $(PORT) && npx playwright install chromium
	@touch $@
