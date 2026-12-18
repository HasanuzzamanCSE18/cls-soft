/* hardware.js — two small widgets on the Hardware pages.
   1. Product page image gallery: the thumbnails swap the main shot.
   2. hardware-compare.html: pick 2–3 devices, get a side-by-side table.
   The compare data is embedded in the page as <script type="application/json"
   id="hw-compare-data">, written by build-hardware.js from
   assets/data/hardware.json, so the page also works from file://.
   No dependencies; loaded with defer. */
(function () {
  'use strict';

  /* ------------------------------------------------ product image gallery */
  function gallery() {
    var stage = document.getElementById('hw-stage-img');
    var shots = [].slice.call(document.querySelectorAll('[data-hw-shot]'));
    if (!stage || !shots.length) return;

    function select(btn) {
      stage.src = btn.getAttribute('data-hw-shot');
      shots.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        if (on) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
    }
    shots.forEach(function (b) {
      b.addEventListener('click', function () { select(b); });
    });
  }

  /* ------------------------------------------------------- compare picker */
  function compare() {
    var root = document.querySelector('[data-hw-picker]');
    var wrap = document.querySelector('[data-hw-table]');
    var raw = document.getElementById('hw-compare-data');
    if (!root || !wrap || !raw) return;

    var MAX = 3;
    var DE = (document.documentElement.lang || '').slice(0, 2).toLowerCase() === 'de';
    var T = DE ? {
      none: 'Wählen Sie mindestens zwei Geräte.',
      one: 'Wählen Sie ein weiteres Gerät zum Vergleich.',
      selected: function (n) { return n + ' Geräte ausgewählt'; },
      max: ' — das Maximum. Entfernen Sie eines, um zu tauschen.',
      more: '. Sie können ein weiteres hinzufügen.',
      emptyOne: 'Ein Gerät ausgewählt — wählen Sie ein oder zwei weitere, um den Vergleich zu sehen.',
      emptyNone: 'Noch nichts ausgewählt — wählen Sie oben zwei oder drei Geräte.',
      caption: function (m) { return 'Technische Daten von ' + m + ' nebeneinander'; },
      spec: 'Angabe', differs: 'unterschiedlich', differsTitle: 'Diese Geräte unterscheiden sich in dieser Zeile'
    } : {
      none: 'Select at least two devices.',
      one: 'Select one more device to compare.',
      selected: function (n) { return n + ' devices selected'; },
      max: ' — the maximum. Clear one to swap it.',
      more: '. You can add one more.',
      emptyOne: 'One device selected — pick one or two more to see the comparison.',
      emptyNone: 'Nothing selected yet — pick two or three devices above.',
      caption: function (m) { return 'Specifications of ' + m + ' side by side'; },
      spec: 'Specification', differs: 'differs', differsTitle: 'These devices differ on this row'
    };
    var items;
    try { items = JSON.parse(raw.textContent); } catch (e) { return; }
    var bySlug = {};
    items.forEach(function (i) { bySlug[i.slug] = i; });

    var boxes = [].slice.call(root.querySelectorAll('[data-hw-pick]'));
    var status = root.querySelector('[data-hw-status]');
    var reset = root.querySelector('[data-hw-reset]');

    function chosen() {
      return boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
    }

    function rows(list) {
      // every device carries the same comparison keys, in the same order
      var keys = [];
      list.forEach(function (d) {
        Object.keys(d.compare).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      });
      return keys;
    }

    function esc(t) {
      return String(t == null ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function render() {
      var picked = chosen();
      var list = picked.map(function (s) { return bySlug[s]; }).filter(Boolean);

      boxes.forEach(function (b) {
        b.disabled = !b.checked && picked.length >= MAX;
        b.closest('.hw-pick').classList.toggle('is-picked', b.checked);
        b.closest('.hw-pick').classList.toggle('is-disabled', b.disabled);
      });

      if (status) {
        status.textContent = picked.length === 0 ? T.none
          : picked.length === 1 ? T.one
            : T.selected(picked.length) + (picked.length >= MAX ? T.max : T.more);
      }

      try {
        var u = new URL(window.location.href);
        if (picked.length) u.searchParams.set('devices', picked.join(','));
        else u.searchParams.delete('devices');
        history.replaceState(null, '', u);
      } catch (e) { /* file:// — leave the URL alone */ }

      if (list.length < 2) {
        wrap.innerHTML = '<p class="hw-empty">' +
          (list.length ? T.emptyOne : T.emptyNone) + '</p>';
        return;
      }

      var keys = rows(list);
      var html = '<table class="pr-vs-t hw-cmp" data-n="' + list.length + '">' +
        '<caption class="sr-only">' + esc(T.caption(list.map(function (d) { return d.model; }).join(', '))) + '</caption>' +
        '<thead><tr><th scope="col"><span class="pr-vs-k">' + esc(T.spec) + '</span></th>' +
        list.map(function (d) {
          return '<th scope="col"><span class="hw-cmp-head"><img src="' + esc(d.img) + '" alt="" loading="lazy" decoding="async">' +
            '<a href="' + esc(d.file) + '">' + esc(d.model) + '</a></span></th>';
        }).join('') + '</tr></thead><tbody>';

      keys.forEach(function (k) {
        var vals = list.map(function (d) { return d.compare[k] || '—'; });
        var same = vals.every(function (v) { return v === vals[0]; });
        html += '<tr' + (same ? '' : ' class="is-diff"') + '><th scope="row">' + esc(k) +
          (same ? '' : ' <span class="hw-diff" title="' + esc(T.differsTitle) + '">' + esc(T.differs) + '</span>') + '</th>' +
          vals.map(function (v, i) {
            return '<td data-label="' + esc(list[i].model) + '">' + esc(v) + '</td>';
          }).join('') + '</tr>';
      });

      html += '</tbody></table>';
      wrap.innerHTML = html;
    }

    boxes.forEach(function (b) { b.addEventListener('change', render); });
    if (reset) reset.addEventListener('click', function () {
      boxes.forEach(function (b) { b.checked = false; });
      render();
    });

    // ?devices=vt-8245h,q8 preselects, e.g. from a product page's compare button
    var pre = (new RegExp('[?&]devices=([^&#]*)').exec(window.location.search) || [])[1];
    if (pre) {
      decodeURIComponent(pre).split(',').slice(0, MAX).forEach(function (s) {
        var b = boxes.filter(function (x) { return x.value === s; })[0];
        if (b) b.checked = true;
      });
    }
    render();
  }

  function init() { gallery(); compare(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
