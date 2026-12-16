# Plan: SEO — canonical & hreflang, expeditions 5xx fix, sitemap

Date: 2026-12-16 · Status: approved for implementation (user go-ahead 2026-12-16, D1–D5 per
the recommendations below). Review fixes of 2026-12-16 integrated.

## 1. Summary

Google Search Console (domain property `proxyforgame.com`) reports **559 pages not indexed**
against 197 indexed. The drill-down:

| Group | Count | Root cause |
|---|---|---|
| Redirected page | 285 | old `/<lang>/ogame/calc/<calc>.php` paths (apex **and** `www.`) still in Google's crawl queue; 301s work correctly — benign backlog |
| Duplicate, canonical not selected by user | 146 | the site emits **no `rel=canonical` and no `hreflang` anywhere**; `www.` serves identical content to the apex; `proxyforgame.net` serves identical content to `.com`; URL state parameters (`?u=1&d=ru&f=…`) produce full content clones |
| Not found (404) | 110 | removed pages (`/contributors`, `/notsupported`, `/userprojects`) and dropped locales (`da`, `ro`, `hr`, `ko`…) from the pre-rewrite site — historical, out of scope |
| Server error (5xx) | 8 | **live bug**: `getServerData()` in `www/ogame/calc/h_functions.php` fatals → 500 (verified 2026-12-16: `https://proxyforgame.com/pl/expeditions?u=1&d=ru` → 500, same on `.net` and `www.`) |
| Crawled — currently not indexed | 10 | same old `.php` / parameterized URLs, tail of the queue |

This plan covers the three actionable items; the 404 backlog (item 4 from the review) is left out.

The 5xx is the root of the "Duplicate… parameterized URL" problem too: shared links like
`/pl/expeditions?u=1&d=ru` (the page's own documented API form) currently **crash**, so fixing
it is urgent regardless of SEO.

## 2. Decision points

| # | Decision | Recommendation |
|---|----------|----------------|
| D1 | **Consolidate hosts.** 301 `www.proxyforgame.com`, `proxyforgame.net` and `www.proxyforgame.net` → `https://proxyforgame.com`? | **Yes.** `deploy/README.md` (table row "in DNS") already calls `.com` "the main name"; `assistants.php` hard-codes `https://proxyforgame.com/mcp` and `profiles.tpl` its share origin. One host ends the www/apex duplicates, merges `.net` link equity into `.com`, and makes `policy.php`'s text ("operates the https://proxyforgame.net website") a wording bug to fix in passing. Keep the `.net` DNS zone and its TLS cert on the host so the redirect is served. |
| D2 | Sitemap: dynamic PHP at `/sitemap.xml` or a committed static file? | **Dynamic PHP.** The page/locale lists already live in PHP (`routes.inc.php`, `langs.php`); a static file would rot on every calculator added. The output is tiny (≈170 URLs). |
| D3 | hreflang clusters: include the home page and `/mcp`? | Yes for both (13 locales each, same as calculators). `policy.php` is a single English page — canonical to itself only, no cluster. |
| D4 | `lastmod` in the sitemap? | Omit for now. There is no honest per-page timestamp (content is per-locale JSON + code); a fake `lastmod` is worse than none. |
| D5 | x-default target | `https://proxyforgame.com/` — the prefix-less home that serves the default language. |

**Caveat to D1**: the MCP endpoint is a `ProxyPass` prefix (`deploy/apache-mcp.conf`, included in
both vhosts per `deploy/README.md` ~line 503), and mod_proxy runs before per-directory
`.htaccess`. So `.htaccess` host normalization will **not** redirect `/mcp` on the non-canonical
hosts. Accepted: the only advertised MCP URL is `https://proxyforgame.com/mcp`; optionally add a
`Redirect` at the vhost level later (host-side config, outside this repo).

**Cost of D1 (accepted explicitly)**: cookies are host-only (`cookies.tpl` sets `path=/`, no
`Domain`) and profiles live in per-origin localStorage (ADR-0004), so the 301 carries no
state: visitors who used `.net`/`www.` lose their saved calculator options and profiles and
see the cookie banner again. Cross-origin state migration is out of scope; commit 2's
changelog bullet should mention the consolidation honestly.

**Watchdog consequence**: `deploy/watchdog.sh` checks both names (`SITE_NAMES`) and demands
200 on `/`, `/ru/` and the ajax calls — without `-L`. The redirect must ship together with a
watchdog update (§4.1), or the watchdog alarms twice an hour after commit 2.

## 3. Step B (first commit): fix `getServerData` — the live 500

### 3.1 Mechanism of the crash (verified 2026-12-16)

`www/ogame/calc/h_functions.php` (legacy from the pre-rewrite site):

- line 77: the "cache file" is a **remote URL on a dead host** —
  `https://logserver.net/xml/<domain>/serverData/<uni>.xml`; `logserver.net` no longer resolves
  (curl exit 6 / code 000).
- For a **live** universe the Gameforge URL answers 200, `urExists()` passes, and execution
  reaches line 68 `fopen('https://logserver.net/…', "r")` → `false` → line 70
  `fwrite(false, …)` → PHP 8 `TypeError` → **HTTP 500**.
  `https://proxyforgame.com/pl/expeditions?u=1&d=ru` → 500 (s1-ru answers 200);
  `?u=2&d=ru` → 200 (s2-ru answers 302, `urExists()` fails earlier).
- line 56 `< $strTime (24 * 60 * 60)` parses as a **dynamic function call**, not a product. It
  never fires only because `file_exists()` on a URL string is always false on the host. It is a
  trap for any future reader; it came in with the original import `9c0fab0` and `fcc4242` even
  commented it as unreachable instead of fixing it. Fix it in the rewrite.
- `urExists()` (`h_abox.php`) uses `get_headers()` and string-matches `"200 OK"` — an extra
  round-trip that also misjudges HTTP/2 status lines ("HTTP/2 200"). Its only caller is
  `refreshServerDataCache`; remove it with the rewrite.

The sole consumer is `expeditions.php:48` (`$arrServerData['topScore']`, `['speed']`); an
empty/false result is already handled (line 70 falls back to the `us` query param).

### 3.2 Rewrite (root cause, not a symptom patch)

Replace `refreshServerDataCache()` + `getServerData()` in `h_functions.php`:

- Fetch `https://s{uni}-{domain}.ogame.gameforge.com/api/serverData.xml` **once** with
  `@file_get_contents()` on a stream context (`timeout` ≈ 5 s, **`follow_location => 0`**),
  in the spirit of `loadServerDataXml()` in `www/api/server-data.inc.php` — no separate
  existence probe. `follow_location => 0` is load-bearing: a dead universe answers 302 →
  `https://lobby.ogame.gameforge.com/` → **200 HTML** (verified 2026-12-16), and PHP follows
  redirects by default, so a "final 2xx" check on the default context would pass for a dead
  universe. With redirects off, check `$http_response_header[0]` for a 2xx: the 302 counts
  as absent. Keep the unparseable-XML guard as the second line of defense.
- Cache on disk **locally**: `serverData-<domain>-<uni>.xml` under a writable cache dir —
  prefer `/var/www/pfg-shared/cache/` (the shared dir `pfg-sync` already keeps across releases,
  `deploy/README.md` "shared .env" row), fall back to `sys_get_temp_dir()` when it is not
  writable (local dev, WAMP). A per-release-directory cache would evaporate on every deploy.
  The cache dir is a **host bootstrap step** — `mkdir -p /var/www/pfg-shared/cache`, owned by
  `www-data`, recorded in the `deploy/README.md` runbook; until it exists the code silently
  falls back to `/tmp` (cleared on reboot).
  Honor the existing TTL contract of the callers: `getServerData($uni, $domain, $minutes)`
  with a correct `$minutes * 60` comparison, `90` from `expeditions.php` meaning 90 minutes;
  add a TTL comment at the call site (none exists today).
- On any failure (DNS, timeout, non-2xx, unparseable XML, unwritable cache) return `false` —
  never write to the remote URL again, never fatal. Cache writes go through a
  temp-file + `rename()` so a killed process cannot leave a half file that parses as XML.
  On success, guarantee the keys the caller reads (`speed`, `topScore`) exist: Gameforge
  omits elements a universe does not publish (see the `server-data.inc.php` comments), so
  default them to `''` like `apiServerData()` does — `expeditions.php:60` must never hit an
  undefined array key.
- Validate inputs before building the URL: `$strDomain` must match `/^[a-z]{2,3}$/`
  (deliberately stricter than `requireUniverse()`'s `[a-zA-Z]` — Gameforge country domains
  are lowercase) and `$strUni` must be `ctype_digit` — the same discipline as
  `requireUniverse()` in `www/api/server-data.inc.php` (the value is spliced into a hostname;
  `killInjection()` does not strip dots or slashes). Invalid → `[]`/false like "unknown
  universe", the page renders its manual form.
- Do **not** try to unify with `apiServerData()`: the API version throws `ApiError` and returns
  the full 18-field shape for the AJAX/MCP consumers; the page needs a tolerant
  `array|false` with `speed` + `topScore`. Keep both, but cross-reference in the comments (the
  URL construction is the one piece that must stay equal).

### 3.3 Verification

- Reproduce before/after on the dev server:
  `php -S localhost:8000 -t www scripts/dev-router.php` →
  `/pl/expeditions?u=1&d=ru` currently fatals (500 / PHP error log), must return 200 with the
  "strongest player" tier prefilled after the fix; `?u=2&d=ru` (dead universe) must stay 200
  with manual inputs; a bogus `?u=1&d=evil.com` must be 200 and never issue an outbound request
  outside the gameforge host (assert by log inspection or by the regex returning early).
- `curl` the live trio after deploy: apex/www/.net (www+.net will 301 once step A lands).
- Playwright: no existing spec covers URL-driven expeditions. Add one case to
  `playwright-tests/tests/expeditions.spec.js` — navigates `/?u=1&d=ru`-style URLs and asserts
  the response status is 200 (the page must never 5xx even when Gameforge is unreachable from
  the CI runner — the fallback makes this deterministic; do not assert prefilled values, they
  depend on live upstream data).
- `make php-lint` / `make php-baseline` per the quality-gate rules (baseline may only shrink).

## 4. Step A (second commit): host normalization + canonical + hreflang

### 4.1 Host normalization — `www/.htaccess`

At the top of the rewrite section (before the short-URL rules), redirect only the public alias
hosts so `pfg.wmp` / `localhost:8000` e2e runs are untouched:

```apache
# One canonical host: every public alias answers on proxyforgame.com. Scoped to
# the known hosts so dev/test hosts (pfg.wmp, localhost) keep serving directly.
RewriteCond %{HTTP_HOST} ^(www\.)?proxyforgame\.(com|net)$ [NC]
RewriteCond %{HTTP_HOST} !^proxyforgame\.com$ [NC]
RewriteRule ^(.*)$ https://proxyforgame.com/$1 [R=301,L]
```

Note in the file why `/mcp` on the aliases is not covered here (mod_proxy precedence, §2 D1
caveat).

**Watchdog — same commit.** `deploy/watchdog.sh` runs `check_host()` against both
`SITE_NAMES` (`proxyforgame.net`, `proxyforgame.com`) and demands **200** on `/`, `/ru/` and
the two `ajax.php` calls — no `-L`. After the redirect the `.net` checks would fail twice an
hour, forever. Update the script with the redirect: for the alias names expect the 301 and
verify its `Location` points at the canonical host (or follow with `-L` and assert the final
URL stayed on `https://proxyforgame.com`); keep `check_cert` for `.net` — its TLS cert must
stay valid to serve the redirect. The workflow runs the repo copy, so this ships with the
push; no host step.

### 4.2 `rel=canonical` + `hreflang` — new `www/seo.inc.php`

A shared include, in the spirit of `asset-version.inc.php` / `hosts.inc.php`:

- `pfgCanonicalOrigin(): string` → `https://proxyforgame.com` (the constant already repeated in
  `assistants.php:19` and `profiles.tpl:14` — those two should call this instead; `hosts.inc.php`
  already models the public-host list, put the canonical origin next to it or in `seo.inc.php`
  and reference it from both). In `profiles.tpl` **keep the `isPublicHost()` condition**:
  `$pfShareOrigin = isPublicHost() ? pfgCanonicalOrigin() : ''` — share links on local/CI
  must stay on the page's own origin, not point at production.
- `pfgLangAttrs(): array` → the `code → BCP 47` map extracted from `getLangAttr()`'s logic
  (`en → en-GB`, `us → en-US`, rest identity); `langs.php` consumes it so there is one list.
- `renderSeoHead(string $path, ?string $selfLang = null): void` — `$path` is the canonical
  suffix **without** language prefix (what `canonicalCalcPath()` returns, e.g. `/expeditions`,
  `/mcp`, or `/` for the home). Emits into the head:
  - `<link rel="canonical" href="<origin>/<lang><path>">` (self-referencing for the localized
    URLs; the home's trailing slash matches the `.htaccess` `^(\w\w)$ → /$1/` redirect,
    while `canonicalCalcPath()`'s targets carry none). The home visited prefix-less (`/`,
    200, negotiated language) canonicalizes to `/<lang>/` — deliberately not self-referencing
    there, it consolidates the prefix-less spelling into the localized one;
  - one `<link rel="alternate" hreflang="…">` per locale in `$availLangsList` →
    `<origin>/<locale><path>` (13 tags, the rendered page's own locale included);
  - `<link rel="alternate" hreflang="x-default" href="<origin>/">` (per D5; for non-home pages
    the x-default is `<origin>` + the prefix-less path, since `canonicalCalcPath()` 302s those
    to the language-selected URL with `Vary: Accept-Language`).
- Query strings are dropped by construction — the canonical is the bare path. This retires the
  `?u=1&d=ru&f={…}` duplicate cluster (the page still accepts the params, the canonical tells
  Google one URL represents it).
- `policy.php` (prefix-less, English-only, no PHP logic): emit the single canonical link
  inline in its `<head>`. While there, fix the three `proxyforgame.net` mentions (lines 19,
  23, 29) to `.com` — the D1 wording bug.
- `index.php`: the prefix-less home serves Accept-Language-negotiated content with no `Vary`
  header (only `canonicalCalcPath()` adds it, and the home does not call it). Send
  `Vary: Accept-Language` when the request carried no language prefix, so caches cannot mix
  languages on `/` — the x-default target.

### 4.3 Template wiring

Every template renders its own `<head>` (11 calc tpls + `index.tpl` + `assistants.tpl`), so add
one include right after the `<meta name="keywords">`/description block of each:

```php
<?php require_once __DIR__ . '/../../seo.inc.php'; renderSeoHead($currUrl); ?>
```

There is no `$pfgRoot` in this codebase — templates include shared files via `__DIR__`
(`asset-version.inc.php`, `hosts.inc.php` are the models). Calculator tpls use
`__DIR__ . '/../../seo.inc.php'`; `index.tpl` and `assistants.tpl` sit in `www/` and use
`__DIR__ . '/seo.inc.php'`. The controllers already set `$currUrl` to the prefix-less path
(`index.php` sets `'/'` directly) — pass that.

No locale strings change (the tags are not user-visible) → **no `add-translation` work**;
`docs/patterns.md` conventions apply to the template edits.

### 4.4 Verification

- `make html-validate` (head markup stays valid in the rendered page — the e2e pages, not the
  raw `.tpl` sources, carry the PHP).
- New Playwright spec `playwright-tests/tests/seo.spec.js` — a new file is justified by the
  shared-module exception in `docs/test-scope.md` (SEO spans every page, like `routes.spec.js`
  and `api.spec.js`):
  - every listed page in one locale: exactly one canonical tag; its href equals
    `https://proxyforgame.com` + the requested path minus query — **not** the requested URL's
    origin: the suite runs against `http://pfg.wmp` / `http://localhost:8000`
    (`resolveBaseUrl()` in `playwright.config.js`), while the canonical origin is the
    production constant;
  - the prefix-less home `/` is the exception: its canonical is `/<lang>/` per the negotiated
    language, not `/` itself;
  - 13 `hreflang` alternates + `x-default`; `hreflang="en-GB"`/`en-US` present
    (guards the `langs.php` mapping);
  - `/sitemap.xml` and `/robots.txt` checks land with step C but live in the same spec.
- Host-redirect rules are Apache-only (dev-router/`php -S` ignores `.htaccess`): verify after
  deploy with `curl -I --resolve` against the host for `www.proxyforgame.com/`, `proxyforgame.net/ru/`
  (expect `301 → https://proxyforgame.com/…`). Record the check in `deploy/README.md`
  post-deploy verification list.
- GSC: after the next recrawl the "Duplicate… (146)" group should drain toward the www/param
  remainder; watch over 2–4 weeks, not hours.

## 5. Step C (third commit): sitemap + robots

### 5.1 `www/sitemap.php`

- Builds URLs from the two PHP lists (so it can never drift from routing):
  `$availLangsList` × (`/` home + `pfgListedCalculators()` + `mcp`) + `/policy.php`
  → 13 × 13 + 1 = **170 URLs**, all on `pfgCanonicalOrigin()`.
  `PFG_UNLISTED_CALCULATORS` entries are deliberately excluded (a beta handed to testers by
  direct link should not surface through the sitemap). `$availLangsList` comes from
  requiring `langs.php`, which also runs its redirect logic — harmless for `/sitemap.xml`
  (no language prefix → no redirect); note it in a comment.
- Plain `<urlset>` with `<loc>` only (no `lastmod` per D4, no `xhtml:link` — the on-page
  hreflang from step A is the authoritative language mapping; duplicating it here is optional
  later).
- `Content-Type: application/xml; charset=utf-8`; output escaped (`htmlspecialchars`) although
  every input is from constant lists.
- Under `php -S` the file is directly reachable as `/sitemap.php`; add the `/sitemap.xml`
  mapping to `scripts/dev-router.php` next to the existing calculator-rewrite emulation so
  local e2e can test the real URL.

### 5.2 Wiring

- `www/.htaccess`: `RewriteRule ^sitemap\.xml$ sitemap.php [L]` before the `\w\w/` catch-all.
  (The `<Files ~ ".(tpl|cron.php|inc.php)$">` deny does not cover `sitemap.php`.)
- `www/robots.txt`: keep `Disallow:` open and append
  `Sitemap: https://proxyforgame.com/sitemap.xml`.
- `deploy/pfg-sync` smoke(): add `/sitemap.xml` (expects 200, no redirect off the base — the
  existing loop already does exactly that: it follows redirects and checks the final host)
  and one expeditions URL-param path `/ru/expeditions?u=1&d=ru` guarding the §3 regression
  from the server side. **Ship these in a separate follow-up commit after step C is live,
  not in step C itself.** The smoke is deliberately rollback-compatible (`deploy/README.md`:
  the old `.php` paths "keep the check valid for a rollback to a commit from before the short
  addresses"): on a release without the sitemap `/sitemap.xml` is 404, on a release without
  the §3 fix the expeditions URL is 500 — a flip-back re-smoke would fail ("flip back is also
  unhealthy") and turn an auto-rollback into a hard fail. Once step C is the deployed
  baseline, the previous release for any later deploy contains both, and the paths are safe
  to add. Update the README's "fetches five URLs" list with them in that follow-up.
- **Host steps around the smoke and the redirect** (none of these ships with a push):
  - `$SMOKE_BASE` lives in `/etc/pfg-sync.conf` on the host, not in the repo. **Pre-flight
    before pushing commit 2**: audit it; if it points at `.net` (or `www.`), flip it to
    `https://proxyforgame.com` first — otherwise commit 2's own deploy smokes a redirect off
    the base and flips back.
  - `pfg-sync` is installed in `/usr/local/bin` and does **not** self-update
    (`deploy/README.md`); reinstall the copy by hand when the smoke follow-up lands.
  - Create the cache dir (§3.2): `mkdir -p /var/www/pfg-shared/cache`, owned by `www-data`;
    until then the code falls back to `/tmp`. Record it in the runbook.

### 5.3 Verification & GSC actions (manual, after deploy)

- `curl https://proxyforgame.com/sitemap.xml` → 200 + valid XML; validate against the schema
  (xmllint or an online validator).
- In Search Console (property `sc-domain:proxyforgame.com`): **Файлы Sitemap** → submit
  `https://proxyforgame.com/sitemap.xml`.
- Use "Проверить исправление" on the 5xx group after the step-B deploy; on the 404 group no
  action (they expire naturally).
- If a `proxyforgame.net` GSC property exists, the D1 301s will drain it; optionally verify
  the moved-site signal by keeping it registered for a while.

## 6. Commit sequence, changelog, gates

A push to `main` is a release (CLAUDE.md), so ship independently-verifiable pieces, smallest
first:

1. `fix(expeditions): stop the server-data cache fatal on a live universe` — §3.
   Changelog bullet under `[Unreleased]`, `<!-- site -->`: the URL-driven shared links of the
   expeditions calculator currently 500 — that is user-visible
   (wording per `changelog` skill, RU release text needs the user's sign-off).
2. `feat(shared): canonical URLs, hreflang and one canonical host` — §4. Bullet: no visible
   text changes, but the site's URLs consolidate (www/.net now redirect) — user-visible in the
   address bar; decide `<!-- site -->` per `changelog` skill at commit time.
3. `feat(shared): sitemap for all locales and pages` — §5. Bullet per `changelog` skill.
4. `chore(deploy): smoke the sitemap and the URL-driven expeditions` — the §5.2 smoke paths,
   **only after commit 3 is verified live** (the rollback floor, §5.2). No changelog bullet
   (`chore`), plus the README smoke-list update.

A push is a release: it happens after the user's go-ahead, and the RU release text of any
`<!-- site -->` bullet needs the user's explicit approval first (`changelog` skill). Gates
each time: scoped runs per `docs/test-scope.md` (all three touch shared files —
`h_functions.php`/templates/`.htaccess` — so **full `make test`** and `make check` before each
push), Sonar only after the push. Post-deploy: §3.3/§4.4/§5.3 checks against the live host.

## 7. Out of scope

- The 110 historical 404s (`/contributors`, dropped-locale pages): left to age out; a 410
  mapping table is a separate small change if the crawl stats ever demand it.
- The 285 "Redirected page" entries: correct behavior, they age out once the sitemap +
  canonicals re-point Google's queue; nothing to fix in code.
- Vhost-level `/mcp` redirect on the alias hosts (host config, not repo; §2 D1 caveat).
- Yandex.Metrika / Bing counterparts.
- Rich results, structured data, og: tags — separate topic.

## 8. Risks

| Risk | Mitigation |
|---|---|
| D1 301 of `.net` surprises users/links that hard-code it | Redirect is instant and total for the site paths; only `/mcp` on `.net` keeps serving content (advertised URL was always `.com`) |
| The smoke's `$SMOKE_BASE` points at a host being redirected → smoke starts "redirecting off base" | Host-config pre-flight before commit 2 (§5.2); smoke failures mail via `pfg-notify` and the sync refuses a bad release |
| D1 301 loses `.net`/`www.` visitor state (host-only cookies, per-origin localStorage) | Accepted cost (§2); said honestly in commit 2's changelog bullet; no cross-origin migration |
| Watchdog alarms on the redirected `.net` twice an hour | `watchdog.sh` updated in the same commit as the redirect (§4.1) |
| Smoke additions break the flip-back re-smoke on older releases | Ship them as a follow-up commit once step C is the deployed baseline (§5.2) |
| `pfg-sync`'s installed copy drifts from the repo edit | Manual reinstall with the smoke follow-up; `pfg-sync` reports the drift itself (§5.2) |
| Cache dir missing on the host | Silent `/tmp` fallback keeps the page alive; runbook step creates it (§3.2) |
| hreflang cluster mislabels `en`/`us` | `getLangAttr()` stays the single mapping (step A refactors it to consume `pfgLangAttrs()`), and `seo.spec.js` pins the two tags |
| Expeditions prefill depends on live Gameforge data | The rewrite makes upstream failure a silent fallback (page 200, manual inputs), which is exactly today's behavior for dead universes; the new Playwright case asserts only "never 5xx" |
| `.htaccess` edit breaks Apache parsing on the host | `<IfModule mod_rewrite.c>` is already globally on (`deploy/README.md` lists `mod_rewrite` required); smoke fails loudly on any 500; rollback is a `pfg-sync` flip-back |

## 9. Key files

| File | Change |
|------|--------|
| `www/ogame/calc/h_functions.php` | rewrite `refreshServerDataCache`/`getServerData` (local cache, one fetch, no fatal, input validation) |
| `www/ogame/calc/h_abox.php` | drop `urExists()` (its only caller disappears) |
| `www/ogame/calc/expeditions.php` | TTL comment; keep `getServerData($strUni, $strDomain, 90)` contract |
| `www/seo.inc.php` | **new** — canonical origin, `pfgLangAttrs()`, `renderSeoHead()` |
| `www/langs.php` | `getLangAttr()` consumes `pfgLangAttrs()` |
| `www/ogame/calc/*.tpl`, `www/index.tpl`, `www/assistants.tpl` | one `renderSeoHead()` include in each head (`__DIR__`-based) |
| `www/policy.php` | inline canonical link; `.net` → `.com` wording (lines 19, 23, 29) |
| `www/assistants.php`, `www/ogame/calc/profiles.tpl` | use `pfgCanonicalOrigin()`; profiles keeps its `isPublicHost()` condition |
| `www/index.php` | `Vary: Accept-Language` on the prefix-less home |
| `www/.htaccess` | host-normalization rule + `sitemap.xml` rewrite |
| `www/sitemap.php` | **new** — dynamic sitemap (170 URLs) |
| `www/robots.txt` | `Sitemap:` line |
| `scripts/dev-router.php` | `/sitemap.xml` mapping for local runs |
| `deploy/watchdog.sh` | alias hosts: expect the 301 to the canonical host; keep the `.net` cert check |
| `deploy/pfg-sync` | smoke paths in a **follow-up commit** (§5.2); host-side: reinstall + `$SMOKE_BASE` pre-flight |
| `deploy/README.md` | post-deploy curl checks for the 301s; `.com`-is-canonical note; cache-dir runbook step; smoke-list update with the follow-up |
| `playwright-tests/tests/seo.spec.js` | **new** — canonical/hreflang/sitemap assertions |
| `playwright-tests/tests/expeditions.spec.js` | URL-driven case: never 5xx |
| `CHANGELOG.md` | bullets for commits 1–3 (`changelog` skill) |
