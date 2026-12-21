// Runs before the first paint so the saved (or linked) theme never flashes the wrong colours.
// Kept as a separate file because the production Content-Security-Policy only allows scripts from this site.
(function () {
  try {
    var hash = window.location.hash || '';
    var linked = /[#&]theme=(ink|paper)/.exec(hash);
    var theme = linked ? linked[1] : /[#&]mode=dark/.test(hash) ? 'ink' : window.localStorage.getItem('wada-lab:v1:theme') === 'ink' ? 'ink' : 'paper';
    var root = document.documentElement;
    if (theme === 'ink') root.classList.add('dark');
    root.setAttribute('data-theme', theme);
  } catch (error) {
    /* storage blocked: the app falls back to Paper */
  }
})();
