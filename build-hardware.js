// Builds every Hardware page from assets/data/hardware.json, in BOTH languages:
//   German  -> hardware*.html        (base language, at the root)
//   English -> en/hardware*.html      (secondary language)
//   node build-hardware.js        → writes the pages, then run `node sync-partials.js`
//
// Pages written per language: hardware.html (All Hardware), one per category,
// one per product, and hardware-compare.html (filled in by assets/js/hardware.js).
//
// Specifications in hardware.json are the manufacturer's own (VARITO) and stay
// VERBATIM in English on both languages; the descriptions, highlights and all
// page copy are CLS-Soft's. German comes from assets/data/i18n-hardware.json,
// an English-string-keyed overlay that covers CLS-Soft's prose and the technical
// LABELS only (spec row headers + compare keys), never the datasheet VALUES.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/hardware.json'), 'utf8'));
const DEPATH = path.join(ROOT, 'assets/data/i18n-hardware.json');
const DE = fs.existsSync(DEPATH) ? JSON.parse(fs.readFileSync(DEPATH, 'utf8')) : {};
const MISS = new Set();
// German lookup for CLS-Soft prose + technical labels; records misses so none ship English.
function tr(s, lang) {
  if (lang !== 'de' || s == null) return s;
  const k = String(s);
  if (Object.prototype.hasOwnProperty.call(DE, k)) return DE[k];
  MISS.add(k);
  return s;
}

const CATS = DATA.categories;
const PRODUCTS = DATA.products;
const catBy = s => CATS.find(c => c.slug === s);
const inCat = s => s === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.categories.includes(s));

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ICON = {
  arrowRight: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>',
  arrowUpRight: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up-right" aria-hidden="true"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>',
  check: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewbox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-check" aria-hidden="true"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"></path><path d="m9 12 2 2 4-4"></path></svg>'
};

/* ---------- hard-coded UI strings, per language ---------- */
const U = {
  en: {
    home: 'Home', hardware: 'Hardware', compareDevices: 'Compare Devices',
    model: 'model', models: 'models', suppliedInstalled: ' · supplied and installed in Germany',
    bookDemo: 'Book a Demo', catalogue: 'Catalogue',
    allCatH2: 'Every Device, One Catalogue', catH2: n => `${n} Devices`,
    catIntro: 'Every model below reports to the same CLS-Soft attendance record. Pick by how your people should identify themselves at the door.',
    catsAria: 'Hardware categories', viewDevice: 'View device', relatedAria: 'Related pages',
    ctaEyebrow: 'Supply, Install, Connect', ctaH2a: 'We Fit the Device and Wire It Into ', ctaH2grad: 'Your Payroll',
    ctaP: 'CLS-Soft supplies the terminal, mounts it on your door or turnstile, enrolls your staff and connects it to your attendance rules. The first punch lands in the system on day one, and the first pay run reads it without an export.',
    talkTeam: 'Talk to the Team',
    seeAlso: 'See Also', attendanceSoftware: 'Attendance Software', shiftManagement: 'Shift Management', allHardware: 'All Hardware',
    requestQuote: 'Request a Quote', compareWith: 'Compare With Another Device',
    brandnote: (model, brand) => `Model <strong>${model}</strong> · brand ${brand} · supplied, installed and supported in Germany by CLS-Soft.`,
    whyThis: 'Why This One', doesWell: m => `What the ${m} Does Well`,
    inCLS-Soft: 'In CLS-Soft', payableA: 'Every Punch Becomes ', payableGrad: 'Payable Time',
    payableP: m => `The ${m} sends each verified punch to CLS-Soft over the network. Shift rules decide what counts as late, early-out or overtime, leave takes unpaid days out, and payroll opens with the hours already measured — no USB exports and no machine reports to reconcile.`,
    step1h: '1 · Enroll', step1p: 'Staff are enrolled once, from the employee record you already keep.',
    step2h: '2 · Punch', step3h: '3 · Measure', step3p: 'Shift rules turn punches into payable hours, late marks and overtime.',
    step4h: '4 · Pay', step4p: 'The pay run reads the result, with no export in between.',
    datasheet: 'Datasheet', specsH2: m => `${m} Specifications`,
    specsLead: "Reproduced from the manufacturer's published datasheet.",
    specsCaption: m => `${m} technical specifications`, itemTh: 'Item', detailsTh: 'Details',
    specsNoteGeneric: "Specifications are the manufacturer's and may change without notice. Ask us for the current datasheet before you order.",
    alternatives: 'Alternatives', otherDevices: 'Other Devices to Look At',
    deviceWord: 'Device',
    productDesc: (name, tagline) => `${name}: ${tagline}. Specifications, capacities and how it connects to CLS-Soft attendance and payroll in Germany.`,
    cmpPill: n => `${n} models · pick 2 or 3`, cmpH1: 'Compare Attendance and Access Devices',
    cmpP: 'Choose two or three devices and read their specifications side by side — verification methods, capacities, speed, ports, power and size. Rows where the devices differ are marked, so the trade-off is easy to see.',
    step1: 'Step 1', pickDevices: 'Pick the Devices', pickP: 'Select two or three. The table below updates as you choose.',
    pickStatus: 'Select at least two devices.', clearSel: 'Clear selection',
    step2: 'Step 2', readSideA: 'Read Them ', readSideGrad: 'Side by Side',
    cmpEmpty: 'Nothing selected yet — pick two or three devices above.',
    cmpTitle: 'Compare Attendance & Access Control Devices | CLS-Soft',
    cmpDesc: 'Compare CLS-Soft attendance and access control devices side by side: verification methods, capacities, recognition speed, ports, power and dimensions.',
    cmpLdName: 'Compare Attendance & Access Control Devices | CLS-Soft',
    cmpLdDesc: 'Side-by-side specification comparison of CLS-Soft attendance and access control hardware.'
  },
  de: {
    home: 'Startseite', hardware: 'Hardware', compareDevices: 'Geräte vergleichen',
    model: 'Modell', models: 'Modelle', suppliedInstalled: ' · in Deutschland geliefert und installiert',
    bookDemo: 'Demo buchen', catalogue: 'Katalog',
    allCatH2: 'Alle Geräte in einem Katalog', catH2: n => `${n}-Geräte`,
    catIntro: 'Jedes Gerät unten meldet an denselben CLS-Soft-Anwesenheitsdatensatz. Wählen Sie danach, wie sich Ihre Mitarbeitenden an der Tür ausweisen sollen.',
    catsAria: 'Hardware-Kategorien', viewDevice: 'Gerät ansehen', relatedAria: 'Verwandte Seiten',
    ctaEyebrow: 'Liefern, installieren, verbinden', ctaH2a: 'Wir montieren das Gerät und verbinden es mit ', ctaH2grad: 'Ihrer Lohnabrechnung',
    ctaP: 'CLS-Soft liefert das Terminal, montiert es an Ihrer Tür oder Ihrem Drehkreuz, erfasst Ihre Mitarbeitenden und verbindet es mit Ihren Anwesenheitsregeln. Die erste Buchung landet am ersten Tag im System, und der erste Lohnlauf liest sie ohne Export.',
    talkTeam: 'Mit dem Team sprechen',
    seeAlso: 'Siehe auch', attendanceSoftware: 'Anwesenheitssoftware', shiftManagement: 'Schichtverwaltung', allHardware: 'Alle Hardware',
    requestQuote: 'Angebot anfordern', compareWith: 'Mit einem anderen Gerät vergleichen',
    brandnote: (model, brand) => `Modell <strong>${model}</strong> · Marke ${brand} · in Deutschland von CLS-Soft geliefert, installiert und betreut.`,
    whyThis: 'Warum dieses Gerät', doesWell: m => `Was der ${m} gut kann`,
    inCLS-Soft: 'In CLS-Soft', payableA: 'Jede Buchung wird zu ', payableGrad: 'abrechenbarer Zeit',
    payableP: m => `Der ${m} sendet jede verifizierte Buchung über das Netzwerk an CLS-Soft. Schichtregeln entscheiden, was als Verspätung, früher Feierabend oder Überstunde zählt, Urlaub nimmt unbezahlte Tage heraus, und die Lohnabrechnung startet mit bereits gemessenen Stunden — keine USB-Exporte und keine Geräteberichte zum Abgleichen.`,
    step1h: '1 · Erfassen', step1p: 'Mitarbeitende werden einmal erfasst, aus dem Personaldatensatz, den Sie bereits führen.',
    step2h: '2 · Buchen', step3h: '3 · Messen', step3p: 'Schichtregeln machen aus Buchungen abrechenbare Stunden, Verspätungsmarken und Überstunden.',
    step4h: '4 · Bezahlen', step4p: 'Der Lohnlauf liest das Ergebnis, ohne Export dazwischen.',
    datasheet: 'Datenblatt', specsH2: m => `${m} – Technische Daten`,
    specsLead: 'Aus dem veröffentlichten Datenblatt des Herstellers übernommen.',
    specsCaption: m => `${m} – technische Daten`, itemTh: 'Angabe', detailsTh: 'Details',
    specsNoteGeneric: 'Die technischen Daten stammen vom Hersteller und können sich ohne Ankündigung ändern. Fragen Sie uns vor der Bestellung nach dem aktuellen Datenblatt.',
    alternatives: 'Alternativen', otherDevices: 'Weitere Geräte zum Vergleich',
    deviceWord: 'Gerät',
    productDesc: (name, tagline) => `${name}: ${tagline}. Technische Daten, Kapazitäten und wie es sich mit CLS-Soft-Anwesenheit und -Lohnabrechnung in Deutschland verbindet.`,
    cmpPill: n => `${n} Modelle · 2 oder 3 auswählen`, cmpH1: 'Anwesenheits- und Zutrittsgeräte vergleichen',
    cmpP: 'Wählen Sie zwei oder drei Geräte und lesen Sie ihre technischen Daten nebeneinander — Verifizierungsmethoden, Kapazitäten, Geschwindigkeit, Anschlüsse, Stromversorgung und Größe. Zeilen, in denen sich die Geräte unterscheiden, sind markiert, damit der Unterschied leicht zu sehen ist.',
    step1: 'Schritt 1', pickDevices: 'Geräte auswählen', pickP: 'Wählen Sie zwei oder drei. Die Tabelle unten aktualisiert sich mit Ihrer Auswahl.',
    pickStatus: 'Wählen Sie mindestens zwei Geräte.', clearSel: 'Auswahl zurücksetzen',
    step2: 'Schritt 2', readSideA: 'Im direkten ', readSideGrad: 'Vergleich',
    cmpEmpty: 'Noch nichts ausgewählt — wählen Sie oben zwei oder drei Geräte.',
    cmpTitle: 'Anwesenheits- & Zutrittskontrollgeräte vergleichen | CLS-Soft',
    cmpDesc: 'Vergleichen Sie CLS-Soft-Anwesenheits- und Zutrittskontrollgeräte nebeneinander: Verifizierungsmethoden, Kapazitäten, Erkennungsgeschwindigkeit, Anschlüsse, Stromversorgung und Abmessungen.',
    cmpLdName: 'Anwesenheits- & Zutrittskontrollgeräte vergleichen | CLS-Soft',
    cmpLdDesc: 'Technischer Vergleich der CLS-Soft-Anwesenheits- und Zutrittskontroll-Hardware nebeneinander.'
  }
};

// ---------------------------------------------------------------- page shell
function page({ self, lang, A, title, description, ld, main }) {
  const htmlLang = lang === 'de' ? 'de' : 'en';
  const deHref = lang === 'de' ? self : '../' + self;
  const enHref = lang === 'de' ? 'en/' + self : self;
  const marker = lang === 'de' ? '<!-- i18n:de -->' : '';
  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${A}favicon.ico" sizes="any">
<link rel="canonical" href="${self}">
<link rel="alternate" hreflang="de" href="${deHref}">
<link rel="alternate" hreflang="en" href="${enHref}">
<link rel="alternate" hreflang="x-default" href="${deHref}">
<link rel="icon" type="image/png" sizes="64x64" href="${A}assets/images/favicon.png">
<link rel="apple-touch-icon" href="${A}assets/images/favicon.png">
<link rel="stylesheet" href="${A}assets/css/styles-BOoMdylP.css">
${ld.map(o => '<script type="application/ld+json">' + JSON.stringify(o) + '</script>').join('\n')}
<link rel="stylesheet" href="${A}assets/css/custom.css">
</head>
<body>
${marker}<!-- header:start -->
<!-- header:end -->
${main}

<!-- footer:start -->
<!-- footer:end -->
<script src="${A}assets/js/inline-f01d324d.js"></script>
<script src="${A}assets/js/custom-nav.js" defer></script>
<script src="${A}assets/js/image-viewer.js" defer></script>
<script src="${A}assets/js/newsletter.js" defer></script>
<script src="${A}assets/js/hardware.js" defer></script>
</body>
</html>
`;
}

const LIVE = 'https://paypeople.pk/';
const webPage = (livePath, name, description) => ({
  '@context': 'https://schema.org', '@type': 'WebPage', '@id': LIVE + livePath + '#webpage',
  url: LIVE + livePath, name, description
});
const crumbs = name => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'index.html' },
    { '@type': 'ListItem', position: 2, name }
  ]
});

// ---------------------------------------------------------------- fragments
const breadcrumbNav = (lang, trail) => `<nav class="hw-crumbs" aria-label="Breadcrumb"><a href="index.html">${esc(U[lang].home)}</a>${trail.map(t => t.href ? `<a href="${t.href}">${esc(t.name)}</a>` : `<span aria-current="page">${esc(t.name)}</span>`).join('')}</nav>`;

function card(p, lang, A) {
  const tags = p.categories.map(c => `<span>${esc(tr(catBy(c).name, lang))}</span>`).join('');
  return `<li><a class="hw-card" href="${p.file}"><span class="hw-card-shot"><img src="${A}assets/images/hardware/${p.images[0]}.avif" alt="${esc(tr(p.name, lang))}" loading="lazy" decoding="async"></span><span class="hw-card-body"><span class="hw-card-model">${esc(p.model)}</span><strong>${esc(tr(p.name, lang))}</strong><small>${esc(tr(p.tagline, lang))}</small><span class="hw-card-tags">${tags}</span></span><span class="hw-card-go">${esc(U[lang].viewDevice)} ${ICON.arrowRight}</span></a></li>`;
}

const grid = (list, lang, A) => `<ul class="hw-grid">${list.map(p => card(p, lang, A)).join('')}</ul>`;

const chips = (active, lang) => `<ul class="hw-chips" aria-label="${esc(U[lang].catsAria)}">${CATS.map(c =>
  `<li><a href="${c.file}"${c.slug === active ? ' aria-current="page" class="is-active"' : ''}>${esc(tr(c.name, lang))}<span>${c.slug === 'all' ? PRODUCTS.length : inCat(c.slug).length}</span></a></li>`
).join('')}</ul>`;

const ctaBand = lang => { const t = U[lang]; return `<section class="pr-section pr-band" aria-labelledby="hw-cta-h"><div class="site-container"><div class="pr-intro pr-intro-c"><span class="eyebrow">${esc(t.ctaEyebrow)}</span><h2 id="hw-cta-h">${esc(t.ctaH2a)}<span class="pr-grad">${esc(t.ctaH2grad)}</span></h2><p>${esc(t.ctaP)}</p><div class="pr-actions" style="justify-content:center"><a class="pill-btn pill-primary" href="book-a-demo.html">${esc(t.bookDemo)} ${ICON.arrowUpRight}</a><a class="pill-btn" href="contact-us.html">${esc(t.talkTeam)} ${ICON.arrowRight}</a></div></div></div></section>`; };

const alsoSee = (lang, extra) => { const t = U[lang]; return `<p class="pr-mod-also"><span>${esc(t.seeAlso)}</span><a href="attendance-software.html">${esc(t.attendanceSoftware)}</a><a href="shift-management.html">${esc(t.shiftManagement)}</a>${extra || ''}<a class="pr-mod-all" href="hardware.html">${esc(t.allHardware)} ${ICON.arrowUpRight}</a></p>`; };

// ---------------------------------------------------------------- listings
function listingPage(cat, L) {
  const lang = L.lang, t = U[lang];
  const list = inCat(cat.slug);
  const isAll = cat.slug === 'all';
  const catName = tr(cat.name, lang);
  const main = `<main id="main-content" class="payroll-sample pr hw">
${breadcrumbNav(lang, isAll ? [{ name: t.hardware }] : [{ name: t.hardware, href: 'hardware.html' }, { name: catName }])}
<header class="pr-hero pr-hero-c" id="hero"><div class="site-container"><div class="pr-hero-copy"><span class="pr-pill"><span class="pr-pulse" aria-hidden="true"></span>${esc(list.length)} ${list.length === 1 ? esc(t.model) : esc(t.models)}${esc(t.suppliedInstalled)}</span><h1>${esc(tr(cat.title, lang))}</h1><p>${esc(tr(cat.intro, lang))}</p><div class="pr-actions"><a class="pill-btn pill-primary" href="book-a-demo.html">${esc(t.bookDemo)} ${ICON.arrowUpRight}</a><a class="pill-btn" href="hardware-compare.html">${esc(t.compareDevices)} ${ICON.arrowRight}</a></div></div></div></header>
<section class="pr-section" id="models" aria-labelledby="models-h"><div class="site-container"><div class="pr-intro"><span class="eyebrow">${esc(t.catalogue)}</span><h2 id="models-h">${isAll ? esc(t.allCatH2) : esc(t.catH2(catName))}</h2><p>${esc(t.catIntro)}</p></div>${chips(cat.slug, lang)}${grid(list, lang, L.A)}</div></section>
${ctaBand(lang)}
<section class="pr-section" aria-label="${esc(t.relatedAria)}"><div class="site-container">${alsoSee(lang)}</div></section>
</main>`;
  return page({
    self: cat.file, lang, A: L.A, title: `${tr(cat.title, lang)} | CLS-Soft`, description: tr(cat.intro, lang).slice(0, 155),
    ld: [crumbs(cat.name === 'All Hardware' ? t.hardware : catName),
      webPage(cat.slug === 'all' ? 'hardware' : 'hardware/' + cat.slug, tr(cat.title, lang) + ' | CLS-Soft', tr(cat.intro, lang)), {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: tr(cat.title, lang), description: tr(cat.intro, lang),
      mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: tr(p.name, lang), url: p.file })) }
    }],
    main
  });
}

// ---------------------------------------------------------------- product
function productPage(p, L) {
  const lang = L.lang, t = U[lang];
  const cmpEntries = Object.entries(p.compare).map(([k, v]) => [tr(k, lang), v]);
  const quick = cmpEntries.filter(([, v]) => v && v !== '—').slice(0, 5);
  const A = L.A;
  const gallery = p.images.map((img, i) =>
    `<button class="hw-shot${i === 0 ? ' is-active' : ''}" type="button" aria-label="View image ${i + 1} of ${p.images.length} of the ${esc(p.model)}"${i === 0 ? ' aria-current="true"' : ''} data-hw-shot="${A}assets/images/hardware/${img}.avif"><img src="${A}assets/images/hardware/${img}.avif" alt="${esc(tr(p.name, lang))}, view ${i + 1}" loading="lazy" decoding="async"></button>`).join('');
  const cat0 = catBy(p.categories[0]);

  const main = `<main id="main-content" class="payroll-sample pr hw hw-product">
${breadcrumbNav(lang, [{ name: t.hardware, href: 'hardware.html' }, { name: tr(cat0.name, lang), href: cat0.file }, { name: p.model }])}
<header class="pr-hero" id="hero"><div class="site-container hw-lead">
<div class="hw-lead-media"><div class="hw-stage"><img id="hw-stage-img" src="${A}assets/images/hardware/${p.images[0]}.avif" alt="${esc(tr(p.name, lang))}" width="700" height="700" decoding="async"></div><div class="hw-shots">${gallery}</div></div>
<div class="hw-lead-copy"><span class="pr-pill"><span class="pr-pulse" aria-hidden="true"></span>${p.categories.map(c => esc(tr(catBy(c).name, lang))).join(' · ')}</span><h1>${esc(tr(p.name, lang))}</h1><p class="hw-tagline">${esc(tr(p.tagline, lang))}</p><p>${esc(tr(p.summary, lang))}</p>
<dl class="hw-quick">${quick.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="pr-actions"><a class="pill-btn pill-primary" href="book-a-demo.html">${esc(t.requestQuote)} ${ICON.arrowUpRight}</a><a class="pill-btn" href="hardware-compare.html?devices=${p.slug}">${esc(t.compareWith)} ${ICON.arrowRight}</a></div>
<p class="hw-brandnote">${t.brandnote(esc(p.model), esc(DATA.brand))}</p>
</div></div></header>

<section class="pr-section" id="highlights" aria-labelledby="hl-h"><div class="site-container"><div class="pr-intro"><span class="eyebrow">${esc(t.whyThis)}</span><h2 id="hl-h">${esc(t.doesWell(p.model))}</h2></div><ul class="pr-points hw-points">${p.highlights.map(h => `<li>${ICON.check}<span>${esc(tr(h, lang))}</span></li>`).join('')}</ul></div></section>

<section class="pr-section pr-band" id="fit" aria-labelledby="fit-h"><div class="site-container"><div class="pr-intro pr-intro-c"><span class="eyebrow">${esc(t.inCLS-Soft)}</span><h2 id="fit-h">${esc(t.payableA)}<span class="pr-grad">${esc(t.payableGrad)}</span></h2><p>${esc(t.payableP(p.model))}</p></div><ul class="hw-flow"><li><strong>${esc(t.step1h)}</strong><span>${esc(t.step1p)}</span></li><li><strong>${esc(t.step2h)}</strong><span>${esc(p.compare.Verification)}.</span></li><li><strong>${esc(t.step3h)}</strong><span>${esc(t.step3p)}</span></li><li><strong>${esc(t.step4h)}</strong><span>${esc(t.step4p)}</span></li></ul></div></section>

<section class="pr-section" id="specs" aria-labelledby="specs-h"><div class="site-container"><div class="pr-intro"><span class="eyebrow">${esc(t.datasheet)}</span><h2 id="specs-h">${esc(t.specsH2(p.model))}</h2><p>${esc(t.specsLead)}${p.specsNote ? ' ' + esc(tr(p.specsNote, lang)) : ''}</p></div>
<table class="pr-vs-t hw-specs"><caption class="sr-only">${esc(t.specsCaption(p.model))}</caption><thead><tr><th scope="col">${esc(t.itemTh)}</th><th scope="col">${esc(t.detailsTh)}</th></tr></thead><tbody>${p.specs.map(([k, v]) => `<tr><th scope="row" data-label="${esc(t.itemTh)}">${esc(tr(k, lang))}</th><td data-label="${esc(t.detailsTh)}">${esc(v)}</td></tr>`).join('')}</tbody></table>
<p class="hw-note">${esc(t.specsNoteGeneric)}</p></div></section>

${ctaBand(lang)}
<section class="pr-section" id="related" aria-labelledby="rel-h"><div class="site-container"><div class="pr-intro"><span class="eyebrow">${esc(t.alternatives)}</span><h2 id="rel-h">${esc(t.otherDevices)}</h2></div>${grid(PRODUCTS.filter(o => o.slug !== p.slug && o.categories.some(c => p.categories.includes(c))).slice(0, 3), lang, A)}
${alsoSee(lang, `<a href="${cat0.file}">${esc(tr(cat0.name, lang))}</a>`)}</div></section>
</main>`;

  return page({
    self: p.file, lang, A: L.A, title: `${p.model} ${tr(cat0.name, lang)} ${t.deviceWord} | CLS-Soft`,
    description: t.productDesc(tr(p.name, lang), tr(p.tagline, lang)).slice(0, 158),
    ld: [crumbs(p.model),
      webPage('hardware/' + p.slug, tr(p.name, lang) + ' | CLS-Soft', tr(p.summary, lang)), {
      '@context': 'https://schema.org', '@type': 'Product', name: tr(p.name, lang), sku: p.model, brand: { '@type': 'Brand', name: DATA.brand },
      description: tr(p.summary, lang), image: `assets/images/hardware/${p.images[0]}.avif`,
      category: p.categories.map(c => tr(catBy(c).name, lang)).join(', '),
      additionalProperty: cmpEntries.filter(([, v]) => v && v !== '—').map(([k, v]) => ({ '@type': 'PropertyValue', name: k, value: v }))
    }],
    main
  });
}

// ---------------------------------------------------------------- compare
function comparePage(L) {
  const lang = L.lang, t = U[lang], A = L.A;
  const cmpData = PRODUCTS.map(p => ({
    slug: p.slug, model: p.model, name: tr(p.name, lang), file: p.file,
    img: A + 'assets/images/hardware/' + p.images[0] + '.avif',
    compare: Object.fromEntries(Object.entries(p.compare).map(([k, v]) => [tr(k, lang), v]))
  }));
  const main = `<main id="main-content" class="payroll-sample pr hw hw-compare">
${breadcrumbNav(lang, [{ name: t.hardware, href: 'hardware.html' }, { name: t.compareDevices }])}
<header class="pr-hero pr-hero-c" id="hero"><div class="site-container"><div class="pr-hero-copy"><span class="pr-pill"><span class="pr-pulse" aria-hidden="true"></span>${esc(t.cmpPill(PRODUCTS.length))}</span><h1>${esc(t.cmpH1)}</h1><p>${esc(t.cmpP)}</p></div></div></header>

<section class="pr-section" id="picker" aria-labelledby="pick-h"><div class="site-container">
<div class="pr-intro"><span class="eyebrow">${esc(t.step1)}</span><h2 id="pick-h">${esc(t.pickDevices)}</h2><p>${esc(t.pickP)}</p></div>
<div class="hw-picker" data-hw-picker><p class="hw-picker-status" role="status" data-hw-status>${esc(t.pickStatus)}</p>
<ul class="hw-pick-grid">${PRODUCTS.map(p => `<li><label class="hw-pick"><input type="checkbox" value="${p.slug}" data-hw-pick><span class="hw-pick-shot"><img src="${A}assets/images/hardware/${p.images[0]}.avif" alt="" loading="lazy" decoding="async"></span><span class="hw-pick-body"><strong>${esc(p.model)}</strong><small>${esc(tr(p.tagline, lang))}</small></span></label></li>`).join('')}</ul>
<div class="pr-actions"><button type="button" class="pill-btn" data-hw-reset>${esc(t.clearSel)}</button></div></div>
</div></section>

<section class="pr-section pr-band" id="table" aria-labelledby="tbl-h"><div class="site-container">
<div class="pr-intro"><span class="eyebrow">${esc(t.step2)}</span><h2 id="tbl-h">${esc(t.readSideA)}<span class="pr-grad">${esc(t.readSideGrad)}</span></h2></div>
<div class="hw-table-wrap" data-hw-table><p class="hw-empty">${esc(t.cmpEmpty)}</p></div>
<p class="hw-note">${esc(t.specsNoteGeneric)}</p>
<script type="application/json" id="hw-compare-data">${JSON.stringify(cmpData).replace(/</g, '\\u003c')}</script>
</div></section>

${ctaBand(lang)}
<section class="pr-section" aria-label="${esc(t.relatedAria)}"><div class="site-container">${alsoSee(lang)}</div></section>
</main>`;

  return page({
    self: 'hardware-compare.html', lang, A, title: t.cmpTitle, description: t.cmpDesc,
    ld: [crumbs(t.compareDevices), webPage('hardware/compare', t.cmpLdName, t.cmpLdDesc)],
    main
  });
}

// ---------------------------------------------------------------- write
const LANGS = [
  { lang: 'en', dir: 'en/', A: '../' },
  { lang: 'de', dir: '', A: '' }
];
fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });
let n = 0;
for (const L of LANGS) {
  for (const c of CATS) { fs.writeFileSync(path.join(ROOT, L.dir + c.file), listingPage(c, L)); n++; }
  for (const p of PRODUCTS) { fs.writeFileSync(path.join(ROOT, L.dir + p.file), productPage(p, L)); n++; }
  fs.writeFileSync(path.join(ROOT, L.dir + 'hardware-compare.html'), comparePage(L)); n++;
}
if (MISS.size) {
  console.error(`\n⚠ ${MISS.size} string(s) missing from assets/data/i18n-hardware.json — German pages shipped English for these:`);
  for (const m of MISS) console.error('   • ' + JSON.stringify(m));
}
console.log(`Wrote ${n} hardware page(s) across 2 languages: ${CATS.length} listing(s), ${PRODUCTS.length} product(s), 1 compare page each.`);
console.log('Now run: node sync-partials.js');
