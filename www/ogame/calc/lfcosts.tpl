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

  <script>
    // Put the stored race on <html> before the first paint: costs.css then shows only
    // that race's building rows and level inputs, so nothing shifts when renderHideNShow()
    // runs after load. A profile planet's race is applied later, by the calculator.
    (function () {
      let race = 1;
      try {
        const stored = Number(JSON.parse(localStorage.getItem('options_lfcosts') || '{}').race);
        if (stored >= 1 && stored <= 4) race = stored;
      } catch {
        race = 1; // storage blocked or not JSON: the calculator's default
      }
      document.documentElement.dataset.lfRace = String(race);
    })();
  </script>

  <!-- Custom styles -->
  <link type="text/css" href="/css/langs.css?v=<?php echo assetVersion($pfgPath, '/css/langs.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/css/common.css?v=<?php echo assetVersion($pfgPath, '/css/common.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/ogame/calc/css/costs.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/costs.css'); ?>" rel="stylesheet">
  <!-- #lfcosts is as wide as its content (min-content), so a first paint made while the HTML is
       still streaming in shows a narrow box that then jumps. Hold the first paint until the
       marker after the panel is parsed. Browsers without rel=expect ignore this. -->
  <link rel="expect" href="#lfcosts-end" blocking="render">

  <!-- Utility libraries -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-costs.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-costs.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-lifeform.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-lifeform.js'); ?>" defer></script>
  <script src="/ogame/calc/js/dom-utils.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/dom-utils.js'); ?>" defer></script>
  <!-- Player profiles -->
  <script src="/ogame/calc/js/profiles-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-store.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-store.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-fields.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-fields.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-widgets.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-widgets.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-binders.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-binders.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-ui.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-ui.js'); ?>" defer></script>
  <script src="/ogame/calc/js/lfcosts-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/lfcosts-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/lfcosts-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/lfcosts-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/lfcosts-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/lfcosts-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/lfcosts-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/lfcosts-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/lfcosts-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/lfcosts-profile.js'); ?>" defer></script>

<script type="module">
    // A module, so it runs after the deferred scripts above have defined `options`.
    // The decimal separator is used by the functions that validate the numbers typed into the inputs
    // A missing `options` means a deferred script never ran
    // (blocked or failed request): show the banner and stop instead of throwing
    // the ReferenceError Hawk logs as a separate group per symbol.
    if (typeof options === 'undefined') {
      pfgScriptsFailed();
    } else {
      options.decimalSeparator=<?= json_encode($l['decimal-separator']) ?>;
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
      options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
      options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
      options.dialogOk = <?= json_encode($l['dialog-ok']) ?>;
      options.dialogAttentionLabel = <?= json_encode($l['dialog-attention']) ?>;
      options.energyCostToBuildLabel = <?= json_encode($l['energy-cost-to-build']) ?>;

      options.lfEffects = <?= json_encode($lfResearchEffects) ?>;
      options.effectsText = <?= json_encode(array_combine(
        ['toggle', 'col', 'race-level', 'race-level-hint', 'amp-group', 'amp-total', 'summary-title', 'base', 'now', 'after', 'delta', 'capped-hint', 'rate', 'astro-hint'],
        array_map(fn($key) => $l['lf-effects-'.$key], ['toggle', 'col', 'race-level', 'race-level-hint', 'amp-group', 'amp-total', 'summary-title', 'base', 'now', 'after', 'delta', 'capped-hint', 'rate', 'astro-hint'])
      )) ?>;
      options.effectsCategories = <?= json_encode($lfEffectCategoryLabels) ?>;
      options.techCosts = {
              <?php $first = true; ?>
              <?php foreach ($techData as $id => $tech): ?>
              <?=(!$first)?',':''?><?= $id ?>:[<?= $tech[2] ?>, <?= $tech[3] ?>, <?= $tech[4] ?>, <?= $tech[5] ?>,
                <?= $tech[6] ?>, <?= $tech[7] ?>, <?= $tech[8] ?>, <?= $tech[9] ?>, <?= $tech[10] ?>, <?= $tech[11] ?>]
              <?php $first = false; ?>
              <?php endforeach; ?>
          };

      options.researchList = [
          <?php $first = true; foreach ($techData as $id => $tech): if ($tech[1] == 2): ?>
          <?=(!$first)?',':''?>{id: <?=$id?>, key: <?=json_encode($tech[0])?>, name: <?=json_encode($l[$tech[0]])?>, race: <?=(int)($id/1000)?>}
          <?php $first = false; endif; endforeach; ?>
      ];

      // Captions of the calculation-error report (lfcosts-data-collector.js):
      // the result columns, the summary rows and the fields it names.
      options.reportText = <?= json_encode(array(
        'metal' => $l['metal'], 'crystal' => $l['crystal'], 'deuterium' => $l['deuterium'],
        'msu' => $l['msu'], 'time' => $l['time'], 'points' => $l['points'], 'dm' => $l['dm-abbr'],
        'total' => $l['total'], 'grand-total' => $l['grand-total'], 'res-needed' => $l['res-needed'],
        'transports' => $l['transports-needed'], 'sc' => $l['sc-short'], 'lc' => $l['lc-short'],
        'level' => $l['level'], 'from-level' => $l['from-level'], 'to-level' => $l['to-level'],
        'parameters' => $l['parameters'], 'exchange-rates' => $l['exchange-rates'], 'cargo-cap-increase' => $l['cargo-cap-increase'],
      )) ?>;
    }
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

<div id="lfcosts">
  <div class="border rounded position-relative">
    <div class="d-flex flex-wrap align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1">
        <?= $l['title'] ?>
      </div>
      <div id="pf-planet-box" class="pf-header-bodies d-flex align-items-center gap-1 ms-auto ps-2 me-1 d-none">
        <label for="pf-planet"><?= $l['planet'] ?></label>
        <select id="pf-planet" class="form-select form-select-sm w-auto"></select>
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
          <button class="nav-link" id="param-buildings-tab" data-bs-toggle="tab" data-bs-target="#param-buildings" type="button" role="tab"><?= $l['buildings'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-researches-tab" data-bs-toggle="tab" data-bs-target="#param-researches" type="button" role="tab"><?= $l['researches'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-common-tab" data-bs-toggle="tab" data-bs-target="#param-common" type="button" role="tab"><?= $l['param-tab-common'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link active" id="param-lifeforms-tab" data-bs-toggle="tab" data-bs-target="#param-lifeforms" type="button" role="tab"><?= $l['lifeforms'] ?></button>
        </li>
      </ul>
      <div id="general-settings" class="tab-content">
        <!-- Buildings tab: robot factory, nanite -->
        <div class="tab-pane fade p-2" id="param-buildings" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <div class="d-flex align-items-center gap-1">
              <label for="robot-factory-level"><?= $l['robot-factory'] ?></label>
              <input id="robot-factory-level" type="text" name="robot-factory-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="nanite-factory-level"><?= $l['nanite-factory'] ?></label>
              <input id="nanite-factory-level" type="text" name="nanite-factory-level" class="form-control form-control-sm level-input" value="0">
            </div>
          </div>
        </div>
        <!-- Common tab: universe speed, class, full-numbers -->
        <div class="tab-pane fade p-2" id="param-common" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center">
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
            <div class="d-flex align-items-center gap-1 ms-3">
              <input id="full-numbers" type="checkbox" name="full-numbers" class="form-check-input">
              <label for="full-numbers"><?= $l['full-numbers'] ?></label>
            </div>
            <fieldset class="d-flex align-items-center gap-2 ms-3 fieldset-reset">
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
            <div class="d-flex align-items-center">
              <label for="exchange-rates-m" class="me-1"><?= $l['exchange-rates'] ?>:</label>
              <input id="exchange-rates-m" type="text" name="exchange-rates-m" class="form-control form-control-sm level-input" value="1">:
              <input id="exchange-rates-c" type="text" name="exchange-rates-c" class="form-control form-control-sm level-input" value="1.5" aria-label="<?= htmlspecialchars($l['exchange-rates'] . ': ' . $l['crystal'], ENT_QUOTES) ?>">:
              <input id="exchange-rates-d" type="text" name="exchange-rates-d" class="form-control form-control-sm level-input" value="3" aria-label="<?= htmlspecialchars($l['exchange-rates'] . ': ' . $l['deuterium'], ENT_QUOTES) ?>">
            </div>
          </div>
        </div>
        <!-- Researches tab: ion tech, hyper tech, cost/time reduction -->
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
          <div class="form-check">
            <input id="lf-effects-toggle" class="form-check-input" type="checkbox">
            <label class="form-check-label" for="lf-effects-toggle"><?= $l['lf-effects-toggle'] ?></label>
          </div>
          <div id="lf-effects-inputs" class="lf-effects-only">
            <div class="d-flex align-items-center gap-1 my-1">
              <span class="fw-semibold"><?= $l['lf-effects-race-level'] ?></span>
              <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-effects-amp-hint'], ENT_QUOTES) ?>"></i>
            </div>
            <div class="d-flex flex-wrap gap-2 mb-1">
              <?php for ($r = 1; $r <= 4; $r++): ?>
              <!-- data-level-race, not data-race: renderHideNShow() hides #lf-effects-inputs
                   div[data-race] of the other races; these four fields are always visible. -->
              <div class="d-flex align-items-center gap-1" data-level-race="<?= $r ?>">
                <label for="lf-race-level-<?= $r ?>" title="<?= htmlspecialchars($l['lf-effects-race-level-hint'], ENT_QUOTES) ?>"><?= $l['race-'.$r] ?></label>
                <input id="lf-race-level-<?= $r ?>" type="text" class="form-control form-control-sm level-input" value="0">
                <span class="lf-race-level-badge" hidden><?= $l['lf-effects-active-race'] ?></span>
              </div>
              <?php endfor; ?>
            </div>
            <div id="lf-amp-group" hidden>
              <div><?= $l['lf-effects-amp-group'] ?></div>
              <div class="d-flex flex-wrap gap-2 align-items-center">
                <div data-race="1" hidden>
                  <label for="metropolis-level"><?= $l['metropolis'] ?></label>
                  <input id="metropolis-level" type="text" class="form-control form-control-sm level-input" value="0">
                </div>
                <div data-race="3" hidden>
                  <label for="hpt-level"><?= $l['high-perf-transf'] ?></label>
                  <input id="hpt-level" type="text" class="form-control form-control-sm level-input" value="0">
                </div>
                <div data-race="3" hidden>
                  <label for="cmp-level"><?= $l['chip-mass-prod'] ?></label>
                  <input id="cmp-level" type="text" class="form-control form-control-sm level-input" value="0">
                </div>
              </div>
            </div>
            <div id="lf-amp-total" aria-live="polite"></div>
            <div id="lf-amp-inline-hint"><small class="text-body-secondary"><?= $l['lf-effects-amp-inline'] ?></small></div>
          </div>
        </div>
        <!-- Lifeforms tab: race, megalith, mrc, cargo capacity increase -->
        <div class="tab-pane fade show active p-2" id="param-lifeforms" role="tabpanel">
          <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
            <div class="d-flex align-items-center gap-1">
              <label for="race-selector"><?= $l['race'] ?></label>
              <select id="race-selector" name="race-selector" class="form-select form-select-sm w-auto">
              <?php for ($r = 1; $r <= 4; $r++):?>
                <option value="<?=$r?>" <?php if ($r == 1):?>selected="selected"<?php endif; ?>><?= $l['race-'.$r] ?></option>
              <?php endfor; ?>
              </select>
              <script>
                // The select's width follows the race name, so show the stored race from the first paint too.
                document.getElementById('race-selector').value = document.documentElement.dataset.lfRace || '1';
              </script>
            </div>
            <div id="megalith-level-wrap" class="align-items-center gap-1" data-race="2">
              <label id="lbl-megalith-level" for="megalith-level"><?= $l['megalith'] ?></label>
              <input id="megalith-level" type="text" name="megalith-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div id="mrc-level-wrap" class="align-items-center gap-1" data-race="2">
              <label id="lbl-mrc-level" for="mrc-level"><?= $l['mineral-res-centre'] ?></label>
              <input id="mrc-level" type="text" name="mrc-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div id="research-centre-level-wrap" class="align-items-center gap-1" data-race="1">
              <label id="lbl-research-centre-level" for="research-centre-level"><?= $l['research-centre'] ?></label>
              <input id="research-centre-level" type="text" name="research-centre-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div id="rune-tech-level-wrap" class="align-items-center gap-1" data-race="2">
              <label id="lbl-rune-tech-level" for="rune-tech-level"><?= $l['rune-tech'] ?></label>
              <input id="rune-tech-level" type="text" name="rune-tech-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div id="rbt-res-centre-level-wrap" class="align-items-center gap-1" data-race="3">
              <label id="lbl-rbt-res-centre-level" for="rbt-res-centre-level"><?= $l['rbt-res-centre'] ?></label>
              <input id="rbt-res-centre-level" type="text" name="rbt-res-centre-level" class="form-control form-control-sm level-input" value="0">
            </div>
            <div id="vortex-chamber-level-wrap" class="align-items-center gap-1" data-race="4">
              <label id="lbl-vortex-chamber-level" for="vortex-chamber-level"><?= $l['vortex-chamber'] ?></label>
              <input id="vortex-chamber-level" type="text" name="vortex-chamber-level" class="form-control form-control-sm level-input" value="0">
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center mb-1">
            <div class="d-flex align-items-center gap-1">
              <label for="research-cost-reduction"><?= $l['research-cost-reduction'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="research-cost-reduction" type="text" name="research-cost-reduction" class="form-control fleet-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
              <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= $l['times-hint'] ?>"></i>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="research-time-reduction"><?= $l['research-time-reduction'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="research-time-reduction" type="text" name="research-time-reduction" class="form-control fleet-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
              <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= $l['times-hint'] ?>"></i>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <span><?= $l['cargo-cap-increase'] ?></span>
            <div class="d-flex align-items-center gap-1">
              <label for="sc-capacity-increase"><?= $l['sc-short'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="sc-capacity-increase" type="text" name="sc-capacity-increase" class="form-control fleet-input m-0" value="0">
                <span class="input-group-text">%</span>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="lc-capacity-increase"><?= $l['lc-short'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="lc-capacity-increase" type="text" name="lc-capacity-increase" class="form-control fleet-input m-0" value="0">
                <span class="input-group-text">%</span>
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
            <?php $colHeaders[0] = ($j == 2) ? 'research' : 'building'; ?>
            <div class="tab-pane fade <?= $j === $firstInnerTab ? 'show active' : '' ?> no-mp" id="tab-<?=$i?>-<?=$j?>" role="tabpanel">
              <?php if ($j == 2): ?>
              <div id="research-race-selector-<?=$i?>" class="d-flex flex-wrap gap-2 align-items-center p-2 research-race-selector">
                <label for="research-race-dd-<?=$i?>"><?= $l['race'] ?></label>
                <select id="research-race-dd-<?=$i?>" class="form-select form-select-sm w-auto research-race-dropdown" data-tab="<?=$i?>">
                  <?php for ($r = 1; $r <= 4; $r++):?>
                  <option value="<?=$r?>"><?= $l['race-'.$r] ?></option>
                  <?php endfor; ?>
                </select>
                <select id="research-select-<?=$i?>" class="form-select form-select-sm w-auto" aria-label="<?= htmlspecialchars($l['research'], ENT_QUOTES) ?>"></select>
                <button id="research-add-btn-<?=$i?>" class="btn btn-sm btn-outline-secondary research-add-btn" data-tab="<?=$i?>"><?= $l['universe-add'] ?></button>
              </div>
              <?php endif; ?>
              <div class="pfg-scroll-x pfg-sticky-col">
                <table id="table-<?=$i?>-<?=$j?>" class="lined">
                  <tr>
                    <th style="display: none;"></th>
                    <?php foreach ($colHeaders as $idx => $header) :?>
                    <th class="<?= ($idx > 0) ? 'text-center' : 'pfg-sticky' ?>">
                      <?php if ($header == 'dm-abbr'): ?>
                        <abbr data-bs-toggle="tooltip" title="<?= $l['dm-explanation'] ?>"><?=$l[$header] ?></abbr>
                      <?php else: ?>
                        <?=$l[$header] ?>
                      <?php endif; ?>
                    </th>
                    <?php endforeach; ?>
                  </tr>
                  <?php if ($j != 2): ?>
                  <?php $techs = getTechsByType($j); $row = 1; ?>
                  <?php $energyHintBuildings = [1002, 2002, 3002, 4002]; ?>
                  <?php foreach ($techs as $tech) :?>
                  <?php // data-race: costs.css shows only the stored race's rows from the first paint (see the script in <head>). ?>
                  <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>" data-race="<?= intdiv((int) $tech, 1000) ?>" data-report-key="<?= $techData[$tech][0] ?>">
                    <td style="display: none;"><?=$tech?></td>
                    <td class="min pfg-sticky"><?=$l[$techData[$tech][0]]?><?php if (in_array($tech, $energyHintBuildings)): ?> <i class="bi bi-lightning-charge energy-cost-hint" data-bs-toggle="tooltip" title="<?= $l['energy-cost-to-build'] ?>: 0"></i><?php endif; ?></td>
                    <?php $techName = $l[$techData[$tech][0]]; ?>
                    <?php if ($i == 1): ?>
                    <td class="text-center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0" aria-label="<?= htmlspecialchars($techName . ': ' . $l['from-level'], ENT_QUOTES) ?>"></td>
                    <?php endif;?>
                    <td class="text-center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0" aria-label="<?= htmlspecialchars($techName . ': ' . $l[$i == 1 ? 'to-level' : 'level'], ENT_QUOTES) ?>"></td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">00:00:00</td>
                    <td class="text-center">0</td>
                    <?php if ($i == 0):?>
                      <td class="text-center">0</td>
                    <?php endif; ?>
                  </tr>
                  <?php endforeach; ?>
                  <?php endif; ?>
                  <tr>
                    <td style="display: none;">t</td>
                    <td colspan="<?= ($i == 1)?'2':'1' ?>" class="border-n"><?=$l['total']?></td>
                    <td class="border-n text-center">0</td>
                    <td class="border-n border-s border-w text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <?php if ($i == 0):?>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <?php endif; ?>
                    <td class="border-n border-s border-e text-center"><b>0</b></td>
                  </tr>
                  <tr class="lf-spacer"><td colspan="10" style="height: 5px">&nbsp;</td></tr>
                  <tr>
                    <td style="display: none;">gt</td>
                    <td colspan="<?= ($i == 1)?'3':'2' ?>" class="border-n border-w"><?=$l['grand-total']?></td>
                    <td class="border-n text-center">0</td>
                    <td class="border-n text-center">0</td>
                    <td class="border-n text-center">0</td>
                    <td class="border-n text-center">0</td>
                    <td class="border-n text-center">0</td>
                    <?php if ($i == 0):?>
                    <td class="border-n text-center"><b>0</b></td>
                    <?php endif; ?>
                    <td class="border-n border-e text-center">0</td>
                  </tr>
                  <tr>
                    <td style="display: none;">ra</td>
                    <td colspan="<?= ($i == 1)?'3':'2' ?>" class="border-w"><?= $l['res-available'] ?></td>
                    <td class="text-center"><input id="metal-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="metal-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['metal'], ENT_QUOTES) ?>"></td>
                    <td class="text-center"><input id="crystal-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="crystal-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['crystal'], ENT_QUOTES) ?>"></td>
                    <td class="text-center"><input id="deut-available-<?=$i?>-<?=$j?>" data-report-skip type="text" name="deut-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['deuterium'], ENT_QUOTES) ?>"></td>
                    <td colspan="<?= ($i == 0)?'4':'3' ?>" class="text-start border-e"><small id="resources-age-<?=$i?>-<?=$j?>" class="pf-resources-age text-body-secondary d-none"></small></td>
                  </tr>
                  <tr>
                    <td style="display: none;">dlv</td>
                    <td colspan="<?= ($i == 1)?'3':'2' ?>" class="border-w"><?= $l['res-needed'] ?></td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td class="text-center">0</td>
                    <td></td>
                    <td></td>
                    <?php if ($i == 0):?>
                    <td></td>
                    <?php endif; ?>
                    <td class="border-e"></td>
                  </tr>
                  <tr>
                    <td style="display: none;">gtt</td>
                    <td class="border-s border-w"><?=$l['transports-needed']?></td>
                    <td class="border-s text-center">0 <?=$l['sc-short']?></td>
                    <td class="border-s text-center">0 <?=$l['lc-short']?></td>
                    <td colspan="5" class="border-s text-center">&nbsp;</td>
                    <td class="border-s border-e text-center">&nbsp;</td>
                  </tr>
                </table>
              </div>
              <?php if ($j == 2): ?><div id="lf-effects-summary-<?=$i?>" class="lf-effects-summary p-2" hidden></div><?php endif; ?>
            </div>
            <?php endforeach; ?>
          </div> <!-- End inner tab-content -->
        <?php else: ?>
          <div class="p-2">
            <div class="d-flex align-items-center flex-wrap gap-2 py-1">
              <select id="tech-types-select" name="tech-types-select" class="form-select form-select-sm w-auto" aria-label="<?= htmlspecialchars($l['building'] . ' / ' . $l['research'], ENT_QUOTES) ?>">
                <optgroup label="<?=$l['buildings']?>">
                <?php $techs = getTechsByType(1);?>
                <?php foreach ($techs as $tech) :?>
                  <option value="<?=$tech?>" <?= ((int) $tech === 1)?'selected="selected"':'' ?>><?=$l[$techData[$tech][0]]?></option>
                <?php endforeach; ?>
                </optgroup>
                <?php $researchTechs = getTechsByType(2);?>
                <?php for ($r = 1; $r <= 4; $r++):?>
                <optgroup label="<?=$l['researches']?> (<?=$l['race-'.$r]?>)">
                <?php foreach ($researchTechs as $tech) :?>
                  <?php if (intdiv((int) $tech, 1000) === $r): ?>
                  <option value="<?=$tech?>"><?=$l[$techData[$tech][0]]?></option>
                  <?php endif; ?>
                <?php endforeach; ?>
                </optgroup>
                <?php endfor; ?>
              </select>
              <div class="d-flex align-items-center gap-2">
                <label for="tab2-from-level"><?= $l['from-level'] ?></label>
                <input id="tab2-from-level" type="text" name="tab2-from-level" class="form-control form-control-sm level-input" value="0">
                <label for="tab2-to-level"><?= $l['to-level'] ?></label>
                <input id="tab2-to-level" type="text" name="tab2-to-level" class="form-control form-control-sm level-input" value="0">
              </div>
            </div>
          </div>
          <div id="commons-table-div">
            <div class="pfg-scroll-x pfg-sticky-col">
              <table id="commons-table" class="lined">
                <tr>
                <?php foreach ($colHeadersOneCommon as $colName): ?>
                  <th><?=$l[$colName]?></th>
                <?php endforeach; ?>
                </tr>
                <tr class="lf-spacer">
                  <td colspan="7">&nbsp;</td>
                </tr>
                <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                  <td class="border-n border-w"><?=$l['total']?></td>
                  <td class="border-n text-center"><b>0</b></td>
                  <td class="border-n text-center"><b>0</b></td>
                  <td class="border-n text-center"><b>0</b></td>
                  <td class="border-n text-center"><b>0</b></td>
                  <td class="border-n text-center"><b>0</b></td>
                  <td class="border-n border-e text-center"><b>0</b></td>
                </tr>
                <tr>
                  <td class="border-w"><?= $l['res-available'] ?></td>
                  <td class="text-center"><input id="metal-available-2-1" data-report-skip type="text" name="metal-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['metal'], ENT_QUOTES) ?>"></td>
                  <td class="text-center"><input id="crystal-available-2-1" data-report-skip type="text" name="crystal-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['crystal'], ENT_QUOTES) ?>"></td>
                  <td class="text-center"><input id="deut-available-2-1" data-report-skip type="text" name="deut-available" class="form-control form-control-sm res-input" value="0" aria-label="<?= htmlspecialchars($l['res-available'] . ': ' . $l['deuterium'], ENT_QUOTES) ?>"></td>
                  <td colspan="3" class="text-start border-e"><small id="resources-age-2-1" class="pf-resources-age text-body-secondary d-none"></small></td>
                </tr>
                <tr>
                  <td class="border-w"><?= $l['res-needed'] ?></td>
                  <td class="text-center">0</td>
                  <td class="text-center">0</td>
                  <td class="text-center">0</td>
                  <td></td>
                  <td></td>
                  <td class="border-e"></td>
                </tr>
                <tr class="<?= ($row % 2) === 1 ? 'odd' : 'even' ?>">
                  <td class="border-s border-w"><?=$l['transports-needed']?></td>
                  <td class="border-s text-center">0 <?=$l['sc-short']?></td>
                  <td class="border-s text-center">0 <?=$l['lc-short']?></td>
                  <td colspan="4" class="border-s border-e"></td>
                </tr>
              </table>
            </div>
          </div>
          <div id="lf-effects-summary-2" class="lf-effects-summary p-2" hidden></div>
        <?php endif;?>
        </div>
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
<div id="lfcosts-end" hidden></div>

    </div> <!-- End col-md-10 -->
  </div> <!-- End row -->
</div> <!-- End container-fluid -->
<?php
  require_once '../../analitics.tpl';
?>

<script type="module">
document.addEventListener('DOMContentLoaded', function() {
  if (typeof initializeLfCostsCalculator !== 'function' || typeof initLfCostsProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
  initializeLfCostsCalculator();
  initLfCostsProfiles();
});
</script>

</body>
</html>
