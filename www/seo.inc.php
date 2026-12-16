<?php
declare(strict_types=1);
// What the site tells search engines about its URLs: the one canonical host,
// the language-code map, and the canonical/hreflang links every page emits
// into its <head>. Wired by renderSeoHead() in the thirteen templates, right
// after their meta block.

/**
 * The one host the site answers on. Its public aliases (www. and .net) 301
 * here - the normalization rule at the top of www/.htaccess - so canonical
 * URLs, hreflang alternates, profile share links, the assistants page's MCP
 * address and the sitemap all build on this origin no matter which name
 * served the request.
 */
function pfgCanonicalOrigin(): string {
    return 'https://proxyforgame.com';
}

/**
 * The BCP 47 tag for every URL language code. The codes 'en' and 'us' are not
 * valid standalone language tags, so they carry the variant subtag their locale
 * speaks - British for the plain prefix, American for 'us'; every other code
 * already is its tag. langs.php's getLangAttr() and this file's hreflang
 * alternates share this one list, so the two can never disagree.
 *
 * @return array<string, string>
 */
function pfgLangAttrs(): array {
    return [
        'en' => 'en-GB',
        'us' => 'en-US',
        'ru' => 'ru',
        'de' => 'de',
        'pl' => 'pl',
        'es' => 'es',
        'fr' => 'fr',
        'it' => 'it',
        'nl' => 'nl',
        'sk' => 'sk',
        'tr' => 'tr',
        'pt' => 'pt',
        'bs' => 'bs',
    ];
}

/**
 * Emits the canonical URL and the hreflang cluster of one page. $path is the
 * page's path WITHOUT the language prefix - exactly what canonicalCalcPath()
 * returns and what the controllers hand on as $currUrl: '/' for the home,
 * '/expeditions', '/mcp'. The query string is dropped by construction: the
 * parameterized spellings of a page (the expeditions `?u=&d=` API first of
 * all) are the same content, and the bare localized URL is the one that says
 * so to the crawlers.
 *
 * The caller must have included langs.php - its PFG_AVAIL_LANGS is the locale
 * list and getLang() the page's own tongue, so no template has to thread
 * either through.
 */
function renderSeoHead(string $path, ?string $selfLang = null): void {
    if ($selfLang === null) {
        $selfLang = getLang();
    }
    $attrs = pfgLangAttrs();
    $origin = pfgCanonicalOrigin();
    // The home carries the trailing slash its /<lang> form 301s to
    // (www/.htaccess); calculator paths carry none, because the controllers
    // redirect that spelling away (canonicalCalcPath()).
    $suffix = $path === '/' ? '/' : $path;

    // Self-referencing on the localized URL. The prefix-less home is the
    // deliberate exception: it canonicalizes to the localized page rather
    // than to itself, consolidating the two spellings of the landing page.
    $self = $origin . '/' . $selfLang . $suffix;
    echo '  <link rel="canonical" href="'
        . htmlspecialchars($self, ENT_QUOTES, 'UTF-8') . '">' . "\n";

    // One alternate per locale - the page's own language included, so the
    // cluster is complete whatever the crawler entered through.
    foreach (array_keys(PFG_AVAIL_LANGS) as $code) {
        $tag = $attrs[$code] ?? $code;
        $href = $origin . '/' . $code . $suffix;
        echo '  <link rel="alternate" hreflang="'
            . htmlspecialchars($tag, ENT_QUOTES, 'UTF-8')
            . '" href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '">' . "\n";
    }

    // x-default: the prefix-less URL, which serves the Accept-Language
    // negotiated page (index.php sends Vary: Accept-Language for it).
    echo '  <link rel="alternate" hreflang="x-default" href="'
        . htmlspecialchars($origin . $suffix, ENT_QUOTES, 'UTF-8') . '">' . "\n";
}
