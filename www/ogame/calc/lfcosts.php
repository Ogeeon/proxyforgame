<?php

require_once '../../langs.php';
$lang = getLang();
require_once '../../routes.inc.php';
$currUrl = canonicalCalcPath('lfcosts');

require_once '../../Intl.php';
/** @var array<string, string> $l */
$l = Intl::getTranslations($lang, 'lfcosts');

// Life Form tech data (shared with the Production calculator).
require_once __DIR__.'/lf-techdata.inc.php';
require_once __DIR__ . '/LfEffectsDataException.php';
$techData = $lfTechData;
$lfResearchEffectsJson = file_get_contents(__DIR__.'/data/lf-research-effects.json');
if ($lfResearchEffectsJson === false) {
    throw new LfEffectsDataException('Life form research effects data could not be read.');
}
/** @var array<string, array<string, array{float, ?float}>> $lfResearchEffects */
$lfResearchEffects = json_decode($lfResearchEffectsJson, true, 512, JSON_THROW_ON_ERROR);
$lfEffectCategoryLabels = [];
foreach ($l as $key => $caption) {
    if (!str_starts_with($key, 'lf-effect-cat-')) {
        continue;
    }
    $lfEffectCategoryLabels[substr($key, strlen('lf-effect-cat-'))] = $caption;
}

$techTypes = array(1 => 'buildings', 2 => 'researches');
$tabTitles = array('all-items-one-level', 'all-items-mult-levels', 'one-item-mult-levels');
$colHeadersAllOne = array('building', 'level', 'metal', 'crystal', 'deuterium', 'msu', 'time', 'points', 'dm-abbr');
$colHeadersAllMult = array('building', 'from-level', 'to-level', 'metal', 'crystal', 'deuterium', 'msu', 'time', 'points');
$colHeadersOneCommon = array('level', 'metal', 'crystal', 'deuterium', 'msu', 'time', 'points');

function getTechsByType($type) {
    global $techData;
    $filteredTechs = array();
    for ($i = 1; $i < 5000; $i++) {
        if (!isset($techData[$i])) {
            continue;
        }
        // add the element if the whole list is requested or if the current element's type matches the requested type
        if ($type == 0 || $techData[$i][1] == $type) {
            array_push($filteredTechs, $i);
        }
    }
    return $filteredTechs;
}

require_once 'lfcosts.tpl';

