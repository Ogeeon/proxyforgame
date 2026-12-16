import { test, expect } from './base';

// Canonical URLs and hreflang clusters: renderSeoHead() in www/seo.inc.php,
// included by every one of the thirteen templates (the shared-module case from
// docs/test-scope.md - the SEO head spans the whole site, like routes.spec.js
// spans the routing). The canonical origin is the production constant, NOT the
// requested URL's origin: this suite runs against http://pfg.wmp or
// http://localhost:8000, where the .htaccess host normalization is not even in
// play (Apache-only), so only the emitted links can be checked.

const CANONICAL_ORIGIN = 'https://proxyforgame.com';

// The URL codes in the order of $availLangsList (www/langs.php).
const LANGS = ['en', 'us', 'ru', 'de', 'pl', 'es', 'fr', 'it', 'nl', 'sk', 'tr', 'pt', 'bs'];

// The codes that are not BCP 47 tags, pinned against pfgLangAttrs(): a crawler
// told "en" about the British page loses the variant distinction the site
// itself draws between en and us.
const LANG_TAGS = { en: 'en-GB', us: 'en-US' };

const CALCULATORS = ['costs', 'expeditions', 'flight', 'graviton', 'lfcosts', 'moon',
    'production', 'queue', 'scrap', 'terraformer', 'trade'];

/**
 * The canonical/hreflang links out of rendered markup - the tags are static,
 * no script touches them, so the API context reads the same head a browser does.
 * @param {string} html
 */
function seoLinks(html) {
    return {
        canonical: [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]),
        alternates: [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
            .map((m) => ({ hreflang: m[1], href: m[2] })),
    };
}

/** The full expected cluster of one prefix-less path: 13 locales + x-default, in emit order. */
function expectedAlternates(path) {
    // $path is the spelling without the language prefix - '/' for the home,
    // '/mcp' for the assistants page - exactly what renderSeoHead() takes.
    const suffix = path === '/' ? '/' : path;
    return [
        ...LANGS.map((code) => ({
            hreflang: LANG_TAGS[code] ?? code,
            href: `${CANONICAL_ORIGIN}/${code}${suffix}`,
        })),
        { hreflang: 'x-default', href: `${CANONICAL_ORIGIN}${suffix}` },
    ];
}

test.describe('canonical URLs and hreflang', () => {
    // Home, the eleven listed calculators and the assistants page, under one
    // locale: exactly one canonical, equal to the requested path minus any
    // query, and a complete 13+1 alternate set.
    for (const path of ['/', ...CALCULATORS.map((c) => `/${c}`), '/mcp']) {
        const url = path === '/' ? '/ru/' : `/ru${path}`;
        test(`${url} carries its own canonical and cluster`, async ({ request }) => {
            const response = await request.get(url);
            expect(response.status()).toBe(200);
            const { canonical, alternates } = seoLinks(await response.text());
            expect(canonical).toEqual([`${CANONICAL_ORIGIN}${url}`]);
            expect(alternates).toEqual(expectedAlternates(path));
        });
    }

    test('a parameterized shared link canonicalizes to the bare page', async ({ request }) => {
        // The duplicate cluster GSC counted: the same expeditions page under
        // ?u=1&d=ru declares one URL, the query-free one.
        const response = await request.get('/ru/expeditions?u=1&d=ru&f=%7B%22x%22%3A1%7D');
        expect(response.status()).toBe(200);
        const { canonical } = seoLinks(await response.text());
        expect(canonical).toEqual([`${CANONICAL_ORIGIN}/ru/expeditions`]);
    });

    test('the prefix-less home canonicalizes to the negotiated locale, not to itself', async ({ request }) => {
        // `/` answers with the Accept-Language page (no redirect), and its
        // canonical is that page's localized URL - x-default points at `/`.
        const response = await request.get('/', { headers: { 'Accept-Language': 'de-DE,de;q=0.9' } });
        expect(response.status()).toBe(200);
        // The negotiation result is also what the caches must key on, or `/`
        // serves one language under every tongue (index.php).
        expect((response.headers()['vary'] || '').toLowerCase()).toContain('accept-language');
        const { canonical, alternates } = seoLinks(await response.text());
        expect(canonical).toEqual([`${CANONICAL_ORIGIN}/de/`]);
        expect(alternates.find((a) => a.hreflang === 'x-default')).toEqual({
            hreflang: 'x-default',
            href: `${CANONICAL_ORIGIN}/`,
        });
    });

    test('policy.php canonicalizes to itself and joins no cluster', async ({ request }) => {
        // English-only and prefix-less (D3): one self-canonical, no alternates.
        const response = await request.get('/policy.php');
        expect(response.status()).toBe(200);
        const { canonical, alternates } = seoLinks(await response.text());
        expect(canonical).toEqual([`${CANONICAL_ORIGIN}/policy.php`]);
        expect(alternates).toEqual([]);
    });
});

// ---------------------------------------------------------------------------
// The sitemap (www/sitemap.php, wired by www/.htaccess and dev-router.php) and
// its advertisement in robots.txt. Added with the sitemap itself.
// ---------------------------------------------------------------------------

test.describe('sitemap and robots', () => {
    test('/sitemap.xml lists every locale of every listed page, on one origin', async ({ request }) => {
        const response = await request.get('/sitemap.xml');
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toContain('application/xml');
        const xml = await response.text();
        const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
        // 13 locales x (home + 11 listed calculators + mcp) + policy.php.
        expect(locs).toHaveLength(170);
        expect(locs.every((u) => u.startsWith(`${CANONICAL_ORIGIN}/`))).toBe(true);
        expect(locs).toContain(`${CANONICAL_ORIGIN}/policy.php`);
        for (const code of LANGS) {
            expect(locs).toContain(`${CANONICAL_ORIGIN}/${code}/`);
            expect(locs).toContain(`${CANONICAL_ORIGIN}/${code}/expeditions`);
            expect(locs).toContain(`${CANONICAL_ORIGIN}/${code}/mcp`);
        }
        // D4: no lastmod - there is no honest per-page timestamp. And the
        // sitemap is the canonical host only: no aliases, no query strings.
        expect(xml).not.toContain('<lastmod>');
        expect(locs.some((u) => u.includes('?'))).toBe(false);
        expect(locs.some((u) => u.includes('proxyforgame.net') || u.includes('www.'))).toBe(false);
    });

    test('robots.txt keeps the site open and points at the sitemap', async ({ request }) => {
        const response = await request.get('/robots.txt');
        expect(response.status()).toBe(200);
        const text = await response.text();
        expect(text).toContain('Disallow:');
        expect(text).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);
    });
});
