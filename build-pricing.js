#!/usr/bin/env node
/*
 * build-pricing.js — regenerates the two generated sections of the pricing page
 * (the package picker with its plan cards, and the feature comparison table)
 * from assets/data/pricing.json, in BOTH languages:
 *
 *   German  -> pricing.html        (base language, at the root)
 *   English -> en/pricing.html     (secondary language)
 *
 *   node build-pricing.js && node sync-partials.js
 *
 * Translatable fields in pricing.json are { "en": ..., "de": ... }; everything
 * else (ids, numbers, prices, icons) is shared. Per-employee and per-month
 * figures are DERIVED from the annual price here and localised per language, so
 * they can never drift: edit only the `prices` numbers in the JSON. The savings
 * badges are derived too, from each tier's rate against the Starter rate.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/pricing.json'), 'utf8'));
const ICONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/webapp-icons.json'), 'utf8'));

const PLANS_START = '<!-- pricing:plans:start -->';
const PLANS_END   = '<!-- pricing:plans:end -->';
const TABLE_START = '<!-- pricing:compare:start -->';
const TABLE_END   = '<!-- pricing:compare:end -->';

// Which file holds which language, and where its Book-a-Demo link points.
const enDir = path.join(ROOT, 'en');
const enHas = f => fs.existsSync(path.join(enDir, f));
const TARGETS = [
  { file: 'pricing.html',    lang: 'de', demo: 'book-a-demo.html' },
  { file: 'en/pricing.html', lang: 'en', demo: enHas('book-a-demo.html') ? 'book-a-demo.html' : '../book-a-demo.html' },
];

/* ---------- hard-coded UI strings, per language ---------- */
const UI = {
  en: {
    mostPopular: 'Most popular',
    save: n => 'Save ' + n + '%',
    upTo: (n, s) => `Up to ${n} employees &middot; ${s}`,
    perYear: '/ year',
    rateLine: (r, m) => `${r} per employee / month &middot; about ${m} / month`,
    includedLead: 'Included in this package',
    showMore: n => `Show ${n} more`,
    allFeatures: n => `All ${n} features included`,
    someFeatures: (n, m) => `${n} of ${m} features included`,
    requestQuote: 'Request a Quote',
    plansAria: 'Plans and packages',
    finderEyebrow: 'Find your package',
    finderH2: 'What Does Your Team Need?',
    chooseAria: 'Choose a package',
    finePlans: (code, tax) => `Prices are in ${code} and ${tax}, billed annually for unlimited users.`
      + ` Within one package the tiers differ by headcount and support level, not by features.`
      + ` Requesting a quote books a demo &mdash; nothing is charged.`,
    compareAria: 'Compare packages',
    featureTh: 'Feature',
    compareEyebrow: 'Compare packages',
    compareH2: 'The Details, Side by Side.',
    compareIntro: 'Every feature in each package. A tier inside a package changes how many employees it covers and how you are supported &mdash; never which features you get.',
    included: 'Included',
    notIncluded: 'Not included',
    compareFine: 'A quote confirms your employee count, your deployment and any attendance hardware.',
  },
  de: {
    mostPopular: 'Am beliebtesten',
    save: n => n + '% sparen',
    upTo: (n, s) => `Bis zu ${n} Mitarbeitende &middot; ${s}`,
    perYear: '/ Jahr',
    rateLine: (r, m) => `${r} pro Mitarbeiter / Monat &middot; ca. ${m} / Monat`,
    includedLead: 'In diesem Paket enthalten',
    showMore: n => `${n} weitere anzeigen`,
    allFeatures: n => `Alle ${n} Funktionen enthalten`,
    someFeatures: (n, m) => `${n} von ${m} Funktionen enthalten`,
    requestQuote: 'Angebot anfordern',
    plansAria: 'Pakete und Tarife',
    finderEyebrow: 'Ihr Paket finden',
    finderH2: 'Was braucht Ihr Team?',
    chooseAria: 'Paket wählen',
    finePlans: (code, tax) => `Preise in ${code} und ${tax}, jährliche Abrechnung für unbegrenzt viele Nutzer.`
      + ` Innerhalb eines Pakets unterscheiden sich die Stufen nach Mitarbeiterzahl und Support-Level, nicht nach Funktionen.`
      + ` Eine Angebotsanfrage bucht eine Demo &mdash; es wird nichts berechnet.`,
    compareAria: 'Pakete vergleichen',
    featureTh: 'Funktion',
    compareEyebrow: 'Pakete vergleichen',
    compareH2: 'Die Details im direkten Vergleich.',
    compareIntro: 'Jede Funktion in jedem Paket. Eine Stufe innerhalb eines Pakets ändert, wie viele Mitarbeitende abgedeckt sind und wie Sie betreut werden &mdash; nie, welche Funktionen Sie erhalten.',
    included: 'Enthalten',
    notIncluded: 'Nicht enthalten',
    compareFine: 'Ein Angebot bestätigt Ihre Mitarbeiterzahl, Ihre Bereitstellung und etwaige Anwesenheitshardware.',
  },
};

/* ---------- helpers ---------- */
const icon = (name, size) => {
  const svg = ICONS[name];
  if (!svg) throw new Error('unknown icon: ' + name);
  return size ? svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`) : svg;
};

const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
const CHECK_CELL = CHECK.replace('width="15" height="15"', 'width="14" height="14"');
const X_CELL = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';
const SPARKLES = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkles" aria-hidden="true"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"></path><path d="M20 2v4"></path><path d="M22 4h-4"></path><circle cx="4" cy="20" r="2"></circle></svg>';
const BADGE = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-check" aria-hidden="true"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"></path><path d="m9 12 2 2 4-4"></path></svg>';
const ARROW = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up-right" aria-hidden="true"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>';

const BTN = 'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&amp;_svg]:pointer-events-none [&amp;_svg]:size-4 [&amp;_svg]:shrink-0 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-10 rounded-md px-8 prc-cta';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SYM = DATA.currency.symbol;
// language-aware value picker for { en, de } fields
const pick = (v, lang) =>
  (v && typeof v === 'object' && !Array.isArray(v) && ('en' in v || 'de' in v)) ? (v[lang] ?? v.en) : v;

const locale = lang => (lang === 'de' ? 'de-DE' : 'en-US');
const money = (n, lang) => SYM + n.toLocaleString(locale(lang));
const rate = (n, lang) => SYM + n.toLocaleString(locale(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const FEAT = new Map(DATA.features.map(f => [f.id, f]));

const perEmployee = (annual, headcount) => annual / (headcount * 12);
const perMonth = annual => annual / 12;

/* ---------- section 1: the package picker and its plan cards ---------- */
function planCard(pkg, tier, lang, demo) {
  const t = UI[lang];
  const annual = pkg.prices[tier.id];
  const pe = perEmployee(annual, tier.headcount);
  const base = perEmployee(pkg.prices[DATA.tiers[0].id], DATA.tiers[0].headcount);
  const savePct = Math.round((1 - pe / base) * 100);

  const tag = tier.popular
    ? `<span class="prc-tag">${SPARKLES}${t.mostPopular}</span>`
    : `<span class="prc-tag">${esc(savePct >= 1 ? t.save(savePct) : pick(tier.tag, lang))}</span>`;

  const visible = pkg.visible.map(id => `<li>${CHECK}${esc(pick(FEAT.get(id).label, lang))}</li>`).join('');
  const extraIds = pkg.includes.filter(id => !pkg.visible.includes(id));
  const extras = extraIds.map(id => `<li>${CHECK}${esc(pick(FEAT.get(id).label, lang))}</li>`).join('');
  const moreId = `prc-more-${pkg.id}-${tier.id}`;

  const more = extraIds.length
    ? `<ul id="${moreId}" class="prc-extra" hidden>${extras}</ul>`
      + `<button type="button" class="prc-more" aria-expanded="false" aria-controls="${moreId}">`
      + `${esc(t.showMore(extraIds.length))}</button>`
    : '';

  return `<article class="prc-plan${tier.popular ? ' popular' : ''}">`
    + tag
    + `<h2>${esc(tier.name)}</h2>`
    + `<p class="prc-note">${t.upTo(tier.headcount, esc(pick(tier.support, lang)))}</p>`
    + `<div class="prc-price"><strong>${money(annual, lang)}<span> ${t.perYear}</span></strong>`
    + `<span>${t.rateLine(rate(pe, lang), money(Math.round(perMonth(annual)), lang))}</span></div>`
    + `<p class="prc-lead">${t.includedLead}</p>`
    + `<ul>${visible}</ul>`
    + more
    + `<p class="prc-all">${BADGE}${pkg.includes.length === DATA.features.length
        ? t.allFeatures(DATA.features.length)
        : t.someFeatures(pkg.includes.length, DATA.features.length)}</p>`
    + `<a href="${demo}" class="${BTN}">${t.requestQuote} ${ARROW}</a>`
    + `</article>`;
}

function plansSection(lang, demo) {
  const t = UI[lang];
  const opts = DATA.packages.map((p, i) =>
    `<button type="button" role="tab" id="prc-tab-${p.id}" aria-selected="${i === 0}" data-package="${p.id}"`
    + ` aria-controls="prc-panel-${p.id}" class="prc-pkg-btn${i === 0 ? ' on' : ''}"`
    + ` tabindex="${i === 0 ? 0 : -1}">${esc(pick(p.nav, lang))}</button>`).join('');

  const why = DATA.packages.map((p, i) =>
    `<span class="prc-why-text" data-package="${p.id}"${i === 0 ? '' : ' hidden'}>`
    + `<strong>${esc(pick(p.audience, lang))}</strong> &mdash; ${esc(pick(p.why, lang))}</span>`).join('');

  const panels = DATA.packages.map((p, i) =>
    `<div class="prc-panel" id="prc-panel-${p.id}" data-package="${p.id}"`
    + ` role="tabpanel" aria-labelledby="prc-tab-${p.id}"${i === 0 ? '' : ' hidden'}>`
    + `<div class="prc-plans" data-n="${DATA.tiers.length}">`
    + DATA.tiers.map(tt => planCard(p, tt, lang, demo)).join('')
    + `</div></div>`).join('');

  return `<section class="prc-plans-wrap" id="plans" aria-label="${esc(t.plansAria)}"><div class="site-container">`
    + `<div class="prc-finder"><div><span class="eyebrow">${t.finderEyebrow}</span>`
    + `<h2>${t.finderH2}</h2></div>`
    + `<div role="tablist" aria-orientation="horizontal" class="prc-finder-opts"`
    + ` aria-label="${esc(t.chooseAria)}">${opts}</div>`
    + `<p class="prc-finder-why" aria-live="polite">${SPARKLES}${why}</p></div>`
    + panels
    + `<p class="prc-fine">${t.finePlans(DATA.currency.code, pick(DATA.currency.taxNote, lang))}</p>`
    + `</div></section>`;
}

/* ---------- section 2: the comparison table ---------- */
function compareSection(lang) {
  const t = UI[lang];
  const head = `<tr><th scope="col">${t.featureTh}</th>`
    + DATA.packages.map(p =>
        `<th scope="col" aria-label="${esc(pick(p.name, lang))}">`
        + `<span class="prc-col-full">${esc(pick(p.nav, lang))}</span>`
        + `<span class="prc-col-short" aria-hidden="true">${esc(pick(p.short, lang))}</span></th>`).join('')
    + `</tr>`;

  const colspan = DATA.packages.length + 1;
  let body = '';
  for (const g of DATA.groups) {
    const rows = DATA.features.filter(f => f.group === g.id);
    if (!rows.length) continue;
    body += `<tr class="prc-grp"><th scope="colgroup" colspan="${colspan}">`
      + `<span class="prc-gicon">${icon(g.icon, 16)}</span>${esc(pick(g.label, lang))}</th></tr>`;
    for (const f of rows) {
      body += `<tr><th scope="row">${esc(pick(f.label, lang))}</th>`
        + DATA.packages.map(p => p.includes.includes(f.id)
            ? `<td><span class="prc-yes">${CHECK_CELL}</span><span class="sr-only">${t.included}</span></td>`
            : `<td><span class="prc-no">${X_CELL}</span><span class="sr-only">${t.notIncluded}</span></td>`).join('')
        + `</tr>`;
    }
  }

  return `<section class="imp-section" id="compare-plans" aria-label="${esc(t.compareAria)}"><div class="site-container">`
    + `<div class="imp-heading prc-center"><span class="eyebrow">${t.compareEyebrow}</span>`
    + `<h2>${t.compareH2}</h2>`
    + `<p>${t.compareIntro}</p></div>`
    + `<div class="prc-table-wrap"><table class="prc-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>`
    + `<p class="prc-fine prc-center">${t.compareFine}</p>`
    + `</div></section>`;
}

/* ---------- splice into each language's page ---------- */
function replaceBetween(html, start, end, body, label, file) {
  const i = html.indexOf(start), j = html.indexOf(end);
  if (i < 0 || j < 0) throw new Error(`markers missing for ${label} in ${file}`);
  return html.slice(0, i + start.length) + body + html.slice(j);
}

for (const { file, lang, demo } of TARGETS) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) { console.warn(`skip ${file} (not found — run migrate-pricing.js first)`); continue; }
  let html = fs.readFileSync(full, 'utf8');
  html = replaceBetween(html, PLANS_START, PLANS_END, plansSection(lang, demo), 'plans', file);
  html = replaceBetween(html, TABLE_START, TABLE_END, compareSection(lang), 'compare', file);
  fs.writeFileSync(full, html);
  console.log(`${file} (${lang}) rebuilt — ${DATA.packages.length}×${DATA.tiers.length} cards, ${DATA.features.length}-row table.`);
}
