<!DOCTYPE html>
<html lang="<?= getLangAttr() ?>">
<head>
  <meta http-equiv="Content-Type" content="text/html;charset=utf-8">
  <?php require_once 'hawk.tpl'; ?>
  <?php require_once __DIR__ . '/scripts-guard.tpl'; ?>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $l['title'] ?></title>
  <meta name="description" content="<?= $l['title'] ?>">
  <meta name="keywords" content="<?= $l['keywords'] ?>">
  <?php require_once __DIR__ . '/seo.inc.php'; renderSeoHead($currUrl); ?>
  <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon">
  <link rel="icon" href="/favicon.ico" type="image/x-icon">
<?php
  // www/ on disk, for the content-hash cache-busting stamps below.
  $pfgPath = __DIR__;
?>
  <!-- Bootstrap 5 and Bootstrap Icons (CSS, icon font, JS bundle) -->
  <?php require_once 'vendor.tpl'; ?>

  <!-- Custom styles -->
  <link type="text/css" href="/css/langs.css?v=<?php echo assetVersion($pfgPath, '/css/langs.css'); ?>" rel="stylesheet">
  <link type="text/css" href="/css/common.css?v=<?php echo assetVersion($pfgPath, '/css/common.css'); ?>" rel="stylesheet">

  <!-- Utility libraries -->
  <script src="/js/utils.js?v=<?php echo assetVersion($pfgPath, '/js/utils.js'); ?>" defer></script>
  <script src="/js/api-client.js?v=<?php echo assetVersion($pfgPath, '/js/api-client.js'); ?>" defer></script>
<?php require_once 'cookies.tpl'; ?>
</head>

<body>

<h1 class="visually-hidden"><?= $l['title'] ?></h1>

<div class="container-fluid">
  <div class="row">
    <div class="col-md-2"><?php require_once 'sidebar.tpl'; ?></div>
    <div class="col-md-10">
    <?php require_once 'topbar.tpl'; ?>

<div id="startpage">
  <?= str_replace('ProxyForGame', '<strong>ProxyForGame</strong>', $l['title']) ?>
</div>

<div class="mx-2 mb-3">
  <div id="calc-grid" class="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
  <?php /** @var list<array{url: string, title: string, description: string}> $calcCards built by index.php */ ?>
  <?php foreach ($calcCards as $card): ?>
    <div class="col">
      <div class="card h-100">
        <div class="card-body">
          <h2 class="card-title h5"><a href="<?= htmlspecialchars($card['url'], ENT_QUOTES, 'UTF-8') ?>" class="stretched-link"><?= htmlspecialchars($card['title'], ENT_QUOTES, 'UTF-8') ?></a></h2>
          <p class="card-text"><?= htmlspecialchars($card['description'], ENT_QUOTES, 'UTF-8') ?></p>
        </div>
      </div>
    </div>
  <?php endforeach; ?>
  </div>
</div>

<div id="ai-card" class="card mx-2">
  <div class="card-body d-flex align-items-start gap-3">
    <i class="bi bi-robot fs-2 text-primary-emphasis" aria-hidden="true"></i>
    <div>
      <p class="card-text"><?= $l['ai-card-text'] ?></p>
      <a href="/<?= $lang ?>/mcp" class="btn btn-primary btn-sm"><?= $l['ai-card-button'] ?></a>
    </div>
  </div>
</div>

    </div> <!-- End col-md-10 -->
  </div> <!-- End row -->
</div> <!-- End container-fluid -->
<?php
  require_once 'analitics.tpl';
?>

<script type="module">
  // Theme toggle (no calculator orchestration on the start page)
  document.addEventListener('DOMContentLoaded', function() {
    if (typeof loadFromCookie !== 'function' || typeof toggleLightBS !== 'function') {
      pfgScriptsFailed();
      return;
    }
    let theme = { value: 'light', validate: function(key, val) { return val; } };
    loadFromCookie('theme', theme);
    toggleLightBS(theme.value === 'light');
    const cbLight = document.getElementById('cb-light-theme');
    if (cbLight) cbLight.addEventListener('click', function() { toggleLightBS(this.checked); });
  });
</script>

</body>
</html>
