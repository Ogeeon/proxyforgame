<!DOCTYPE html>
<html lang="<?= getLangAttr() ?>">
<head>
    <meta charset="utf-8">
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

  <?php require_once '../../vendor.tpl'; ?>
  <link type="text/css" href="/css/langs.css?v=<?php echo assetVersion($pfgPath, '/css/langs.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/css/common.css?v=<?php echo assetVersion($pfgPath, '/css/common.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/ogame/calc/css/trade.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/trade.css'); ?>" rel="stylesheet">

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
  <script src="/ogame/calc/js/trade-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/trade-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/trade.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/trade.js'); ?>" defer></script>
  <script src="/ogame/calc/js/trade-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/trade-profile.js'); ?>" defer></script>

<script type="module">
    // A module, so it runs after the deferred trade.js that declares `l` and
    // `options`.
    // A missing `l` / `options` means a deferred script never ran (blocked
    // or failed request): show the banner and stop instead of throwing the
    // ReferenceError Hawk logs as a separate group per symbol.
    if (typeof l === 'undefined' || typeof options === 'undefined') {
      pfgScriptsFailed();
    } else {
      l.sc =<?= json_encode($l['sc-short']) ?>;
      l.lc = <?= json_encode($l['lc-short']) ?>;
      l.metal = <?= json_encode($l['metal']) ?>;
      l.crystal = <?= json_encode($l['crystal']) ?>;
      l.deuterium = <?= json_encode($l['deuterium']) ?>;
      l.met = <?= json_encode($l['met']) ?>;
      l.crys = <?= json_encode($l['crys']) ?>;
      l.deut = <?= json_encode($l['deut']) ?>;
      l.src = <?= json_encode($l['src']) ?>;
      l.dst = <?= json_encode($l['dst']) ?>;
      l.fix = <?= json_encode($l['fix']) ?>;
      l.and = <?= json_encode($l['and']) ?>;
      l.coords = <?= json_encode($l['coords']) ?>;
      l.rates = <?= json_encode($l['rates']) ?>;
      l.moonstr = <?= json_encode($l['moon']) ?>;
      l.dirPairHint = <?= json_encode($l['dir-pair-hint']) ?>;
      // Group captions of the calculation-error report (trade.js, tradeReportSnapshot).
      l.parameters = <?= json_encode($l['parameters']) ?>;
      l.location = <?= json_encode($l['location']) ?>;
      l.country = <?= json_encode($l['country']) ?>;
      l.universe = <?= json_encode($l['universe']) ?>;
      l.cargoCapIncrease = <?= json_encode($l['cargo-cap-increase']) ?>;
      options.decimalSeparator = <?= json_encode($l['decimal-separator']) ?>;
      options.thousandsSeparator = <?= json_encode($l['thousands-separator']) ?>;
      options.moonLabel = <?= json_encode($l['moon']) ?>;
      options.universeFromProfile = <?= json_encode($l['pf-universe-from-profile']) ?>;
      options.dialogOk = <?= json_encode($l['dialog-ok']) ?>;
      options.dialogAttentionLabel = <?= json_encode($l['dialog-attention']) ?>;
    }
</script>
  <script>
    // A classic script, not a module: trade.js reads `unis` as a global.
    var unis = {
<?php
  $f1 = true;
  foreach ($universes as $ul => $uc) {
    echo ($f1 ? '' :",\n").$ul.': [';
    $f2 = true;
    foreach ($uc as $row) {
      preg_match('/s(\d+)-/', $row['server'], $pe);
      echo ($f2 ? '' : ',')."[{$pe[1]}, '{$row['server']}','{$row['name']}']";
      $f2 = false;
    }
    echo ']';
    $f1 = false;
  }
?>
    };
  </script>
<?php require_once '../../cookies.tpl'; ?>
</head>
<body>

<h1 class="visually-hidden"><?= $l['title'] ?></h1>

<div class="container-fluid">
  <div class="row">
    <div class="col-2">
      <?php require_once '../../sidebar.tpl'; ?>
    </div>
    <div class="col-10">
      <?php $withProfiles = true; require_once '../../topbar.tpl'; ?>

      <div id="trade" class="mx-auto">
        <div class="border rounded position-relative">
          <div class="d-flex flex-wrap align-items-center">
            <div class="text-primary-emphasis rounded main-header text-center flex-grow-1">
              <?= $l['title'] ?>
            </div>
            <div id="pf-body-box" class="pf-header-bodies d-flex align-items-center gap-1 ms-auto ps-2 me-1 d-none">
              <label for="pf-body"><?= $l['coords'] ?></label>
              <select id="pf-body" class="form-select form-select-sm w-auto"></select>
            </div>
            <div id="reset" class="top-0 end-0 d-flex align-items-center justify-content-center bg-danger-subtle" title="<?= $l['reset'] ?>">
              <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
            </div>
          </div>

          <!-- Technology Settings Panel -->
          <div id="tech-settings-panel" class="border rounded m-1">
            <p class="border rounded subheader bg-primary-subtle"><?= $l['parameters'] ?></p>
            <div id="tech-settings">
              <div class="row align-items-center justify-content-center py-1">
                <div class="col-auto">
                  <label for="hypertech-lvl"><?= $l['hyper-tech'] ?></label>
                </div>
                <div class="col-auto">
                  <input id="hypertech-lvl" type="text" name="hypertech-lvl" class="form-control form-control-sm rate-input trade-editable" value="0">
                </div>
              </div>
              <!-- The fieldset hugs its radios, so the profile mark on its left edge sits next to them. -->
              <div class="d-flex justify-content-center py-1">
                <fieldset class="d-flex flex-wrap align-items-center column-gap-4 fieldset-reset">
                  <legend><?= $l['class'] ?>:</legend>
                  <div class="d-flex align-items-center gap-1">
                    <input id="player-class-0" type="radio" name="player-class" value="0" class="form-check-input trade-editable">
                    <label for="player-class-0"><?= $l['class-collector'] ?></label>
                  </div>
                  <div class="d-flex align-items-center gap-1">
                    <input id="player-class-1" type="radio" name="player-class" value="1" class="form-check-input trade-editable">
                    <label for="player-class-1"><?= $l['class-general'] ?></label>
                  </div>
                  <div class="d-flex align-items-center gap-1">
                    <input id="player-class-2" type="radio" name="player-class" value="2" class="form-check-input trade-editable">
                    <label for="player-class-2"><?= $l['class-discoverer'] ?></label>
                  </div>
                </fieldset>
              </div>
              <div class="row align-items-center justify-content-center py-1">
                <div class="col-auto">
                  <label><?= $l['cargo-cap-increase'] ?></label>
                </div>
                <div class="col-auto d-flex align-items-center gap-1">
                  <label for="sc-capacity-increase"><?= $l['sc-short'] ?></label>
                  <div class="input-group input-group-sm w-auto">
                    <input id="sc-capacity-increase" type="text" name="sc-capacity-increase" class="form-control rate-input trade-editable m-0" value="0">
                    <span class="input-group-text">%</span>
                  </div>
                </div>
                <div class="col-auto d-flex align-items-center gap-1">
                  <label for="lc-capacity-increase"><?= $l['lc-short'] ?></label>
                  <div class="input-group input-group-sm w-auto">
                    <input id="lc-capacity-increase" type="text" name="lc-capacity-increase" class="form-control rate-input trade-editable m-0" value="0">
                    <span class="input-group-text">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Main Resources Section -->
          <div id="main" class="ms-1 me-1">
            <!-- Which side of the deal is typed in. A pair source has no single answer
                 in reverse, so the reverse radio switches off for one (see trade.js). -->
            <div class="d-flex justify-content-center py-1">
              <fieldset id="direction" class="d-flex flex-wrap align-items-center column-gap-4 fieldset-reset">
                <div class="d-flex align-items-center gap-1">
                  <input id="dir-0" type="radio" name="dir" value="0" class="form-check-input">
                  <label for="dir-0"><?= $l['dir-forward'] ?></label>
                </div>
                <div id="dir-1-box" class="d-flex align-items-center gap-1">
                  <input id="dir-1" type="radio" name="dir" value="1" class="form-check-input">
                  <label for="dir-1"><?= $l['dir-reverse'] ?></label>
                </div>
              </fieldset>
            </div>
            <div class="row g-2 row-tight">
              <!-- Source Resources Panel -->
              <div class="col-12 col-lg-6 d-flex flex-column">
                <div id="res-src-panel" class="border rounded flex-grow-1">
                  <p class="border rounded subheader bg-primary-subtle"><?= $l['src'] ?></p>
                  <div class="pe-2 pb-1">
                    <div id="res-src" class="mb-2">
                      <div class="res-type"><input id="res-src-0" class="form-check-input" type="radio" name="src" value="0" tabindex="1"><label for="res-src-0"><?= $l['metal'] ?></label></div>
                      <div class="res-type"><input id="res-src-1" class="form-check-input" type="radio" name="src" value="1" tabindex="2"><label for="res-src-1"><?= $l['crystal'] ?></label></div>
                      <div class="res-type"><input id="res-src-2" class="form-check-input" type="radio" name="src" value="2" tabindex="3"><label for="res-src-2"><?= $l['deuterium'] ?></label></div>
                      <div class="res-type"><input id="res-src-3" class="form-check-input" type="radio" name="src" value="3" tabindex="4"><label for="res-src-3"><?= $l['metal'] ?> + <?= $l['crystal'] ?></label></div>
                      <div class="res-type"><input id="res-src-4" class="form-check-input" type="radio" name="src" value="4" tabindex="5"><label for="res-src-4"><?= $l['metal'] ?> + <?= $l['deuterium'] ?></label></div>
                      <div class="res-type"><input id="res-src-5" class="form-check-input" type="radio" name="src" value="5" tabindex="6"><label for="res-src-5"><?= $l['crystal'] ?> + <?= $l['deuterium'] ?></label></div>
                    </div>
                    <div class="hr mb-1"></div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-src-m"><?= $l['metal'] ?>:</div>
                      <div class="col-7"><input id="res-src-m" type="text" name="res-src-m" class="form-control form-control-sm  res-src-m res-input trade-editable" tabindex="7"></div>
                    </div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-src-c"><?= $l['crystal'] ?>:</div>
                      <div class="col-7"><input id="res-src-c" type="text" name="res-src-c" class="form-control form-control-sm res-src-c res-input trade-editable" tabindex="8"></div>
                    </div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-src-d"><?= $l['deuterium'] ?>:</div>
                      <div class="col-7"><input id="res-src-d" type="text" name="res-src-d" class="form-control form-control-sm res-src-d res-input trade-editable" tabindex="9"></div>
                    </div>
                    <div class="hr mb-1"></div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end"><?= $l['cargoes'] ?>:</div>
                      <div class="col-7"><div id="res-src-cargo" class="res-input ps-1" data-report-cell="src.cargo" data-report-caption="<?= htmlspecialchars($l['src'] . ', ' . $l['cargoes'], ENT_QUOTES) ?>"></div></div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Arrow -->
              <!-- Clicking it flips the direction, the same switch as the radios above. -->
              <div class="col-12 col-lg-auto arrow-col d-flex align-items-center justify-content-center p-0">
                <button type="button" id="dir-switch" class="arrow-btn" title="<?= htmlspecialchars($l['dir-switch'], ENT_QUOTES) ?>" aria-label="<?= htmlspecialchars($l['dir-switch'], ENT_QUOTES) ?>">
                  <i class="bi bi-caret-right-fill text-info-subtle" id="big-arrow"></i>
                </button>
              </div>

              <!-- Destination Resources Panel -->
              <div class="col-12 col-lg d-flex flex-column">
                <div id="res-dst-panel" class="border rounded flex-grow-1">
                  <p class="border rounded subheader bg-primary-subtle"><?= $l['dst'] ?></p>
                  <div class="pe-2 pb-1">
                    <div id="res-dst" class="mb-2">
                      <div class="res-type" id="res-type-dst-0"><input id="res-dst-0" class="form-check-input" type="radio" name="dst" value="0" tabindex="10"><label for="res-dst-0" id="res-type-dst-lbl-0"></label></div>
                      <div id="dst-block">
                        <div class="res-type" id="res-type-dst-1"><input id="res-dst-1" class="form-check-input" type="radio" name="dst" value="1" tabindex="11"><label for="res-dst-1" id="res-type-dst-lbl-1"></label></div>
                        <div class="hrs"></div>
                        <div class="res-type" id="res-type-dst-2"><input id="res-dst-2" class="form-check-input" type="radio" name="dst" value="2" tabindex="12"><label for="res-dst-2" id="res-type-dst-lbl-2"></label></div>
                        <div id="dst-mix-block">
                          <div class="res-subtype d-flex align-items-center gap-1" id="res-subtype-dst-0">
                            <input id="res-dst-mix-0" class="form-check-input" type="radio" name="sub-dst" value="0">
                            <input id="mix-balance-proc" type="text" name="mix-balance-proc" class="form-control form-control-sm rate-input trade-editable" tabindex="13" style="width: 50px;">
                            <span>%</span>
                            <span id="mix-lbl"></span>
                            <input id="mix-balance" type="range" class="range-slider form-range res-mix-balance flex-grow-1">
                          </div>
                          <div class="res-subtype d-inline-block" id="res-subtype-dst-1">
                            <input id="res-dst-mix-1" class="form-check-input" type="radio" name="sub-dst" value="1">
                            <div class="d-inline-block">
                              <input id="mix-balance-prop1" type="text" name="mix-balance-prop1" class="form-control form-control-sm rate-input trade-editable d-inline-block" tabindex="14" style="width: 50px;"> /
                              <input id="mix-balance-prop2" type="text" name="mix-balance-prop2" class="form-control form-control-sm rate-input trade-editable d-inline-block" tabindex="15" style="width: 50px;">
                              <span id="mix-prop-lbl"></span>
                            </div>
                          </div>
                          <div class="res-subtype d-inline-block" id="res-subtype-dst-2">
                            <input id="res-dst-mix-2" class="form-check-input" type="radio" name="sub-dst" value="2">
                            <input id="mix-fix1" type="text" name="mix-fix1" class="form-control form-control-sm trade-editable d-inline-block" tabindex="16" style="width: 150px;">
                            <span id="mix-fix1-lbl"></span>
                          </div>
                          <div class="res-subtype d-inline-block" id="res-subtype-dst-3">
                            <input id="res-dst-mix-3" class="form-check-input" type="radio" name="sub-dst" value="3">
                            <input id="mix-fix2" type="text" name="mix-fix2" class="form-control form-control-sm trade-editable d-inline-block" tabindex="17" style="width: 150px;">
                            <span id="mix-fix2-lbl"></span>
                          </div>
                          <div class="res-subtype d-flex align-items-center gap-1" id="res-subtype-dst-4" title="<?= htmlspecialchars($l['mix-src-hint'], ENT_QUOTES) ?>">
                            <input id="res-dst-mix-4" class="form-check-input" type="radio" name="sub-dst" value="4">
                            <input id="mix-src-balance-proc" type="text" name="mix-src-balance-proc" class="form-control form-control-sm rate-input trade-editable" tabindex="20" style="width: 50px;">
                            <span>%</span>
                            <span id="mix-src-lbl" class="text-nowrap"></span>
                            <input id="mix-src-balance" type="range" class="range-slider form-range res-mix-balance flex-grow-1">
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="hr mb-1"></div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-dst-m"><?= $l['metal'] ?>:</div>
                      <div class="col-7"><input id="res-dst-m" type="text" name="res-dst-m" class="form-control form-control-sm res-dst-m res-input trade-editable" tabindex="17"></div>
                    </div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-dst-c"><?= $l['crystal'] ?>:</div>
                      <div class="col-7"><input id="res-dst-c" type="text" name="res-dst-c" class="form-control form-control-sm res-dst-c res-input trade-editable" tabindex="17"></div>
                    </div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end res-dst-d"><?= $l['deuterium'] ?>:</div>
                      <div class="col-7"><input id="res-dst-d" type="text" name="res-dst-d" class="form-control form-control-sm res-dst-d res-input trade-editable" tabindex="17"></div>
                    </div>
                    <div class="hr mb-1"></div>
                    <div class="row mb-1 align-items-center">
                      <div class="col-5 text-end"><?= $l['cargoes'] ?>:</div>
                      <div class="col-7"><div id="res-dst-cargo" class="res-input ps-1" data-report-cell="dst.cargo" data-report-caption="<?= htmlspecialchars($l['dst'] . ', ' . $l['cargoes'], ENT_QUOTES) ?>"></div></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Rates Panel -->
          <div class="border rounded me-1 ms-1">
            <p class="border rounded subheader bg-primary-subtle px-2"><?= $l['rates'] ?></p>
            <div class="rates-panel-content px-2 py-1">
              <!-- Rate Labels and Inputs Group -->
              <div class="rate-labels-inputs-group">
                <div class="rate-label-input-row">
                  <div class="rate-label"><?= $l['metal'] ?> : <?= $l['deuterium'] ?></div>
                  <div class="rate-input-group">
                    <input id="rate-md" type="text" name="rate-md" class="form-control form-control-sm trade-editable rate-input" tabindex="18">
                  </div>
                </div>
                <div class="rate-label-input-row">
                  <div class="rate-label"><?= $l['crystal'] ?> : <?= $l['deuterium'] ?></div>
                  <div class="rate-input-group">
                    <input id="rate-cd" type="text" name="rate-cd" class="form-control form-control-sm trade-editable rate-input" tabindex="19">
                  </div>
                </div>
                <div class="rate-label-input-row">
                  <div class="rate-label"><?= $l['metal'] ?> : <?= $l['crystal'] ?></div>
                  <div class="rate-input-group">
                    <div id="rate-mc" class="border rounded rate-input p-1 text-center ui-state-disabled" data-report-cell="rate-mc" data-report-caption="<?= htmlspecialchars($l['rates'] . ', ' . $l['metal'] . ' : ' . $l['crystal'], ENT_QUOTES) ?>"></div>
                  </div>
                </div>
              </div>

              <!-- Rate Sliders Group -->
              <div class="rate-sliders-group mb-2">
                <div class="rate-slider-row mb-2">
                  <span id="rate-md-min"></span>
                  <input id="md-slider" type="range" class="range-slider form-range">
                  <span id="rate-md-max"></span>
                </div>
                <div class="rate-slider-row mb-2">
                  <span id="rate-cd-min"></span>
                  <input id="cd-slider" type="range" class="range-slider form-range">
                  <span id="rate-cd-max"></span>
                </div>
                <div class="rate-slider-row">
                  <span id="rate-mc-min"></span>
                  <input id="mc-slider" type="range" class="range-slider form-range" disabled>
                  <span id="rate-mc-max"></span>
                </div>
              </div>

              <!-- Rate Buttons Group -->
              <div class="rate-buttons-group">
                <button id="rate-btn-1" class="btn btn-sm btn-outline-secondary">4 : 2 : 1</button>
                <button id="rate-btn-4" class="btn btn-sm btn-outline-secondary">2.5 : 1.5 : 1</button>
                <button id="rate-btn-2" class="btn btn-sm btn-outline-secondary">3 : 2 : 1</button>
                <button id="rate-btn-5" class="btn btn-sm btn-outline-secondary">2 : 1.5 : 1</button>
                <button id="rate-btn-3" class="btn btn-sm btn-outline-secondary">3 : 1.5 : 1</button>
                <button id="rate-btn-6" class="btn btn-sm btn-outline-secondary">2.4 : 1.5 : 1</button>
              </div>
            </div>
          </div>

          <!-- Location Panel -->
          <div class="border rounded m-1">
            <p class="border rounded subheader bg-primary-subtle px-2"><?= $l['location'] ?></p>
            <div class="px-2 py-1">
              <div class="row mb-1 align-items-center">
                <div class="col-12 col-md-3 text-md-end tdr"><?= $l['country'] ?>:</div>
                <div class="col-12 col-md-9">
                  <select id="country" class="form-select form-select-sm" tabindex="21">
                  <?php if ($countries): ?>
                  <?php foreach ($countries as $row): ?>
                    <option value="<?= $row['lang'] ?>"><?= $row['name'].' ('.$row['server'].')' ?></option>
                  <?php endforeach; ?>
                  <?php endif; ?>
                  </select>
                </div>
              </div>
              <div class="row mb-2 align-items-center">
                <div class="col-12 col-md-3 text-md-end tdr"><?= $l['universe'] ?>:</div>
                <div class="col-12 col-md-9">
                  <select id="universe" class="form-select form-select-sm" tabindex="22"></select>
                </div>
              </div>
              <div class="row align-items-center">
                <div class="col-12 col-md-3 text-md-end tdr"><?= $l['coords'] ?>:</div>
                <div class="col-12 col-md-9">
                  <div class="d-flex align-items-center gap-1">
                    <input id="coord-g" type="text" class="form-control form-control-sm rate-input" style="width: 60px;" tabindex="23">
                    <span>:</span>
                    <input id="coord-s" type="text" class="form-control form-control-sm rate-input" style="width: 60px;" tabindex="24">
                    <span>:</span>
                    <input id="coord-p" type="text" class="form-control form-control-sm rate-input" style="width: 60px;" tabindex="25">
                    <input id="moon" type="checkbox" name="moon" class="form-check-input ms-2">
                    <label for="moon" class="form-check-label"><?= $l['moon'] ?></label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Link, Text, BBCode sections -->
      <div id="link" class="my-4 text-center small">
        <?= $l['link'] ?>:<br><a id="alink" href="#"></a>
      </div>
      <div id="text" class="my-4 text-center small">
        <?= $l['text'] ?>:<br><span id="atext" data-report-cell="text" data-report-caption="<?= htmlspecialchars($l['text'], ENT_QUOTES) ?>"></span>
      </div>
      <div id="bbcode" class="my-4 text-center small">
        BB-Code:<br><textarea id="abbcode" class="form-control border rounded w-100" rows="2"></textarea>
      </div>
    </div>
  </div>
</div>

<?php
  require_once '../../analitics.tpl';
?>
</body>
</html>
