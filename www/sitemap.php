<?php
declare(strict_types=1);
// The XML sitemap: every locale of every listed page, under the one canonical
// origin. Built from the same PHP lists the routing uses (PFG_CALCULATORS and
// PFG_PAGES neighbors in routes.inc.php, PFG_AVAIL_LANGS in langs.php), so it
// cannot drift from what the site actually serves. Wired at /sitemap.xml by
// www/.htaccess on Apache and scripts/dev-router.php under the built-in
// server, and advertised by www/robots.txt.
//
// langs.php is required for its locale list, and its include also runs the
// language-correction redirect - harmless here: /sitemap.xml carries no
// language prefix, so $uriLang stays empty and the redirect branch is never
// taken.

require_once __DIR__ . '/langs.php';
require_once __DIR__ . '/routes.inc.php';
require_once __DIR__ . '/seo.inc.php';

// The pages, as prefix-less paths: the home, the listed calculators, the
// assistants page (/mcp). PFG_UNLISTED_CALCULATORS is deliberately skipped -
// a beta handed to testers by direct link has no business in the sitemap.
$seoPaths = array_merge(
    array('/'),
    array_map(static fn ($calc): string => '/' . $calc, pfgListedCalculators()),
    array_map(static fn ($page): string => '/' . $page, array_keys(PFG_PAGES)),
);

// The policy page is English-only and prefix-less, so it stands outside the
// locale x calculator grid (13 x 13 + 1 = 170 URLs).
$policyPath = '/policy.php';

// No lastmod: there is no honest per-page timestamp behind a locale JSON plus
// code, and a fake one is worse than none. The on-page hreflang clusters from
// renderSeoHead() are the authoritative language mapping, so <loc> only here.
$origin = pfgCanonicalOrigin();

header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

foreach ($seoPaths as $path) {
    // The home keeps the trailing slash the localized URL is served on; the
    // calculator paths carry none, as canonicalCalcPath() redirects it away.
    $suffix = $path === '/' ? '/' : $path;
    foreach (array_keys(PFG_AVAIL_LANGS) as $code) {
        $loc = htmlspecialchars($origin . '/' . $code . $suffix, ENT_QUOTES, 'UTF-8');
        echo "  <url><loc>{$loc}</loc></url>\n";
    }
}

$loc = htmlspecialchars($origin . $policyPath, ENT_QUOTES, 'UTF-8');
echo "  <url><loc>{$loc}</loc></url>\n";

echo '</urlset>' . "\n";
