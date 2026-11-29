# Automation Scripts

This directory contains automation scripts for ProxyForGame development workflows.

Most of them are also exposed as `make` targets from the repo root — see `make help`.

---

## make-help.js

Renders the target list for `make help` by scraping `##` comments out of the `Makefile`.

**Usage:** invoked by the `help` target; not meant to be run directly.

It exists as a script rather than the usual inline `awk` one-liner because the Makefile runs
under `cmd.exe` on Windows, where `awk` and `sed` do not exist and quoting an inline snippet
portably is not worth the trouble. Node is already required by every other target.

**Syntax it recognises:**
- `##@ Section name` — starts a new group
- `target: deps ## description` — a documented target

Targets without a `##` comment are hidden from the listing, which is the intended way to keep
internal helpers out of it.

## check-migrations-immutable.js

Fails when an existing `db/migrations/*.sql` is edited, renamed or deleted. Each host applies a
migration once and records it in `schema_migrations`, so a changed file never reaches a database
that already ran it; the fix is a new migration.

**Usage:** `make migrations-check`, part of `make check`. Compares the working tree against the
merge base with `origin/main`, or with the commit given as the first argument or in
`MIGRATIONS_BASE` (CI passes the commit before the push).

## check-tool-updates.js

Lists the checkers pinned in `mise.toml` that are behind their latest release, as a Markdown
table; prints nothing when every pin is current. Dependabot does not read `mise.toml`, so the
monthly `tool-updates.yml` workflow runs this and keeps one reminder issue open while anything
is behind.

**Usage:** `node scripts/check-tool-updates.js` (needs `mise` and network access).

## Translation Management Scripts

### validate-translations.js

Validates that all locale JSON files have matching keys with the source language (en.json).

**Usage:**
```bash
node scripts/validate-translations.js
```

**What it checks:**
- Missing translation keys (present in en.json but not in other locales)
- Empty translation values
- Extra keys (present in locale but not in en.json)

**Exit codes:**
- `0` - All translations valid
- `1` - Validation errors found

**Integration:**
This script runs automatically as a pre-commit hook via `.claude/hooks.json`.

---

### sync-translations.js

Synchronizes all locale files with the source (en.json) by adding missing keys.

**Usage:**
```bash
# Show completion report only
node scripts/sync-translations.js --report

# Preview changes without modifying files
node scripts/sync-translations.js --dry-run

# Actually add missing keys with placeholder values
node scripts/sync-translations.js --fix
```

**What it does:**
- Scans all locale files in `www/locale/`
- Finds keys missing from each locale compared to en.json
- Adds missing keys with placeholder text: `[TODO: Translate to German] original text`
- Preserves all existing translations
- Generates a completion report showing percentage translated per language

**Example output:**
```
═════════════════════════════════════════════════════════
              Translation Completion Report
═════════════════════════════════════════════════════════

Total keys in source (en.json): 658

Completion by language:
○  PT  96.4% (634/658) [24 missing]
✓  US 100.0% (658/658)
```

**Workflow:**
1. Add new translation keys to `www/locale/en.json`
2. Run `node scripts/sync-translations.js --dry-run` to preview
3. Run `node scripts/sync-translations.js --fix` to add placeholders
4. Translate the placeholders in each locale file
5. Commit when all translations are complete

---

## Test Management Scripts

### check-test-coverage.js

Checks that all calculators have corresponding test files.

**Usage:**
```bash
node scripts/check-test-coverage.js
```

**What it checks:**
- All calculator PHP files in `www/ogame/calc/`
- Corresponding test files in `playwright-tests/tests/`
- Reports test coverage percentage
- Lists calculators missing tests

**Exit codes:**
- `0` - All calculators have tests
- `1` - Some calculators are missing tests

**Integration:**
This script runs automatically as a pre-commit hook via `.claude/hooks.json` when calculator PHP files are modified.

---

### generate-test.js

Generates Playwright test file templates for calculators.

**Usage:**
```bash
node scripts/generate-test.js <calculator-name>
```

**Example:**
```bash
node scripts/generate-test.js graviton
```

**What it does:**
- Reads the calculator PHP file to detect name and translation key
- Creates a test file template in `playwright-tests/tests/`
- Includes standard boilerplate (changelog popup avoidance, basic tests)
- Provides helpful next steps for customization

**Generated template includes:**
- `test.describe()` block with calculator name
- `test.beforeEach()` with changelog popup avoidance
- Basic page load test
- Calculator options availability test
- Placeholder test for customization

---

## Adding New Translation Keys

When adding new features that require translations:

1. **Add keys to en.json:**
   ```json
   {
     "common": {
       "new-feature": "New Feature Description"
     }
   }
   ```

2. **Sync to all locales:**
   ```bash
   node scripts/sync-translations.js --fix
   ```

3. **Translate in each locale file:**
   - `www/locale/de.json`: `"new-feature": "Neue Funktionsbeschreibung"`
   - `www/locale/fr.json`: `"new-feature": "Description de la nouvelle fonctionnalité"`
   - etc.

4. **Validate before committing:**
   ```bash
   node scripts/validate-translations.js
   ```

---

## Adding Tests for New Calculators

When creating a new calculator:

1. **Create calculator files:**
   - `www/ogame/calc/mycalc.php`
   - `www/ogame/calc/mycalc.tpl`
   - `www/ogame/calc/js/mycalc.js`

2. **Generate test template:**
   ```bash
   node scripts/generate-test.js mycalc
   ```

3. **Customize the test:**
   - Open `playwright-tests/tests/mycalc.spec.js`
   - Replace placeholder tests with actual functionality tests
   - Add form input validation
   - Add calculation accuracy tests
   - Add edge case tests

4. **Run the tests:**
   ```bash
   cd playwright-tests
   npx playwright test mycalc
   ```

---

## Development Workflow

### Recommended Git Workflow

1. Make your changes (add new UI text, features, etc.)
2. Update `www/locale/en.json` with new keys
3. Run `npm run sync-translations` to add placeholders
4. Translate the new keys in each locale file
5. The pre-commit hook will validate translations automatically
6. If validation fails, fix missing keys and try again

### Continuous Integration

Consider adding these scripts to your CI pipeline:

```yaml
# .github/workflows/validate-translations.yml
name: Validate Translations
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Validate translations
        run: node scripts/validate-translations.js
      - name: Check test coverage
        run: node scripts/check-test-coverage.js
      - name: Run Playwright tests
        run: |
          cd playwright-tests
          npm ci
          npx playwright test
```

---

## Calculator Management Scripts

### new-calculator.js

Generates a complete calculator structure with all necessary files.

**Usage:**
```bash
node scripts/new-calculator.js <name> [--title="Display Title"] [--skip-existing]
```

**What it creates:**
- PHP controller (`www/ogame/calc/<name>.php`)
- TPL template (`www/ogame/calc/<name>.tpl`)
- JavaScript skeleton (`www/ogame/calc/js/<name>.js`)
- CSS file (`www/ogame/calc/css/<name>.css`)
- Test file template (`playwright-tests/tests/<name>.spec.js`)
- Translation keys in all 13 locale files
- Navigation link in sidebar

**Example:**
```bash
# Create a new calculator with default title
node scripts/new-calculator.js fleet-optimizer

# Create with custom title
node scripts/new-calculator.js fleet-optimizer --title="Fleet Optimizer"

# Skip existing files if partial creation failed
node scripts/new-calculator.js fleet-optimizer --skip-existing
```

**Workflow:**
1. Run generator to create all files
2. Customize calculator logic in JS file
3. Update HTML structure in TPL file
4. Adjust styles in CSS file
5. Translate placeholder keys in all locale files
6. Implement test scenarios
7. Test the calculator

---

### refactor-calculator.js

Analyzes monolithic calculator JavaScript files and suggests modularization.

**Usage:**
```bash
# Analyze only (default)
node scripts/refactor-calculator.js <calculator> --analyze

# Analyze and create modular files
node scripts/refactor-calculator.js <calculator> --apply
```

**What it does:**
- Analyzes file structure and complexity
- Detects code patterns (options, calculations, UI handlers, data)
- Generates refactoring suggestions
- Creates modular file templates (optional)
- Generates migration guide

**Analysis includes:**
- Total lines and function count
- Detected components
- Priority-based suggestions
- Recommended modular structure

**Example output:**
```
File Statistics:
  Total lines: 1505
  Functions: 44

Suggestions:
  ⚠ File is large (1505 lines). Consider splitting into modules.
  ⚠ Mixed calculations and UI handlers. Separate into modules.

Recommended Modular Structure:
  1. flight-core.js - Core calculation logic
  2. flight-data-collector.js - Data collection
  3. flight-renderer.js - UI rendering
  4. flight-orchestration.js - Event handling
```

**Modular files created (with --apply):**
- `<calc>-core.js` - Core calculation logic
- `<calc>-data-collector.js` - Data collection and validation
- `<calc>-renderer.js` - UI rendering and DOM manipulation
- `<calc>-orchestration.js` - Event handling and coordination
- `<calc>-MIGRATION.md` - Step-by-step migration guide

---

## Complete Development Workflow

### Creating a New Calculator (Complete Flow)

1. **Generate calculator structure:**
   ```bash
   npm run new-calculator my-calculator --title="My Calculator"
   ```

2. **Customize the files:**
   - Edit `www/ogame/calc/js/my-calculator.js` - Add calculation logic
   - Update `www/ogame/calc/my-calculator.tpl` - Add HTML structure
   - Adjust `www/ogame/calc/css/my-calculator.css` - Style the calculator

3. **Translate:**
   - Open each `www/locale/*.json` file
   - Find `[TODO: ...]` placeholders
   - Add translations

4. **Implement tests:**
   - Edit `playwright-tests/tests/my-calculator.spec.js`
   - Add test scenarios

5. **Test:**
   ```bash
   npx playwright test my-calculator
   ```

6. **Commit:**
   - Pre-commit hooks validate automatically
   - Fix any issues and commit again

---

## Documentation Scripts

Code-quality checks (jQuery compatibility, debug code, structural conventions) used to live in
`check-code-quality.js`, but it went stale after the split-module JS migration (its calculator
file discovery only matched the old monolithic `<name>.js` layout) and its generic checks
(console.log, alert(), magic numbers, TODOs) duplicated what SonarQube already does with real
AST-based rules. It was removed; use `/sonar-fix` in Claude Code instead, which queries the
project's live SonarQube findings.

### update-asset-versions.js

Adds filemtime() versioning to CSS and JS assets in templates.

**Usage:**
```bash
node scripts/update-asset-versions.js [--check] [--apply]
```

**What it does:**
- Scans all .tpl files for asset references
- Checks if assets have versioning (?v=<timestamp>)
- Adds versioning to unversioned assets
- Reports missing assets (404s)

**Benefits:**
- Ensures browser cache busting when assets change
- Prevents users from seeing stale cached files
- Consistent with existing codebase pattern

**Example:**
```bash
# Check what needs versioning
npm run update-asset-versions --check

# Apply versioning
npm run update-asset-versions --apply
```

---

### validate-database-schema.js

Validates database schema against actual usage in PHP code.

**Usage:**
```bash
node scripts/validate-database-schema.js
```

**What it does:**
- Scans PHP files for SqlQuery() calls
- Extracts table names from queries
- Compares with schema.sql
- Reports inconsistencies

**Requirements:**
- Requires `www/schema.sql` file

**Report includes:**
- Tables used in code but missing from schema
- Tables in schema but not used in code
- List of database-related files

---

### generate-docs.js

Generates markdown documentation for calculators.

**Usage:**
```bash
node scripts/generate-docs.js [calculator-name]
```

**What it does:**
- Analyzes calculator files (PHP, JS, TPL)
- Extracts configuration options
- Generates comprehensive documentation
- Creates calculator index

**Generated documentation includes:**
- Title and description
- Technical details (files, tests)
- Configuration options
- Code statistics
- Usage instructions
- Development notes

**Output:**
- `docs/calculators/<calc>.md` - Individual calculator docs
- `docs/calculators/README.md` - Calculator index

**Example:**
```bash
# Generate docs for all calculators
npm run generate-docs

# Generate docs for specific calculator
npm run generate-docs graviton
```

---

### read-mail.js

Reads the mailbox the site's contact forms deliver to, so feedback can be answered without
opening Gmail. It is the receiving end of `www/api/mail.inc.php`, which mails every `report`
and `email` submission to `MAIL_RECIPIENT`.

**Usage:**
```bash
node scripts/read-mail.js                     # 20 newest, one line each
node scripts/read-mail.js --site --body       # only the contact forms, with an excerpt
node scripts/read-mail.js --since 2026-08-01
node scripts/read-mail.js --search "expedition"    # Gmail search syntax (X-GM-RAW)
node scripts/read-mail.js --uid 1740 --full   # one message, whole body
node scripts/read-mail.js --json              # machine-readable
```

Also `make mail args="--site --body"`.

**Requirements:**
- `IMAP_USER` / `IMAP_PASS` in `.env` - a Gmail **app password**, which the account can only
  issue with 2-step verification enabled. Nothing on either host needs these; the script is
  local tooling.

**Notes:**
- Read-only by construction: the mailbox is opened with `EXAMINE` and every fetch uses
  `BODY.PEEK`, so reading never marks a message as seen.
- The IMAP client is hand-rolled on `node:tls` rather than taken from npm - an app password
  grants full mailbox access, and the protocol surface needed here is four commands.
- If the system resolver answers with a loopback address (a sandboxed environment that only
  proxies HTTPS), the host is resolved over DNS-over-HTTPS instead; the certificate is still
  verified against `imap.gmail.com`. `IMAP_ADDR` overrides the address outright.

### mail-move.js

Moves messages between Gmail labels (folders) of the feedback mailbox — the mutating
counterpart of `read-mail.js`, sharing its IMAP client and MIME decoding through
`imap-lib.js`. In Gmail a folder is a label, so a move COPYs the messages onto the
destination label and removes them from the source; the messages stay in the account.

> **Changing the mailbox needs the user's explicit approval of the exact move** — the UIDs,
> the source label and the destination label — before an agent may run it. See CLAUDE.md.

**Usage:**
```bash
node scripts/mail-move.js --list                                   # labels, decoded and wire names
node scripts/mail-move.js --uids 33,38 --mailbox Reports --to Done           # dry run: the plan
node scripts/mail-move.js --uids 33,38 --mailbox Reports --to Done --apply   # the move itself
```

Also `make mail-move args="--list"`.

**Requirements:** the same `IMAP_USER` / `IMAP_PASS` in `.env` as `read-mail.js`.

**Notes:**
- Dry-run by default: without `--apply` it opens the source mailbox read-only, prints the
  header of every message the UIDs select and changes nothing. A UID that is not in the
  source mailbox fails the run before anything is touched.
- The Gmail system folders (`[Gmail]/...` — All Mail, Trash, Spam…) are refused as both
  source and destination: an expunge there destroys the message instead of relabelling it.
- The destination label is created when it does not exist.
- Mailbox names are given as Gmail displays them, in any language (`--mailbox Багрепорты`);
  they are encoded into IMAP's modified UTF-7 internally. `--list` prints both forms.

### pagespeed.js

Measures the live site with the PageSpeed Insights API - Lighthouse run on Google's servers, as
a first-time visitor gets the page - and prints the median of several runs per page, plus the
origin's field data from CrUX (real Chrome users, rolling 28 days).

**Usage:**
```bash
node scripts/pagespeed.js                          # home + all ten calculators, mobile + desktop, 3 runs
node scripts/pagespeed.js --pages flight,costs --strategy mobile --runs 5
node scripts/pagespeed.js --out before.json        # keep the medians
node scripts/pagespeed.js --compare before.json    # each median's change against them
node scripts/pagespeed.js --base https://proxyforgame.net --lang ru
```

Also `make pagespeed args="--pages flight --out before.json"`.

**Requirements:**
- `PSI_API_KEY` in `.env` - an API key from the Google Cloud console, restricted to the
  PageSpeed Insights API. No OAuth client or service account is involved. Without a key the API
  falls back to a shared quota that answers 429 most of the day.

**Notes:**
- One run swings by ten points or more (LCP 2.9 s and 4.4 s on the same page minutes apart), so
  judge a change by the medians, with `--runs 5` when the difference is small.
- PSI caches its answer per URL for about a minute, so every request carries its own
  `?_psi=...` parameter; without it the extra runs would be copies of the first.
- CrUX lags a deploy by up to four weeks; the lab numbers show a change the same day.


Runs a command on the deploy host (the one host serving both domains), from the repo root:

```bash
bash scripts/pfg-ssh.sh 'tail -20 /var/log/pfg-cron.log'
bash scripts/pfg-ssh.sh 'bash -s' < local-script.sh
```

It connects as `root` with the ed25519 key. Host paths: `deploy/README.md`, *The host*.

### stage-lines.js

Stages only your own lines of a file someone else is editing at the same time — usually
`CHANGELOG.md`. `git add -p` does the same, but interactively.

```bash
node scripts/stage-lines.js CHANGELOG.md "Costs: the reset button" --dry-run   # show the patch
node scripts/stage-lines.js CHANGELOG.md "Costs: the reset button"             # stage it
```

Stages the added lines that contain any of the given substrings, plus the removed lines of the
same hunks, so rewording a line you added earlier stages as a replacement. Exits 1 if nothing
matches.

---

## Maintenance Workflow

### Pre-Release Quality Checklist

Before releasing a new version:

1. **Update asset versioning:**
   ```bash
   npm run update-asset-versions --apply
   ```

2. **Validate translations:**
   ```bash
   npm run validate-translations
   ```

3. **Check test coverage:**
   ```bash
   npm run check-test-coverage
   ```

4. **Generate documentation:**
   ```bash
   npm run generate-docs
   ```

5. **Run tests:**
   ```bash
   cd playwright-tests
   npx playwright test
   ```

---

## Future Enhancements

Planned improvements to these scripts:

- [ ] Auto-translation using Google Translate API or DeepL
- [ ] Detection of unused translation keys
- [ ] Merge tool for conflicting translations
- [ ] Translation memory for consistent terminology
- [ ] Support for pluralization and gender rules
- [ ] Integration with translation management platforms (Crowdin, Weblate)
