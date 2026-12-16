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
  <link type="text/css" href="/ogame/calc/css/costs.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/costs.css'); ?>" rel="stylesheet">
  <!-- #costs is as wide as its content (min-content), so a first paint made while the HTML is
       still streaming in shows a narrow box that then jumps. Hold the first paint until the
       marker after the panel is parsed. Browsers without rel=expect ignore this. -->
  <link rel="expect" href="#costs-end" blocking="render">

  <!-- Utility libraries -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-production.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-production.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-costs.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-costs.js'); ?>" defer></script>

  <!-- DOM Utilities (jQuery replacement) -->
  <script src="/ogame/calc/js/dom-utils.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/dom-utils.js'); ?>" defer></script>

  <!-- New modular calculator architecture -->
  <script src="/ogame/calc/js/profiles-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-store.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-store.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-fields.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-fields.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-widgets.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-widgets.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-binders.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-binders.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-ui.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-ui.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-cargo.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-cargo.js'); ?>" defer></script>
  <script src="/ogame/calc/js/costs-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/costs-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/costs-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/costs-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/costs-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/costs-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/costs-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/costs-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/costs-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/costs-profile.js'); ?>" defer></script>

  <script>
    // Global options object
    var options = {};

    // the decimal separator will be used by the functions that validate numbers in inputs
    options.decimalSeparator = <?= json_encode($l['decimal-separator']) ?>;
    options.thousandsSeparator = <?= json_encode($l['thousands-separator']) ?>;
    options.datetimeY = <?= json_encode($l['datetime-y']) ?>;
    options.datetimeMo = <?= json_encode($l['datetime-mo']) ?>;
    options.datetimeW = <?= json_encode($l['datetime-w']) ?>;
    options.datetimeD = <?= json_encode($l['datetime-d']) ?>;
    options.datetimeH = <?= json_encode($l['datetime-h']) ?>;
    options.datetimeM = <?= json_encode($l['datetime-m']) ?>;
    options.datetimeS = <?= json_encode($l['datetime-s']) ?>;
    options.unitSuffix = <?= json_encode($l['unit-suffix']) ?>;
    options.scShort = <?= json_encode($l['sc-short']) ?>;
    options.lcShort = <?= json_encode($l['lc-short']) ?>;
    options.scFull = <?= json_encode($l['small-cargo']) ?>;
    options.lcFull = <?= json_encode($l['large-cargo']) ?>;
    options.warnindDivId = 'warning';
    options.warnindMsgDivId = 'warning-message';
    options.fieldHint = <?= json_encode($l['field-hint']) ?>;
    options.planetNumStr = <?= json_encode($l['planet-num']) ?>;
    options.doneTitle = <?= json_encode($l['done']) ?>;
    options.cancelTitle = <?= json_encode($l['cancel']) ?>;
    options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
    options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
    options.msgCantResearch = <?= json_encode($l['msg-cant-research']) ?>;
    options.msgLabLevelRaised = <?= json_encode($l['msg-lab-level-raised']) ?>;
    options.lfTerraformerTimeAuto = <?= json_encode($l['lf-terraformer-time-auto']) ?>;
    options.lfImportErrNotFound = <?= json_encode($l['lf-import-err-not-found']) ?>;
    options.lfImportErrIncomplete = <?= json_encode($l['lf-import-err-incomplete']) ?>;
    options.dialogOk = <?= json_encode($l['dialog-ok']) ?>;
    options.dialogConfirm = <?= json_encode($l['dialog-confirm']) ?>;
    options.cancel = <?= json_encode($l['cancel']) ?>;
    options.dialogAttentionLabel = <?= json_encode($l['dialog-attention']) ?>;
    options.serverDataFailedMsg = <?= json_encode($l['server-data-failed-msg']) ?>;
    options.dataFetchMsg = <?= json_encode($l['fetching-data']) ?>;
    options.universeFromProfile = <?= json_encode($l['pf-universe-from-profile']) ?>;
    // Captions of the result cells the calculation-error report names
    // (costs-data-collector.js, describeCell): the column, the summary row.
    options.reportText = <?= json_encode(array(
      'metal' => $l['metal'], 'crystal' => $l['crystal'], 'deuterium' => $l['deuterium'],
      'msu' => $l['msu'], 'energy' => $l['energy'], 'time' => $l['time'], 'points' => $l['points'],
      'dm' => $l['dm-abbr'], 'production' => $l['hourly-prod'], 'consumption' => $l['hourly-cons'],
      'total' => $l['total'], 'grand-total' => $l['grand-total'], 'res-needed' => $l['res-needed'],
      'level' => $l['level'], 'class' => $l['class'], 'moon' => $l['moon'],
      'exchange-rates' => $l['exchange-rates'],
      'cargo-cap-increase' => $l['cargo-cap-increase'], 'irn' => $l['irn'], 'start' => $l['start'],
    )) ?>;

    var unis = <?= universesJs($universes) ?>;

    options.techCosts = {
              <?php $first = true; ?>
              <?php foreach ($techData as $id => $tech): ?>
              <?=(!$first)?',':''?><?= $id ?>:[<?= $tech[2] ?>, <?= $tech[3] ?>, <?= $tech[4] ?>, <?= $tech[5] ?>]
              <?php $first = false; ?>
              <?php endforeach; ?>
      };
    options.techReqs = {
        <?php $first = true; ?>
         <?php foreach ($techReqs as $id => $req): ?>
         <?=(!$first)?',':''?><?= $id ?>:<?= $req ?>
         <?php $first = false; ?>
         <?php endforeach; ?>
    };

    // Minimal options.prm for IRN dialog compatibility
    options.prm = {
      irnLevel: 0,
      planetsSpin: 8,
      labLevels: [0, 0, 0, 0, 0, 0, 0, 0],
      labChoice: -1
    };
    options.currPlanetsCount = 8;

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

<div id="costs">
  <div class="border rounded position-relative">
    <div class="d-flex flex-wrap align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1">
        <?= $l['title'] ?>
      </div>
      <div id="pf-bodies-row" class="pf-header-bodies d-flex flex-wrap gap-2 justify-content-end align-items-center ms-auto ps-2 me-1 d-none">
        <div id="pf-planet-box" class="d-flex align-items-center gap-1">
          <label for="pf-planet"><?= $l['planet'] ?></label>
          <select id="pf-planet" class="form-select form-select-sm w-auto"></select>
        </div>
        <div id="pf-moon-box" class="d-flex align-items-center gap-1">
          <label for="pf-moon"><?= $l['moon'] ?></label>
          <select id="pf-moon" class="form-select form-select-sm w-auto"></select>
        </div>
      </div>
      <div id="reset" class="top-0 end-0 d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>
    <div id="general-settings-panel" class="border rounded m-1">
      <div class="d-flex align-items-center">
        <p class="border rounded subheader bg-primary-subtle mb-0 flex-grow-1"><?= $l['parameters'] ?></p>
      </div>
      <!-- Parameter Tabs -->
      <ul class="nav nav-tabs nav-tabs-sm" id="paramTabs" role="tablist">
        <li class="nav-item" role="presentation">
          <button class="nav-link active" id="param-buildings-tab" data-bs-toggle="tab" data-bs-target="#param-buildings" type="button" role="tab"><?= $l['buildings'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-researches-tab" data-bs-toggle="tab" data-bs-target="#param-researches" type="button" role="tab"><?= $l['researches'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-common-tab" data-bs-toggle="tab" data-bs-target="#param-common" type="button" role="tab"><?= $l['param-tab-common'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-lifeforms-tab" data-bs-toggle="tab" data-bs-target="#param-lifeforms" type="button" role="tab"><?= $l['lifeforms'] ?></button>
        </li>
      </ul>
      <div class="tab-content" id="paramTabContent">
        <!-- Buildings tab -->
        <div class="tab-pane fade show active p-2" id="param-buildings" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <div class="d-flex align-items-center gap-1">
              <label for="robot-factory-level"><?= $l['robot-factory'] ?> (<?= $l['planet'] ?>)</label>
              <input id="robot-factory-level" type="text" name="robot-factory-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="robot-factory-level-moon"><?= $l['robot-factory'] ?> (<?= $l['moon'] ?>)</label>
              <input id="robot-factory-level-moon" type="text" name="robot-factory-level-moon" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="nanite-factory-level"><?= $l['nanite-factory'] ?></label>
              <input id="nanite-factory-level" type="text" name="nanite-factory-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="shipyard-level"><?= $l['shipyard'] ?></label>
              <input id="shipyard-level" type="text" name="shipyard-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="research-lab-level"><?= $l['research-lab'] ?></label>
              <input id="research-lab-level" type="text" name="research-lab-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="use-irn" type="checkbox" name="use-irn" class="form-check-input">
              <label for="use-irn"><?= $l['irn'] ?></label>
              <!-- The lab level the network reaches: computed, never typed into.
                   It and the dialog's button show only while the network is on. -->
              <span id="irn-result" class="form-control form-control-sm level-input d-inline-block ui-state-disabled d-none">0</span>
              <button id="open-llc-dialog" class="btn btn-outline-secondary btn-sm d-none" type="button" data-bs-toggle="tooltip" title="<?= $l['calculate'] ?>">
                <i class="bi bi-calculator"></i>
              </button>
            </div>
          </div>
        </div>
        <!-- Researches tab -->
        <div class="tab-pane fade p-2" id="param-researches" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <div class="d-flex align-items-center gap-1">
              <label for="ion-tech-level"><?= $l['ion-tech'] ?></label>
              <input id="ion-tech-level" type="text" name="ion-tech-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="hyper-tech-level"><?= $l['hyper-tech'] ?></label>
              <input id="hyper-tech-level" type="text" name="hyper-tech-level" class="form-control form-control-sm level-input" value="0">
            </div>
          </div>
        </div>
        <!-- Common tab -->
        <div class="tab-pane fade p-2" id="param-common" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
            <div class="d-flex align-items-center gap-1">
              <label for="country"><?= $l['country'] ?></label>
              <select id="country" name="country" class="form-select form-select-sm w-auto">
                <option value="--">&nbsp;</option>
                <?php foreach ($countries ?: array() as $row): ?>
                <option value="<?= htmlspecialchars($row['lang'], ENT_QUOTES) ?>"><?= htmlspecialchars($row['name'], ENT_QUOTES) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="universe"><?= $l['universe'] ?></label>
              <select id="universe" name="universe" class="form-select form-select-sm w-auto"></select>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
            <div class="d-flex align-items-center gap-1">
              <label for="universe-speed"><?= $l['economy-speed'] ?></label>
              <select id="universe-speed" name="universe-speed" class="form-select form-select-sm w-auto">
                <option value="1" selected="selected">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="8">8</option>
                <option value="9">9</option>
                <option value="10">10</option>
              </select>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="research-speed"><?= $l['research-speed'] ?></label>
              <select id="research-speed" name="research-speed" class="form-select form-select-sm w-auto">
                <option value="1" selected="selected">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="8">8</option>
                <option value="9">9</option>
                <option value="10">10</option>
                <option value="11">11</option>
                <option value="12">12</option>
                <option value="13">13</option>
                <option value="14">14</option>
                <option value="15">15</option>
                <option value="16">16</option>
                <option value="17">17</option>
                <option value="18">18</option>
                <option value="19">19</option>
                <option value="20">20</option>
              </select>
              <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['research-speed-hint'], ENT_QUOTES) ?>"></i>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="research-bonus" type="checkbox" name="research-bonus" class="form-check-input">
              <label for="research-bonus"><?= $l['research-event'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="technocrat" type="checkbox" name="technocrat" class="form-check-input">
              <label for="technocrat"><?= $l['technocrat'] ?></label>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <fieldset class="d-flex align-items-center gap-2 fieldset-reset">
              <legend><?= $l['class'] ?>:</legend>
              <div class="d-flex align-items-center gap-1">
                <input id="class-0" type="radio" name="class" value="0" class="form-check-input">
                <label for="class-0"><?= $l['class-collector'] ?></label>
              </div>
              <div class="d-flex align-items-center gap-1">
                <input id="class-1" type="radio" name="class" value="1" class="form-check-input">
                <label for="class-1"><?= $l['class-general'] ?></label>
              </div>
              <div class="d-flex align-items-center gap-1">
                <input id="class-2" type="radio" name="class" value="2" class="form-check-input">
                <label for="class-2"><?= $l['class-discoverer'] ?></label>
              </div>
            </fieldset>
            <div class="d-flex align-items-center gap-1">
              <input id="is-trader" type="checkbox" name="is-trader" class="form-check-input">
              <label for="is-trader"><?= $l['is-trader'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="full-numbers" type="checkbox" name="full-numbers" class="form-check-input">
              <label for="full-numbers"><?= $l['full-numbers'] ?></label>
            </div>
            <div class="d-flex align-items-center">
              <label for="exchange-rates-m" class="me-1"><?= $l['exchange-rates'] ?>:</label>
              <input id="exchange-rates-m" type="text" name="exchange-rates-m" class="form-control form-control-sm level-input" value="1">:
              <input id="exchange-rates-c" type="text" name="exchange-rates-c" class="form-control form-control-sm level-input" value="1.5" aria-label="<?= $l['exchange-rates'] ?>-<?= $l['crystal'] ?>">:
              <input id="exchange-rates-d" type="text" name="exchange-rates-d" class="form-control form-control-sm level-input" value="3" aria-label="<?= $l['exchange-rates'] ?>-<?= $l['deuterium'] ?>">
            </div>
          </div>
        </div>
        <!-- LifeForms tab -->
        <div class="tab-pane fade p-2" id="param-lifeforms" role="tabpanel">
          <div class="d-flex flex-wrap gap-3 align-items-center">
            <div class="d-flex flex-wrap align-items-center gap-2 border rounded p-2">
              <span class="fw-semibold"><?= $l['class-collector'] ?>:</span>
              <div class="d-flex align-items-center gap-1">
                <label for="lf-collector-class-bonus"><?= $l['lf-class-bonus'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lf-collector-class-bonus" type="text" name="lf-collector-class-bonus" class="form-control level-input m-0" value="0" data-field-title="<?= $l['collectors-character-bonus'] ?>">
                  <span class="input-group-text">%</span>
                </div>
                <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-class-bonus-hint'], ENT_QUOTES) ?>"></i>
              </div>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2 border rounded p-2">
              <span class="fw-semibold"><?= $l['class-discoverer'] ?>:</span>
              <div class="d-flex align-items-center gap-1">
                <label for="discoverer-class-bonus"><?= $l['lf-class-bonus'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="discoverer-class-bonus" type="text" name="discoverer-class-bonus" class="form-control level-input m-0" value="0" data-field-title="<?= $l['discoverer-class-bonus'] ?>">
                  <span class="input-group-text">%</span>
                </div>
                <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['discoverer-class-bonus-hint'], ENT_QUOTES) ?>"></i>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1">
              <span><?= $l['lf-research-table-title'] ?></span>
              <button type="button" id="lf-research-table-open" class="btn btn-outline-secondary btn-sm" data-bs-toggle="tooltip" title="<?= $l['lf-full-table-hint'] ?>">
                <i class="bi bi-table"></i>
              </button>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="mineral-res-cntr-lvl"><?= $l['mineral-res-cntr-lvl'] ?></label>
              <input id="mineral-res-cntr-lvl" type="text" name="mineral-res-cntr-lvl" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="lf-terraformer-rdc"><?= $l['lf-terraformer-rdc'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="lf-terraformer-rdc" type="text" name="lf-terraformer-rdc" class="form-control level-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="lf-terraformer-time-rdc"><?= $l['lf-terraformer-time-rdc'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="lf-terraformer-time-rdc" type="text" name="lf-terraformer-time-rdc" class="form-control level-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
              <small id="lf-terraformer-time-auto" class="text-muted d-none"></small>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span><?= $l['cargo-cap-increase'] ?></span>
              <div class="d-flex align-items-center gap-1">
                <label for="sc-capacity-increase"><?= $l['sc-short'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="sc-capacity-increase" type="text" name="sc-capacity-increase" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="d-flex align-items-center gap-1">
                <label for="lc-capacity-increase"><?= $l['lc-short'] ?></label>
                <div class="input-group input-group-sm w-auto">
                  <input id="lc-capacity-increase" type="text" name="lc-capacity-increase" class="form-control level-input m-0" value="0">
                  <span class="input-group-text">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      <!-- Main Tabs -->
      <ul class="nav nav-tabs" id="mainTabs" role="tablist">
      <?php for ($i = 0; $i < count($tabTitles); $i++):?>
        <li class="nav-item" role="presentation">
          <button class="nav-link <?= $i === 0 ? 'active' : '' ?>" id="tabtag-<?=$i?>" data-bs-toggle="tab" data-bs-target="#tab-<?=$i?>" type="button" role="tab">
            <?= $l[$tabTitles[$i]] ?>
          </button>
        </li>
      <?php endfor; ?>
      </ul>
      <div class="tab-content" id="mainTabContent">
        <?php for ($i = 0; $i < count($tabTitles); $i++):?>
          <div class="tab-pane fade <?= $i === 0 ? 'show active' : '' ?>" id="tab-<?=$i?>" role="tabpanel">
          <?php if ($i < 2):?>
            <!-- Inner Tabs -->
            <ul class="nav nav-tabs" id="innerTabs<?=$i?>" role="tablist">
            <?php $colHeaders = ($i == 0)?$colHeadersAllOne:$colHeadersAllMult; ?>
            <?php $firstInnerTab = array_key_first($techTypes); ?>
            <?php foreach ($techTypes as $j => $type) :?>
              <li class="nav-item" role="presentation">
                <button class="nav-link <?= $j === $firstInnerTab ? 'active' : '' ?>" id="tabtag-<?=$i?>-<?=$j?>" data-bs-toggle="tab" data-bs-target="#tab-<?=$i?>-<?=$j?>" type="button" role="tab">
                  <?= $l[$type] ?>
                </button>
              </li>
            <?php endforeach; ?>
            </ul>
            <div class="tab-content">
              <?php foreach ($techTypes as $j => $type):?>
              <?php
                if ($j == 4) {
                  $colHeaders[0] = 'research';
                } elseif ($j == 5) {
                  $colHeaders[0] = 'ship';
                } else {
                  $colHeaders[0] = 'building';
                }
                if ($i == 0) {
                  if ($j == 5 || $j == 6) {
                    $colHeaders[1] = 'quantity';
                  } else {
                    $colHeaders[1] = 'level';
                  }
                }
                 // quantity column for planet/moon buildings on both the single- and multi-level tabs
                 $hasQtyCol = ($j == 2 || $j == 3);
                 // the Control Centre components show their effect in the same place instead
                 $hasEffectCol = ($j === 7);
                 $hasExtraCol = $hasQtyCol || $hasEffectCol;
                 $levelCols = ($i == 1) ? 2 : 1; // level columns: from+to (multi) or a single level
                 $qtyOffset = $hasExtraCol ? 1 : 0;
                 $qtyAfterIdx = ($i == 1) ? 2 : 1; // insert the extra header after to-level (multi) or level (single)
                 // the components use no energy, so their table has no energy column (costsTableLayout() agrees)
                 $hasEnergyCol = !$hasEffectCol;
                 $energyCols = $hasEnergyCol ? 1 : 0;
              ?>
              <div class="tab-pane fade <?= $j === $firstInnerTab ? 'show active' : '' ?> no-mp" id="tab-<?=$i?>-<?=$j?>" role="tabpanel">
                <div class="pfg-scroll-x pfg-sticky-col">
                  <table id="table-<?=$i?>-<?=$j?>" class="lined">
                    <tr>
                      <th style="display: none;"></th>
                      <?php foreach ($colHeaders as $idx => $header) :?>
                      <?php if ($header === 'energy' && !$hasEnergyCol) { continue; } ?>
                      <th class="<?= ($idx > 0) ? 'text-center' : 'pfg-sticky' ?>" style="white-space:nowrap">
                        <?php if ($header == 'dm-abbr'): ?>
                          <abbr data-bs-toggle="tooltip" title="<?= $l['dm-explanation'] ?>"><?=$l[$header] ?></abbr>
                        <?php else: ?>
                          <?=$l[$header] ?>
                        <?php endif; ?>
                      </th>
                       <?php if ($hasQtyCol && $idx == $qtyAfterIdx): ?>
                      <th class="text-center" style="white-space:nowrap"><?=$l['quantity'] ?></th>
                      <?php endif; ?>
                      <?php if ($hasEffectCol && $idx === $qtyAfterIdx): ?>
                      <th class="text-center" style="white-space:nowrap"><abbr data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['effect-hint'], ENT_QUOTES) ?>"><?= $l['effect'] ?></abbr></th>
                      <?php endif; ?>
                      <?php endforeach; ?>
                    </tr>
                    <?php $techs = getTechsByType($j); $row = 1;?>
                    <?php foreach ($techs as $tech) :?>
                    <?php
                      $techID = $j == 3 ? $tech + 10000 : $tech; // give moon buildings an id 1000 higher, so they can be told apart when reading row ids
                    ?>
                    <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>" data-report-key="<?= ($j == 3 ? 'moon.' : '') . $techData[$tech][0] ?>">
                      <td style="display: none;"><?=$techID?></td>
                      <td class="min pfg-sticky">
                        <?php if ($hasEffectCol): ?>
                        <!-- a component's name carries the game's description of its effect -->
                        <abbr data-bs-toggle="tooltip" title="<?= is_string($techData[$tech][0]) ? htmlspecialchars($l[$techData[$tech][0] . '-desc'], ENT_QUOTES) : '' ?>"><?=$l[$techData[$tech][0]]?></abbr>
                        <?php endif; ?>
                        <?php if (!$hasEffectCol): ?>
                        <?=$l[$techData[$tech][0]]?>
                        <?php endif; ?>
                        <?php if ($tech == 14 || $tech == 15): ?> <i class="bi bi-info-circle text-primary" data-bs-toggle="popover" data-bs-trigger="hover focus" data-bs-html="true" data-bs-content="<?= htmlspecialchars($l['robot-nanite-hint'], ENT_QUOTES) ?>"></i><?php endif; ?></td>
                      <?php if ($i == 1): ?>
                      <td class="text-center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0" aria-label="<?= $l[$colHeaders[1]] ?>"></td>
                      <?php endif;?>
                      <?php if ($j == 5 || $j == 6): ?>
                        <td class="text-center"><input type="text" class="form-control form-control-sm fleet-input ui-input-margin" value="0" aria-label="<?= $l[$colHeaders[$i == 1 ? 2 : 1]] ?>"></td>
                      <?php else: ?>
                        <td class="text-center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0" aria-label="<?= $l[$colHeaders[$i == 1 ? 2 : 1]] ?>"></td>
                      <?php endif; ?>
                       <?php if ($hasQtyCol): ?>
                        <td class="text-center"><input type="text" class="form-control form-control-sm qty-input ui-input-margin" value="1" style="text-align:center" aria-label="<?= $l['quantity'] ?>"></td>
                       <?php endif; ?>
                       <?php if ($hasEffectCol): ?>
                        <td class="text-center text-nowrap ias-effect" data-effect="<?= $techEffects[$tech] ?? '' ?>"><?= ($techEffects[$tech] ?? null) === null ? '—' : '0&nbsp;%' ?></td>
                       <?php endif; ?>
                      <td class="text-center">0</td>
                      <td class="text-center">0</td>
                      <td class="text-center">0</td>
                      <td class="text-center">0</td>
                      <?php if ($hasEnergyCol): ?>
                      <td class="text-center">0</td>
                      <?php endif; ?>
                      <td class="text-center">00:00:00</td>
                      <td class="text-center">0</td>
                      <?php if ($i == 0):?>
                        <td class="text-center">0</td>
                      <?php endif; ?>
                    </tr>
                    <?php endforeach; ?>
                    <tr data-row-key="total">
                      <td style="display: none;"></td>
                      <td colspan="<?= $levelCols ?>" class="border-n" ><?=$l['total']?></td>
                      <td class="border-n text-center" >0</td>
                      <?php if ($hasExtraCol): ?><td class="border-n"></td><?php endif; ?>
                      <td class="border-n border-s border-w text-center" ><b>0</b></td>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <?php if ($hasEnergyCol): ?>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <?php endif; ?>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <?php if ($i == 0):?>
                      <td class="border-n border-s text-center" ><b>0</b></td>
                      <?php endif; ?>
                      <td class="border-n border-s border-e text-center" ><b>0</b></td>
                    </tr>
                    <tr><td colspan="<?= 10 + $energyCols + $qtyOffset ?>" style="height: 5px">&nbsp;</td></tr>
                    <tr data-row-key="grand-total">
                      <td style="display: none;"></td>
                      <td colspan="<?= 1 + $levelCols + $qtyOffset ?>" class="border-n border-w" ><?=$l['grand-total']?></td>
                      <td class="border-n text-center" >0</td>
                      <td class="border-n text-center" >0</td>
                      <td class="border-n text-center" >0</td>
                      <td class="border-n text-center" >0</td>
                      <?php if ($hasEnergyCol): ?>
                      <td class="border-n text-center" >0</td>
                      <?php endif; ?>
                      <td class="border-n text-center" >0</td>
                      <?php if ($i == 0):?>
                      <td class="border-n text-center" ><b>0</b></td>
                      <?php endif; ?>
                      <td class="border-n border-e text-center" >0</td>
                    </tr>
                    <tr data-row-key="available">
                      <td style="display: none;"></td>
                      <td colspan="<?= 1 + $levelCols + $qtyOffset ?>" class="border-w"><?=$l['res-available']?></td>
                      <td class="text-center"><input id="metal-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="metal-available" class="form-control form-control-sm res-input" value="0"></td>
                      <td class="text-center"><input id="crystal-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="crystal-available" class="form-control form-control-sm res-input" value="0"></td>
                      <td class="text-center"><input id="deut-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="deut-available" class="form-control form-control-sm res-input" value="0"></td>
                      <td colspan="<?= ($i == 1 ? 3 : 4) + $energyCols ?>" class="text-start border-e"><small id="resources-age-<?=$i?>-<?=$j?>" class="pf-resources-age text-body-secondary d-none"></small></td>
                    </tr>
                    <tr data-row-key="needed">
                      <td style="display: none;"></td>
                      <td colspan="<?= 1 + $levelCols + $qtyOffset ?>" class="border-w"><?=$l['res-needed']?></td>
                      <td class="text-center">0</td>
                      <td class="text-center">0</td>
                      <td class="text-center">0</td>
                      <td></td>
                      <td colspan="<?= ($i == 1 ? 1 : 2) + $energyCols ?>"></td>
                      <td class="border-e"></td>
                    </tr>
                    <tr data-row-key="transport">
                      <td style="display: none;"></td>
                      <td class="border-s border-w"><?=$l['transports-needed']?></td>
                      <td class="border-s text-center">0 <?=$l['sc-short']?></td>
                      <td class="border-s text-center">0 <?=$l['lc-short']?></td>
                      <td colspan="<?= 5 + $energyCols + $qtyOffset ?>" class="border-s text-center">&nbsp;</td>
                      <td class="border-s border-e text-center">&nbsp;</td>
                    </tr>
                  </table>
                </div>
              </div>
              <?php endforeach; ?>
            </div> <!-- End inner tab-content -->
          <?php else: ?>
            <div class="p-2">
              <div class="d-flex flex-column gap-1 py-1">
                <div class="d-flex align-items-center flex-wrap gap-2">
                  <select id="tech-types-select" name="tech-types-select" class="form-select form-select-sm w-auto" aria-label="<?= $l['one-item-mult-levels'] ?>">
                  <?php $rangeTechTypes = [2 => 'buildings-planet', 3 => 'buildings-moon', 7 => 'ias-control-centre-tab', 4 => 'researches']; ?>
                  <?php foreach ($rangeTechTypes as $type => $typeName) :?>
                    <optgroup label="<?=$l[$typeName]?>">
                    <?php $techs = getTechsByType($type);?>
                    <?php foreach ($techs as $tech) :?>
                      <option value="<?=$tech?>" <?= ($tech==1)?'selected="selected"':'' ?> <?php if ($type === 7): ?>data-effect="<?= $techEffects[$tech] ?? '' ?>"<?php endif; ?>><?=$l[$techData[$tech][0]]?></option>
                    <?php endforeach; ?>
                    </optgroup>
                  <?php endforeach; ?>
                  </select>
                  <label for="tab2-from-level"><?= $l['from-level'] ?></label>
                  <input id="tab2-from-level" type="text" name="tab2-from-level" class="form-control form-control-sm level-input" value="0">
                  <label for="tab2-to-level"><?= $l['to-level'] ?></label>
                  <input id="tab2-to-level" type="text" name="tab2-to-level" class="form-control form-control-sm level-input" value="0">
                  <span id="range-booster-wrap" class="d-flex align-items-center gap-2">
                    <label for="booster"><?= $l['booster'] ?></label>
                    <select id="booster" name="booster" class="form-select form-select-sm w-auto">
                      <option value="0" selected="selected">0%</option>
                      <option value="1">10%</option>
                      <option value="2">20%</option>
                      <option value="3">30%</option>
                      <option value="4">40%</option>
                    </select>
                  </span>
                </div>
                <div id="range-producer-row" class="d-flex align-items-center flex-wrap gap-2">
                  <label for="energy-tech-level"><?= $l['energy-tech-level'] ?></label>
                  <input id="energy-tech-level" type="text" name="energy-tech-level" class="form-control form-control-sm level-input" value="0">
                  <label for="plasma-tech-level"><?= $l['plasma-tech-level'] ?></label>
                  <input id="plasma-tech-level" type="text" name="plasma-tech-level" class="form-control form-control-sm level-input" value="0">
                  <label for="max-planet-temp"><?= $l['max-planet-temp'] ?></label>
                  <input id="max-planet-temp" type="text" name="max-planet-temp" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['max-planet-temp'] ?>">
                  <label for="planet-pos"><?= $l['planet-pos'] ?></label>
                  <input id="planet-pos" type="text" name="planet-pos" class="form-control form-control-sm level-input" value="8" data-field-title="<?= $l['planet-pos'] ?>">
                </div>
                <div id="range-officers-row" class="d-flex align-items-center flex-wrap gap-3">
                  <div class="d-flex align-items-center gap-1"><input id="engineer" type="checkbox" name="engineer" class="form-check-input"><label for="engineer"><?= $l['engineer'] ?></label></div>
                  <div class="d-flex align-items-center gap-1"><input id="admiral" type="checkbox" name="admiral" class="form-check-input"><label for="admiral"><?= $l['admiral'] ?></label></div>
                  <div class="d-flex align-items-center gap-1"><input id="geologist" type="checkbox" name="geologist" class="form-check-input"><label for="geologist"><?= $l['geologist'] ?></label></div>
                  <div class="d-flex align-items-center gap-1"><input id="commander" type="checkbox" name="commander" class="form-check-input"><label for="commander"><?= $l['commander'] ?></label></div>
                </div>
              </div>
            </div>
            <div id="prods-table-div">
              <div class="pfg-scroll-x pfg-sticky-col">
                <table id="prods-table" class="lined w-100">
                  <tr>
                  <?php foreach ($colHeadersOneProd as $colName): ?>
                    <th><?=$l[$colName]?></th>
                  <?php endforeach; ?>
                  </tr>
                  <tr>
                    <td colspan="10">&nbsp;</td>
                  </tr>
                  <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                    <td class="border-n text-center" ><?=$l['total']?></td>
                    <td class="border-n border-s border-w text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s border-e text-center" ><b>0</b></td>
                  </tr>
                  <tr>
                    <td class="text-center"><?=$l['res-available']?></td>
                    <td class="text-center"><input id="prods-metal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['metal'] ?>"></td>
                    <td class="text-center"><input id="prods-crystal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['crystal'] ?>"></td>
                    <td class="text-center"><input id="prods-deut-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['deuterium'] ?>"></td>
                    <td colspan="6" class="text-start"><small id="prods-resources-age" class="pf-resources-age text-body-secondary d-none"></small></td>
                  </tr>
                  <tr>
                    <td class="text-center"><?=$l['res-needed']?></td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td></td>
                    <td colspan="5"></td>
                  </tr>
                  <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                    <td class="text-center" ><?=$l['transports-needed-short']?></td>
                    <td class="text-center" >0 <?=$l['sc-short']?></td>
                    <td class="text-center" >0 <?=$l['lc-short']?></td>
                    <td colspan="7" ></td>
                  </tr>
                </table>
              </div>
            </div>
            <div id="commons-table-div" style="display: none;">
              <div class="pfg-scroll-x pfg-sticky-col">
                <table id="commons-table" class="lined w-100">
                  <tr>
                  <?php foreach ($colHeadersOneCommon as $colName): ?>
                    <th><?=$l[$colName]?></th>
                  <?php endforeach; ?>
                  </tr>
                  <tr>
                    <td colspan="8">&nbsp;</td>
                  </tr>
                  <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                    <td class="border-n text-center" ><?=$l['total']?></td>
                    <td class="border-n border-s border-w text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s border-e text-center" ><b>0</b></td>
                  </tr>
                  <tr>
                    <td class="text-center"><?=$l['res-available']?></td>
                    <td class="text-center"><input id="commons-metal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['metal'] ?>"></td>
                    <td class="text-center"><input id="commons-crystal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['crystal'] ?>"></td>
                    <td class="text-center"><input id="commons-deut-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['deuterium'] ?>"></td>
                    <td colspan="4" class="text-start"><small id="commons-resources-age" class="pf-resources-age text-body-secondary d-none"></small></td>
                  </tr>
                  <tr>
                    <td class="text-center"><?=$l['res-needed']?></td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td></td>
                    <td colspan="3"></td>
                  </tr>
                  <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                    <td class="text-center" ><?=$l['transports-needed-short']?></td>
                    <td class="text-center" >0 <?=$l['sc-short']?></td>
                    <td class="text-center" >0 <?=$l['lc-short']?></td>
                    <td colspan="5" ></td>
                  </tr>
                </table>
              </div>
            </div>
            <!-- A Control Centre component: its effect at each level, and no energy (COSTS_RANGE_TABLES) -->
            <div id="ias-range-table-div" style="display: none;">
              <div class="pfg-scroll-x pfg-sticky-col">
                <table id="ias-range-table" class="lined w-100">
                  <tr>
                    <th><?= $l['level'] ?></th>
                    <th><?= $l['effect'] ?></th>
                    <th><?= $l['metal'] ?></th>
                    <th><?= $l['crystal'] ?></th>
                    <th><?= $l['deuterium'] ?></th>
                    <th><?= $l['msu'] ?></th>
                    <th><?= $l['time'] ?></th>
                    <th><?= $l['points'] ?></th>
                  </tr>
                  <tr>
                    <td colspan="8">&nbsp;</td>
                  </tr>
                  <tr class="odd">
                    <td colspan="2" class="border-n text-center" ><?=$l['total']?></td>
                    <td class="border-n border-s border-w text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s text-center" ><b>0</b></td>
                    <td class="border-n border-s border-e text-center" ><b>0</b></td>
                  </tr>
                  <tr>
                    <td colspan="2" class="text-center"><?=$l['res-available']?></td>
                    <td class="text-center"><input id="ias-metal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['metal'] ?>"></td>
                    <td class="text-center"><input id="ias-crystal-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['crystal'] ?>"></td>
                    <td class="text-center"><input id="ias-deut-available" data-report-skip type="text" class="form-control form-control-sm res-input" value="0" aria-label="<?= $l['res-available'] ?>-<?= $l['deuterium'] ?>"></td>
                    <td colspan="3" class="text-start"><small id="ias-resources-age" class="pf-resources-age text-body-secondary d-none"></small></td>
                  </tr>
                  <tr>
                    <td colspan="2" class="text-center"><?=$l['res-needed']?></td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td colspan="3"></td>
                  </tr>
                  <tr class="odd">
                    <td colspan="2" class="text-center" ><?=$l['transports-needed-short']?></td>
                    <td class="text-center" >0 <?=$l['sc-short']?></td>
                    <td class="text-center" >0 <?=$l['lc-short']?></td>
                    <td colspan="4" ></td>
                  </tr>
                </table>
              </div>
            </div>
          <?php endif;?>
          </div>
          <?php
            // the "all items - multiple levels" tab must not have tabs for ships and defense
            unset($techTypes[5]);
            unset($techTypes[6]);
          ?>
        <?php endfor; ?>
      </div> <!-- End main tab-content -->
  </div>
  <div id="warning">
    <div id="warning-message"></div>
  </div>
  <div id="hint" class="d-flex align-items-start gap-2">
    <i class="bi bi-info-circle"></i>
    <span id="hint-message"><?= $l['times-note'] ?></span>
  </div>
</div>
<div id="costs-end" hidden></div>

    </div> <!-- End col-md-10 -->
  </div> <!-- End row -->
</div> <!-- End container-fluid -->
<?php
  require_once '../../analitics.tpl';
?>

<script type="module">
// Initialize the calculator app
document.addEventListener('DOMContentLoaded', function() {
  if (typeof bootstrapAvailable !== 'function' || !bootstrapAvailable() || typeof initializeCostsCalculator !== 'function' || typeof initCostsProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
  // Bootstrap tabs are auto-initialized from markup
  // Bootstrap modals are auto-initialized from markup

  // Initialize Bootstrap tooltips
  attachTooltips(document);

  // Initialize Bootstrap popovers for hint icons
  attachPopovers(document);

  // Initialize the calculator app
  initializeCostsCalculator();
  initCostsProfiles();
});
</script>

<!-- Robot/Nanite factory build-time disclaimer Modal -->
<div class="modal fade" role="dialog" id="robot-nanite-disclaimer" tabindex="-1" aria-labelledby="robot-nanite-disclaimer-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title d-flex align-items-center gap-2" id="robot-nanite-disclaimer-label">
          <i class="bi bi-exclamation-triangle-fill text-warning"></i> <?= $l['disclaimer-title'] ?>
        </h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <?= str_replace(['{0}', '{1}'], ['/' . $lang . '/queue', '<i class="bi bi-info-circle text-primary"></i>'], $l['disclaimer-robot-nanite']) ?>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" data-bs-dismiss="modal"><?= $l['done'] ?></button>
      </div>
    </div>
  </div>
</div>

<!-- IRN Calculator Modal -->
<div class="modal fade" role="dialog" id="irn-calc" tabindex="-1" aria-labelledby="irn-calc-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="irn-calc-label"><?= $l['llc-dialog-title'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div id="irn-fields" class="mb-2">
          <div class="irn-field">
            <label for="irn-level"><?= $l['irn-level'] ?></label>
            <input id="irn-level" type="text" name="irn-level" class="form-control form-control-sm level-input" value="0">
          </div>
          <div class="irn-field">
            <label for="planetsSpin"><?= $l['planets-count'] ?></label>
            <div class="input-group input-group-sm" style="width: 100px;">
              <input id="planetsSpin" type="text" class="form-control text-center" value="8" readonly>
              <button class="btn btn-outline-secondary" type="button" id="planetsSpin-up">
                <i class="bi bi-caret-up-fill"></i>
              </button>
              <button class="btn btn-outline-secondary" type="button" id="planetsSpin-down">
                <i class="bi bi-caret-down-fill"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="irn-calc-info text-start">
          <?= $l['llc-dialog-info'] ?>
        </div>
        <div id="lab-levels-div">
          <table id="lab-levels-table" class="lined">
            <thead>
              <tr>
                <th><?= $l['planet'] ?></th>
                <th><?= $l['level'] ?></th>
                <th><?= $l['start'] ?></th>
              </tr>
            </thead>
            <tbody>
              <?php for ($i = 1; $i <= 8; $i++): ?>
              <tr class="<?= ($i % 2) === 1 ? 'odd' : 'even' ?>">
                <td class="text-center"><?= $l['planet-num'] ?><?=$i?></td>
                <td class="text-center"><input type="text" id="lablevel_<?=$i?>" name="lablevel_<?=$i?>" class="form-control form-control-sm input-3columns input-in-table" value="0"></td>
                <td class="text-center"><input type="radio" id="labchoice_<?=$i?>" name="start-pln" class="form-check-input" disabled></td>
              </tr>
              <?php endfor; ?>
            </tbody>
          </table>
        </div>
        <div class="irn-calc-info mt-2">
          <span><?= $l['resulting-lab-level'] ?></span>&nbsp;<span id="resulting-level"><b>?</b></span>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button type="button" class="btn btn-primary" id="irn-done-btn"><?= $l['done'] ?></button>
      </div>
    </div>
  </div>
</div>

<!-- LifeForm research bonuses full table Modal -->
<div class="modal fade" role="dialog" id="lf-research-table" tabindex="-1" aria-labelledby="lf-research-table-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="lf-research-table-label"><?= $l['lf-research-table-title'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div class="mb-2 d-flex justify-content-between align-items-center">
          <button type="button" class="btn btn-outline-secondary btn-sm" id="lf-research-table-get"><i class="bi bi-clipboard"></i> <?= $l['lf-get-from-ogame'] ?></button>
          <button type="button" class="btn btn-outline-danger btn-sm" id="lf-research-table-clear" data-bs-toggle="tooltip" title="<?= $l['lf-clear-table'] ?>"><i class="bi bi-trash"></i></button>
        </div>
        <div class="pfg-scroll-x">
          <table id="lf-research-bonuses-table" class="lined">
            <thead>
              <tr>
                <th><?= $l['lf-research-col'] ?></th>
                <th class="lf-col-value"><?= $l['lf-col-cost-reduction'] ?>,&nbsp;%</th>
                <th class="lf-col-value"><?= $l['lf-col-time-reduction'] ?>,&nbsp;%</th>
              </tr>
            </thead>
            <tbody id="lf-research-bonuses-tbody">
              <?php $lfResearchTechs = getTechsByType(4); ?>
              <?php $row = 0; ?>
              <?php foreach ($lfResearchTechs as $tech): ?>
              <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>" data-tech-id="<?= $tech ?>" data-report-key="<?= $techData[$tech][0] ?>">
                <td class="text-start"><?= $l[$techData[$tech][0]] ?></td>
                <td class="text-center"><input type="text" class="form-control form-control-sm input-3columns input-in-table lf-research-cost-input" value="0" aria-label="<?= $l['lf-col-cost-reduction'] ?>"></td>
                <td class="text-center"><input type="text" class="form-control form-control-sm input-3columns input-in-table lf-research-time-input" value="0" aria-label="<?= $l['lf-col-time-reduction'] ?>"></td>
              </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button type="button" class="btn btn-primary" id="lf-research-table-ok"><?= $l['done'] ?></button>
      </div>
    </div>
  </div>
</div>

<!-- LifeForm research bonuses paste-from-OGame Modal -->
<div class="modal fade" role="dialog" id="lf-research-paste" tabindex="-1" aria-labelledby="lf-research-paste-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="lf-research-paste-label"><?= $l['lf-paste-title'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div class="irn-calc-info mb-2"><?= $l['lf-paste-info'] ?></div>
        <textarea id="lf-research-paste-txtarea" class="form-control" rows="8" aria-label="<?= $l['lf-paste-title'] ?>"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button type="button" class="btn btn-primary" id="lf-research-paste-import"><?= $l['import'] ?></button>
      </div>
    </div>
  </div>
</div>

</body>
</html>
