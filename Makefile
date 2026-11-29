# ProxyForGame task runner.
#
# Requires GNU Make 4.x. The GnuWin32 3.81 build that ships on many Windows
# boxes is too old - install a current one with `choco install make`.
#
# Recipes deliberately run under the platform default shell: cmd.exe on
# Windows, /bin/sh on the CI runner. Every target here is a single command, so
# pinning SHELL to a Git-for-Windows sh.exe would buy nothing and cost two
# things - MSYS rewrites absolute Windows paths, and the Git coreutils are not
# on PATH anyway. Keep recipes to one command per line and use `cd x && y`
# when a target has to run inside a sub-project.

ifeq ($(OS),Windows_NT)
PHP ?= d:/wamp64/bin/php/php8.2.33/php.exe
else
PHP ?= php
endif

# Read by playwright.config.js. Deliberately no default here: left unset, the
# config probes http://pfg.wmp and then http://localhost:8000 and takes the first
# that answers (playwright-tests/probe-base-url.mjs). A value given on the command
# line or in the environment reaches the recipes as is.

# Read by scripts/validate-html.js. Exported so every recipe sees it.
PFG_PHP ?= $(PHP)
export PFG_PHP

PORT ?= 8000

DB_HOST ?= 127.0.0.1
DB_USER ?= pfg_usr
DB_PASS ?= secret
DB_NAME ?= proxyforgame
# Exported per-target (below) rather than globally: only db-seed and db-migrate
# need connection info in the environment, and a global export would let these
# defaults override a developer's customised .env for `make serve` now that a
# real env var wins over the file (www/db.connect.inc.php). The recipes cannot
# use an inline `VAR=x cmd` prefix - they have to work under cmd.exe too - so
# make does the exporting. A local .env, when present, still wins inside
# pfg-migrate (it is the real credentials on a dev box).

# Extra flags for `playwright install`; CI passes --with-deps. Only Chromium is
# installed: playwright.config.js has no `projects`, so the suite runs in Chromium
# alone, and the system packages Firefox and WebKit need (gstreamer, libav, ...)
# made the apt step of --with-deps take up to 40 minutes on a slow mirror.
PW_DEPS ?=

# Overrides `reporter` from playwright.config.js. `list` is the readable choice
# at a terminal; CI passes `list,html` because it uploads the HTML report as an
# artifact and a bare `list` would leave that upload with nothing to collect.
PW_REPORTER ?= list

# Splits the Playwright suite into slices, e.g. PW_SHARD=1/4. Empty runs the whole
# suite. CI sets this from a job matrix so `make check` fans out across runners
# without any gate dropping off - every shard still runs the full green gate, only
# the browser suite is sliced (see .github/workflows/playwright.yml).
PW_SHARD ?=
PW_SHARD_FLAG := $(if $(PW_SHARD),--shard=$(PW_SHARD),)

# Playwright's own CLI, run directly instead of through `npx`. Relative to
# playwright-tests/, so every use below sits after `cd playwright-tests`.
#
# `npx` resolves the bin through the canonical casing of the path on disk, while
# the recipe's working directory keeps whatever casing the caller typed. On
# Windows both name the same folder, but Node keys its module cache by the exact
# string, so Playwright's internals get loaded twice - once for the runner and
# once for the spec files - and every spec dies at collection time with a
# "Playwright Test did not expect test() to be called here" that blames two
# installed versions. Invoking the CLI ourselves keeps a single copy.
PW ?= node node_modules/@playwright/test/cli.js

.DEFAULT_GOAL := help

.PHONY: help install serve mcp db-seed db-migrate \
        docker-up docker-down docker-logs \
        test test-unit test-e2e test-e2e-ui test-one report \
        check audit quality coverage db-validate lint typecheck php-version-check \
        secrets vulns actions-lint shell-lint docker-lint php-lint php-baseline css-lint typos agents-lint commitlint migrations-check fix \
        changelog-validate changelog-release \
        tsconfigs tsconfigs-check vendor vendor-check \
        html-render html-validate html-audit \
        i18n-validate i18n-report i18n-show i18n-fix \
        new-calc gen-test refactor assets docs

##@ General

help: ## Show this list
	@node scripts/make-help.js

# --ignore-scripts keeps a dependency's install/postinstall hook - arbitrary code
# from the registry - from running here. Nothing in either tree needs one: vnu-jar's
# postinstall downloads a JRE that scripts/validate-html.js never asks for (it runs
# the system `java` against the jar directly), and fsevents is macOS-only. The
# Playwright browsers come from the explicit `playwright install` below, not a hook.
#
# `mise install` fetches the standalone checkers pinned in mise.toml (jactionlint,
# shellcheck, betterleaks, mago...). The recipes call them by bare name, which
# resolves through the mise shims directory on PATH - mise's installer puts it
# there on Windows, `mise activate` or jdx/mise-action does elsewhere.
install: ## Install the pinned checkers, test dependencies and Playwright browsers
	mise install
	npm ci --ignore-scripts
	cd playwright-tests && npm ci --ignore-scripts
	cd playwright-tests && $(PW) install $(PW_DEPS) chromium

##@ Local server

serve: ## Serve www/ with the built-in PHP server on PORT, default 8000
	"$(PHP)" -S localhost:$(PORT) -t www scripts/dev-router.php

# Settings come from the environment (mcp/README.md); PFG_SITE_URL decides
# where universe data is read from, the live site unless set.
mcp: ## Run the MCP server on http://127.0.0.1:8787/mcp
	node mcp/server.js

# Connection info in the environment, for these two recipes only - see the DB_*
# block near the top. pfg-migrate still lets a repo .env win over these.
db-seed db-migrate: export DB_HOST := $(DB_HOST)
db-seed db-migrate: export DB_USER := $(DB_USER)
db-seed db-migrate: export DB_PASS := $(DB_PASS)
db-seed db-migrate: export DB_NAME := $(DB_NAME)

db-seed: ## Import schema.sql and the test fixtures, then apply pending migrations
	mysql -h$(DB_HOST) -u$(DB_USER) -p$(DB_PASS) $(DB_NAME) < schema.sql
	mysql -h$(DB_HOST) -u$(DB_USER) -p$(DB_PASS) $(DB_NAME) < playwright-tests/fixtures/changelog-seed.sql
	$(MAKE) db-migrate

# Needs `bash` on PATH (Git Bash on Windows). A local .env in the repo root is
# read by the script and takes precedence over the exported DB_* above.
db-migrate: ## Apply pending db/migrations/*.sql to the configured database
	bash deploy/pfg-migrate .

##@ Docker (local dev)

docker-up: ## Start the Dockerised dev stack (web on :8000, MariaDB seeded)
	docker compose up -d

docker-down: ## Stop the stack; ARGS=-v also wipes the database volume
	docker compose down $(ARGS)

docker-logs: ## Follow the stack logs
	docker compose logs -f

##@ Tests

test: test-unit test-e2e ## Run both suites - the ritual required before a commit

test-unit: ## Run the node:test unit suite
	npm --prefix unit-tests test

test-e2e: ## Run the Playwright suite against PFG_BASE_URL (PW_SHARD=1/4 slices it)
	cd playwright-tests && $(PW) test --reporter=$(PW_REPORTER) $(PW_SHARD_FLAG)

test-e2e-ui: ## Open the interactive Playwright runner
	cd playwright-tests && $(PW) test --ui

test-one: ## Run a single spec, e.g. make test-one spec=flight
	$(if $(spec),,$(error Usage: make test-one spec=<name>))
	cd playwright-tests && $(PW) test $(spec) --reporter=$(PW_REPORTER)

report: ## Open the last Playwright HTML report
	cd playwright-tests && $(PW) show-report

##@ Quality gates

# `check` only chains things that are green on the current tree, so that a red
# `make check` always means "you broke something". The two reporters below
# both exit non-zero on pre-existing issues, so they live in `audit` instead and
# are prefixed with `-` there to keep one failure from hiding the other.
check: php-version-check changelog-validate i18n-validate migrations-check secrets actions-lint shell-lint docker-lint php-lint css-lint typos agents-lint lint typecheck tsconfigs-check vendor-check html-validate test ## Green gate - what must pass before a commit

# The autofixes that only rewrite what their check reports and never delete
# code. Read the diff before committing; one tool's fixes per commit.
fix: ## Apply the safe autofixes: Stylelint, typos, jactionlint
	npm run lint:css --silent -- --fix
	typos --write-changes
	jactionlint --fix

audit: ## Advisory reports; these flag pre-existing issues and do not gate
	-node scripts/check-test-coverage.js
	-node scripts/validate-database-schema.js
	-$(MAKE) html-validate

lint: ## Run ESLint over every JS file
	npm run lint --silent

# Workflows and dependabot.yml; accepted findings live in .github/jactionlint.yaml
# with a reason, the security ones with an expiry date. --strict-exit fails on
# warnings too - without it only error-level findings change the exit code.
actions-lint: ## Lint the GitHub Actions workflows and dependabot.yml (jactionlint)
	jactionlint --strict-exit --no-color

# Every tracked bash script. Listed by hand because most have no extension and
# cmd.exe cannot glob them - add a new script here. Workflow `run:` blocks are
# shellchecked by jactionlint.
SHELL_SCRIPTS := deploy/pfg-changelog-apply deploy/pfg-cron-run deploy/pfg-migrate \
                 deploy/pfg-notify deploy/pfg-sync deploy/watchdog.sh \
                 scripts/mcp-stats.sh scripts/pfg-ssh.sh

shell-lint: ## Lint the deploy and helper bash scripts (ShellCheck)
	shellcheck $(SHELL_SCRIPTS)

docker-lint: ## Lint the local-dev Dockerfile (Hadolint, config in .hadolint.yaml)
	hadolint docker/php/Dockerfile

# Every commit of the history (CI checks out with fetch-depth 0 for this), then
# the uncommitted and the staged changes, so a key is caught before it is
# committed too. The allowlists in .betterleaks.toml name exact values.
BETTERLEAKS := betterleaks git . -c .betterleaks.toml --redact --no-banner --log-level warn
# stylelint-config-recommended: correctness rules only, no style opinions. The
# findings the CSS already had are counted in stylelint-suppressions.json; a new
# one fails. Shrink that file with `npx stylelint ... --suppress` after a fix.
css-lint: ## Lint the site CSS (Stylelint)
	npm run lint:css --silent

# Conventional Commits over FROM..TO, by default what this branch adds to
# origin/main. CI passes the range of the push or the pull request. Not in
# `check`: on main itself the default range is empty.
FROM ?= origin/main
TO ?= HEAD
commitlint: ## Check commit messages in FROM..TO (default origin/main..HEAD) (commitlint)
	npx --no-install commitlint --strict --from $(FROM) --to $(TO)

# CLAUDE.md, .claude/skills and commands, MCP config. --strict fails on
# warnings, which agnix otherwise reports with exit 0.
agents-lint: ## Lint the agent instruction files and skills (agnix)
	agnix --strict .

# Known misspellings in code, comments and docs. Deliberate spellings and the
# non-English files are listed in _typos.toml; `typos -w` applies the fixes.
typos: ## Check code and docs for common misspellings (typos)
	typos

# Mago, configured in mago.toml. Both commands fail on warnings; what the code
# base already had is in mago-lint-baseline.toml and mago-analyze-baseline.toml.
php-lint: ## Lint and statically analyse the PHP (Mago, new findings only)
	mago lint
	mago analyze

# Rewrites both baselines from the current findings. For shrinking them after a
# fix - a baseline that grows hides a new finding, so review the diff.
php-baseline: ## Regenerate the Mago baselines (review the diff: they should only shrink)
	mago lint --generate-baseline --baseline mago-lint-baseline.toml
	mago analyze --generate-baseline --baseline mago-analyze-baseline.toml

# Not part of `check`: the answer depends on the advisory database, not on the
# change, so a new advisory would block an unrelated commit. The Security
# workflow runs it on every push and pull request and weekly; exceptions go in
# osv-scanner.toml with an ignoreUntil date.
vulns: ## Check the npm lockfiles for known vulnerabilities (OSV-Scanner)
	osv-scanner scan source --config osv-scanner.toml --lockfile package-lock.json --lockfile playwright-tests/package-lock.json

secrets: ## Scan the git history and the working tree for secrets (Betterleaks)
	$(BETTERLEAKS) --git-workers 8
	$(BETTERLEAKS) --pre-commit
	$(BETTERLEAKS) --staged

typecheck: ## Type-check every JS file in the browser and Node projects
	npm run typecheck --silent

tsconfigs: ## Regenerate the per-calculator TypeScript projects from the templates
	node scripts/generate-tsconfigs.js

# Guards `typecheck`: a project that no longer matches its template checks the
# wrong file set, and a dropped <script> tag would go unnoticed otherwise.
tsconfigs-check: ## Fail if a generated TypeScript project is out of date
	npm run check-tsconfigs --silent

# Bootstrap and Bootstrap Icons are served from www/vendor/, committed copies of
# the versions package.json pins. After a version bump: make vendor, then commit.
vendor: ## Copy Bootstrap and Bootstrap Icons from node_modules into www/vendor
	node scripts/vendor-assets.js

vendor-check: ## Fail if www/vendor does not match the versions in node_modules
	node scripts/vendor-assets.js --check

# Advisory: warns if the local PHP is not the version .php-version pins, and
# always exits 0. Real drift is caught on the live hosts by deploy/watchdog.sh.
php-version-check: ## Warn if the local PHP does not match .php-version
	@node scripts/check-php-version.js

coverage: ## Report which calculators have no spec
	node scripts/check-test-coverage.js

# The column comparison needs a database; without one it reports that it skipped
# and the table half of the check still runs. Pass --no-db to skip it explicitly.
db-validate: ## Compare schema.sql against the sqlQuery calls in PHP and against the live column types
	node scripts/validate-database-schema.js

# A migration that exists on the base is never edited, renamed or deleted -
# hosts that already ran it would never see the change. MIGRATIONS_BASE (CI
# sets it to the commit before the push) overrides the origin/main default.
migrations-check: ## Fail if an already-shipped db/migrations/*.sql was changed
	node scripts/check-migrations-immutable.js

# First in `check` because it is the cheapest gate in the list: a structural
# mistake in CHANGELOG.md surfaces before anything spawns tsc or a browser.
changelog-validate: ## Check the structure of CHANGELOG.md
	node scripts/changelog.js --validate

##@ HTML validation

html-render: ## Render every page in every locale into .html-check/ without validating
	node scripts/validate-html.js --render-only

html-validate: ## Validate rendered HTML with the Nu Html Checker; strict zero errors/warnings/info
	node scripts/validate-html.js

html-audit: ## Advisory HTML report; same run as html-validate, used by `audit` non-gating
	node scripts/validate-html.js

##@ Translations

i18n-validate: ## Fail if any locale has drifted from en.json
	node scripts/validate-translations.js

i18n-report: ## Show translation completion per language
	node scripts/sync-translations.js --report

i18n-show: ## Show translation completion with the missing keys listed
	node scripts/sync-translations.js --report --show-keys

i18n-fix: ## Add missing keys to every locale as placeholders
	node scripts/sync-translations.js --fix

##@ Generators and maintenance

new-calc: ## Scaffold a calculator, e.g. make new-calc name=fleet-optimizer
	$(if $(name),,$(error Usage: make new-calc name=<calc>))
	node scripts/new-calculator.js $(name)

gen-test: ## Generate a spec template, e.g. make gen-test calc=graviton
	$(if $(calc),,$(error Usage: make gen-test calc=<calc>))
	node scripts/generate-test.js $(calc)

refactor: ## Analyse a calculator JS file, e.g. make refactor calc=flight
	$(if $(calc),,$(error Usage: make refactor calc=<calc>))
	node scripts/refactor-calculator.js $(calc) --analyze

assets: ## Add filemtime versioning to unversioned assets
	node scripts/update-asset-versions.js --apply

docs: ## Regenerate docs/calculators
	node scripts/generate-docs.js

# Reads the mailbox the contact forms deliver to. Needs IMAP_USER/IMAP_PASS in
# .env; `make mail args=--help` lists the filters.
mail: ## Read the feedback mailbox, e.g. make mail args="--site --body"
	node scripts/read-mail.js $(args)

# Changes the mailbox: moves messages between Gmail labels, dry-run without
# --apply. An agent must never run this without the user's explicit approval
# of the exact move (CLAUDE.md).
mail-move: ## Move mail between Gmail labels, e.g. make mail-move args="--list"
	node scripts/mail-move.js $(args)

# Measures the live site through the PageSpeed Insights API: median of several
# Lighthouse runs per page plus the origin's CrUX field data. Needs PSI_API_KEY
# in .env; `make pagespeed args=--help` lists the options.
pagespeed: ## Measure page speed of the live site, e.g. make pagespeed args="--pages flight --out before.json"
	node scripts/pagespeed.js $(args)

# Reads mcp_event on the host over scripts/pfg-ssh.sh; the queries are in
# scripts/mcp-stats.sql, the rest of them in docs/mcp-usage.md.
days ?= 7
mcp-stats: ## Usage of the MCP server on the live site, e.g. make mcp-stats days=30
	bash scripts/mcp-stats.sh $(days)

# Writes changelog.sql with the Russian text in all twelve rows; run
# /translate-changelog next, then commit the file. The deploy applies it to
# both hosts - see deploy/README.md, "The in-app changelog".
changelog-release: ## Cut [Unreleased] into a dated release, e.g. make changelog-release date=2026-08-05
	node scripts/changelog.js --release $(if $(date),--date=$(date),)
