<!DOCTYPE html>
<html lang="<?= getLangAttr() ?>">
<head>
  <meta http-equiv="Content-Type" content="text/html;charset=utf-8">
  <?php require_once '../../hawk.tpl'; ?>
  <?php require_once __DIR__ . '/../../scripts-guard.tpl'; ?>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $l['title'] ?></title>
  <meta name="description" content="<?= htmlspecialchars($l['description'], ENT_QUOTES, 'UTF-8') ?>">
  <meta name="keywords" content="<?= $l['keywords'] ?>">
  <?php require_once __DIR__ . '/../../seo.inc.php'; renderSeoHead($currUrl); ?>
  <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon">
  <link rel="icon" href="/favicon.ico" type="image/x-icon">
<?php
  // www/ on disk, for the content-hash cache-busting stamps below.
  $pfgPath = dirname(__DIR__, 2);
?>
  <!-- Bootstrap 5 and Bootstrap Icons (CSS, icon font, JS bundle) -->
  <?php require_once '../../vendor.tpl'; ?>

  <!-- Custom styles -->
  <link type="text/css" href="/css/langs.css?v=<?php echo assetVersion($pfgPath, '/css/langs.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/css/common.css?v=<?php echo assetVersion($pfgPath, '/css/common.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/ogame/calc/css/production.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/production.css'); ?>" rel="stylesheet">

  <!-- Utility libraries -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-production.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-production.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-costs.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-costs.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-lifeform.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-lifeform.js'); ?>" defer></script>

  <!-- DOM utilities (jQuery replacement) -->
  <script src="/ogame/calc/js/dom-utils.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/dom-utils.js'); ?>" defer></script>

  <!-- Player profiles -->
  <script src="/ogame/calc/js/profiles-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-store.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-store.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-fields.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-fields.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-widgets.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-widgets.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-binders.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-binders.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-ui.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-ui.js'); ?>" defer></script>

  <!-- Production calculator modules -->
  <script src="/ogame/calc/js/production-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/production-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/production-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/production-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/production-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/production-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/production-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/production-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/production-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/production-profile.js'); ?>" defer></script>

  <script>
    var options = {
      defConstraints: {
        min: -Infinity,
        max: Infinity,
        def: 0,
        allowFloat: false,
        allowNegative: false
      },
      rowsToTechs: [1, 2, 3, 4, 12, 212, 217, 0, 0, 0, 0, 0, 0, 0],
      minPlanetsCount: 1,
      maxPlanetsCount: 99,
      defPlanetsCount: 8,
      metStorageCap: 0,
      crysStorageCap: 0,
      deutStorageCap: 0,
      storageBlinkCount: 0,
      storagesBlinking: false,
      storagesToBlink: [0, 0, 0],
      editedPln: 0,

      prm: {
        energyTechLevel: 0,
        plasmaTechLevel: 0,
        universeSpeed: 1,
        geologist: false,
        engineer: false,
        technocrat: false,
        admiral: false,
        commander: false,
        maxTempEntered: false,
        maxPlanetTemp: 0,
        onePlnExtView: false,
        onePlnRace: 0,
        onePlnLfLevels: [],
        // The anomaly scanner's conversion into lithium on the one-planet tab
        iasOn: false,
        iasLevel: 0,
        iasDiscount: 0,
        iasResource: 0,
        iasWorkload: 100,
        oPPP: [[0, 100, 0], [0, 100, 0], [0, 100, 0], [0, 100, 0], [0, 100, 0], [0, 100, 0], [0, 100, 0]],
        metStorageLvl: 0,
        crysStorageLvl: 0,
        deutStorageLvl: 0,
        currPlanetsCount: 8,
        aPPP: [[]],
        aPB: [[]],
        playerClass: 0,
        planetPos: 0,
        energyBoost: 0,
        aPS: [],
        aPNames: [],
        showAddInf: false,
        inclSats: 0,
        rates: [1, 1.5, 3],
        // Format of the stored rates: 1 = legacy trade ratio (3:2:1), 2 = MSU
        // weights normalized to metal (1:1.5:3), as used by the cost calculators
        ratesFmt: 1,
        isTrader: false,
        lfMetProdBonus: 0,
        lfCrysProdBonus: 0,
        lfDeutProdBonus: 0,
        lfEnergyProdBonus: 0,
        lfCollectorBonus: 0,
        lfCrawlerBonus: 0,
        lfPlasmaCostReduction: 0,
        // Levels of the production researches, in the order of options.lfResIds
        lfResLevels: [],
        // Which of those researches the player can study: a research slot holds
        // one race's research, so the others in that slot are left out
        lfResAvail: [],
        lfTechBonus: 0,
        lfResearchCostReduction: 0,

        validate: function (field, value) {
          switch (field) {
            case 'energyTechLevel':
              return validateNumber(parseFloat(value), 0, 50, 0);
            case 'plasmaTechLevel':
              return validateNumber(parseFloat(value), 0, 50, 0);
            case 'universeSpeed':
              return validateNumber(parseFloat(value), 1, 10, 1);
            case 'geologist':
              return value === 'true';
            case 'engineer':
              return value === 'true';
            case 'technocrat':
              return value === 'true';
            case 'admiral':
              return value === 'true';
            case 'commander':
              return value === 'true';
            case 'maxTempEntered':
              return value === 'true';
            case 'maxPlanetTemp':
              return validateNumber(parseFloat(value), -134, Infinity, 0);
            case 'onePlnExtView':
              return value === 'true';
            case 'onePlnRace':
              return validateNumber(Number.parseInt(value), 0, 4, 0);
            case 'iasOn':
              return value === 'true';
            case 'iasLevel':
              return validateNumber(Number.parseInt(value), 0, IAS_MAX_LEVEL, 0);
            case 'iasDiscount':
              return validateNumber(Number.parseFloat(value), 0, 100, 0);
            case 'iasResource':
              return validateNumber(Number.parseInt(value), 0, 2, 0);
            case 'iasWorkload':
              return validateNumber(Number.parseInt(value), 10, 100, 100);
            case 'oPPP':
              return validateNumber(parseFloat(value), -272, Infinity, 0);
            case 'currPlanetsCount':
              return validateNumber(parseFloat(value), 1, 99, 1);
            case 'aPPP':
              return validateNumber(parseFloat(value), -272, Infinity, 0);
            case 'aPB':
              return validateNumber(parseFloat(value), 0, 3, 0);
            case 'playerClass':
              return validateNumber(parseFloat(value), 0, 2, 0);
            case 'planetPos':
              return validateNumber(parseFloat(value), 1, 15, 8);
            case 'energyBoost':
              return validateNumber(Number.parseInt(value), 0, 4, 0);
            case 'aPS':
              return validateNumber(Number.parseInt(value), -272, Infinity, 0);
            case 'showAddInf':
              return value === 'true';
            case 'inclSats':
              return value === 'true';
            case 'rates':
              return validateNumber(parseFloat(value), 0.1, 100, 1);
            case 'ratesFmt':
              return validateNumber(Number.parseInt(value), 1, 2, 1);
            case 'isTrader':
              return value === 'true';
            case 'lfMetProdBonus':
            case 'lfCrysProdBonus':
            case 'lfDeutProdBonus':
            case 'lfEnergyProdBonus':
            case 'lfCollectorBonus':
            case 'lfCrawlerBonus':
              return validateNumber(parseFloat(value), 0, Infinity, 0);
            case 'lfPlasmaCostReduction':
            case 'lfResearchCostReduction':
              return validateNumber(parseFloat(value), 0, 99, 0);
            case 'lfResAvail':
              return value === 'true';
            case 'lfResLevels':
              return validateNumber(Number.parseInt(value), 0, 100, 0);
            case 'lfTechBonus':
              return validateNumber(parseFloat(value), 0, Infinity, 0);
            default:
              return value;
          }
        }
      },

      load: function (key) {
        try {
          loadFromCookie(key, options.prm);
        } catch (e) {
          consoleLog(e);
          resetParams();
        }
        try {
          if (options.prm.aPS.length === 0)
            convertAllPlanetParams(options.prm, options.planetNumStr);
        } catch (e) {
          resetParams();
        }
        convertExchangeRates(options.prm);

        populateParams();
        if (options.prm.planetPos === 0)
          resetParams();

        setOnePlanetProdData();
        setOnePlanetView(options.prm.onePlnExtView);

        setVal('#planetsSpin', options.prm.currPlanetsCount);
        prepAllPlanetsTable();
      },

      save: function () {
        saveToCookie('options_production', options.prm);
      }
    };

    // Localized strings used by JS modules
    options.decimalSeparator = <?= json_encode($l['decimal-separator']) ?>;
    options.thousandsSeparator = <?= json_encode($l['thousands-separator']) ?>;
    options.metal = <?= json_encode($l['metal']) ?>;
    options.crystal = <?= json_encode($l['crystal']) ?>;
    options.deuterium = <?= json_encode($l['deuterium']) ?>;
    options.datetimeY = <?= json_encode($l['datetime-y']) ?>;
    options.datetimeMo = <?= json_encode($l['datetime-mo']) ?>;
    options.datetimeW = <?= json_encode($l['datetime-w']) ?>;
    options.datetimeD = <?= json_encode($l['datetime-d']) ?>;
    options.datetimeH = <?= json_encode($l['datetime-h']) ?>;
    options.datetimeM = <?= json_encode($l['datetime-m']) ?>;
    options.datetimeS = <?= json_encode($l['datetime-s']) ?>;
    options.unitSuffix = <?= json_encode($l['unit-suffix']) ?>;
    options.warnindDivId = 'warning';
    options.warnindMsgDivId = 'warning-message';
    options.fieldHint = <?= json_encode($l['field-hint']) ?>;
    options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
    options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
    options.planetNumStr = <?= json_encode($l['planet-num']) ?>;
    options.maxTempAlt = <?= json_encode($l['max-planet-temp']) ?>;
    options.positionAlt = <?= json_encode($l['planet-pos']) ?>;
    options.resReadyInMsg =  <?= json_encode($l['res-ready-in']) ?>;
    options.resWillNotAccumMsg = <?= json_encode($l['res-will-not-accumulate']) ?>;
    options.resWillNotAccumMsg1 = <?= json_encode($l['res-will-not-accumulate1']) ?>;
    options.resWillNotAccumIasMsg = <?= json_encode($l['res-will-not-accumulate-ias']) ?>;
    options.enoughResAlreadyMsg = <?= json_encode($l['enough-res-already']) ?>;
    options.plnDelConfMsg = <?= json_encode($l['del-planet-confirm']) ?>;
    options.cloneConfMsg = <?= json_encode($l['clone-confirm']) ?>;
    options.dialogOk = <?= json_encode($l['dialog-ok']) ?>;
    options.dialogConfirm = <?= json_encode($l['dialog-confirm']) ?>;
    options.cancel = <?= json_encode($l['cancel']) ?>;
    options.dialogAttentionLabel = <?= json_encode($l['dialog-attention']) ?>;
    options.addtnlRowHeader = <?= json_encode($l['addtnl-row']) ?>;
    options.energyShort = <?= json_encode($l['energy-short']) ?>;
    options.editPlanetTitle = <?= json_encode($l['edit-planet-tooltip']) ?>;
    options.deletePlanetTitle = <?= json_encode($l['delete-planet-tooltip']) ?>;
    options.movePlanetUpTitle = <?= json_encode($l['move-planet-up-tooltip']) ?>;
    options.movePlanetDownTitle = <?= json_encode($l['move-planet-down-tooltip']) ?>;
    options.mineNames = [<?= json_encode($l['metal-mine']) ?>, <?= json_encode($l['crystal-mine']) ?>, <?= json_encode($l['deut-synth']) ?>];
    options.noUpgradesMsg = <?= json_encode($l['no-upgrades']) ?>;
    options.crawlerName = <?= json_encode($l['crawler']) ?>;
    options.crawlerLimitHint = <?= json_encode($l['crawler-limit-hint']) ?>;
    options.allPlanetsStr = <?= json_encode($l['all-planets']) ?>;
    // Captions of the calculation-error report (production-data-collector.js):
    // the groups and composite labels it lists, and the rows and columns of
    // the result cells.
    options.reportText = <?= json_encode(array(
      'metal' => $l['metal'], 'crystal' => $l['crystal'], 'deuterium' => $l['deuterium'], 'energy' => $l['energy'],
      'exchange-rates' => $l['exchange-rates'], 'lf-prod-increase' => $l['lf-prod-increase'],
      'available' => $l['lf-research-available'], 'qty-header' => $l['qty-header'], 'boosted' => $l['boosted'],
      'level' => $l['qty-header'], 'percent' => '%', 'booster' => $l['boosted'], 'race' => $l['race'],
      'max-planet-temp' => $l['max-planet-temp'], 'planet-pos' => $l['planet-pos'], 'energy-boost' => $l['energy-boost'],
      'mines-amortization' => $l['mines-amortization'], 'resources-accumulation' => $l['resources-accumulation'],
      'storage-level' => $l['storage-level'], 'accumulate-what' => $l['accumulate-what'],
      'accumulate-when' => $l['accumulate-when'],
      'd' => $l['datetime-d'], 'h' => $l['datetime-h'], 'm' => $l['datetime-m'],
      'upgrade-cost' => $l['upgrade-cost'], 'production-increase' => $l['production-increase'],
      'amortization-time' => $l['amortization-time'], 'per-hour' => $l['per-hour'], 'per-day' => $l['per-day'],
      'per-week' => $l['per-week'], 'prod-coeff' => $l['prod-coeff'], 'coeff' => $l['prod-coeff'],
      'prod-per-hour' => $l['prod-per-hour'], 'prod-per-day' => $l['prod-per-day'], 'prod-per-week' => $l['prod-per-week'],
      'plasma-amortization' => $l['plasma-amortization'],
      'priority' => $l['priority-upgrades'], 'lf-amort' => $l['lf-amortization'],
      'storage-cap-met' => $l['storage-capacity'] . ', ' . $l['metal'],
      'storage-cap-crys' => $l['storage-capacity'] . ', ' . $l['crystal'],
      'storage-cap-deut' => $l['storage-capacity'] . ', ' . $l['deuterium'],
      'onepln-accumwhat-met' => $l['resources-will-be'] . ' ' . $l['metal'],
      'onepln-accumwhat-crys' => $l['resources-will-be'] . ' ' . $l['crystal'],
      'onepln-accumwhat-deut' => $l['resources-will-be'] . ' ' . $l['deuterium'],
      'allpln-accumwhat-met' => $l['resources-will-be'] . ' ' . $l['metal'],
      'allpln-accumwhat-crys' => $l['resources-will-be'] . ' ' . $l['crystal'],
      'allpln-accumwhat-deut' => $l['resources-will-be'] . ' ' . $l['deuterium'],
      'onepln-accumwhen-msg' => $l['accumulate-when'], 'allpln-accumwhen-msg' => $l['accumulate-when'],
      'ias' => $l['anomaly-scanner'], 'ias-lithium' => $l['ias-lithium'], 'ias-cost' => $l['ias-cost'],
    )) ?>;

    <?php $techs = getTechsByType(2);?>
    options.bldCosts = {
    <?php $first = true; ?>
    <?php foreach ($techs as $tech): ?>
    <?=(!$first)?',':''?><?= $tech ?>:[<?= $techData[$tech][2] ?>, <?= $techData[$tech][3] ?>, <?= $techData[$tech][4] ?>, <?= $techData[$tech][5] ?>]
    <?php $first = false; ?>
    <?php endforeach; ?>
    };

    <?php $techs = getTechsByType(5);?>
    options.fleetCosts = {
      <?php $first = true; ?>
      <?php foreach ($techs as $tech): ?>
      <?=(!$first)?',':''?><?= $tech ?>:[<?= $techData[$tech][2] ?>, <?= $techData[$tech][3] ?>, <?= $techData[$tech][4] ?>, <?= $techData[$tech][5] ?>]
      <?php $first = false; ?>
      <?php endforeach; ?>
    };

    <?php $techs = getTechsByType(6);?>
    options.defenseCosts = {
      <?php $first = true; ?>
      <?php foreach ($techs as $tech): ?>
      <?=(!$first)?',':''?><?= $tech ?>:[<?= $techData[$tech][2] ?>, <?= $techData[$tech][3] ?>, <?= $techData[$tech][4] ?>, <?= $techData[$tech][5] ?>]
      <?php $first = false; ?>
      <?php endforeach; ?>
    };

    // The life form building tables lfBuildingEffects() reads (production-core.js).
    options.lfTables = {
      // Energy consumption: id => [base energy, growth coefficient].
      // Consumption at level n = floor(base * n * pow(coeff, n)).
      lfEnergy: {
        <?php $first = true; ?>
        <?php foreach ($lfBuildingEnergy as $lfId => $lfE): ?>
        <?=(!$first)?',':''?><?= $lfId ?>:[<?= $lfE[0] ?>, <?= $lfE[1] ?>]
        <?php $first = false; ?>
        <?php endforeach; ?>
      },
      // Production/energy bonuses: id => {kind:[base, factor, max]}.
      // kind is met/cry/deu/enP/enR; pct(level) = min(max*100, base*factor^(level-1)*level).
      lfBonus: {
        <?php $first = true; ?>
        <?php foreach ($lfBuildingBonus as $lfId => $lfB): ?>
        <?=(!$first)?',':''?><?= $lfId ?>:{<?php $bf = true; foreach ($lfB as $kind => $p): ?><?=(!$bf)?',':''?><?= $kind ?>:[<?= $p[0] ?>, <?= $p[1] ?>, <?= $p[2] === null ? 'null' : $p[2] ?>]<?php $bf = false; endforeach; ?>}
        <?php $first = false; ?>
        <?php endforeach; ?>
      }
    };

    // Life form researches that raise resource production, in a fixed order
    // (options.prm.lfResLevels follows it), and their raw bonuses in the
    // options.lfTables.lfBonus shape: id => {kind:[base, factor, max]}, pct = base * level.
    options.lfResIds = <?= json_encode(array_keys($lfResearchBonus)) ?>;
    options.lfResBonus = <?= json_encode($lfResearchBonus) ?>;
    // Build costs of the life form objects the LF amortization table proposes,
    // in the layout calcBuildCostLF reads, and their names.
    options.lfCosts = <?= json_encode($lfAmortCosts) ?>;
    options.lfNames = <?= json_encode($lfAmortNames) ?>;
  </script>
<?php require_once '../../cookies.tpl'; ?>
</head>

<body>

<h1 class="visually-hidden"><?= $l['title'] ?></h1>

<div class="container-fluid">
  <div class="row">
    <div class="col-md-2"><?php require_once '../../sidebar.tpl'; ?></div>
    <div class="col-md-10">
    <?php $withProfiles = true; require_once '../../topbar.tpl'; ?>

<div id="production">
  <div class="border rounded position-relative">
    <div class="d-inline-block d-flex align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1">
        <?= $l['title'] ?>
      </div>
      <div id="reset" class="top-0 end-0 d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <div id="general-settings-panel" class="border rounded m-1 p-2 pb-1">
      <!-- Parameter Tabs -->
      <ul class="nav nav-tabs nav-tabs-sm" id="paramTabs" role="tablist">
        <li class="nav-item" role="presentation">
          <button class="nav-link active" id="param-general-tab" data-bs-toggle="tab" data-bs-target="#param-general" type="button" role="tab"><?= $l['param-tab-general'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-researches-tab" data-bs-toggle="tab" data-bs-target="#param-researches" type="button" role="tab"><?= $l['researches'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-lifeforms-tab" data-bs-toggle="tab" data-bs-target="#param-lifeforms" type="button" role="tab"><?= $l['lifeforms'] ?></button>
        </li>
      </ul>
      <div class="tab-content" id="paramTabContent">
        <!-- General tab -->
        <div class="tab-pane fade show active p-2 pb-0" id="param-general" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mb-1">
            <div class="d-flex align-items-center gap-1">
              <input id="engineer" type="checkbox" name="engineer" class="form-check-input">
              <label for="engineer"><?= $l['engineer'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="geologist" type="checkbox" name="geologist" class="form-check-input">
              <label for="geologist"><?= $l['geologist'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="technocrat" type="checkbox" name="technocrat" class="form-check-input">
              <label for="technocrat"><?= $l['technocrat'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="admiral" type="checkbox" name="admiral" class="form-check-input">
              <label for="admiral"><?= $l['admiral'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="commander" type="checkbox" name="commander" class="form-check-input">
              <label for="commander"><?= $l['commander'] ?></label>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mb-1">
            <fieldset class="d-flex align-items-center gap-1 flex-wrap flex-sm-nowrap fieldset-reset">
              <legend><?= $l['class'] ?>:</legend>
              <input id="class-0" type="radio" name="class" value="0" class="form-check-input">
              <label for="class-0"><?= $l['class-collector'] ?></label>
              <input id="class-1" type="radio" name="class" value="1" class="form-check-input">
              <label for="class-1"><?= $l['class-general'] ?></label>
              <input id="class-2" type="radio" name="class" value="2" class="form-check-input">
              <label for="class-2"><?= $l['class-discoverer'] ?></label>
            </fieldset>
            <div class="d-flex align-items-center gap-1">
              <input id="is-trader" type="checkbox" name="is-trader" class="form-check-input">
              <label for="is-trader"><?= $l['is-trader'] ?></label>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <div class="d-flex align-items-center gap-1">
              <label for="universe-speed"><?= $l['economy-speed'] ?></label>
              <select id="universe-speed" name="universe-speed" class="form-select form-select-sm w-auto">
                <?php for ($s = 1; $s <= 10; $s++): ?>
                <option value="<?=$s?>" <?= $s === 1 ? 'selected="selected"' : '' ?>><?=$s?></option>
                <?php endfor; ?>
              </select>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="exchange-rates-m"><?= $l['exchange-rates'] ?></label>
              <input id="exchange-rates-m" type="text" name="exchange-rates-m" class="form-control form-control-sm level-input" value="1">:
              <input id="exchange-rates-c" type="text" name="exchange-rates-c" class="form-control form-control-sm level-input" value="1.5" aria-label="<?= $l['exchange-rates'] ?>-<?= $l['crystal'] ?>">:
              <input id="exchange-rates-d" type="text" name="exchange-rates-d" class="form-control form-control-sm level-input" value="3" aria-label="<?= $l['exchange-rates'] ?>-<?= $l['deuterium'] ?>">
            </div>
          </div>
        </div>
        <!-- Researches tab -->
        <div class="tab-pane fade p-2 pb-0" id="param-researches" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <div class="d-flex align-items-center gap-1">
              <label for="energy-tech-level"><?= $l['energy-tech-level'] ?></label>
              <input id="energy-tech-level" type="text" name="energy-tech-level" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['energy-tech-level'] ?>">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="plasma-tech-level"><?= $l['plasma-tech-level'] ?></label>
              <input id="plasma-tech-level" type="text" name="plasma-tech-level" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['plasma-tech-level'] ?>">
            </div>
          </div>
        </div>
        <!-- LifeForms tab -->
        <div class="tab-pane fade p-2 pb-0" id="param-lifeforms" role="tabpanel">
          <div class="d-flex flex-wrap column-gap-3 row-gap-1 align-items-center justify-content-center">
            <div class="d-flex flex-wrap align-items-center gap-2 border rounded p-2">
              <span class="fw-semibold"><?= $l['lf-prod-increase'] ?>:</span>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-metal-prod-bonus" class="text-capitalize"><?= $l['metal'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-metal-prod-bonus" type="text" name="lf-metal-prod-bonus" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-crystal-prod-bonus" class="text-capitalize"><?= $l['crystal'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-crystal-prod-bonus" type="text" name="lf-crystal-prod-bonus" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-deut-prod-bonus" class="text-capitalize"><?= $l['deuterium'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-deut-prod-bonus" type="text" name="lf-deut-prod-bonus" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-energy-prod-bonus" class="text-capitalize"><?= $l['energy'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-energy-prod-bonus" type="text" name="lf-energy-prod-bonus" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2 border rounded p-2">
              <span class="fw-semibold"><?= $l['lf-collector-class'] ?>:</span>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-collector-bonus"><?= $l['lf-class-bonus'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-collector-bonus" type="text" name="lf-collector-bonus" class="form-control level-input m-0" value="0" data-field-title="<?= $l['collectors-character-bonus'] ?>">
                  <span class="input-group-text">%</span>
                </div>
                <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-class-bonus-hint'], ENT_QUOTES) ?>"></i>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="lf-crawler-bonus"><?= $l['lf-crawlers-boost'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="lf-crawler-bonus" type="text" name="lf-crawler-bonus" class="form-control level-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
              <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars(str_replace('{0}', $lfTr['ion-crystal-modules'], $l['lf-crawlers-boost-hint']), ENT_QUOTES) ?>"></i>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="lf-plasma-cost-reduction"><?= $l['lf-plasma-cost-reduction'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="lf-plasma-cost-reduction" type="text" name="lf-plasma-cost-reduction" class="form-control level-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
            </div>
          </div>
          <!-- Inputs of the "LF amortization" table on the All planets tab -->
          <div id="lf-amort-params" class="border rounded p-2 mt-1">
            <div class="d-flex flex-wrap column-gap-3 row-gap-1 align-items-center justify-content-center">
              <button id="lf-research-levels-toggle" class="btn btn-outline-secondary btn-sm" type="button" data-bs-toggle="collapse" data-bs-target="#lf-research-levels" aria-expanded="false" aria-controls="lf-research-levels"><?= $l['lf-research-levels'] ?></button>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-tech-bonus"><?= $l['lf-tech-amp'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-tech-bonus" type="text" name="lf-tech-bonus" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
                <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-tech-amp-hint'], ENT_QUOTES) ?>"></i>
              </div>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-research-cost-reduction"><?= $l['research-cost-reduction'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-research-cost-reduction" type="text" name="lf-research-cost-reduction" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
            <div id="lf-research-levels" class="collapse">
              <div class="small text-body-secondary mt-1"><?= $l['lf-research-avail-hint'] ?></div>
              <?php foreach (array(1, 2, 3, 4) as $lfRace): ?>
              <div class="fw-semibold mt-2 mb-1"><?= $l['race-'.$lfRace] ?></div>
              <div class="lf-res-grid">
                <?php foreach (array_keys($lfResearchBonus) as $lfId): ?>
                  <?php if (intdiv($lfId, 1000) !== $lfRace) { continue; } ?>
                  <div class="d-flex align-items-center justify-content-between gap-1">
                    <div class="d-flex align-items-center gap-1">
                      <input id="lf-res-avail-<?= $lfId ?>" type="checkbox" name="lf-res-avail-<?= $lfId ?>" class="form-check-input mt-0 lf-res-avail" title="<?= $l['lf-research-available'] ?>">
                      <label for="lf-res-avail-<?= $lfId ?>"><?= $lfAmortNames[$lfId] ?></label>
                    </div>
                    <input id="lf-res-<?= $lfId ?>" type="text" name="lf-res-<?= $lfId ?>" class="form-control form-control-sm level-input lf-res-level-input" data-lf-id="<?= $lfId ?>" value="0" aria-label="<?= $lfAmortNames[$lfId] ?>" disabled>
                  </div>
                <?php endforeach; ?>
              </div>
              <?php endforeach; ?>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- One planet / All planets tabs -->
    <ul class="nav nav-tabs" id="mainTabs" role="tablist">
      <li class="nav-item" role="presentation">
        <button class="nav-link active" id="tabtag1" data-bs-toggle="tab" data-bs-target="#one-planet-panel" type="button" role="tab"><?= $l['one-planet'] ?></button>
      </li>
      <li class="nav-item" role="presentation">
        <button class="nav-link" id="tabtag2" data-bs-toggle="tab" data-bs-target="#all-planets-panel" type="button" role="tab"><?= $l['all-planets'] ?></button>
      </li>
    </ul>

    <div class="tab-content" id="mainTabContent">
      <div class="tab-pane fade show active p-2" id="one-planet-panel" role="tabpanel">
        <!-- what the planet is: the profile's planet (shown with a profile only), its life form and scanner -->
        <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
          <div id="pf-planet-row" class="d-flex align-items-center gap-1 d-none">
            <label for="pf-planet"><?= $l['planet'] ?></label>
            <select id="pf-planet" class="form-select form-select-sm w-auto"></select>
          </div>
          <div class="d-flex align-items-center gap-1">
            <label for="one-pln-race"><?= $l['race'] ?></label>
            <select id="one-pln-race" name="one-pln-race" class="form-select form-select-sm w-auto">
              <option value="0" selected="selected"><?= $l['none'] ?></option>
              <?php for ($r = 1; $r <= 4; $r++): ?>
              <option value="<?=$r?>"><?= $l['race-'.$r] ?></option>
              <?php endfor; ?>
            </select>
          </div>
          <div class="d-flex align-items-center gap-1">
            <input id="ias-enabled" name="ias-enabled" type="checkbox" class="form-check-input">
            <label for="ias-enabled" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['anomaly-scanner'], ENT_QUOTES) ?>"><?= $l['ias-short'] ?></label>
            <button id="ias-settings" type="button" class="btn btn-outline-secondary btn-sm py-0" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['ias-settings'], ENT_QUOTES) ?>" aria-label="<?= htmlspecialchars($l['ias-settings'], ENT_QUOTES) ?>"><i class="bi bi-gear"></i></button>
          </div>
          <div class="d-flex align-items-center gap-1 ms-auto">
            <input id="one-pln-extended-view" name="one-pln-extended-view" type="checkbox" class="form-check-input">
            <label for="one-pln-extended-view"><?= $l['extended-view'] ?></label>
          </div>
        </div>
        <!-- where it is and how it is powered, with the production factor that follows from the energy -->
        <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
          <div class="d-flex align-items-center gap-1">
            <label for="max-planet-temp"><?= $l['max-planet-temp'] ?></label>
            <input id="max-planet-temp" type="text" name="max-planet-temp" class="form-control form-control-sm input-4columns" value="0" data-field-title="<?= $l['max-planet-temp'] ?>">
          </div>
          <div class="d-flex align-items-center gap-1">
            <label for="planet-pos"><?= $l['planet-pos'] ?></label>
            <input id="planet-pos" type="text" name="planet-pos" class="form-control form-control-sm input-2columns" value="0" data-field-title="<?= $l['planet-pos'] ?>">
          </div>
          <div class="d-flex align-items-center gap-1">
            <label for="energy-boost"><?= $l['energy-boost'] ?></label>
            <select id="energy-boost" name="energy-boost" class="form-select form-select-sm w-auto">
              <option value="0" selected="selected">0%</option>
              <option value="2">20%</option>
              <option value="4">40%</option>
              <option value="6">60%</option>
              <option value="8">80%</option>
            </select>
          </div>
          <div id="prod-coeff-div" class="d-flex align-items-center gap-1 ms-auto">
            <?= $l['prod-coeff'] ?>&nbsp;<span id="prod-coeff" data-report-cell="prod-coeff">0</span>
          </div>
        </div>

        <div class="pfg-scroll-x">
          <table id="one-planet-prod" class="lined w-100">
            <tr>
              <th>&nbsp;</th>
              <th style="display: none;"><?= $l['boosted'] ?></th>
              <th><?= $l['qty-header'] ?></th>
              <th><?= $l['metal'] ?></th>
              <th><?= $l['crystal'] ?></th>
              <th><?= $l['deuterium'] ?></th>
              <th><?= $l['energy'] ?></th>
              <th style="display: none;">%</th>
            </tr>
            <?php for($i = 0; $i < count($oneTblProdRows); $i++): ?>
              <?php if ($oneTblProdRows[$i] === 'prod-per-hour'):?>
                <tr><td colspan="8" class="table-line-2px"></td></tr>
              <?php endif; ?>
              <tr class="<?= ($i % 2) === 1 ? 'odd' : 'even' ?>" data-report-key="<?= $oneTblProdRows[$i] ?>">
                  <td class="text-start" ><?= $l[$oneTblProdRows[$i]] ?></td>
                  <?php if ($i > 0 && $i < 8): ?>
                    <?php if ($i < 4): ?>
                      <td class="text-center" style="display: none;">
                        <select id="boosted-prod<?= $i ?>" name="boosted-prod" class="form-select form-select-sm input-in-table">
                          <option value="0" selected="selected">0%</option>
                          <option value="1">10%</option>
                          <option value="2">20%</option>
                          <option value="3">30%</option>
                          <option value="4">40%</option>
                        </select>
                      </td>
                    <?php else: ?>
                      <td style="display: none;"></td>
                    <?php endif; ?>
                    <td class="text-center">
                      <input type="text" class="form-control form-control-sm <?=($i==6 || $i==7)?'input-4columns':'input-3columns' ?> input-in-table" value="0" aria-label="<?= $l[$oneTblProdRows[$i]] ?>-<?= $l['qty-header'] ?>">
                    </td>
                    <?php foreach (array('metal', 'crystal', 'deuterium', 'energy') as $col): ?><td class="text-center" data-report-cell="<?= $oneTblProdRows[$i] ?>.<?= $col ?>"></td><?php endforeach; ?>
                    <td class="text-center" style="display: none;">
                      <select class="form-select form-select-sm input-in-table" aria-label="<?= $l[$oneTblProdRows[$i]] ?>-%">
                      <?php if ($i == 7): ?>
                        <option value="150">150</option>
                        <option value="140">140</option>
                        <option value="130">130</option>
                        <option value="120">120</option>
                        <option value="110">110</option>
                      <?php endif; ?>
                        <option value="100" selected="selected">100</option>
                        <option value="90">90</option>
                        <option value="80">80</option>
                        <option value="70">70</option>
                        <option value="60">60</option>
                        <option value="50">50</option>
                        <option value="40">40</option>
                        <option value="30">30</option>
                        <option value="20">20</option>
                        <option value="10">10</option>
                        <option value="0">0</option>
                      </select>
                    </td>
                  <?php else: ?>
                    <?php for ($j = 0; $j < 7; $j++): ?>
                      <?php if ($j == 0 || $j == 6): ?>
                        <td class="text-center" style="display: none;"></td>
                      <?php elseif ($j == 1): ?>
                        <td class="text-center"></td>
                      <?php else: ?>
                        <td class="text-center" data-report-cell="<?= $oneTblProdRows[$i] ?>.<?= array(2 => 'metal', 3 => 'crystal', 4 => 'deuterium', 5 => 'energy')[$j] ?>"></td>
                      <?php endif; ?>
                    <?php endfor; ?>
                  <?php endif; ?>
              </tr>
              <?php if ($i == 5): // life form building rows, shown only for the selected race ?>
                <?php foreach ($lfBuildingKeys as $lfRace => $lfKeys): ?>
                  <?php foreach ($lfKeys as $lfPos => $lfKey): ?>
                    <tr class="lf-row lf-row-<?= $lfRace ?> <?= ($lfPos % 2) === 0 ? 'odd' : 'even' ?>" style="display: none;" data-report-key="<?= $lfKey ?>">
                      <td class="text-start"><?= $lfTr[$lfKey] ?></td>
                      <td class="text-center" style="display: none;"></td>
                      <td class="text-center">
                        <input type="text" class="form-control form-control-sm input-3columns lf-level-input" data-lf-id="<?= $lfRace * 1000 + $lfPos ?>" value="0" aria-label="<?= $lfTr[$lfKey] ?>">
                      </td>
                      <?php foreach (array('metal', 'crystal', 'deuterium', 'energy') as $col): ?><td class="text-center" data-report-cell="<?= $lfKey ?>.<?= $col ?>"></td><?php endforeach; ?>
                      <td class="text-center" style="display: none;"></td>
                    </tr>
                  <?php endforeach; ?>
                <?php endforeach; ?>
              <?php endif; ?>
              <?php if ($oneTblProdRows[$i] === 'booster'): ?>
                <?php // The anomaly scanner's conversion into lithium, after the items as in the game: a cost, shown while #ias-enabled is checked ?>
                <tr id="ias-conversion-row" class="<?= ($i % 2) === 1 ? 'even' : 'odd' ?>" data-report-key="ias-conversion" style="display: none;">
                  <td class="text-start"><?= $l['ias-conversion'] ?></td>
                  <td class="text-center" style="display: none;"></td>
                  <td class="text-center"></td>
                  <?php foreach (array('metal', 'crystal', 'deuterium', 'energy') as $col): ?><td class="text-center" data-report-cell="ias-conversion.<?= $col ?>"></td><?php endforeach; ?>
                  <td class="text-center" style="display: none;"></td>
                </tr>
              <?php endif; ?>
            <?php endfor; ?>
            <tr><td colspan="8" class="table-line-3px"></td></tr>
          </table>
        </div>
        <div id="planet-save-div" class="border rounded p-2 my-1" style="display:none">
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <div class="d-flex align-items-center gap-1">
              <label for="planet-name"><?= $l['planet-name'] ?></label>
              <input id="planet-name" type="text" name="planet-name" class="form-control form-control-sm input-20columns">
            </div>
            <button id="save-planet-data" type="button" class="btn btn-outline-secondary btn-sm" title="<?= $l['save-planet-data'] ?>"><?= $l['save-planet-data'] ?></button>
            <button id="clone-planet-data" type="button" class="btn btn-outline-secondary btn-sm" title="<?= $l['clone-planet-data'] ?>"><?= $l['clone-planet-data'] ?></button>
          </div>
        </div>
        <div class="accordion mt-1" id="one-planet-accordion">
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#one-pln-acc-amort"><?= $l['mines-amortization'] ?></button>
            </h2>
            <div id="one-pln-acc-amort" class="accordion-collapse collapse" data-bs-parent="#one-planet-accordion">
              <div class="accordion-body">
                <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
                  <div class="flex-grow-1"><?= $l['incl-explain'] ?></div>
                  <div class="d-flex align-items-center gap-1 flex-nowrap">
                    <input id="include-SS-y" type="radio" name="include-SS" value="0" class="form-check-input">
                    <label for="include-SS-y"><?= $l['incl-yes'] ?></label>
                    <input id="include-SS-n" type="radio" name="include-SS" value="1" class="form-check-input">
                    <label for="include-SS-n"><?= $l['incl-no'] ?></label>
                  </div>
                </div>
                <div class="pfg-scroll-x">
                  <table id="mines-amort-tbl" class="lined w-100">
                    <thead>
                      <tr>
                        <th><?= $l['mine'] ?></th>
                        <th><?= $l['upgrade-cost'] ?></th>
                        <th><?= $l['production-increase'] ?></th>
                        <th><?= $l['amortization-time'] ?></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr class="odd">
                        <td><?= $l['metal-mine'] ?></td><td class="centered" data-report-cell="metal-mine.upgrade-cost"></td><td class="centered" data-report-cell="metal-mine.production-increase"></td><td class="centered" data-report-cell="metal-mine.amortization-time"></td>
                      </tr>
                      <tr class="even">
                        <td><?= $l['crystal-mine'] ?></td><td class="centered" data-report-cell="crystal-mine.upgrade-cost"></td><td class="centered" data-report-cell="crystal-mine.production-increase"></td><td class="centered" data-report-cell="crystal-mine.amortization-time"></td>
                      </tr>
                      <tr class="odd">
                        <td><?= $l['deut-synth'] ?></td><td class="centered" data-report-cell="deut-synth.upgrade-cost"></td><td class="centered" data-report-cell="deut-synth.production-increase"></td><td class="centered" data-report-cell="deut-synth.amortization-time"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="mt-2"><?= $l['amort-comment'] ?></div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#one-pln-acc-accum"><?= $l['resources-accumulation'] ?></button>
            </h2>
            <div id="one-pln-acc-accum" class="accordion-collapse collapse" data-bs-parent="#one-planet-accordion">
              <div class="accordion-body">
                <div class="border rounded p-2 mb-2">
                  <div class="fw-semibold mb-1"><?= $l['current-resources'] ?></div>
                  <div class="pfg-scroll-x">
                    <table id="one-pln-accum" class="lined w-100" >
                      <tr>
                        <th><?= $l['resource'] ?></th>
                        <th><?= $l['amount'] ?></th>
                        <th><?= $l['storage-level'] ?></th>
                        <th><?= $l['storage-capacity'] ?></th>
                      </tr>
                      <tr>
                        <td><?= $l['metal'] ?></td>
                        <td class="text-center"><input id="onepln-curr-met" data-report-skip type="text" name="onepln-curr-met" class="form-control form-control-sm input-10columns" value="0" aria-label="<?= $l['amount'] ?>-<?= $l['metal'] ?>"></td>
                        <td class="text-center"><input id="storage-met" type="text" name="storage-met" class="form-control form-control-sm input-3columns" value="0" aria-label="<?= $l['storage-level'] ?>-<?= $l['metal'] ?>"></td>
                        <td class="text-center"><span id="storage-cap-met" data-report-cell="storage-cap-met">0</span></td>
                      </tr>
                      <tr>
                        <td><?= $l['crystal'] ?></td>
                        <td class="text-center"><input id="onepln-curr-crys" data-report-skip type="text" name="onepln-curr-crys" class="form-control form-control-sm input-10columns" value="0" aria-label="<?= $l['amount'] ?>-<?= $l['crystal'] ?>"></td>
                        <td class="text-center"><input id="storage-crys" type="text" name="storage-crys" class="form-control form-control-sm input-3columns" value="0" aria-label="<?= $l['storage-level'] ?>-<?= $l['crystal'] ?>"></td>
                        <td class="text-center"><span id="storage-cap-crys" data-report-cell="storage-cap-crys">0</span></td>
                      </tr>
                      <tr>
                        <td><?= $l['deuterium'] ?></td>
                        <td class="text-center"><input id="onepln-curr-deut" data-report-skip type="text" name="onepln-curr-deut" class="form-control form-control-sm input-10columns" value="0" aria-label="<?= $l['amount'] ?>-<?= $l['deuterium'] ?>"></td>
                        <td class="text-center"><input id="storage-deut" type="text" name="storage-deut" class="form-control form-control-sm input-3columns" value="0" aria-label="<?= $l['storage-level'] ?>-<?= $l['deuterium'] ?>"></td>
                        <td class="text-center"><span id="storage-cap-deut" data-report-cell="storage-cap-deut">0</span></td>
                      </tr>
                    </table>
                  </div>
                  <div id="onepln-resources-age" class="small text-body-secondary mt-1 d-none"></div>
                </div>
                <div class="d-flex flex-wrap gap-2 align-items-stretch">
                  <div class="border rounded p-2 flex-grow-1">
                    <div class="fw-semibold mb-1"><?= $l['accumulate-what'] ?></div>
                    <div class="d-flex align-items-center gap-1 mb-1">
                      <span><?= $l['after'] ?></span>
                      <input id="onepln-accumwhat-d" type="text" name="onepln-accumwhat-d" class="form-control form-control-sm input-2columns" value="0">
                      <label for="onepln-accumwhat-d"><?= $l['datetime-d'] ?></label>
                      <input id="onepln-accumwhat-h" type="text" name="onepln-accumwhat-h" class="form-control form-control-sm input-2columns" value="0">
                      <label for="onepln-accumwhat-h"><?= $l['datetime-h'] ?></label>
                      <input id="onepln-accumwhat-m" type="text" name="onepln-accumwhat-m" class="form-control form-control-sm input-2columns" value="0">
                      <label for="onepln-accumwhat-m"><?= $l['datetime-m'] ?></label>
                    </div>
                    <div class="mb-1"><?= $l['resources-will-be'] ?></div>
                    <table class="w-100">
                      <tr><th scope="row" class="fw-normal text-start" style="width: 50%"><?= $l['metal'] ?></th><td class="text-start"><span id="onepln-accumwhat-met" data-report-cell="onepln-accumwhat-met">0</span></td></tr>
                      <tr><th scope="row" class="fw-normal text-start"><?= $l['crystal'] ?></th><td class="text-start"><span id="onepln-accumwhat-crys" data-report-cell="onepln-accumwhat-crys">0</span></td></tr>
                      <tr><th scope="row" class="fw-normal text-start"><?= $l['deuterium'] ?></th><td class="text-start"><span id="onepln-accumwhat-deut" data-report-cell="onepln-accumwhat-deut">0</span></td></tr>
                    </table>
                  </div>
                  <div class="border rounded p-2 flex-grow-1">
                    <div class="fw-semibold mb-1"><?= $l['accumulate-when'] ?></div>
                    <div class="mb-1"><?= $l['specify-res-quant'] ?></div>
                    <table>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="onepln-accumwhen-met"><?= $l['metal'] ?></label></th>
                        <td><input id="onepln-accumwhen-met" type="text" name="onepln-accumwhen-met" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="onepln-accumwhen-crys"><?= $l['crystal'] ?></label></th>
                        <td><input id="onepln-accumwhen-crys" type="text" name="onepln-accumwhen-crys" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="onepln-accumwhen-deut"><?= $l['deuterium'] ?></label></th>
                        <td><input id="onepln-accumwhen-deut" type="text" name="onepln-accumwhen-deut" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                    </table>
                    <div class="mt-1"><span id="onepln-accumwhen-msg" data-report-cell="onepln-accumwhen-msg"></span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#one-pln-acc-fleet"><?= $l['fleet-production'] ?></button>
            </h2>
            <div id="one-pln-acc-fleet" class="accordion-collapse collapse" data-bs-parent="#one-planet-accordion">
              <div class="accordion-body">
                <?php $techs = getTechsByType(5);?>
                <div class="pfg-scroll-x">
                  <table id="one-pln-fleet-prod" class="lined w-100">
                    <tr>
                      <th><?= $l['ship'] ?></th><th><?= $l['per-hour'] ?></th><th><?= $l['per-day'] ?></th><th><?= $l['per-week'] ?></th>
                    </tr>
                    <?php $row = 0;?>
                    <?php foreach ($techs as $tech) :?>
                    <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>">
                      <td class="text-start"><?=$l[$techData[$tech][0]]?></td><?php foreach (array('per-hour', 'per-day', 'per-week') as $col): ?><td class="text-center" data-report-cell="<?= $techData[$tech][0] ?>.<?= $col ?>">0</td><?php endforeach; ?>
                    </tr>
                    <?php endforeach; ?>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#one-pln-acc-defense"><?= $l['defense-production'] ?></button>
            </h2>
            <div id="one-pln-acc-defense" class="accordion-collapse collapse" data-bs-parent="#one-planet-accordion">
              <div class="accordion-body">
                <?php $techs = getTechsByType(6);?>
                <div class="pfg-scroll-x">
                  <table id="one-pln-defense-prod" class="lined w-100">
                    <tr>
                      <th><?= $l['building'] ?></th><th><?= $l['per-hour'] ?></th><th><?= $l['per-day'] ?></th><th><?= $l['per-week'] ?></th>
                    </tr>
                    <?php $row = 0;?>
                    <?php foreach ($techs as $tech) :?>
                    <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>">
                      <td class="text-start"><?=$l[$techData[$tech][0]]?></td><?php foreach (array('per-hour', 'per-day', 'per-week') as $col): ?><td class="text-center" data-report-cell="<?= $techData[$tech][0] ?>.<?= $col ?>">0</td><?php endforeach; ?>
                    </tr>
                    <?php endforeach; ?>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="tab-pane fade p-2" id="all-planets-panel" role="tabpanel">
        <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
          <div class="d-flex align-items-center gap-1 mx-auto">
            <label for="planetsSpin"><?= $l['planets-count'] ?></label>
            <div class="input-group input-group-sm" style="width: 100px;">
              <input id="planetsSpin" type="text" class="form-control centered" value="8" readonly>
              <button class="btn btn-outline-secondary" type="button" id="planetsSpin-up">
                <i class="bi bi-caret-up-fill"></i>
              </button>
              <button class="btn btn-outline-secondary" type="button" id="planetsSpin-down">
                <i class="bi bi-caret-down-fill"></i>
              </button>
            </div>
          </div>
          <div class="d-flex align-items-center gap-1">
            <input id="all-pln-addtnl-info" name="all-pln-addtnl-info" type="checkbox" class="form-check-input">
            <label for="all-pln-addtnl-info"><?= $l['show-addtnl-info'] ?></label>
          </div>
        </div>
        <div class="pfg-scroll-x">
          <table id="all-planets-prod" class="lined w-100" >
            <tr>
              <th>&nbsp;</th>
              <th>&nbsp;</th>
              <th><abbr title="<?= $l['max-planet-temp'] ?>" data-bs-toggle="tooltip">t°</abbr></th>
              <th><abbr title="<?= $l['planet-pos'] ?>" data-bs-toggle="tooltip"><?= $l['planet-pos-short'] ?></abbr></th>
              <th><abbr title="<?= $l['metal-mine'] ?>" data-bs-toggle="tooltip"><?= $l['metal-mine-short'] ?></abbr></th>
              <th><?= $l['metal-short'] ?></th>
              <th><abbr title="<?= $l['crystal-mine'] ?>" data-bs-toggle="tooltip"><?= $l['crystal-mine-short'] ?></abbr></th>
              <th><?= $l['crystal-short'] ?></th>
              <th><abbr title="<?= $l['deut-synth'] ?>" data-bs-toggle="tooltip"><?= $l['deuterium-synth-short'] ?></abbr></th>
              <th><?= $l['deuterium-short'] ?></th>
              <th><abbr title="<?= $l['solar-plant'] ?>" data-bs-toggle="tooltip"><?= $l['solar-short'] ?></abbr></th>
              <th><abbr title="<?= $l['fusion-reactor'] ?>" data-bs-toggle="tooltip"><?= $l['fusion-short'] ?></abbr></th>
              <th><abbr title="<?= $l['solar-sat'] ?>" data-bs-toggle="tooltip"><?= $l['sats-short'] ?></abbr></th>
              <th><abbr title="<?= $l['crawler'] ?>" data-bs-toggle="tooltip"><?= $l['crawler-short'] ?></abbr></th>
              <th><abbr title="<?= $l['prod-coeff'] ?>" data-bs-toggle="tooltip"><?= $l['coeff-short'] ?></abbr></th>
              <th class="control-buttons">&nbsp;</th>
            </tr>
            <tr><td colspan="16" class="table-line-2px"></td></tr>
            <?php for ($i = 0; $i < 3; $i++): ?>
              <tr class="<?= (($i+1) % 2) === 1 ? 'odd' : 'even' ?>">
                <td></td>
                <td><?= $l[$allTblTotalRows[$i]] ?></td>
                <?php for ($j = 1; $j < 15; $j++): ?>
                  <?php $col = array(4 => 'metal', 6 => 'crystal', 8 => 'deuterium')[$j] ?? ''; ?>
                  <td class="text-center"<?php if ($col !== ''): ?> data-report-cell="<?= $allTblTotalRows[$i] ?>.<?= $col ?>"<?php endif; ?>></td>
                <?php endfor; ?>
              </tr>
            <?php endfor; ?>
            <tr><td colspan="16" class="table-line-3px"></td></tr>
          </table>
        </div>
        <div class="accordion mt-1" id="all-planets-accordion">
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-priority"><?= $l['priority-upgrades'] ?></button>
            </h2>
            <div id="all-pln-acc-priority" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <div class="table-responsive">
                  <div class="pfg-scroll-x">
                    <table id="mines-priority-tbl" class="lined w-100">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th><?= $l['planet'] ?></th>
                          <th><?= $l['mine'] ?></th>
                          <th><?= $l['level'] ?></th>
                          <th><?= $l['upgrade-cost'] ?></th>
                          <th><?= $l['production-increase'] ?></th>
                          <th><?= $l['amortization-time'] ?></th>
                        </tr>
                      </thead>
                      <tbody id="mines-priority-body"></tbody>
                    </table>
                  </div>
                </div>
                <div class="mt-2"><?= $l['priority-upgrades-comment'] ?></div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-amort"><?= $l['plasma-amortization'] ?></button>
            </h2>
            <div id="all-pln-acc-amort" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <div class="pfg-scroll-x">
                  <table id="plasma-amort-tbl" class="lined w-100">
                    <thead>
                      <tr>
                        <th style="width: 55%"></th>
                        <th style="width: 15%"><?= $l['metal'] ?></th>
                        <th style="width: 15%"><?= $l['crystal'] ?></th>
                        <th style="width: 15%"><?= $l['deuterium'] ?></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr class="odd">
                        <td><?= $l['upgrade-cost'] ?></td><td class="centered" data-report-cell="plasma-upgrade-cost.metal"></td><td class="centered" data-report-cell="plasma-upgrade-cost.crystal"></td><td class="centered" data-report-cell="plasma-upgrade-cost.deuterium"></td>
                      </tr>
                      <tr class="even">
                        <td><?= $l['production-increase'] ?></td><td class="centered" data-report-cell="plasma-production-increase.metal"></td><td class="centered" data-report-cell="plasma-production-increase.crystal"></td><td class="centered" data-report-cell="plasma-production-increase.deuterium"></td>
                      </tr>
                      <tr class="odd">
                        <td><?= $l['amortization-time'] ?></td><td class="centered" colspan="3" data-report-cell="plasma-amortization"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-lf-amort"><?= $l['lf-amortization'] ?></button>
            </h2>
            <div id="all-pln-acc-lf-amort" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <div class="table-responsive">
                  <div class="pfg-scroll-x">
                    <table id="lf-amort-tbl" class="lined w-100">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th><?= $l['planet'] ?></th>
                          <th><?= $l['lf-object'] ?></th>
                          <th><?= $l['level'] ?></th>
                          <th><?= $l['upgrade-cost'] ?></th>
                          <th><?= $l['production-increase'] ?></th>
                          <th><?= $l['amortization-time'] ?></th>
                        </tr>
                      </thead>
                      <tbody id="lf-amort-body"></tbody>
                    </table>
                  </div>
                </div>
                <div class="mt-2"><?= $l['lf-amort-comment'] ?></div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-accum"><?= $l['resources-accumulation'] ?></button>
            </h2>
            <div id="all-pln-acc-accum" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <div class="border rounded p-2 mb-2">
                  <div class="fw-semibold mb-1"><?= $l['total-empire-resources'] ?></div>
                  <div class="d-flex flex-wrap gap-2 align-items-center">
                    <div class="d-flex align-items-center gap-1">
                      <label for="allpln-curr-met"><?= $l['metal'] ?></label>
                      <input id="allpln-curr-met" data-report-skip type="text" name="allpln-curr-met" class="form-control form-control-sm input-10columns" value="0">
                    </div>
                    <div class="d-flex align-items-center gap-1">
                      <label for="allpln-curr-crys"><?= $l['crystal'] ?></label>
                      <input id="allpln-curr-crys" data-report-skip type="text" name="allpln-curr-crys" class="form-control form-control-sm input-10columns" value="0">
                    </div>
                    <div class="d-flex align-items-center gap-1">
                      <label for="allpln-curr-deut"><?= $l['deuterium'] ?></label>
                      <input id="allpln-curr-deut" data-report-skip type="text" name="allpln-curr-deut" class="form-control form-control-sm input-10columns" value="0">
                    </div>
                  </div>
                </div>
                <div class="d-flex flex-wrap gap-2 align-items-stretch">
                  <div class="border rounded p-2 flex-grow-1">
                    <div class="fw-semibold mb-1"><?= $l['accumulate-what'] ?></div>
                    <div class="d-flex align-items-center gap-1 mb-1">
                      <span><?= $l['after'] ?></span>
                      <input id="allpln-accumwhat-d" type="text" name="allpln-accumwhat-d" class="form-control form-control-sm input-2columns" value="0">
                      <label for="allpln-accumwhat-d"><?= $l['datetime-d'] ?></label>
                      <input id="allpln-accumwhat-h" type="text" name="allpln-accumwhat-h" class="form-control form-control-sm input-2columns" value="0">
                      <label for="allpln-accumwhat-h"><?= $l['datetime-h'] ?></label>
                      <input id="allpln-accumwhat-m" type="text" name="allpln-accumwhat-m" class="form-control form-control-sm input-2columns" value="0">
                      <label for="allpln-accumwhat-m"><?= $l['datetime-m'] ?></label>
                    </div>
                    <div class="mb-1"><?= $l['resources-will-be'] ?></div>
                    <table class="w-100">
                      <tr><th scope="row" class="fw-normal text-start" style="width: 50%"><?= $l['metal'] ?></th><td class="text-start"><span id="allpln-accumwhat-met" data-report-cell="allpln-accumwhat-met">0</span></td></tr>
                      <tr><th scope="row" class="fw-normal text-start"><?= $l['crystal'] ?></th><td class="text-start"><span id="allpln-accumwhat-crys" data-report-cell="allpln-accumwhat-crys">0</span></td></tr>
                      <tr><th scope="row" class="fw-normal text-start"><?= $l['deuterium'] ?></th><td class="text-start"><span id="allpln-accumwhat-deut" data-report-cell="allpln-accumwhat-deut">0</span></td></tr>
                    </table>
                  </div>
                  <div class="border rounded p-2 flex-grow-1">
                    <div class="fw-semibold mb-1"><?= $l['accumulate-when'] ?></div>
                    <div class="mb-1"><?= $l['specify-res-quant'] ?></div>
                    <table>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="allpln-accumwhen-met"><?= $l['metal'] ?></label></th>
                        <td><input id="allpln-accumwhen-met" type="text" name="allpln-accumwhen-met" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="allpln-accumwhen-crys"><?= $l['crystal'] ?></label></th>
                        <td><input id="allpln-accumwhen-crys" type="text" name="allpln-accumwhen-crys" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                      <tr>
                        <th scope="row" class="fw-normal text-start"><label for="allpln-accumwhen-deut"><?= $l['deuterium'] ?></label></th>
                        <td><input id="allpln-accumwhen-deut" type="text" name="allpln-accumwhen-deut" class="form-control form-control-sm input-10columns" value="0"></td>
                      </tr>
                    </table>
                    <div class="mt-1"><span id="allpln-accumwhen-msg" data-report-cell="allpln-accumwhen-msg"></span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-fleet"><?= $l['fleet-production'] ?></button>
            </h2>
            <div id="all-pln-acc-fleet" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <?php $techs = getTechsByType(5);?>
                <div class="pfg-scroll-x">
                  <table id="all-pln-fleet-prod" class="lined w-100">
                    <tr>
                      <th><?= $l['ship'] ?></th><th><?= $l['per-hour'] ?></th><th><?= $l['per-day'] ?></th><th><?= $l['per-week'] ?></th>
                    </tr>
                    <?php $row = 0;?>
                    <?php foreach ($techs as $tech) :?>
                    <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>">
                      <td class="text-start"><?=$l[$techData[$tech][0]]?></td><?php foreach (array('per-hour', 'per-day', 'per-week') as $col): ?><td class="text-center" data-report-cell="<?= $techData[$tech][0] ?>.<?= $col ?>">0</td><?php endforeach; ?>
                    </tr>
                    <?php endforeach; ?>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <div class="accordion-item">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#all-pln-acc-defense"><?= $l['defense-production'] ?></button>
            </h2>
            <div id="all-pln-acc-defense" class="accordion-collapse collapse" data-bs-parent="#all-planets-accordion">
              <div class="accordion-body">
                <?php $techs = getTechsByType(6);?>
                <div class="pfg-scroll-x">
                  <table id="all-pln-defense-prod" class="lined w-100">
                    <tr>
                      <th><?= $l['building'] ?></th><th><?= $l['per-hour'] ?></th><th><?= $l['per-day'] ?></th><th><?= $l['per-week'] ?></th>
                    </tr>
                    <?php $row = 0;?>
                    <?php foreach ($techs as $tech) :?>
                    <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>">
                      <td class="text-start"><?=$l[$techData[$tech][0]]?></td><?php foreach (array('per-hour', 'per-day', 'per-week') as $col): ?><td class="text-center" data-report-cell="<?= $techData[$tech][0] ?>.<?= $col ?>">0</td><?php endforeach; ?>
                    </tr>
                    <?php endforeach; ?>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
  <div id="warning">
    <div id="warning-message"></div>
  </div>
</div>

    </div> <!-- End col-md-10 -->
  </div> <!-- End row -->
</div> <!-- End container-fluid -->

<!-- The anomaly scanner's conversion into lithium, for the one-planet tab -->
<div class="modal fade" role="dialog" id="ias-modal" tabindex="-1" aria-labelledby="ias-modal-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="ias-modal-label"><?= $l['anomaly-scanner'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div id="ias-fields" class="d-grid gap-2 align-items-center" style="grid-template-columns: auto auto;">
          <label for="ias-level"><?= $l['ias-level'] ?></label>
          <input id="ias-level" type="text" name="ias-level" class="form-control form-control-sm input-4columns" value="0">
          <label for="ias-discount"><?= $l['ias-discount'] ?></label>
          <input id="ias-discount" type="text" name="ias-discount" class="form-control form-control-sm input-5columns" value="0">
          <label for="ias-resource"><?= $l['ias-resource'] ?></label>
          <select id="ias-resource" name="ias-resource" class="form-select form-select-sm w-auto">
            <option value="0" selected="selected"><?= $l['metal'] ?></option>
            <option value="1"><?= $l['crystal'] ?></option>
            <option value="2"><?= $l['deuterium'] ?></option>
          </select>
          <label for="ias-workload"><?= $l['ias-workload'] ?></label>
          <select id="ias-workload" name="ias-workload" class="form-select form-select-sm w-auto">
            <?php for ($w = 100; $w >= 10; $w -= 10): ?>
            <option value="<?= $w ?>"<?= $w === 100 ? ' selected="selected"' : '' ?>><?= $w ?>%</option>
            <?php endfor; ?>
          </select>
          <span><?= $l['ias-lithium'] ?></span>
          <span id="ias-lithium" data-report-cell="ias-lithium">0</span>
          <span><?= $l['ias-cost'] ?></span>
          <span id="ias-cost" data-report-cell="ias-cost">0</span>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" data-bs-dismiss="modal"><?= $l['done'] ?></button>
      </div>
    </div>
  </div>
</div>

<?php require_once '../../analitics.tpl'; ?>

<script type="module">
  document.addEventListener('DOMContentLoaded', function() {
  if (typeof bootstrapAvailable !== 'function' || !bootstrapAvailable() || typeof initializeProductionCalculator !== 'function' || typeof initProductionProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
    attachTooltips(document);
    initializeProductionCalculator();
    initProductionProfiles();
  });
</script>

</body>
</html>
