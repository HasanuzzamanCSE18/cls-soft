/*
 * pricing.js — loaded on pricing.html only, after newsletter.js, with defer.
 *
 * Two jobs, both on markup that build-pricing.js generates:
 *   1. the package tablist (.prc-finder-opts) switches which .prc-panel of plan
 *      cards is shown, and which sentence the .prc-finder-why live region reads;
 *   2. each card's "Show N more" button reveals the features that did not fit.
 *
 * Everything degrades without JS: the first panel and every short feature list
 * are already visible in the HTML, so the page is usable as served.
 */
(function () {
  'use strict';

  var root = document.querySelector('.prc-plans-wrap');
  if (!root) return;

  /* ---------- package tabs ---------- */

  var tabs = [].slice.call(root.querySelectorAll('.prc-finder-opts [role="tab"]'));
  var panels = [].slice.call(root.querySelectorAll('.prc-panel'));
  var whys = [].slice.call(root.querySelectorAll('.prc-why-text'));

  function select(id, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-package') === id;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute('data-package') !== id;
    });
    whys.forEach(function (w) {
      w.hidden = w.getAttribute('data-package') !== id;
    });
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      select(tab.getAttribute('data-package'), false);
    });
    tab.addEventListener('keydown', function (e) {
      var step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1
               : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      var next = step ? (i + step + tabs.length) % tabs.length
               : e.key === 'Home' ? 0
               : e.key === 'End' ? tabs.length - 1 : -1;
      if (next < 0) return;
      e.preventDefault();
      select(tabs[next].getAttribute('data-package'), true);
    });
  });

  /* ---------- show more / show less ---------- */

  root.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.prc-more') : null;
    if (!btn || !root.contains(btn)) return;
    var list = document.getElementById(btn.getAttribute('aria-controls'));
    if (!list) return;
    var open = list.hidden;
    list.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      btn.setAttribute('data-label', btn.textContent);
      btn.textContent = 'Show less';
    } else {
      btn.textContent = btn.getAttribute('data-label') || 'Show more';
    }
  });
})();
