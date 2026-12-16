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
  <link type="text/css" href="/ogame/calc/css/flight.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/flight.css'); ?>" rel="stylesheet">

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
  <script src="/ogame/calc/js/own-api.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/own-api.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-universe.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-universe.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-cargo.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-cargo.js'); ?>" defer></script>
  <script src="/ogame/calc/js/flight-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/flight-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/flight-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/flight-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/flight-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/flight-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/flight-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/flight-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/flight-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/flight-profile.js'); ?>" defer></script>

<script type="module">
    // A module, so it runs after the deferred scripts above have defined `options`.
    // `options` is defined in flight-orchestration.js; here we only fill in the
    // translation strings the renderer and orchestrator read.
    // A missing `options` means a deferred script never ran
    // (blocked or failed request): show the banner and stop instead of throwing
    // the ReferenceError Hawk logs as a separate group per symbol.
    if (typeof options === 'undefined') {
      pfgScriptsFailed();
    } else {
      options.decimalSeparator = <?= json_encode($l['decimal-separator']) ?>;
      options.thousandsSeparator = <?= json_encode($l['thousands-separator']) ?>;
      options.datetimeY = <?= json_encode($l['datetime-y']) ?>;
      options.datetimeMo = <?= json_encode($l['datetime-mo']) ?>;
      options.datetimeW = <?= json_encode($l['datetime-w']) ?>;
      options.datetimeD = <?= json_encode($l['datetime-d']) ?>;
      options.datetimeH = <?= json_encode($l['datetime-h']) ?>;
      options.datetimeM = <?= json_encode($l['datetime-m']) ?>;
      options.datetimeS = <?= json_encode($l['datetime-s']) ?>;
      options.datetimeFormat = <?= json_encode($l['datetime-format']) ?>;
      options.flightTimeFormat = <?= json_encode($l['flight-time-format']) ?>;
      options.flightTimeFormatHint = <?= json_encode($l['flight-time-format-hint']) ?>;
      options.toleranceTimeFormat = <?= json_encode($l['tolerance-time-format']) ?>;
      options.toggleSignHint = <?= json_encode($l['toggle-sign']) ?>;
      options.removeRowHint = <?= json_encode($l['remove-row']) ?>;
      options.departureTitle = <?= json_encode($l['departure']) ?>;
      options.arrivalTitle = <?= json_encode($l['arrival']) ?>;
      options.returnTitle = <?= json_encode($l['return']) ?>;
      options.warnindDivId = 'warning';
      options.warnindMsgDivId = 'warning-message';
      options.fieldHint = <?= json_encode($l['field-hint']) ?>;
      options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
      options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
      options.msgNoShips = <?= json_encode($l['msg-no-ships']) ?>;
      options.msgWrongDepartureTime = <?= json_encode($l['msg-wrong-departure-time']) ?>;
      options.msgWrongReturnTime = <?= json_encode($l['msg-wrong-return-time']) ?>;
      options.msgWrongArrivalTime = <?= json_encode($l['msg-wrong-arrival-time']) ?>;
      options.msgDepartureAfterReturn = <?= json_encode($l['msg-departure-after-return']) ?>;
      options.msgDepartureAfterArrival = <?= json_encode($l['msg-departure-after-arrival']) ?>;
      options.msgWrongTolerance = <?= json_encode($l['msg-wrong-tolerance']) ?>;
      options.msgWrongDepartureCoordinates = <?= json_encode($l['msg-wrong-departure-coordinates']) ?>;
      options.msgRecallBeforeDeparture = <?= json_encode($l['msg-recall-before-departure']) ?>;
      options.msgRecallAfterArrival = <?= json_encode($l['msg-recall-after-arrival']) ?>;
      options.msgNoSavepointsFound = <?= json_encode($l['msg-no-savepoints-found']) ?>;
      options.flightmodesNote = <?= json_encode($l['flightmodes-note']) ?>;
      options.savepointsNote = <?= json_encode($l['savepoints-note']) ?>;
      options.noFleetNameMsg = <?= json_encode($l['no-fleet-name-msg']) ?>;
      options.noFleetSelectedMsg = <?= json_encode($l['no-fleet-selected-msg']) ?>;
      options.fleetDelConfMsg = <?= json_encode($l['del-fleet-confirm']) ?>;
      options.fleetOwrConfMsg = <?= json_encode($l['owr-fleet-confirm']) ?>;
      options.fleetLoadConfMsg = <?= json_encode($l['load-fleet-confirm']) ?>;
      options.smallCargoName = <?= json_encode($l['small-cargo']) ?>;
      options.missingSCName = <?= json_encode($l['no-sc-message']) ?>;
      options.badSRCode = <?= json_encode($l['import-bad-code-msg']) ?>;
      options.emptySRCodeMsg = <?= json_encode($l['import-empty-code-msg']) ?>;
      options.dataFetchMsg = <?= json_encode($l['fetching-data']) ?>;
      options.ownApiBadJsonMsg = <?= json_encode($l['own-api-bad-json-msg']) ?>;
      options.importFailedMsg = <?= json_encode($l['import-failed-msg']) ?>;
      options.serverDataFailedMsg = <?= json_encode($l['server-data-failed-msg']) ?>;
      options.populatedSystemsFailedMsg = <?= json_encode($l['populated-systems-failed-msg']) ?>;
      options.dialogOk = <?= json_encode($l['dialog-ok']) ?>;
      options.dialogConfirm = <?= json_encode($l['dialog-confirm']) ?>;
      options.cancel = <?= json_encode($l['cancel']) ?>;
      options.dialogAttentionLabel = <?= json_encode($l['dialog-attention']) ?>;
      options.moonLabel = <?= json_encode($l['moon']) ?>;
      options.universeFromProfile = <?= json_encode($l['pf-universe-from-profile']) ?>;
      // Captions of the calculation-error report (flight-data-collector.js):
      // the groups and radio groups it lists, and the rows and columns of the
      // result cells.
      options.reportText = <?= json_encode(array(
        'class' => $l['class'], 'alliance-class' => $l['alliance-class'], 'ships' => $l['ships'],
        'mission-type' => $l['mission-type-title'], 'empty-systems' => $l['empty-systems'],
        'recall' => $l['recall'], 'flight' => $l['flight'], 'toggle-mode' => $l['toggle-mode'], 'speed' => $l['speed'],
        'duration' => $l['flight-duration'], 'fuel' => $l['deut-consumption'], 'cargo' => $l['cargo-capacity'],
        'distance' => $l['distance'], 'recall-return' => $l['return'],
        'galaxies' => $l['galaxies'], 'systems' => $l['systems'], 'planets' => $l['planets'],
        'coords' => $l['coords-short'], 'deuterium' => $l['deuterium-short'],
      )) ?>;
    }
</script>
  <script>
    // A classic script, not a module: the orchestrator reads `unis` as a global.
    var unis = <?= universesJs($universes) ?>;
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

<div id="flight">
  <div class="border rounded position-relative">
    <div class="d-flex align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1"><?= $l['title'] ?></div>
      <div id="reset" class="d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <div id="general-settings-panel" class="border rounded m-1 position-relative">
      <div class="accordion" id="params-accordion">

        <!-- Parameters -->
        <div class="accordion-item">
          <h2 class="accordion-header">
            <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#accordion-prm"><?= $l['parameters'] ?></button>
          </h2>
          <div id="accordion-prm" class="accordion-collapse collapse" data-bs-parent="#params-accordion">
            <div class="accordion-body">

              <div id="universes-panel" class="border rounded p-2 mb-2">
                <div class="universe-panel-rows mx-auto">
                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-1">
                    <span>SR_KEY:</span>
                    <input id="api-code" placeholder="API OGame / API LogServer.net" type="text" class="form-control form-control-sm flex-grow-1 text-center ui-input-margin" aria-label="<?= $l['import-hint'] ?>">
                    <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= $l['import-hint'] ?>"></i>
                    <button id="api-get" type="button" data-bs-toggle="tooltip" title="<?= $l['import-sr'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn"><i class="bi bi-cloud-download"></i></button>
                    <button id="import-own-api" type="button" data-bs-toggle="tooltip" title="<?= $l['own-api-import-btn'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn ms-2"><i class="bi bi-clipboard"></i></button>
                  </div>
                </div>
              </div>

              <ul class="nav nav-tabs nav-tabs-sm" id="paramTabs" role="tablist">
                <li class="nav-item" role="presentation">
                  <button class="nav-link active" id="param-common-tab" data-bs-toggle="tab" data-bs-target="#param-common" type="button" role="tab"><?= $l['param-tab-common'] ?></button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link" id="param-universe-tab" data-bs-toggle="tab" data-bs-target="#param-universe" type="button" role="tab"><?= $l['universe'] ?></button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link" id="param-lifeforms-tab" data-bs-toggle="tab" data-bs-target="#param-lifeforms" type="button" role="tab"><?= $l['lifeforms'] ?></button>
                </li>
              </ul>

              <div class="tab-content" id="paramTabContent">

                <!-- Common: where the fleet departs from and who commands it -->
                <div id="param-common" class="tab-pane fade show active p-2 pb-0" role="tabpanel">

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-2">
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="departure-g"><?= $l['departure-point'] ?></label>
                      <span class="text-nowrap">
                        <input id="departure-g" type="text" name="departure-g" class="form-control form-control-sm d-inline-block coord-input" value="1" data-field-title="<?= $l['departure-point'] ?>-<?= $l['galaxy'] ?>">:<input id="departure-s" type="text" name="departure-s" class="form-control form-control-sm d-inline-block coord-input" value="1" data-field-title="<?= $l['departure-point'] ?>-<?= $l['system'] ?>" aria-label="<?= $l['departure-point'] ?>-<?= $l['system'] ?>">:<input id="departure-p" type="text" name="departure-p" class="form-control form-control-sm d-inline-block coord-input-small" value="1" data-field-title="<?= $l['departure-point'] ?>-<?= $l['planet'] ?>" aria-label="<?= $l['departure-point'] ?>-<?= $l['planet'] ?>">
                      </span>
                      <!-- Filled from the active profile; picking a body copies its coordinates. -->
                      <select id="pf-departure" class="form-select form-select-sm w-auto d-none" aria-label="<?= $l['pf-departure-body'] ?>" title="<?= $l['pf-departure-body'] ?>"></select>
                    </div>
                    <fieldset class="d-flex flex-wrap align-items-center gap-2 fieldset-reset">
                      <legend class="text-nowrap"><?= $l['class'] ?>:</legend>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="class-0" type="radio" name="class" value="0" class="form-check-input mt-0"> <label for="class-0"><?= $l['class-collector'] ?></label>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="class-1" type="radio" name="class" value="1" class="form-check-input mt-0"> <label for="class-1"><?= $l['class-general'] ?></label>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="class-2" type="radio" name="class" value="2" class="form-check-input mt-0"> <label for="class-2"><?= $l['class-discoverer'] ?></label>
                      </div>
                    </fieldset>
                    <fieldset class="d-flex flex-wrap align-items-center gap-2 fieldset-reset">
                      <legend class="text-nowrap"><?= $l['alliance-class'] ?>:</legend>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="alliance-class-none" type="radio" name="alliance-class" value="0" class="form-check-input mt-0" checked> <label for="alliance-class-none"><?= $l['none'] ?></label>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="trader-bonus" type="radio" name="alliance-class" value="2" class="form-check-input mt-0"> <label for="trader-bonus"><?= $l['alliance-class-trader'] ?></label>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="warrior-bonus" type="radio" name="alliance-class" value="3" class="form-check-input mt-0"> <label for="warrior-bonus"><?= $l['alliance-class-warrior'] ?></label>
                      </div>
                    </fieldset>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-2">
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="cmb-drive"><?= $l['cmb-drive'] ?></label>
                      <input id="cmb-drive" type="text" name="cmb-drive" class="form-control form-control-sm d-inline-block level-input" value="0">
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="imp-drive"><?= $l['imp-drive'] ?></label>
                      <input id="imp-drive" type="text" name="imp-drive" class="form-control form-control-sm d-inline-block level-input" value="0">
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="hyp-drive"><?= $l['hyp-drive'] ?></label>
                      <input id="hyp-drive" type="text" name="hyp-drive" class="form-control form-control-sm d-inline-block level-input" value="0">
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="hypertech-lvl"><?= $l['hyper-tech'] ?></label>
                      <input id="hypertech-lvl" type="text" name="hypertech-lvl" class="form-control form-control-sm d-inline-block coord-input-small" value="0">
                    </div>
                  </div>

                </div><!-- /param-common -->

                <!-- Universe: what the server data fills in - topology, fleet speeds, fuel factors -->
                <div id="param-universe" class="tab-pane fade p-2 pb-0" role="tabpanel">

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-2">
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="country"><?= $l['country'] ?></label>
                      <select id="country" class="form-select form-select-sm d-inline-block w-auto">
                        <option value="--">&nbsp;</option>
                        <?php if ($countries): ?>
                        <?php foreach ($countries as $row): ?>
                          <option value="<?= $row['lang'] ?>"><?= $row['name'] ?></option>
                        <?php endforeach; ?>
                        <?php endif; ?>
                      </select>
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="universe"><?= $l['universe'] ?></label>
                      <select id="universe" class="form-select form-select-sm d-inline-block w-auto"></select>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-2">
                    <fieldset class="d-flex flex-wrap align-items-center gap-2 fieldset-reset">
                      <legend class="text-nowrap"><?= $l['circular'] ?></legend>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="circular-systems" type="checkbox" name="circular-systems" class="form-check-input mt-0"> <label for="circular-systems"><abbr data-bs-toggle="tooltip" title="<?= $l['circ-systems-explain'] ?>"><?= $l['circ-systems'] ?></abbr></label>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <input id="circular-galaxies" type="checkbox" name="circular-galaxies" class="form-check-input mt-0"> <label for="circular-galaxies"><abbr data-bs-toggle="tooltip" title="<?= $l['circ-galaxies-explain'] ?>"><?= $l['circ-galaxies'] ?></abbr></label>
                      </div>
                    </fieldset>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="systems-num"><?= $l['systems-num'] ?></label>
                      <input id="systems-num" type="text" name="systems-num" class="form-control form-control-sm d-inline-block coord-input" value="499">
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="galaxies-num"><?= $l['galaxies-num'] ?></label>
                      <input id="galaxies-num" type="text" name="galaxies-num" class="form-control form-control-sm d-inline-block coord-input" value="9">
                    </div>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-2">
                    <fieldset class="d-flex flex-wrap align-items-center gap-2 fieldset-reset">
                      <legend class="text-nowrap"><?= $l['speed-fleet-title'] ?></legend>
                      <?php $selectedAttr = ' selected'; ?>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <label for="speed-fleet-war"><?= $l['speed-fleet-war'] ?></label>
                        <select id="speed-fleet-war" name="speed-fleet-war" class="form-select form-select-sm d-inline-block w-auto">
                          <?php for($s=1;$s<=10;$s++): ?><option value="<?= $s ?>"<?= $s===1?$selectedAttr:'' ?>><?= $s ?></option><?php endfor; ?>
                        </select>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <label for="speed-fleet-peaceful"><?= $l['speed-fleet-peaceful'] ?></label>
                        <select id="speed-fleet-peaceful" name="speed-fleet-peaceful" class="form-select form-select-sm d-inline-block w-auto">
                          <?php for($s=1;$s<=10;$s++): ?><option value="<?= $s ?>"<?= $s===1?$selectedAttr:'' ?>><?= $s ?></option><?php endfor; ?>
                        </select>
                      </div>
                      <div class="d-flex align-items-center gap-1 text-nowrap">
                        <label for="speed-fleet-holding"><?= $l['speed-fleet-holding'] ?></label>
                        <select id="speed-fleet-holding" name="speed-fleet-holding" class="form-select form-select-sm d-inline-block w-auto">
                          <?php for($s=1;$s<=10;$s++): ?><option value="<?= $s ?>"<?= $s===1?$selectedAttr:'' ?>><?= $s ?></option><?php endfor; ?>
                        </select>
                      </div>
                    </fieldset>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="sp-cargohold"><?= $l['sp-cargohold'] ?></label>
                      <input id="sp-cargohold" type="text" name="sp-cargohold" class="form-control form-control-sm d-inline-block coord-input-small" value="0">
                    </div>
                  </div>

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-1">
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="deut-factor"><?= $l['universe-deut-consum'] ?></label>
                      <select id="deut-factor" name="deut-factor" class="form-select form-select-sm d-inline-block w-auto">
                        <option value="5">50%</option>
                        <option value="6">60%</option>
                        <option value="7">70%</option>
                        <option value="8">80%</option>
                        <option value="9">90%</option>
                        <option value="10" selected>100%</option>
                      </select>
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="deut-generals-bonus"><?= $l['deut-cons-reduction'] ?></label>
                      <select id="deut-generals-bonus" name="deut-generals-bonus" class="form-select form-select-sm d-inline-block w-auto">
                        <option value="25">25%</option>
                        <option value="31">31%</option>
                        <option value="36">36%</option>
                        <option value="42">42%</option>
                        <option value="50">50%</option>
                      </select>
                    </div>
                  </div>

                </div><!-- /param-universe -->

                <!-- Life forms: blanket bonuses and the per-ship bonus table -->
                <div id="param-lifeforms" class="tab-pane fade p-2 pb-0" role="tabpanel">

                  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-1">
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="lf-mechan-general-enh"><?= $l['generals-character-bonus'] ?></label>
                      <div class="input-group input-group-sm w-auto">
                        <input id="lf-mechan-general-enh" type="text" name="lf-mechan-general-enh" class="form-control count-input" value="0" data-field-title="<?= htmlspecialchars($l['generals-character-bonus'], ENT_QUOTES) ?>">
                        <span class="input-group-text">%</span>
                      </div>
                      <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-class-bonus-hint-general'] . "\n\n" . $l['character-bonus-hint'] . "\n\n" . $l['lf-bonuses-api-import-hint'], ENT_QUOTES) ?>"></i>
                    </div>
                    <div class="d-flex align-items-center gap-1 text-nowrap">
                      <label for="lf-rocktal-collector-enh"><?= $l['collectors-character-bonus'] ?></label>
                      <div class="input-group input-group-sm w-auto">
                        <input id="lf-rocktal-collector-enh" type="text" name="lf-rocktal-collector-enh" class="form-control count-input" value="0" data-field-title="<?= htmlspecialchars($l['collectors-character-bonus'], ENT_QUOTES) ?>">
                        <span class="input-group-text">%</span>
                      </div>
                      <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-class-bonus-hint'] . "\n\n" . $l['character-bonus-hint'] . "\n\n" . $l['lf-bonuses-api-import-hint'], ENT_QUOTES) ?>"></i>
                    </div>
                  </div>

                  <hr>
                  <div class="d-flex align-items-center justify-content-between mb-1">
                    <span class="fw-semibold"><?= $l['lf-bonuses-ships'] ?> <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['lf-bonuses-api-import-hint'], ENT_QUOTES) ?>"></i></span>
                    <button id="open-lfbr" type="button" class="btn btn-sm btn-outline-secondary"><?= $l['open-lfbr'] ?></button>
                  </div>
                  <div class="pfg-scroll-x">
                    <table id="lf-ships-bonuses" class="lined mx-auto" style="width: 80%;">
                      <tr>
                        <th><?= $l['ship-name'] ?></th>
                        <th><?= $l['speed-increase'] ?></th>
                        <th><?= $l['cargo-increase'] ?></th>
                        <th><?= $l['fuel-decrease'] ?></th>
                      </tr>
                      <?php
                        $lfRows = [
                          ['small-cargo', 202], ['large-cargo', 203], ['light-fighter', 204],
                          ['heavy-fighter', 205], ['cruiser', 206], ['battleship', 207],
                          ['colony-ship', 208], ['recycler', 209], ['esp-probe', 210],
                          ['bomber', 211], ['destroyer', 213], ['death-star', 214],
                          ['battlecruiser', 215], ['reaper', 218], ['pathfinder', 219],
                        ];
                        foreach ($lfRows as $idx => $r):
                          $name = $r[0]; $tech = $r[1];
                          $cls = ($idx % 2) === 0 ? 'odd' : 'even';
                      ?>
                      <tr class="<?= $cls ?>" data-report-key="<?= $name ?>">
                        <td><?= $l[$name] ?></td>
                        <td class="centered"><input type="text" class="form-control form-control-sm d-inline-block no-mp input-7columns centered <?= $tech ?>-speed" aria-label="<?= $l['speed-increase'] ?>"></td>
                        <td class="centered"><input type="text" class="form-control form-control-sm d-inline-block no-mp input-7columns centered <?= $tech ?>-cargo" aria-label="<?= $l['cargo-increase'] ?>"></td>
                        <td class="centered"><input type="text" class="form-control form-control-sm d-inline-block no-mp input-7columns centered <?= $tech ?>-fuel" aria-label="<?= $l['fuel-decrease'] ?>"></td>
                      </tr>
                      <?php endforeach; ?>
                    </table>
                  </div>

                </div><!-- /param-lifeforms -->

              </div><!-- /paramTabContent -->

            </div>
          </div>
        </div>

        <!-- Ships -->
        <div class="accordion-item">
          <h2 class="accordion-header">
            <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#accordion-ships"><?= $l['ships'] ?></button>
          </h2>
          <div id="accordion-ships" class="accordion-collapse collapse show" data-bs-parent="#params-accordion">
            <div class="accordion-body">

              <div id="fleets-panel" class="border rounded p-2 mb-2">
                <div class="d-flex flex-wrap align-items-center justify-content-center gap-2">
                  <label for="fleet-name-select"><?= $l['fleet'] ?></label>
                  <select id="fleet-name-select" name="fleet-name-select" class="form-select form-select-sm d-inline-block w-auto ui-input-margin">
                    <option value="0">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</option>
                  </select>
                  <div id="fleet-control" class="btn-group" role="group">
                    <button id="fleet-load" type="button" data-bs-toggle="tooltip" title="<?= $l['universe-load'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn"><i class="bi bi-box-arrow-up"></i></button>
                    <button id="fleet-save" type="button" data-bs-toggle="tooltip" title="<?= $l['universe-save'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn"><i class="bi bi-box-arrow-in-down"></i></button>
                    <button id="fleet-delete" type="button" data-bs-toggle="tooltip" title="<?= $l['universe-delete'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn"><i class="bi bi-x-lg"></i></button>
                  </div>
                  <input id="fleet-name" type="text" name="fleet-name" class="form-control form-control-sm d-inline-block input-20columns ui-input-margin" aria-label="<?= $l['fleet'] ?>">
                  <button id="fleet-add" type="button" data-bs-toggle="tooltip" title="<?= $l['universe-add'] ?>" class="btn btn-sm btn-outline-secondary uni-control-btn"><i class="bi bi-plus-lg"></i></button>
                </div>
              </div>

              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                <div class="d-flex align-items-center gap-1 text-nowrap">
                  <input id="ovr-speed-cb" type="checkbox" name="override-speed" class="form-check-input mt-0">
                  <label for="ovr-speed-cb"><abbr data-bs-toggle="tooltip" title="<?= $l['ovr-fleet-speed-explain'] ?>"><?= $l['ovr-fleet-speed'] ?></abbr></label>
                  <input id="ovr-speed-t" type="text" class="form-control form-control-sm d-inline-block input-7columns" value="10000" aria-label="<?= $l['ovr-fleet-speed'] ?>">
                </div>
                <div class="d-flex flex-wrap gap-1 ms-auto">
                <button id="pf-take-fleet" type="button" class="btn btn-sm btn-outline-secondary d-none" data-bs-toggle="tooltip" title="<?= $l['pf-take-fleet-hint'] ?>"><i class="bi bi-box-arrow-in-down-right"></i> <?= $l['pf-take-fleet'] ?></button>
                <button id="clear-ships" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['clear-ships-hint'] ?>"><i class="bi bi-eraser"></i> <?= $l['clear-ships'] ?></button>
                </div>
              </div>

              <?php // Three groups, the three columns of ships; they sit side by side where there is room and wrap where there is not (flight.css, .ships-groups). ?>
              <div class="ships-groups">
                <?php
                  $shipGroups = [
                    ['small-cargo', 'large-cargo', 'light-fighter', 'heavy-fighter', 'reaper'],
                    ['cruiser', 'battleship', 'destroyer', 'bomber', 'pathfinder'],
                    ['battlecruiser', 'death-star', 'colony-ship', 'recycler', 'esp-probe'],
                  ];
                  foreach ($shipGroups as $group):
                ?>
                <div class="d-grid ships-grid">
                  <?php foreach ($group as $s): ?>
                  <label for="<?= $s ?>"><?= $l[$s] ?></label>
                  <span id="<?= $s ?>-speed" class="speed-label" data-report-cell="<?= $s ?>.speed">0</span>
                  <input id="<?= $s ?>" type="text" name="<?= $s ?>" class="form-control form-control-sm d-inline-block count-input ui-input-margin" value="0">
                  <?php endforeach; ?>
                </div>
                <?php endforeach; ?>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- Result tabs -->
    <ul class="nav nav-tabs mt-2" id="tabs" role="tablist">
      <li class="nav-item" role="presentation">
        <button class="nav-link active" id="tabtag1" data-bs-toggle="tab" data-bs-target="#flight-times-panel" type="button" role="tab"><?= $l['flight-time'] ?></button>
      </li>
      <li class="nav-item" role="presentation">
        <button class="nav-link" id="tabtag2" data-bs-toggle="tab" data-bs-target="#save-points-panel" type="button" role="tab"><?= $l['save-points'] ?></button>
      </li>
    </ul>
    <div class="tab-content border border-top-0 rounded-bottom p-2">

      <div class="tab-pane fade show active" id="flight-times-panel" role="tabpanel">
        <div class="flight-layout d-flex w-100">
          <div class="flight-layout-main">
              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <div><span><?= $l['mission-type-title'] ?></span></div>
                <div><input id="mission-type-0" type="radio" name="mission-type" value="0" class="form-check-input"> <label for="mission-type-0"><?= $l['mission-type-war'] ?></label></div>
                <div><input id="mission-type-1" type="radio" name="mission-type" value="1" class="form-check-input"> <label for="mission-type-1"><?= $l['mission-type-peaceful'] ?></label></div>
                <div><input id="mission-type-2" type="radio" name="mission-type" value="2" class="form-check-input"> <label for="mission-type-2"><?= $l['mission-type-holding'] ?></label></div>
                <div><input id="mission-type-3" type="radio" name="mission-type" value="3" class="form-check-input"> <label for="mission-type-3"><abbr data-bs-toggle="tooltip" title="<?= htmlspecialchars($l['mission-type-destroy-explain'], ENT_QUOTES) ?>"><?= $l['mission-type-destroy'] ?></abbr></label></div>
              </div>

              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <label for="destination-g"><?= $l['destination-point'] ?></label>
                <span class="text-nowrap">
                  <input id="destination-g" type="text" name="destination-g" class="form-control form-control-sm d-inline-block coord-input" value="1" data-field-title="<?= $l['destination-point'] ?>-<?= $l['galaxy'] ?>">:<input id="destination-s" type="text" name="destination-s" class="form-control form-control-sm d-inline-block coord-input" value="1" data-field-title="<?= $l['destination-point'] ?>-<?= $l['system'] ?>" aria-label="<?= $l['destination-point'] ?>-<?= $l['system'] ?>">:<input id="destination-p" type="text" name="destination-p" class="form-control form-control-sm d-inline-block coord-input-small" value="1" data-field-title="<?= $l['destination-point'] ?>-<?= $l['planet'] ?>" aria-label="<?= $l['destination-point'] ?>-<?= $l['planet'] ?>">
                </span>
                <span class="ms-3"><?= $l['distance'] ?></span>
                <span id="distance" data-report-cell="distance"></span>
                <label id="empty-systems-label" style="display: none;">(<?= $l['empty-systems'] ?>&nbsp;
                  <input type="number" id="empty-systems-count-spin" class="form-control form-control-sm d-inline-block" step="1" min="0">)
                </label>
              </div>

              <div class="pfg-scroll-x">
                <table id="flight-times" class="lined w-100">
                  <tr>
                    <th><?= $l['speed'] ?></th>
                    <th><?= $l['flight-duration'] ?></th>
                    <th><?= $l['deut-consumption'] ?></th>
                    <th><?= $l['cargo-capacity'] ?></th>
                    <th style="width: 32px;">&nbsp;</th>
                  </tr>
                  <?php for($i=100; $i>0; $i-=5): ?>
                  <tr class="speed-row <?= ($i % 10) === 5 ? 'odd' : 'even' ?>">
                    <td class="text-center"><?= $i ?>%</td>
                    <td class="text-center" data-report-cell="speed-<?= $i ?>.duration"></td>
                    <td class="text-center" data-report-cell="speed-<?= $i ?>.fuel"></td>
                    <td class="text-center" data-report-cell="speed-<?= $i ?>.cargo"></td>
                    <td class="text-center">
                      <div class="btn btn-sm btn-outline-secondary button-taketocalc" data-bs-toggle="tooltip" title="<?= $l['take-to-calc'] ?>">
                        <i class="bi bi-arrow-right"></i>
                      </div>
                    </td>
                  </tr>
                  <?php endfor; ?>
                  <?php
                    // Why the table is blank. The speed rows step aside for one of
                    // these (see #flight-times.is-empty in flight.css); the verb
                    // group is a button that takes the user to the field to fill in.
                    $emptyStates = [
                      ['flight-times-empty-ships', 'flight-times-goto-ships', 'flight-times-no-ships'],
                      ['flight-times-empty-coords', 'flight-times-goto-coords', 'flight-times-bad-coords'],
                    ];
                    foreach ($emptyStates as $state):
                      $action = '<button type="button" id="' . $state[1]
                        . '" class="btn btn-link p-0 align-baseline">' . $l[$state[2] . '-action'] . '</button>';
                  ?>
                  <tr id="<?= $state[0] ?>" class="flight-times-empty" hidden>
                    <td colspan="5" class="text-center text-muted py-3">
                      <i class="bi bi-info-circle"></i> <?= sprintf($l[$state[2]], $action) ?>
                    </td>
                  </tr>
                  <?php endforeach; ?>
                </table>
              </div>
          </div>
            <div class="ps-2 arrival-cell">
              <div class="arrival-panel">
                <!-- The two departure modes: the plain leg-by-leg arrival
                     calculator, and the recall of a fleet already under way. -->
                <ul class="nav nav-tabs" id="recall-tabs" role="tablist">
                  <li class="nav-item" role="presentation">
                    <button class="nav-link active" id="recall-tabtag-regular" data-bs-toggle="tab" data-bs-target="#departure-regular-panel" type="button" role="tab"><?= $l['recall-tab-regular'] ?></button>
                  </li>
                  <li class="nav-item" role="presentation">
                    <button class="nav-link" id="recall-tabtag-recall" data-bs-toggle="tab" data-bs-target="#departure-recall-panel" type="button" role="tab"><?= $l['recall'] ?></button>
                  </li>
                </ul>
                <!-- No `fade´: the panes are grid-stacked and swapped by
                     visibility, so an opacity transition has nothing to do. -->
                <div class="tab-content border border-top-0 rounded-bottom p-2">

                  <div class="tab-pane show active" id="departure-regular-panel" role="tabpanel">
                    <div class="flight-panel-head">
                      <span id="flight-title-1" class="fw-bold flight-panel-title"><?= $l['departure'] ?></span>
                      <div id="toggle-mode" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['toggle-mode'] ?>"><i class="bi bi-arrow-left-right"></i></div>
                    </div>
                    <div class="d-flex justify-content-center gap-1 my-1">
                      <button id="set-departure-now" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['departure-now-hint'] ?>"><?= $l['departure-now'] ?></button>
                      <button id="set-departure-zero" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['departure-zero-hint'] ?>">(00:00:00)</button>
                    </div>
                    <input type="text" id="start-datetime" class="form-control form-control-sm startdate-input" placeholder="dd.mm.yyyy hh:mm:ss" title="<?= $l['datetime-format-hint'] ?>" aria-label="<?= $l['departure'] ?>">
                    <div class="flight-panel-head my-1">
                      <span class="fw-bold flight-panel-title"><?= $l['flight'] ?></span>
                      <div id="add-flight-time" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['add-row'] ?>"><i class="bi bi-plus-lg"></i></div>
                    </div>
                    <div id="flight-data">
                      <div class="d-flex align-items-center gap-1 mb-1 flight-leg">
                        <button type="button" class="btn btn-sm btn-outline-secondary button-toggle flight-leg-sign" data-sign="+" data-bs-toggle="tooltip" title="<?= $l['toggle-sign'] ?>"><i class="bi bi-plus-lg"></i></button>
                        <input id="flight-time" type="text" class="form-control form-control-sm flight-time-input" placeholder="dd hh:mm:ss" title="<?= $l['flight-time-format-hint'] ?>" aria-label="<?= $l['flight'] ?>">
                        <button type="button" class="btn btn-sm btn-outline-danger button-remove" data-bs-toggle="tooltip" title="<?= $l['remove-row'] ?>"><i class="bi bi-x-lg"></i></button>
                      </div>
                    </div>
                    <div class="text-center fw-bold mt-1"><span id="flight-title-2"><?= $l['arrival'] ?></span></div>
                    <!-- Computed, never typed into: `ui-state-disabled´ is the same
                         marker the trade calculator puts on its derived rate field. -->
                    <div id="arrival-moment" data-report-cell="arrival-moment" class="form-control form-control-sm startdate-input text-center ui-state-disabled">?</div>
                  </div>

                  <div class="tab-pane" id="departure-recall-panel" role="tabpanel">
                    <div class="text-center fw-bold"><?= $l['departure'] ?></div>
                    <div class="d-flex justify-content-center gap-1 my-1">
                      <button id="set-recall-departure-now" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['departure-now-hint'] ?>"><?= $l['departure-now'] ?></button>
                      <button id="set-recall-departure-zero" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['departure-zero-hint'] ?>">(00:00:00)</button>
                    </div>
                    <input type="text" id="recall-start-datetime" class="form-control form-control-sm startdate-input" placeholder="dd.mm.yyyy hh:mm:ss" title="<?= $l['datetime-format-hint'] ?>" aria-label="<?= $l['departure'] ?>">
                    <div class="text-center fw-bold mt-1"><?= $l['recall-full-flight'] ?></div>
                    <!-- Taken from the results table, never typed into: it is the
                         outbound leg the recall interrupts. -->
                    <input type="text" id="recall-full-flight" class="form-control form-control-sm flight-time-input ui-state-disabled" value="00 00:00:00" title="<?= $l['recall-full-flight-hint'] ?>" aria-label="<?= $l['recall-full-flight'] ?>" disabled>
                    <div class="text-center fw-bold mt-1"><?= $l['recall'] ?></div>
                    <!-- Stacked rather than side by side: the two labels next to
                         each other are the widest thing in the panel, and the
                         panel is sized to its content — the extra width would
                         come straight out of the results table beside it. -->
                    <div class="d-flex flex-column recall-modes">
                      <div class="text-center">
                        <div class="form-check d-inline-block">
                          <input id="recall-mode-0" type="radio" name="recall-mode" value="0" class="form-check-input">
                          <label class="form-check-label" for="recall-mode-0"><?= $l['recall-at-moment'] ?></label>
                        </div>
                        <input type="text" id="recall-moment" class="form-control form-control-sm startdate-input" placeholder="dd.mm.yyyy hh:mm:ss" title="<?= $l['datetime-format-hint'] ?>" aria-label="<?= $l['recall-at-moment'] ?>" disabled>
                      </div>
                      <div class="text-center">
                        <div class="form-check d-inline-block">
                          <input id="recall-mode-1" type="radio" name="recall-mode" value="1" class="form-check-input">
                          <label class="form-check-label" for="recall-mode-1"><?= $l['recall-after-time'] ?></label>
                        </div>
                        <input type="text" id="recall-after" class="form-control form-control-sm flight-time-input" placeholder="dd hh:mm:ss" title="<?= $l['flight-time-format-hint'] ?>" value="00 00:00:00" aria-label="<?= $l['recall-after-time'] ?>" disabled>
                      </div>
                    </div>
                    <div class="text-center fw-bold mt-1"><?= $l['return'] ?></div>
                    <div id="recall-return-moment" data-report-cell="recall-return" class="form-control form-control-sm startdate-input text-center ui-state-disabled">?</div>
                  </div>

                </div>
              </div>
            </div>
        </div>
      </div>

      <div class="tab-pane fade" id="save-points-panel" role="tabpanel">
        <!-- The search button is a column of its own rather than an item of the
             wrapping parameter row: a long locale would otherwise push it onto a
             line where it sits alone. -->
        <div id="save-points-params" class="d-flex align-items-center gap-2">
          <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
            <span><?= $l['departure'] ?></span>
            <input type="text" id="save-start-datetime" class="form-control form-control-sm startdate-input" placeholder="dd.mm.yyyy hh:mm:ss" title="<?= $l['datetime-format-hint'] ?>" aria-label="<?= $l['departure'] ?>">
            <button id="set-save-departure-now" type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="tooltip" title="<?= $l['departure-now-hint'] ?>"><?= $l['departure-now'] ?></button>
            <span id="save-return-label"><?= $l['return'] ?></span>
            <input type="text" id="save-return-datetime" class="form-control form-control-sm startdate-input" placeholder="dd.mm.yyyy hh:mm:ss" title="<?= $l['datetime-format-hint'] ?>" aria-label="<?= $l['return'] ?>">
            <span><?= $l['save-tolerance'] ?></span>
            <input type="text" id="save-tolerance-time" class="form-control form-control-sm tolerance-time-input" placeholder="hh:mm" title="<?= $l['tolerance-time-format-hint'] ?>" aria-label="<?= $l['save-tolerance'] ?>">
            <i class="bi bi-question-circle" data-bs-toggle="tooltip" title="<?= $l['savepoints-hint'] ?>"></i>
            <div>
              <input id="save-one-way" type="checkbox" name="save-one-way" class="form-check-input mt-0"> <label for="save-one-way"><?= $l['save-one-way'] ?></label>
            </div>
          </div>
          <button id="calculate-savepoints" type="button" class="btn btn-sm btn-outline-secondary flex-shrink-0"><?= $l['search'] ?></button>
        </div>
        <div id="save-points-tables" class="mt-2">
          <div class="row">
            <?php
              $spTables = [
                ['galaxies', 'savepoints-galaxies'],
                ['systems', 'savepoints-systems'],
                ['planets', 'savepoints-planets'],
              ];
              foreach ($spTables as $spt):
            ?>
            <div class="col-12 col-sm-4 mb-2 mb-sm-0">
              <div class="border rounded p-2 text-center">
                <span><?= $l[$spt[0]] ?></span>
                <div class="pfg-scroll-x">
                  <table id="<?= $spt[1] ?>" class="lined w-100">
                    <!-- Four columns share a third of the panel, so the headers
                         are the abbreviated ones. -->
                    <tr>
                      <th><?= $l['speed-short'] ?></th>
                      <th><?= $l['coords-short'] ?></th>
                      <th><?= $l['deuterium-short'] ?></th>
                      <!-- Renamed to `arrival´ by the renderer while one-way search is on. -->
                      <th class="savepoint-return-header"><?= $l['return'] ?></th>
                    </tr>
                  </table>
                </div>
              </div>
            </div>
            <?php endforeach; ?>
          </div>
        </div>
      </div>

    </div>
  </div>

  <div id="warning">
    <div id="warning-message"></div>
  </div>
  <div id="hint" class="d-flex align-items-start gap-2">
    <i class="bi bi-info-circle"></i>
    <span id="hint-message"><?= $l['flightmodes-note'] ?></span>
  </div>
</div>

<!-- Lifeform bonuses reader modal -->
<div class="modal fade" role="dialog" id="lf-bonuses-reader" tabindex="-1" aria-labelledby="lf-bonuses-reader-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="lf-bonuses-reader-label"><?= $l['lf-bonuses-reader-hdr'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div class="mb-2"><?= $l['lf-bonuses-reader-info'] ?></div>
        <textarea id="lf-bonuses-txtarea" class="form-control" rows="8" aria-label="<?= $l['lf-bonuses-reader-hdr'] ?>"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button id="lf-bonuses-read-btn" type="button" class="btn btn-primary"><?= $l['read'] ?></button>
      </div>
    </div>
  </div>
</div>

<!-- OGame own-api import modal -->
<div class="modal fade" role="dialog" id="own-api-reader" tabindex="-1" aria-labelledby="own-api-reader-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title" id="own-api-reader-label"><?= $l['own-api-reader-hdr'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        <div class="mb-2"><?= $l['own-api-reader-info'] ?></div>
        <fieldset class="mb-2 border rounded px-2 pb-2">
          <legend class="float-none w-auto px-1 mb-1 fs-6 fw-semibold"><?= $l['own-api-import-select-hdr'] ?></legend>
          <div class="row row-cols-2 g-1">
            <div class="col">
              <div class="form-check mb-0">
                <input id="own-api-import-coords" type="checkbox" class="form-check-input" checked>
                <label class="form-check-label" for="own-api-import-coords"><?= $l['coords'] ?></label>
              </div>
            </div>
            <div class="col">
              <div class="form-check mb-0">
                <input id="own-api-import-class" type="checkbox" class="form-check-input" checked>
                <label class="form-check-label" for="own-api-import-class"><?= $l['class'] ?></label>
              </div>
            </div>
            <div class="col">
              <div class="form-check mb-0">
                <input id="own-api-import-research" type="checkbox" class="form-check-input" checked>
                <label class="form-check-label" for="own-api-import-research"><?= $l['researches'] ?></label>
              </div>
            </div>
            <div class="col">
              <div class="form-check mb-0">
                <input id="own-api-import-ships" type="checkbox" class="form-check-input" checked>
                <label class="form-check-label" for="own-api-import-ships"><?= $l['ships'] ?></label>
              </div>
            </div>
            <div class="col">
              <div class="form-check mb-0">
                <input id="own-api-import-lifeforms" type="checkbox" class="form-check-input" checked>
                <label class="form-check-label" for="own-api-import-lifeforms"><?= $l['own-api-import-lf-bonuses'] ?></label>
              </div>
            </div>
          </div>
        </fieldset>
        <input id="own-api-input" type="text" class="form-control" autocomplete="off" spellcheck="false" aria-label="<?= $l['own-api-reader-hdr'] ?>">
        <div class="mt-2 small text-muted"><?= $l['own-api-reader-note'] ?></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button id="own-api-read-btn" type="button" class="btn btn-primary"><?= $l['own-api-import-title'] ?></button>
      </div>
    </div>
  </div>
</div>

<!-- Where a spy report goes while a profile is active -->
<div class="modal fade" role="dialog" id="flight-sr-profile-modal" tabindex="-1" aria-labelledby="flight-sr-profile-label" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title fs-5" id="flight-sr-profile-label"><?= $l['sr-profile-hdr'] ?></h3>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="<?= $l['cancel'] ?>"></button>
      </div>
      <div class="modal-body">
        <p class="small mb-2"><?= $l['sr-profile-text'] ?></p>
        <div class="form-check mb-1">
          <input id="flight-sr-profile-none" type="radio" name="flight-sr-profile" class="form-check-input" checked>
          <label class="form-check-label" for="flight-sr-profile-none"><?= $l['sr-profile-none'] ?></label>
        </div>
        <div class="form-check mb-1">
          <input id="flight-sr-profile-new" type="radio" name="flight-sr-profile" class="form-check-input">
          <label class="form-check-label" for="flight-sr-profile-new"><?= $l['sr-profile-new'] ?></label>
        </div>
        <div class="d-flex align-items-center gap-2 ms-4">
          <label for="flight-sr-profile-name"><?= $l['pf-name'] ?></label>
          <input id="flight-sr-profile-name" type="text" maxlength="60" class="form-control form-control-sm">
        </div>
        <div id="flight-sr-profile-error" class="text-danger small mt-2 d-none" role="alert"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"><?= $l['cancel'] ?></button>
        <button type="button" id="flight-sr-profile-go" class="btn btn-primary"><?= $l['pf-import-btn'] ?></button>
      </div>
    </div>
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
  if (typeof bootstrapAvailable !== 'function' || !bootstrapAvailable() || typeof initializeFlightCalculator !== 'function' || typeof initFlightProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
  attachTooltips(document);
  initializeFlightCalculator();
  initFlightProfiles();
});
</script>

</body>
</html>
