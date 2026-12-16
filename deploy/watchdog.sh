#!/bin/bash
#
# Checks the site from outside and fails if it is not serving, has fallen
# behind the newest green commit, or has a cron job that stopped running.
#
#   deploy/watchdog.sh                    check every public name
#   deploy/watchdog.sh proxyforgame.com   check one of them
#
# Run on a schedule by .github/workflows/watchdog.yml, and by hand from
# anywhere with curl, node and gh. Everything it looks at is public: the site
# itself and `ajax.php?service=health`, which reports the deployed commit and
# the last run of each cron job. Nothing here needs a key to either host,
# which is the point - a watchdog holding root on the machine it watches is a
# worse problem than the one it solves.
#
# One host serves the site: proxyforgame.com is canonical and every other
# name in SITE_NAMES 301s to it (www/.htaccess), so an alias is verified
# through its redirect - the content behind it is the canonical host's, which
# the run checks there. Full certificate verification and the expiry watch
# still run per name: a certificate that stopped renewing on an alias would
# silently kill its redirect. The certificates renew themselves, so one that
# gets close to expiry means renewal broke, and that fails the run while there
# is still time to fix it.
#
set -uo pipefail

# Keep in step with PFG_PUBLIC_HOSTS in www/hosts.inc.php. The canonical name
# is the target of the .htaccess host normalization - aliases answer 301.
SITE_NAMES=(proxyforgame.net proxyforgame.com)
CANONICAL_NAME="proxyforgame.com"

REPO="${GITHUB_REPOSITORY:-Ogeeon/proxyforgame}"
CI_WORKFLOW="playwright.yml"   # file name, not display name - the workflow is called "CI"

# A daily job is late once a day and a bit has passed; the slack absorbs a slow
# run and a host whose clock drifts.
MAX_AGE=93600
# The host deploys on a webhook and reconciles on a five-minute timer, so a
# target that only just went green is not yet anybody's fault.
DEPLOY_GRACE=900
# Certbot renews 30 days ahead, so a certificate under this has missed two weeks
# of daily attempts.
CERT_MIN_DAYS=14
# OS patching: apt runs daily, so a stamp older than three days means the timer
# stopped or the run keeps failing. A reboot flag is normal right after an
# update; one a week old means nobody acted on it.
PATCH_MAX_AGE=259200
REBOOT_MAX_AGE=604800
# The MCP server at /mcp. Until it is set up on the host (deploy/README.md, "The
# MCP server") Apache answers that path with a 404, which only warns; once it
# is, set the repository variable PFG_MCP_REQUIRED=1 and a missing endpoint fails.
MCP_REQUIRED="${PFG_MCP_REQUIRED:-0}"

# The pinned PHP major.minor - the host's, and the one CI installs (ADR-0003).
# The site must serve exactly this. Empty if the file cannot be read, and the
# check then only warns.
PINNED_PHP=$(tr -d ' \t\r\n' < "$(dirname "$0")/../.php-version" 2>/dev/null || true)

# The curl write-out that prints just the HTTP status of the answer.
HTTP_CODE_FORMAT='%{http_code}'

FAILED=0
fail() { printf '  FAIL %s\n' "$*"; FAILED=1; return 0; }
ok()   { printf '  ok   %s\n' "$*"; return 0; }
warn() { printf '  warn %s\n' "$*"; return 0; }

for tool in curl node sha256sum; do
  command -v "$tool" >/dev/null || { echo "watchdog: $tool is required" >&2; exit 2; }
done

# JSON is read with node rather than jq: node is already a hard dependency of
# this repository, jq is not installed on every machine someone might run this
# from, and the runner has both. Each helper prints plain lines for the shell
# and exits non-zero when the document is not what it should be.
read_health() {
  local file="$1"
  node -e '
    const fs = require("fs");
    let d;
    try { d = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(1); }
    console.log("commit " + (d.commit || ""));
    console.log("php " + (d.php || ""));
    console.log("webhook " + (d.webhook || ""));
    for (const [name, job] of Object.entries(d.jobs || {})) {
      console.log("job " + name + " " + job.ageSeconds + " " + job.status);
    }
    const p = d.patching;
    const age = v => (v === null || v === undefined) ? "none" : v;
    console.log(p ? "patching " + age(p.updateAgeSeconds) + " " + age(p.upgradeAgeSeconds) + " " + age(p.rebootRequiredAgeSeconds) : "patching off");
  ' "$file"
  return $?
}

# The newest successful push-run in a runs document - by updated_at, not by the
# order GitHub happens to return, which for this endpoint is not guaranteed and
# has served a six-month-old run as "newest" before now.
read_newest_green() {
  local file="$1"
  node -e '
    const fs = require("fs");
    let d;
    try { d = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(1); }
    const runs = (d.workflow_runs || [])
      .filter(r => r.conclusion === "success")
      .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
    if (!runs.length) process.exit(1);
    console.log(runs[0].head_sha + " " + runs[0].updated_at);
  ' "$file"
  return $?
}

# The serverInfo.version of an MCP initialize answer, e.g. 1.0.0+3f2c1ab09d4e.
read_mcp_version() {
  local file="$1"
  node -e '
    const fs = require("fs");
    let d;
    try { d = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(1); }
    const v = d && d.result && d.result.serverInfo && d.result.serverInfo.version;
    if (!v) process.exit(1);
    console.log(v);
  ' "$file"
  return $?
}

# The commit ids of main, newest first, one per line.
read_commit_list() {
  local file="$1"
  node -e '
    const fs = require("fs");
    let d;
    try { d = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(1); }
    for (const c of (Array.isArray(d) ? d : [])) console.log(c.sha);
  ' "$file"
  return $?
}

# Prints "<sha> <updated_at>" if a push run of CI concluded successfully for
# exactly $1, nothing otherwise. head_sha is an exact filter - no ordering to
# trip over.
green_run_for() {
  local sha="$1" json
  json=$(mktemp)
  gh api "repos/$REPO/actions/workflows/$CI_WORKFLOW/runs?head_sha=$sha&event=push&status=success&per_page=1" \
    > "$json" 2>/dev/null || { rm -f "$json"; return 1; }
  read_newest_green "$json" || { rm -f "$json"; return 1; }
  rm -f "$json"
}

# ---------------------------------------------------------------------------
# What the site should be running: the newest commit of main whose CI passed.
# Comparing against the tip of main instead would cry every time a push is
# still building, and every time main is red.
#
# Resolved the same way pfg-sync resolves its deploy target: the tip of main if
# its CI has gone green, else the newest ancestor that has, walking the commit
# list and never further than MAX_WALK. Asking the runs endpoint for "the
# newest successful run" directly is what a stale answer once turned into a
# false alarm.
# ---------------------------------------------------------------------------
MAX_WALK=20
TARGET=""
TARGET_AGE=""
if command -v gh >/dev/null; then
  LIST_JSON=$(mktemp)
  gh api "repos/$REPO/commits?sha=main&per_page=$MAX_WALK" > "$LIST_JSON" 2>/dev/null || true
  NEWEST=""
  while read -r sha; do
    [[ -n "$sha" ]] || continue
    # Asked twice before a "no" counts: the runs endpoint now and then reports
    # no successful run for a commit that has one, and a single such answer for
    # the tip once failed the run with the site correctly on it (2026-10-05).
    NEWEST=$(green_run_for "$sha" || green_run_for "$sha" || true)
    [[ -n "$NEWEST" ]] && break
  done <<< "$(read_commit_list "$LIST_JSON" || true)"
  rm -f "$LIST_JSON"
  if [[ -n "$NEWEST" ]]; then
    TARGET=${NEWEST%% *}
    TARGET_AGE=$(( $(date -u +%s) - $(date -u -d "${NEWEST#* }" +%s) ))
  fi
fi
if [[ -n "$TARGET" ]]; then
  echo "Target commit: ${TARGET:0:7} (green ${TARGET_AGE:-?}s ago)"
else
  echo "Target commit: unknown - the deployed commit will be reported, not checked"
fi

# ---------------------------------------------------------------------------
# An alias of the canonical host: check_redirect <label> <alias-base>
# <canonical-base>. Each site path must answer 301 to the same path on the
# canonical origin - not a 200 (that would mean the normalization stopped
# applying and the alias serves a content duplicate again). What is served
# behind the redirect is exactly what the canonical name is checked for, so
# the content walk does not run twice.
# ---------------------------------------------------------------------------
check_redirect() {
  local label="$1" alias_base="$2" canonical="$3"

  printf '\n%s (redirects to %s)\n' "$label" "$canonical"

  local result code location
  for path in "/" "/ru/"; do
    result=$(curl -s --max-time 20 -o /dev/null -w '%{http_code} %{redirect_url}' \
      "$alias_base$path" || true)
    code=${result%% *}
    location=${result#* }
    if [[ "$code" != 301 ]]; then
      fail "$path answered $code - expected a 301 to $canonical$path"
    elif [[ "$location" != "$canonical$path" ]]; then
      fail "$path 301s to $location - expected $canonical$path"
    else
      ok "$path 301 -> $location"
    fi
  done
}

# ---------------------------------------------------------------------------
# The site under one name.
#   check_host <label> <base-url> [curl args...]
# ---------------------------------------------------------------------------
check_host() {
  local label="$1" base="$2"; shift 2
  local curl_args=("$@")

  printf '\n%s (%s)\n' "$label" "$base"

  local body code size
  for path in "/" "/ru/"; do
    body=$(mktemp)
    code=$(curl -s --max-time 20 "${curl_args[@]}" -o "$body" -w "$HTTP_CODE_FORMAT" "$base$path" || true)
    code=${code:-000}
    size=$(wc -c < "$body"); rm -f "$body"
    if [[ "$code" = 200 ]] && [[ "$size" -gt 1000 ]]; then
      ok "$path ($code, ${size}b)"
    else
      fail "$path answered $code, ${size}b"
    fi
  done

  # The one call that proves .env survived the deploy and MySQL is answering.
  body=$(mktemp)
  code=$(curl -s --max-time 20 "${curl_args[@]}" -o "$body" -w "$HTTP_CODE_FORMAT" \
    "$base/ajax.php?service=populatedSystems&country=ru&universe=268" || true)
  code=${code:-000}
  if grep -q '"populatedSystems"' "$body"; then
    ok "ajax populatedSystems ($code)"
  else
    fail "ajax populatedSystems answered $code without the expected body"
  fi
  rm -f "$body"

  # ---- the health report ----
  body=$(mktemp)
  code=$(curl -s --max-time 20 "${curl_args[@]}" -o "$body" -w "$HTTP_CODE_FORMAT" \
    "$base/ajax.php?service=health" || true)
  code=${code:-000}
  local health
  health=$(read_health "$body")
  rm -f "$body"
  if [[ "$code" != 200 ]] || [[ -z "$health" ]]; then
    fail "ajax health answered $code and no usable JSON"
    return
  fi

  local deployed
  deployed=$(echo "$health" | sed -n 's/^commit //p')
  if [[ -z "$deployed" ]]; then
    fail "health reports no deployed commit - is .git readable?"
  elif [[ -z "$TARGET" ]]; then
    warn "deployed ${deployed:0:7}, nothing to compare it against"
  elif [[ "$deployed" = "$TARGET" ]]; then
    ok "deployed ${deployed:0:7}"
  elif [[ -n "$TARGET_AGE" ]] && [[ "$TARGET_AGE" -lt "$DEPLOY_GRACE" ]]; then
    warn "deployed ${deployed:0:7}, target ${TARGET:0:7} went green ${TARGET_AGE}s ago - still within grace"
  else
    fail "deployed ${deployed:0:7} but the newest green commit is ${TARGET:0:7}"
  fi

  # ---- the PHP version ----
  # Held to .php-version exactly - it is the pin, and CI installs the same.
  local php_ver
  php_ver=$(echo "$health" | sed -n 's/^php //p')
  if [[ -z "$PINNED_PHP" ]]; then
    warn "no .php-version to check the PHP against (reported ${php_ver:-none})"
  elif [[ -z "$php_ver" ]]; then
    fail "health reports no PHP version"
  elif [[ "$php_ver" = "$PINNED_PHP" ]]; then
    ok "PHP $php_ver"
  else
    fail "PHP $php_ver, but .php-version pins $PINNED_PHP - CI and the site move together"
  fi

  # ---- the GitHub receiver ----
  # webhook.php is served from the webhooks vhost's document root, outside the
  # checkout, so a deploy updates deploy/webhook.php and leaves the running copy
  # untouched. Nothing warned when a change to the receiver was never installed.
  # Health publishes the digest of what is actually running; compare it against
  # the repository's copy AT THE COMMIT THAT HOST SAYS IS DEPLOYED, not at the
  # tip - during a rollback those differ, and comparing against the tip would
  # report drift on a host that is exactly right.
  local live_hash want_hash
  live_hash=$(echo "$health" | sed -n 's/^webhook //p')
  if [[ -z "$live_hash" ]]; then
    fail "health reports no webhook digest - set WEBHOOK_FILE in the checkout's .env"
  elif [[ -z "$deployed" ]]; then
    warn "webhook digest ${live_hash:0:12}, but no deployed commit to compare it against"
  elif ! want_hash=$(git show "$deployed:deploy/webhook.php" 2>/dev/null | sha256sum | cut -d' ' -f1) \
    || [[ -z "$want_hash" ]]; then
    warn "cannot read deploy/webhook.php at ${deployed:0:7} - is the checkout shallow?"
  elif [[ "$live_hash" = "$want_hash" ]]; then
    ok "webhook.php matches ${deployed:0:7}"
  else
    fail "webhook.php has drifted: serving ${live_hash:0:12}, ${deployed:0:7} has ${want_hash:0:12} - reinstall it (deploy/README.md)"
  fi

  # ---- the MCP server ----
  # One initialize call, the first thing any client sends. The version carries
  # the commit the server loaded at start, so a server that missed its restart
  # after a deploy shows up as running a different commit from the site.
  body=$(mktemp)
  code=$(curl -s --max-time 20 "${curl_args[@]}" -o "$body" -w "$HTTP_CODE_FORMAT" \
    -X POST -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
    --data '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"pfg-watchdog","version":"1"}}}' \
    "$base/mcp" || true)
  code=${code:-000}
  local mcp_ver mcp_commit
  mcp_ver=$(read_mcp_version "$body" || true)
  rm -f "$body"
  mcp_commit=${mcp_ver#*+}
  [[ "$mcp_commit" = "$mcp_ver" ]] && mcp_commit=""
  if [[ -z "$mcp_ver" ]]; then
    if [[ "$code" = 404 && "$MCP_REQUIRED" != 1 ]]; then
      warn "no MCP endpoint at /mcp (404) - not set up on this host yet"
    else
      fail "MCP /mcp answered $code without an initialize result"
    fi
  elif [[ -z "$deployed" || -z "$mcp_commit" ]]; then
    warn "MCP $mcp_ver, no commit to compare"
  elif [[ "${deployed:0:${#mcp_commit}}" = "$mcp_commit" ]]; then
    ok "MCP $mcp_ver"
  else
    fail "MCP runs ${mcp_commit:0:7} but the site is on ${deployed:0:7} - did pfg-mcp-restart.path fire?"
  fi

  # ---- the cron jobs ----
  local jobs
  jobs=$(echo "$health" | sed -n 's/^job //p')
  if [[ -z "$jobs" ]]; then
    fail "health reports no cron job at all - is pfg-cron-run wired into the crontab?"
  fi
  while read -r job age status; do
    [[ -n "$job" ]] || continue
    if [[ "$status" != "0" ]]; then
      fail "$job last exited $status"
    # [[ -gt ]] and $(( )) evaluate their operands as arithmetic, so a value
    # off the network is checked to be a plain number before either sees it.
    elif ! [[ "$age" =~ ^[0-9]+$ ]]; then
      fail "$job reports no usable age ($age)"
    elif [[ "$age" -gt "$MAX_AGE" ]]; then
      fail "$job last finished $((age / 3600))h ago, over the ${MAX_AGE}s limit"
    else
      ok "$job ran $((age / 3600))h ago"
    fi
  done <<< "$jobs"

  # ---- OS patching ----
  local patching update_age upgrade_age reboot_age
  patching=$(echo "$health" | sed -n 's/^patching //p')
  if [[ "$patching" = off ]]; then
    warn "health reports no patching state - set PATCH_STAMP_DIR in the checkout's .env"
  else
    read -r update_age upgrade_age reboot_age <<< "$patching"
    check_patch_age "apt update" "$update_age"
    check_patch_age "unattended-upgrade" "$upgrade_age"
    if [[ "$reboot_age" = none ]]; then
      ok "no reboot pending"
    elif ! [[ "$reboot_age" =~ ^[0-9]+$ ]]; then
      fail "reboot flag reports no usable age ($reboot_age)"
    elif [[ "$reboot_age" -gt "$REBOOT_MAX_AGE" ]]; then
      fail "reboot pending for $((reboot_age / 86400)) days - schedule one (deploy/README.md, OS patching)"
    else
      ok "reboot pending for $((reboot_age / 3600))h"
    fi
  fi
}

# check_patch_age <label> <age|none>: one apt stamp must be recent.
check_patch_age() {
  local label="$1" age="$2"
  if [[ "$age" = none ]]; then
    fail "$label has never run - are apt-daily*.timer enabled?"
  elif ! [[ "$age" =~ ^[0-9]+$ ]]; then
    fail "$label reports no usable age ($age)"
  elif [[ "$age" -gt "$PATCH_MAX_AGE" ]]; then
    fail "$label last ran $((age / 86400)) days ago, over the $((PATCH_MAX_AGE / 86400))-day limit - are apt-daily*.timer enabled?"
  else
    ok "$label ran $((age / 3600))h ago"
  fi
}

# ---------------------------------------------------------------------------
# Certificate expiry. An expired or mismatched certificate already fails
# check_host, which verifies it; this catches a renewal that stopped while the
# old certificate is still valid.
# ---------------------------------------------------------------------------
check_cert() {
  local label="$1" host="$2"
  command -v openssl >/dev/null || return 0
  local end days
  end=$(echo | openssl s_client -connect "$host:443" -servername "$host" 2>/dev/null \
        | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
  [[ -n "$end" ]] || { warn "$label certificate: could not be read"; return 0; }
  days=$(( ( $(date -u -d "$end" +%s) - $(date -u +%s) ) / 86400 ))
  if [[ "$days" -lt "$CERT_MIN_DAYS" ]]; then
    fail "$label certificate expires in $days days ($end) - is certbot renewing?"
  else
    ok "$label certificate has $days days left"
  fi
}

if [[ "$#" -gt 0 ]]; then
  SITE_NAMES=("$@")
fi

for name in "${SITE_NAMES[@]}"; do
  if [[ "$name" = "$CANONICAL_NAME" ]]; then
    check_host "$name" "https://$name"
  else
    check_redirect "$name" "https://$name" "https://$CANONICAL_NAME"
  fi
  check_cert "$name" "$name"
done

echo
if [[ "$FAILED" = 0 ]]; then
  echo "All checks passed."
else
  echo "Something is wrong above."
fi
exit "$FAILED"
