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
  <link type="text/css" href="/ogame/calc/css/queue.css?v=<?php echo assetVersion($pfgPath, '/ogame/calc/css/queue.css'); ?>" rel="stylesheet">

  <!-- Utility libraries -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
  <script src="/ogame/calc/js/ogame-costs.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-costs.js'); ?>" defer></script>

  <!-- DOM utilities (jQuery replacement) -->
  <script src="/ogame/calc/js/dom-utils.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/dom-utils.js'); ?>" defer></script>

  <!-- Player profiles -->
  <script src="/ogame/calc/js/profiles-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-store.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-store.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-fields.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-fields.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-widgets.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-widgets.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-binders.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-binders.js'); ?>" defer></script>
  <script src="/ogame/calc/js/profiles-ui.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/profiles-ui.js'); ?>" defer></script>

  <!-- Queue calculator modules -->
  <script src="/ogame/calc/js/ogame-cargo.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/ogame-cargo.js'); ?>" defer></script>
  <script src="/ogame/calc/js/queue-core.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/queue-core.js'); ?>" defer></script>
  <script src="/ogame/calc/js/queue-data-collector.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/queue-data-collector.js'); ?>" defer></script>
  <script src="/ogame/calc/js/queue-renderer.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/queue-renderer.js'); ?>" defer></script>
  <script src="/ogame/calc/js/queue-orchestration.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/queue-orchestration.js'); ?>" defer></script>
  <script src="/ogame/calc/js/queue-profile.js?v=<?php echo assetVersion($pfgPath, '/ogame/calc/js/queue-profile.js'); ?>" defer></script>

  <script>
    var options = {
      defConstraints: { min: -Infinity, max: Infinity, def: 0, allowFloat: false, allowNegative: false },

      prm: {
        universeSpeed: 1,
        ionTechLevel: 0,
        hyperTechLevel: 0,
        playerClass: 0,
        scCapacityIncrease: 0,
        lcCapacityIncrease: 0,
        lfTerraformerRdc: 0,
        lfTerraformerTimeRdc: 0,
        totFldPln: 163,
        totFldMn: 1,
        sDTP: 0,
        sDTM: 0,
        slp: [],
        slm: [],
        qp: [],
        qm: [],

        validate: function(field, value) {
          switch (field) {
            case 'universeSpeed':  return validateNumber(Number.parseFloat(value), 0, 10, 1);
            case 'ionTechLevel':   return validateNumber(Number.parseFloat(value), 0, 50, 0);
            case 'hyperTechLevel': return validateNumber(Number.parseFloat(value), 0, 50, 0);
            case 'playerClass':    return validateNumber(Number.parseInt(value), 0, 2, 0);
            // Capacity increases are percentages and may be fractional, so they
            // are parsed as floats and clamped to the same range the field's
            // _constrains use.
            case 'scCapacityIncrease': return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
            case 'lcCapacityIncrease': return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
            // The life form Terraformer reductions: cost up to 50%, time up to
            // 99%, a time of 0 being twice the cost one (queue-core.js).
            case 'lfTerraformerRdc': return validateNumber(Number.parseFloat(value), 0, 50, 0);
            case 'lfTerraformerTimeRdc': return validateNumber(Number.parseFloat(value), 0, 99, 0);
            case 'totFldPln':      return validateNumber(Number.parseFloat(value), 1, Infinity, 163);
            case 'totFldMn':       return validateNumber(Number.parseFloat(value), 1, Infinity, 1);
            case 'sDTP':           return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
            case 'sDTM':           return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
            case 'slp': case 'slm': return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
            case 'qp':  case 'qm':  return validateNumber(Number.parseFloat(value), 0, Infinity, 1);
            default: return value;
          }
        }
      },

      load: function() {
        try { loadFromCookie('options_queue', options.prm); } catch (e) { console.error(e); }
      },
      save: function() { saveToCookie('options_queue', options.prm); },

      defPlfFlds: 163,
      defMnFlds: 1
    };

    // Localized strings used by JS modules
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
    options.datetimeFormat = <?= json_encode($l['datetime-format']) ?>;
    options.warnindDivId = 'warning';
    options.warnindMsgDivId = 'warning-message';
    options.fieldHint = <?= json_encode($l['field-hint']) ?>;
    options.msgMinConstraintViolated = <?= json_encode($l['msg-min-constraint-violated']) ?>;
    options.msgMaxConstraintViolated = <?= json_encode($l['msg-max-constraint-violated']) ?>;
    options.moveUpTitle = <?= json_encode($l['move-up'] ?? '') ?>;
    options.moveDownTitle = <?= json_encode($l['move-down'] ?? '') ?>;
    options.removeRowTitle = <?= json_encode($l['remove-row'] ?? '') ?>;
    options.lfTerraformerTimeAuto = <?= json_encode($l['lf-terraformer-time-auto']) ?>;
    // Captions of the calculation-error report (queue-data-collector.js): its
    // groups, and the rows and columns of the result cells.
    options.reportText = <?= json_encode(array(
      'parameters' => $l['parameters'], 'buildings' => $l['buildings'], 'queue' => $l['queue'],
      'start-level' => $l['start-level'], 'next-level' => $l['next-level'], 'level' => $l['level'],
      'cargo-cap-increase' => $l['cargo-cap-increase'], 'metal' => $l['metal'], 'crystal' => $l['crystal'],
      'deuterium' => $l['deuterium'], 'time' => $l['time'], 'total' => $l['total'],
      'transports' => $l['transports-needed'], 'sc' => $l['sc-short'], 'lc' => $l['lc-short'],
      'finish' => $l['finish-time'], 'fields' => $l['total-fields'],
    )) ?>;

    options.techCosts = {
<?php $first = true; foreach ($techData as $id => $tech): ?>
      <?=(!$first)?',':''?><?= $id ?>:[<?= $tech[2] ?>, <?= $tech[3] ?>, <?= $tech[4] ?>, <?= $tech[5] ?>]
<?php $first = false; endforeach; ?>
    };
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

<div id="queue">
  <div class="border rounded position-relative">
    <div class="d-inline-block d-flex align-items-center">
      <div class="text-primary-emphasis rounded main-header text-center flex-grow-1">
        <?= $l['title'] ?>
      </div>
      <div id="reset" class="top-0 end-0 d-flex align-items-center justify-content-center bg-danger-subtle" data-bs-toggle="tooltip" title="<?= $l['reset'] ?>">
        <i class="bi bi-arrow-counterclockwise" style="color: #dc3545; font-size: 1.25rem;"></i>
      </div>
    </div>

    <div id="general-settings-panel" class="border rounded m-1 p-2">
      <div class="d-flex flex-wrap gap-2 align-items-center">
        <div class="d-flex align-items-center gap-1">
          <label for="universe-speed"><?= $l['universe-speed'] ?></label>
          <select id="universe-speed" name="universe-speed" class="form-select form-select-sm w-auto">
            <?php for ($s = 1; $s <= 10; $s++): ?>
            <option value="<?=$s?>" <?= $s === 1 ? 'selected="selected"' : '' ?>><?=$s?></option>
            <?php endfor; ?>
          </select>
        </div>
        <div class="d-flex align-items-center gap-1">
          <label for="ion-tech-level"><?= $l['ion-tech'] ?></label>
          <input id="ion-tech-level" type="text" name="ion-tech-level" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['ion-tech'] ?>">
        </div>
        <div class="d-flex align-items-center gap-1">
          <label for="hyper-tech-level"><?= $l['hyper-tech'] ?></label>
          <input id="hyper-tech-level" type="text" name="hyper-tech-level" class="form-control form-control-sm level-input" value="0" data-field-title="<?= $l['hyper-tech'] ?>">
        </div>
        <fieldset class="d-flex align-items-center gap-1 fieldset-reset">
          <legend><?= $l['class'] ?>:</legend>
          <input id="player-class-0" type="radio" name="player-class" value="0" class="form-check-input">
          <label for="player-class-0"><?= $l['class-collector'] ?></label>
          <input id="player-class-1" type="radio" name="player-class" value="1" class="form-check-input">
          <label for="player-class-1"><?= $l['class-general'] ?></label>
          <input id="player-class-2" type="radio" name="player-class" value="2" class="form-check-input">
          <label for="player-class-2"><?= $l['class-discoverer'] ?></label>
        </fieldset>
        <div class="d-flex align-items-center gap-1">
          <label for="sc-capacity-increase"><?= $l['cargo-cap-increase'] ?><?= $l['sc-short'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="sc-capacity-increase" type="text" name="sc-capacity-increase" class="form-control level-input m-0" value="0" data-field-title="<?= $l['cargo-cap-increase'] ?><?= $l['sc-short'] ?>">
            <span class="input-group-text">%</span>
          </div>
          <label for="lc-capacity-increase"><?= $l['lc-short'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="lc-capacity-increase" type="text" name="lc-capacity-increase" class="form-control level-input m-0" value="0" data-field-title="<?= $l['cargo-cap-increase'] ?><?= $l['lc-short'] ?>">
            <span class="input-group-text">%</span>
          </div>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-1">
          <label for="lf-terraformer-rdc"><?= $l['lf-terraformer-rdc'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="lf-terraformer-rdc" type="text" name="lf-terraformer-rdc" class="form-control level-input m-0" value="0" data-field-title="<?= $l['lf-terraformer-rdc'] ?>">
            <span class="input-group-text">%</span>
          </div>
          <label for="lf-terraformer-time-rdc"><?= $l['lf-terraformer-time-rdc'] ?></label>
          <div class="input-group input-group-sm w-auto">
            <input id="lf-terraformer-time-rdc" type="text" name="lf-terraformer-time-rdc" class="form-control level-input m-0" value="0" data-field-title="<?= $l['lf-terraformer-time-rdc'] ?>">
            <span class="input-group-text">%</span>
          </div>
          <small id="lf-terraformer-time-auto" class="text-muted d-none"></small>
        </div>
      </div>
    </div>

    <!-- Planet / Moon tabs -->
    <ul class="nav nav-tabs" id="mainTabs" role="tablist">
      <li class="nav-item" role="presentation">
        <button class="nav-link active" id="tabtag-2" data-bs-toggle="tab" data-bs-target="#tab-2" type="button" role="tab"><?= $l['planet'] ?></button>
      </li>
      <li class="nav-item" role="presentation">
        <button class="nav-link" id="tabtag-3" data-bs-toggle="tab" data-bs-target="#tab-3" type="button" role="tab"><?= $l['moon'] ?></button>
      </li>
    </ul>

    <div class="tab-content" id="mainTabContent">
      <?php foreach ($techTypes as $i => $type): ?>
      <div class="tab-pane fade <?= $i === 2 ? 'show active' : '' ?> p-2" id="tab-<?=$i?>" role="tabpanel">
        <div class="d-flex flex-wrap gap-2 align-items-start">
          <!-- Available buildings (src) -->
          <div>
            <div id="src-panel-<?=$i?>" class="border rounded p-2">
              <p class="border rounded subheader bg-primary-subtle"><?= $l['buildings'] ?></p>
              <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                <div id="pf-body-box-<?=$i?>" class="d-flex align-items-center gap-2 d-none">
                  <label for="pf-body-<?=$i?>"><?= $l[$type] ?></label>
                  <select id="pf-body-<?=$i?>" class="form-select form-select-sm w-auto"></select>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <label for="total-fields-<?=$i?>"><?= $l['total-fields'] ?></label>
                  <input id="total-fields-<?=$i?>" type="text" name="total-fields-<?=$i?>" class="form-control form-control-sm level-input total-fld-input" value="0" data-field-title="<?= $l['total-fields'] ?>">
                </div>
              </div>
              <div class="pfg-scroll-x">
                <table id="table-src-<?=$i?>" class="lined">
                  <tr>
                    <th style="display: none;">ID</th>
                    <?php foreach ($colHeadersSrc as $idx => $header): ?>
                    <th <?=($idx > 0)?'class="text-center"':''?>><?= $l[$header] ?></th>
                    <?php endforeach; ?>
                  </tr>
                  <?php $techs = getTechsByType($i); $row = 1; ?>
                  <?php foreach ($techs as $tech): ?>
                  <tr class="<?= ($row++ % 2) === 1 ? 'odd' : 'even' ?>" data-report-key="<?= $techData[$tech][0] ?>">
                    <td style="display: none;"><?=$tech?></td>
                    <td><?= $l[$techData[$tech][0]] ?></td>
                    <td class="text-center"><input id="startlvl-<?=$i?>-<?=$tech?>" type="text" class="form-control form-control-sm level-input" value="0"></td>
                    <td class="text-center" style="white-space: nowrap;">
                      <span id="nextlvl-<?=$i?>-<?=$tech?>" data-report-cell="<?= $techData[$tech][0] ?>.next-level">0</span>
                      <button id="build-<?=$i?>-<?=$tech?>" type="button" data-tech="<?=$tech?>" class="btn btn-outline-secondary btn-sm button-build" data-bs-toggle="tooltip" title="<?= $l['build'] ?>">
                        <i class="bi bi-arrow-right"></i>
                      </button>
                      <?php if (!in_array($tech, [33, 36, 41])): ?>
                      <button id="destroy-<?=$i?>-<?=$tech?>" type="button" data-tech="<?=$tech?>" class="btn btn-outline-secondary btn-sm button-destroy" data-bs-toggle="tooltip" title="<?= $l['destroy'] ?>">
                        <i class="bi bi-arrow-left"></i>
                      </button>
                      <?php endif; ?>
                    </td>
                  </tr>
                  <?php endforeach; ?>
                </table>
              </div>
            </div>
          </div>

          <!-- Build queue (dst) -->
          <div>
            <div id="dst-panel-<?=$i?>" class="border rounded p-2">
              <div class="subheader-row d-flex align-items-center gap-1 mb-2">
                <p class="border rounded subheader bg-primary-subtle mb-0 flex-grow-1"><?= $l['queue'] ?></p>
                <button type="button" id="clear-<?=$i?>" class="btn btn-outline-danger btn-sm" data-bs-toggle="tooltip" title="<?= $l['clear'] ?>">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
              <div id="times-<?=$i?>" class="d-flex flex-wrap align-items-center gap-2 mb-2">
                <label for="start-<?=$i?>"><?= $l['start-time'] ?></label>
                <input type="text" id="start-<?=$i?>" class="form-control form-control-sm startdate-input" title="<?= $l['datetime-format-hint'] ?>" placeholder="<?= $l['datetime-format-hint'] ?>">
                <button type="button" id="set-start-now-<?=$i?>" class="btn btn-outline-secondary btn-sm" data-bs-toggle="tooltip" title="<?= $l['start-now-hint'] ?>">
                  <?= $l['start-now'] ?>
                </button>
                <div class="d-flex align-items-center gap-2 flex-nowrap">
                  <label for="finish-moment-<?=$i?>"><?= $l['finish-time'] ?></label>
                  <!-- Computed, never typed into: `ui-state-disabled´ is the marker
                       every calculator puts on a non-editable readout, so it wears
                       the same fill as a disabled input. An <output>, not a <span>,
                       so the label can name it. -->
                  <output id="finish-moment-<?=$i?>" data-report-cell="finish" class="form-control form-control-sm startdate-input d-inline-block ui-state-disabled">?</output>
                </div>
              </div>

              <div class="pfg-scroll-x">
                <table id="table-dst-<?=$i?>" class="lined">
                  <tr>
                    <?php foreach ($colHeadersDst as $idx => $header): ?>
                    <th <?=($idx > 0)?'class="text-center"':''?>><?= $header == '-' ? '' : $l[$header] ?></th>
                    <?php endforeach; ?>
                  </tr>
                  <tr class="even">
                    <td class="border-n"><?= $l['total'] ?></td>
                    <td class="border-n text-center"><b>0</b></td>
                    <td class="border-n border-s border-w text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <td class="border-n border-s text-center"><b>0</b></td>
                    <td class="border-n border-s border-e text-center"><b>0</b></td>
                    <td></td>
                  </tr>
                  <tr class="even">
                    <td><?= $l['transports-needed'] ?></td>
                    <td class="text-center" colspan="2">0 <?= $l['sc-short'] ?></td>
                    <td class="text-center" colspan="2">0 <?= $l['lc-short'] ?></td>
                    <td colspan="2"></td>
                  </tr>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
      <?php endforeach; ?>
    </div>

  </div>
  <div id="warning">
    <div id="warning-message"></div>
  </div>
</div>

    </div> <!-- End col-md-10 -->
  </div> <!-- End row -->
</div> <!-- End container-fluid -->

<?php require_once '../../analitics.tpl'; ?>

<script type="module">
  document.addEventListener('DOMContentLoaded', function() {
  if (typeof bootstrapAvailable !== 'function' || !bootstrapAvailable() || typeof initializeQueueCalculator !== 'function' || typeof initQueueProfiles !== 'function') {
    pfgScriptsFailed();
    return;
  }
    attachTooltips(document);
    initializeQueueCalculator();
    initQueueProfiles();
  });
</script>

</body>
</html>
