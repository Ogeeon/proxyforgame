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

  // Unit ids rendered as count inputs. They must stay in sync with MOON_UNITS
  // in moon-core.js, which holds the matching build costs.
  $moonFleet = array(
    'small-cargo', 'large-cargo', 'light-fighter', 'heavy-fighter', 'cruiser',
    'battleship', 'colony-ship', 'recycler', 'esp-probe', 'bomber',
    'destroyer', 'death-star', 'battlecruiser', 'reaper', 'pathfinder'
  );
  // The solar satellite sits on the defense tab, the way the game lists it.
  // Its debris contribution still follows the 'satellite' group of MOON_UNITS,
  // so it feeds the field regardless of the "defenses to debris" setting.
  $moonDefenses = array(
    'rocket-launcher', 'light-laser', 'heavy-laser', 'gauss-cannon',
    'ion-cannon', 'plasma-turret', 'small-shield', 'large-shield',
    'solar-sat'
  );
?>
  <!-- Bootstrap 5 and Bootstrap Icons (CSS, icon font, JS bundle) -->
  <?php require_once '../../vendor.tpl'; ?>

  <!-- Custom styles -->
  <link type="text/css" href="/css/langs.css?v=<?php echo assetVersion($pfgPath, '/css/langs.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/css/common.css?v=<?php echo assetVersion($pfgPath, '/css/common.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/ogame/calc/css/moon.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/moon.css'); ?>" rel="stylesheet">

  <!-- Utility libraries and calculator modules -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
  <script src="/ogame/calc/js/dom-utils.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/dom-utils.js'); ?>" defer></script>
  <!-- Player profiles -->
  <script src="/ogame/calc/js/profiles-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-store.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-store.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-fields.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-fields.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-widgets.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-widgets.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-binders.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-binders.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-ui.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-ui.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-universe.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-universe.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-cargo.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-cargo.js'); ?>" defer></script>
  <script src="/ogame/calc/js/moon-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/moon-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/moon-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/moon-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/moon-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/moon-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/moon-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/moon-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/moon-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/moon-profile.js'); ?>" defer></script>

<script type="module">
    // A module, so it runs after the deferred scripts above have defined `options`.
    // `options` is defined in moon-orchestration.js; here we only fill in the
    // translation strings the renderer and validators read.
    // A missing `options` means a deferred script never ran
    // (blocked or failed request): show the banner and stop instead of throwing
    // the ReferenceError Hawk logs as a separate group per symbol.
    if (typeof options === 'undefined') {
      pfgScriptsFailed();
    } else {
      options.decimalSeparator = <?= json_encode($l['decimal-separator']) ?>;
      options.thousandsSeparator = <?= json_encode($l['thousands-separator']) ?>;
      options.warnindDivId = 'warning';
      options.warnindMsgDivId = 'warning-message';
      options.fieldHint = <?= json_encode($l['field-hint']) ?>;
      options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
      options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
      // Captions of the calculation-error report (moon-data-collector.js): the
      // panels its groups are named after, and every result cell by its id.
      options.reportText = <?= json_encode(array('destroy' => $l['destroy-title'], 'phalanx' => $l['phalanx-title'])) ?>;
      options.reportCells = <?= json_encode(array(
        'moon-destroy-chance' => $l['moon-destroy-chance'], 'ds-blow-chance' => $l['ds-blow-chance'],
        'moon-create-chance' => $l['moon-create-chance'], 'moon-size-range' => $l['moon-size-range'],
        'moon-size-roll-chance' => $l['moon-size-roll-chance'], 'max' => $l['report-max-count'],
        'metal-required' => $l['expenses'] . ', ' . $l['metal'],
        'crystal-required' => $l['expenses'] . ', ' . $l['crystal'],
        'deuterium-required' => $l['expenses'] . ', ' . $l['deuterium'],
        'metal-recyclable' => $l['recycling'] . ', ' . $l['metal'],
        'crystal-recyclable' => $l['recycling'] . ', ' . $l['crystal'],
        'deuterium-recyclable' => $l['recycling'] . ', ' . $l['deuterium'],
        'debris-total' => $l['recycling'] . ', ' . $l['total'],
        'recyclers' => $l['recycling'] . ', ' . $l['recyclers'],
        'phalanx-range' => $l['phalanx-range'], 'systems-in-range' => $l['systems-in-range'],
        'visible-systems' => $l['visible-systems'], 'phalanx-distance' => $l['distance'],
        'phalanx-lvl-required' => $l['phalanx-lvl-required'],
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

<div id="moon">

  <!-- ================= Moon destruction ================= -->
  <div class="border rounded mb-2">
    <div class="d-flex align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1"><?= $l['destroy-title'] ?></div>
      <div id="reset-ds" class="d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <div id="destroy-settings-panel" class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['parameters'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <label for="moon-size"><?= $l['moon-size'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="moon-size" type="text" name="moon-size" class="form-control level-input m-0" value="1" data-field-title="<?= $l['moon-size'] ?>">
            <span class="input-group-text"><?= $l['km'] ?></span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <label for="ds-count"><?= $l['ds-count'] ?></label>
          <input id="ds-count" type="text" name="ds-count" class="form-control form-control-sm level-input" value="1" data-field-title="<?= $l['ds-count'] ?>">
        </div>
      </div>
    </div>

    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['calc-results'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['moon-destroy-chance'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="moon-destroy-chance" data-report-cell="moon-destroy-chance" class="form-control chance-show ui-state-disabled m-0">0</div>
            <span class="input-group-text">%</span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['ds-blow-chance'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="ds-blow-chance" data-report-cell="ds-blow-chance" class="form-control chance-show ui-state-disabled m-0">0</div>
            <span class="input-group-text">%</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ================= Moon creation ================= -->
  <div class="border rounded">
    <div class="d-flex flex-wrap align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1"><?= $l['create-title'] ?></div>
      <div id="pf-planet-box" class="pf-header-bodies d-flex align-items-center gap-1 ms-auto ps-2 me-1 d-none">
        <label for="pf-planet"><?= $l['planet'] ?></label>
        <select id="pf-planet" class="form-select form-select-sm w-auto"></select>
      </div>
      <div id="reset-cr" class="d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <div id="create-settings-panel" class="border rounded m-1 p-2 pb-1">
      <ul class="nav nav-tabs" id="paramTabs" role="tablist">
        <li class="nav-item" role="presentation">
          <button class="nav-link active" id="param-common-tab" data-bs-toggle="tab" data-bs-target="#param-common" type="button" role="tab"><?= $l['param-tab-common'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-lifeforms-tab" data-bs-toggle="tab" data-bs-target="#param-lifeforms" type="button" role="tab"><?= $l['lifeforms'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-fleet-tab" data-bs-toggle="tab" data-bs-target="#param-fleet" type="button" role="tab"><?= $l['fleet'] ?></button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="param-defenses-tab" data-bs-toggle="tab" data-bs-target="#param-defenses" type="button" role="tab"><?= $l['defenses'] ?></button>
        </li>
      </ul>
      <div class="tab-content" id="paramTabContent">

        <!-- Common tab -->
        <div id="param-common" class="tab-pane fade show active p-2 pb-0" role="tabpanel">
          <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center mb-2">
            <div class="d-flex align-items-center gap-1">
              <label for="hypertech-lvl"><?= $l['hyper-tech'] ?></label>
              <input id="hypertech-lvl" type="text" name="hypertech-lvl" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['hyper-tech'] ?>">
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="general-class" type="checkbox" name="general-class" class="form-check-input">
              <label for="general-class"><?= $l['class'] ?>: <?= $l['class-general'] ?></label>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center mb-2">
            <div class="d-flex align-items-center gap-1">
              <label for="debris-percent"><?= $l['debris-percent'] ?></label>
              <select id="debris-percent" name="debris-percent" class="form-select form-select-sm w-auto">
                <option value="20">20%</option>
                <option value="30" selected="selected">30%</option>
                <option value="40">40%</option>
                <option value="50">50%</option>
                <option value="55">55%</option>
                <option value="60">60%</option>
                <option value="70">70%</option>
                <option value="80">80%</option>
              </select>
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="defense-debris-percent"><?= $l['defense-to-debris'] ?></label>
              <select id="defense-debris-percent" name="defense-debris-percent" class="form-select form-select-sm w-auto">
                <option value="0" selected="selected">0%</option>
                <option value="10">10%</option>
                <option value="20">20%</option>
                <option value="30">30%</option>
                <option value="40">40%</option>
                <option value="50">50%</option>
                <option value="55">55%</option>
                <option value="60">60%</option>
                <option value="70">70%</option>
                <option value="80">80%</option>
              </select>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
            <div class="d-flex align-items-center gap-1">
              <input id="deut-to-debris" type="checkbox" name="deut-to-debris" class="form-check-input">
              <label for="deut-to-debris"><?= $l['deut-to-debris'] ?></label>
            </div>
            <div class="d-flex align-items-center gap-1">
              <input id="promo-moon" type="checkbox" name="promo-moon" class="form-check-input">
              <label for="promo-moon"><?= $l['promo-moon'] ?></label>
            </div>
          </div>
        </div><!-- /param-common -->

        <!-- Life forms tab -->
        <div id="param-lifeforms" class="tab-pane fade p-2 pb-0" role="tabpanel">
          <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
            <div class="d-flex align-items-center gap-1">
              <label for="supra-refractor"><?= $l['supra-refractor'] ?></label>
              <input id="supra-refractor" type="text" name="supra-refractor" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['supra-refractor'] ?>">
            </div>
            <div class="d-flex align-items-center gap-1">
              <label for="rc-capacity-increase"><?= $l['cargo-cap-increase'] ?><?= $l['recycler'] ?></label>
              <div class="input-group input-group-sm w-auto">
                <input id="rc-capacity-increase" type="text" name="rc-capacity-increase" class="form-control m-0" value="0" data-field-title="<?= $l['cargo-cap-increase'] ?><?= $l['recycler'] ?>">
                <span class="input-group-text">%</span>
              </div>
            </div>
          </div>
        </div><!-- /param-lifeforms -->

        <!-- Fleet tab -->
        <div id="param-fleet" class="tab-pane fade p-2 pb-0" role="tabpanel">
          <p class="text-center small text-body-secondary mb-1"><?= $l['max-count-hint'] ?></p>
          <?php // Three groups, the three columns of the old table (unit k, k+3, k+6...); they sit side by side where there is room and wrap where there is not (moon.css, .unit-groups). ?>
          <div class="unit-groups">
<?php for ($column = 0; $column < 3; $column++): ?>
            <div class="unit-grid">
<?php foreach (array_values(array_filter($moonFleet, fn($k) => $k % 3 === $column, ARRAY_FILTER_USE_KEY)) as $unit): ?>
              <label for="<?= $unit ?>"><?= $l[$unit] ?></label>
              <span id="<?= $unit ?>-max" class="max-label" data-report-cell="<?= $unit ?>.max">0</span>
              <input id="<?= $unit ?>" type="text" name="<?= $unit ?>" class="form-control form-control-sm d-inline-block count-input" value="0" data-field-title="<?= $l[$unit] ?>">
<?php endforeach; ?>
            </div>
<?php endfor; ?>
          </div>
        </div><!-- /param-fleet -->

        <!-- Defenses tab -->
        <div id="param-defenses" class="tab-pane fade p-2 pb-0" role="tabpanel">
          <p class="text-center small text-body-secondary mb-1"><?= $l['max-count-hint'] ?></p>
          <?php // Three groups, the three columns of the old table (unit k, k+3, k+6...); they sit side by side where there is room and wrap where there is not (moon.css, .unit-groups). ?>
          <div class="unit-groups">
<?php for ($column = 0; $column < 3; $column++): ?>
            <div class="unit-grid">
<?php foreach (array_values(array_filter($moonDefenses, fn($k) => $k % 3 === $column, ARRAY_FILTER_USE_KEY)) as $unit): ?>
              <label for="<?= $unit ?>"><?= $l[$unit] ?></label>
              <span id="<?= $unit ?>-max" class="max-label" data-report-cell="<?= $unit ?>.max">0</span>
              <input id="<?= $unit ?>" type="text" name="<?= $unit ?>" class="form-control form-control-sm d-inline-block count-input" value="0" data-field-title="<?= $l[$unit] ?>">
<?php endforeach; ?>
            </div>
<?php endfor; ?>
          </div>
        </div><!-- /param-defenses -->

      </div><!-- /paramTabContent -->
    </div>

    <!-- Results -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['calc-results'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['moon-create-chance'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="moon-create-chance" data-report-cell="moon-create-chance" class="form-control chance-show ui-state-disabled m-0">0</div>
            <span class="input-group-text">%</span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['moon-size-range'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="moon-size-range" data-report-cell="moon-size-range" class="form-control size-show ui-state-disabled m-0">-</div>
            <span class="input-group-text"><?= $l['km'] ?></span>
          </div>
        </div>
      </div>
      <div class="mt-2">
        <p class="text-center small text-body-secondary mb-1"><?= $l['moon-size-hint'] ?></p>
        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
          <span><?= $l['moon-size-roll-chance'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="moon-size-roll-chance" data-report-cell="moon-size-roll-chance" class="form-control chance-show ui-state-disabled m-0">-</div>
            <span class="input-group-text">%</span>
          </div>
        </div>
        <div id="moon-size-variants" class="d-flex flex-wrap gap-1 justify-content-center mt-1"></div>
      </div>
    </div>

    <!-- Expenses -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['expenses'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['metal'] ?></span>
          <div id="metal-required" data-report-cell="metal-required" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['crystal'] ?></span>
          <div id="crystal-required" data-report-cell="crystal-required" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['deuterium'] ?></span>
          <div id="deuterium-required" data-report-cell="deuterium-required" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
      </div>
    </div>

    <!-- Recycling -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['recycling'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['metal'] ?></span>
          <div id="metal-recyclable" data-report-cell="metal-recyclable" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['crystal'] ?></span>
          <div id="crystal-recyclable" data-report-cell="crystal-recyclable" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['deuterium'] ?></span>
          <div id="deuterium-recyclable" data-report-cell="deuterium-recyclable" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
      </div>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center mt-2">
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['total'] ?></span>
          <div id="debris-total" data-report-cell="debris-total" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['recyclers'] ?></span>
          <div id="recyclers" data-report-cell="recyclers" class="form-control form-control-sm d-inline-block resource-show ui-state-disabled">0</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ================= Sensor phalanx ================= -->
  <div class="border rounded mt-2">
    <div class="d-flex flex-wrap align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1"><?= $l['phalanx-title'] ?></div>
      <div id="pf-moon-box" class="pf-header-bodies d-flex align-items-center gap-1 ms-auto ps-2 me-1 d-none">
        <label for="pf-moon"><?= $l['moon'] ?></label>
        <select id="pf-moon" class="form-select form-select-sm w-auto"></select>
      </div>
      <div id="reset-ph" class="d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <!-- Parameters, shared by both sub-blocks below -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['parameters'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center mb-2">
        <div class="d-flex align-items-center gap-1">
          <label for="phalanx-range-bonus"><?= $l['phalanx-range-bonus'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="phalanx-range-bonus" type="text" name="phalanx-range-bonus" class="form-control m-0" value="0" data-field-title="<?= $l['phalanx-range-bonus'] ?>">
            <span class="input-group-text">%</span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <input id="discoverer-class" type="checkbox" name="discoverer-class" class="form-check-input">
          <label for="discoverer-class"><?= $l['class'] ?>: <?= $l['class-discoverer'] ?></label>
        </div>
        <div class="d-flex align-items-center gap-1">
          <label for="discoverer-bonus"><?= $l['class-bonus'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="discoverer-bonus" type="text" name="discoverer-bonus" class="form-control m-0" value="0" data-field-title="<?= $l['class-bonus'] ?>">
            <span class="input-group-text">%</span>
          </div>
          <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-class-bonus-hint-discoverer'], ENT_QUOTES) ?>"></i>
        </div>
      </div>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <label for="own-system"><?= $l['own-system'] ?></label>
          <input id="own-system" type="text" name="own-system" class="form-control form-control-sm level-input" value="1" data-field-title="<?= $l['own-system'] ?>">
        </div>
        <div class="d-flex align-items-center gap-1">
          <input id="circular-systems" type="checkbox" name="circular-systems" class="form-check-input" checked="checked" data-bs-toggle="tooltip" title="<?= $l['circ-systems-explain'] ?>">
          <label for="circular-systems"><?= $l['circular'] ?> <?= $l['circ-systems'] ?></label>
        </div>
        <div class="d-flex align-items-center gap-1">
          <label for="systems-num"><?= $l['systems-num'] ?></label>
          <input id="systems-num" type="text" name="systems-num" class="form-control form-control-sm level-input" value="499" data-field-title="<?= $l['systems-num'] ?>">
        </div>
      </div>
    </div>

    <!-- What the phalanx covers from the player's own system -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['phalanx-coverage-title'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <label for="phalanx-lvl"><?= $l['sensor-phalanx'] ?></label>
          <input id="phalanx-lvl" type="text" name="phalanx-lvl" class="form-control form-control-sm level-input" value="1" data-field-title="<?= $l['sensor-phalanx'] ?>">
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['phalanx-range'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="phalanx-range" data-report-cell="phalanx-range" class="form-control systems-show ui-state-disabled m-0">0</div>
            <span class="input-group-text"><?= $l['systems'] ?></span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['systems-in-range'] ?></span>
          <div id="systems-in-range" data-report-cell="systems-in-range" class="form-control form-control-sm d-inline-block systems-show ui-state-disabled">1</div>
        </div>
      </div>
      <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2">
        <span><?= $l['visible-systems'] ?></span>
        <div id="visible-systems" data-report-cell="visible-systems" class="form-control form-control-sm d-inline-block segments-show ui-state-disabled">-</div>
      </div>
    </div>

    <!-- What it would take to reach a given system -->
    <div class="border rounded m-1 p-2">
      <p class="border rounded subheader bg-primary-subtle"><?= $l['phalanx-reach-title'] ?></p>
      <div class="d-flex flex-wrap gap-3 align-items-center justify-content-center">
        <div class="d-flex align-items-center gap-1">
          <label for="target-system"><?= $l['target-system'] ?></label>
          <input id="target-system" type="text" name="target-system" class="form-control form-control-sm level-input" value="1" data-field-title="<?= $l['target-system'] ?>">
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['distance'] ?></span>
          <div class="input-group input-group-sm w-auto">
            <div id="phalanx-distance" data-report-cell="phalanx-distance" class="form-control systems-show ui-state-disabled m-0">0</div>
            <span class="input-group-text"><?= $l['systems'] ?></span>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <span><?= $l['phalanx-lvl-required'] ?></span>
          <div id="phalanx-lvl-required" data-report-cell="phalanx-lvl-required" class="form-control form-control-sm d-inline-block systems-show ui-state-disabled">1</div>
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
<?php
  require_once '../../analitics.tpl';
?>

<script type="module">
document.addEventListener('DOMContentLoaded', function() {
  if (typeof bootstrapAvailable !== 'function' || !bootstrapAvailable() || typeof initializeMoonCalculator !== 'function' || typeof initMoonProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
  attachTooltips(document);
  initializeMoonCalculator();
  initMoonProfiles();
});
</script>

</body>
</html>
