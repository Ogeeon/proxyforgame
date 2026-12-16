<?php

// Maps a serverData.xml child tag name to the PHP type its value should be cast to
// when copied into the array returned by getServerData().
const SERVER_DATA_FIELD_CASTS = [
    'name' => 'string',
    'speed' => 'string',
    'speedFleet' => 'string',
    'galaxies' => 'string',
    'systems' => 'string',
    'acs' => 'string',
    'rapidFire' => 'string',
    'defToTF' => 'string',
    'debrisFactor' => 'string',
    'debrisFactorDef' => 'string',
    'repairFactor' => 'string',
    'newbieProtectionLimit' => 'string',
    'newbieProtectionHigh' => 'string',
    'topScore' => 'string',
    'bonusFields' => 'string',
    'donutGalaxy' => 'string',
    'donutSystem' => 'string',
    'wfEnabled' => 'string',
    'wfMinimumRessLost' => 'string',
    'wfMinimumLossPercentage' => 'string',
    'wfBasicPercentageRepairable' => 'string',
    'globalDeuteriumSaveFactor' => 'string',
    'bashlimit' => 'string',
    'probeCargo' => 'string',
    'researchDurationDivisor' => 'int',
    'marketplaceBasicTradeRatioMetal' => 'float',
    'marketplaceBasicTradeRatioCrystal' => 'float',
    'marketplaceBasicTradeRatioDeuterium' => 'float',
    'marketplaceTaxNotSold' => 'float',
    'speedFleetPeaceful' => 'int',
    'speedFleetWar' => 'int',
    'speedFleetHolding' => 'int',
    'deuteriumInDebris' => 'int',
    'fleetIgnoreEmptySystems' => 'int',
];

/** Casts a serverData.xml node value to the type declared for it in SERVER_DATA_FIELD_CASTS. */
function castServerDataValue($value, $type) {
    switch ($type) {
        case 'int':
            return (int) $value;
        case 'float':
            return (float) $value;
        default:
            return (string) $value;
    }
}

/**
 * Parses a serverData.xml body without leaking an E_WARNING per XML error of a
 * rejected body; returns null where the parse failed.
 */
function pfg_parse_server_data(string $body): ?SimpleXMLElement {
    $previous = libxml_use_internal_errors(true);
    $xml = simplexml_load_string($body);
    libxml_clear_errors();
    libxml_use_internal_errors($previous);
    return $xml === false ? null : $xml;
}

/**
 * Where the local serverData.xml copies are cached. The shared directory the
 * deploy keeps across releases (deploy/README.md, "shared .env" row) wins so
 * a per-release cache cannot evaporate on a flip; until it exists - or off
 * the host, on WAMP and CI - the system temp dir stands in, and losing the
 * cache to a reboot costs nothing but one refetch.
 */
function pfg_server_data_cache_dir(): string {
    $shared = '/var/www/pfg-shared/cache';
    if (is_dir($shared) && is_writable($shared)) {
        return $shared;
    }
    return sys_get_temp_dir();
}

/**
 * Returns the XML body of a universe's serverData.xml: the local cache file
 * while it is younger than $minutes, one fresh fetch once it is not. Every
 * failure - unresolvable host, timeout, a non-2xx answer, unparsable XML,
 * an unwritable cache - answers false, never a fatal.
 *
 * The URL is built exactly as loadServerDataXml() in www/api/server-data.inc.php
 * builds it; the construction is the one piece the two must keep equal.
 *
 * This replaced the pre-rewrite cache, whose "cache file" was a remote URL on
 * the dead logserver.net: fopen() there returned false and fwrite(false) threw
 * a TypeError, so every URL-driven live-universe page answered 500.
 */
function refreshServerDataCache(string $strUni, string $strDomain, int $minutes): string|false {
    $cacheFile = pfg_server_data_cache_dir() . '/serverData-' . $strDomain . '-' . $strUni . '.xml';
    // The TTL is in minutes, as getServerData()'s contract names it. (The old
    // body here read `$strTime (24 * 60 * 60)` - a dynamic function call, not
    // a product; it only ever ran because file_exists() is false for URLs.)
    if (is_file($cacheFile) && (time() - filemtime($cacheFile)) < (int) $minutes * 60) {
        $cached = file_get_contents($cacheFile);
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }
    }

    $url = 'https://s' . $strUni . '-' . $strDomain . '.ogame.gameforge.com/api/serverData.xml';
    // One request, no separate existence probe: the old urExists() doubled the
    // round-trips and matched "200 OK" as text, which an HTTP/2 status line
    // never spells. follow_location => 0 is load-bearing: a dead universe
    // answers 302 to the Gameforge lobby, which answers 200 with HTML, and PHP
    // follows redirects by default - without this the 2xx check below would
    // grade every dead universe as alive.
    $context = stream_context_create([
        'http' => [
            'timeout' => 5,
            'follow_location' => 0,
            'ignore_errors' => true,
        ],
    ]);
    // A failed fetch is an expected answer for a dead universe, not a page
    // bug - but the wrapper warns (DNS, timeout) and display_errors is on in
    // development, where that HTML would land inside the page's scripts. The
    // silence mago asks for, scoped to this one call: on failure $body is
    // false and the result is returned as false below.
    set_error_handler(static fn (): bool => true);
    $body = file_get_contents($url, false, $context);
    restore_error_handler();
    if ($body === false || $body === '') {
        return false;
    }
    // $http_response_header belongs to the scope of the fetch above.
    $status = $http_response_header[0] ?? '';
    if (!preg_match('#^HTTP/[\d.]+ 2\d\d\b#', $status)) {
        return false;
    }
    // Second line of defense after the status check: a 200 that is not XML
    // never enters the cache.
    if (pfg_parse_server_data($body) === null) {
        return false;
    }

    // temp + rename, never file_put_contents straight onto the target: a
    // process killed mid-write must not leave a half file that the TTL check
    // would later read as cached data. rename() over an existing target is
    // atomic on the host and replaces on Windows. The random suffix keeps two
    // concurrent fetches from sharing one temp file.
    $tmpFile = $cacheFile . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if (file_put_contents($tmpFile, $body) === false || !rename($tmpFile, $cacheFile)) {
        if (is_file($tmpFile)) {
            unlink($tmpFile);
        }
        return false;
    }

    return $body;
}

/**
 * The settings of one universe for the expeditions page: an array keyed by the
 * tags SERVER_DATA_FIELD_CASTS names, or false when the universe has no
 * readable data - the caller then renders its manual inputs. $strTime is the
 * cache's age budget in MINUTES, the caller in expeditions.php passes 90.
 *
 * Deliberately NOT folded into apiServerData() of www/api/server-data.inc.php:
 * that variant throws ApiError and answers the full field list to the AJAX and
 * MCP consumers; this one must never break a page render, so it stays a
 * tolerant array|false with the page's two fields guaranteed.
 */
function getServerData($strUni, $strDomain, $strTime = 1) {
    // Both values are spliced into a hostname, and killInjection() strips
    // neither dots nor slashes, so only a well-shaped pair may leave: the
    // lowercase Gameforge country codes (stricter than requireUniverse()'s
    // [a-zA-Z]{2,3} on purpose) and a numeric universe. Anything else is an
    // unknown universe - false, with no outbound request at all.
    if (!ctype_digit((string) $strUni) || !preg_match('/^[a-z]{2,3}$/', (string) $strDomain)) {
        return false;
    }

    $body = refreshServerDataCache((string) $strUni, (string) $strDomain, (int) $strTime);
    if ($body === false) {
        return false;
    }

    $xml = pfg_parse_server_data($body);
    if ($xml === null) {
        // Only a cache file corrupted between writes can get this far.
        return false;
    }

    $varReturn = [];
    foreach ($xml->children() as $key => $serverData) {
        if (!array_key_exists($key, SERVER_DATA_FIELD_CASTS)) {
            continue;
        }
        $varReturn[$key] = castServerDataValue((string) $serverData, SERVER_DATA_FIELD_CASTS[$key]);
    }

    // Gameforge omits an element a universe does not publish; the two keys the
    // page reads always exist, defaulted like apiServerData() defaults them.
    $varReturn += ['speed' => '', 'topScore' => ''];

    return $varReturn;
}
