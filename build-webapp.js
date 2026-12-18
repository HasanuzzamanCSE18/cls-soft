// Builds every Web App page from assets/data/webapp.json, in BOTH languages:
//   German  -> webapp*.html        (base language, at the root)
//   English -> en/webapp*.html      (secondary language)
//   node build-webapp.js        → writes the pages + the SVG art, then run `node sync-partials.js`
//
// The pages follow the Solutions page pattern (main.imp, imp-hero, imp-section,
// imp-matrix, imp-flow, imp-dark, imp-closing), so they need no layout CSS of
// their own beyond the small `.wa-*` block in assets/css/custom.css.
//
// All copy in webapp.json is CLS-Soft's own (English source of truth). German
// comes from assets/data/i18n-webapp.json, an English-string-keyed overlay (same
// pattern as i18n-common / i18n-hardware). Every field in webapp.json is prose
// and is translated; slug/file/livePath/group/icon are not.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/webapp.json'), 'utf8'));
const ICONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/webapp-icons.json'), 'utf8'));
const DEPATH = path.join(ROOT, 'assets/data/i18n-webapp.json');
const DE = fs.existsSync(DEPATH) ? JSON.parse(fs.readFileSync(DEPATH, 'utf8')) : {};
const MISS = new Set();
function tr(s, lang) {
  if (lang !== 'de' || s == null) return s;
  const k = String(s);
  if (Object.prototype.hasOwnProperty.call(DE, k)) return DE[k];
  MISS.add(k);
  return s;
}

const HUB = DATA.hub;
const SERVICES = DATA.services;
const bySlug = s => SERVICES.find(x => x.slug === s);

const esc = t => String(t).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = t => String(t).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = t => String(t).replace(/&amp;/g, '&').replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&');
const icon = (n, size) => {
  const svg = ICONS[n];
  if (!svg) throw new Error('unknown icon: ' + n);
  return size ? svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`) : svg;
};

const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-10 rounded-md px-8';
const BTN_GHOST = 'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-10 rounded-md px-8 imp-ghost';

/* ---------- hard-coded UI strings, per language ---------- */
const U = {
  en: {
    home: 'Home', startProject: 'Start a Project', allServices: 'All Web App Services',
    askStack: 'Ask Us About Your Stack', bookSession: 'Book the Session', bookCall: 'Book the Call',
    emailTeam: 'Email the Team', faqH2: 'Frequently Asked Questions',
    faqLeadA: who => `What ${who} ask most before a project starts. Still unsure? `,
    faqTalk: 'Talk to the team', clients: 'clients', talkTeam: 'Talk to the Team',
    seeAlso: 'See Also', explore: nav => `Explore ${nav}`
  },
  de: {
    home: 'Startseite', startProject: 'Projekt starten', allServices: 'Alle Web-App-Leistungen',
    askStack: 'Fragen Sie uns zu Ihrem Stack', bookSession: 'Termin buchen', bookCall: 'Gespräch buchen',
    emailTeam: 'Team per E-Mail', faqH2: 'Häufig gestellte Fragen',
    faqLeadA: who => `Was ${who} vor dem Projektstart am häufigsten fragen. Noch unsicher? `,
    faqTalk: 'Mit dem Team sprechen', clients: 'Kunden', talkTeam: 'Mit dem Team sprechen',
    seeAlso: 'Siehe auch', explore: nav => `${nav} ansehen`
  }
};

// ------------------------------------------------------------------ page shell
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
<title>${attr(title)}</title>
<meta name="description" content="${attr(description)}">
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
</body>
</html>
`;
}

// ------------------------------------------------------------------- JSON-LD
const LIVE = 'https://paypeople.pk/';
const orgGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': LIVE + '#organization', name: 'CLS-Soft', url: LIVE, logo: LIVE + 'assets/images/favicon.png' },
    { '@type': 'WebSite', '@id': LIVE + '#website', url: LIVE, name: 'CLS-Soft', publisher: { '@id': LIVE + '#organization' } }
  ]
};
const webPage = (livePath, name, description) => ({
  '@context': 'https://schema.org', '@type': 'WebPage', '@id': LIVE + livePath + '#webpage',
  url: LIVE + livePath, name: plain(name), description: plain(description), isPartOf: { '@id': LIVE + '#website' }
});
const crumbs = trail => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: trail.map((t, i) => {
    const node = { '@type': 'ListItem', position: i + 1, name: plain(t.name) };
    if (t.item) node.item = t.item;
    return node;
  })
});
const faqLd = (faq, lang) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(f => ({ '@type': 'Question', name: plain(tr(f.q, lang)), acceptedAnswer: { '@type': 'Answer', text: plain(tr(f.a, lang)) } }))
});
const serviceLd = (s, lang) => ({
  '@context': 'https://schema.org', '@type': 'Service', '@id': LIVE + s.livePath + '#service',
  name: plain(tr(s.name, lang)), serviceType: plain(tr(s.name, lang)), description: plain(tr(s.description, lang)),
  provider: { '@id': LIVE + '#organization' }, areaServed: { '@type': 'Country', name: 'Germany' }
});

// ----------------------------------------------------------------- fragments
const crumbNav = (lang, trail) => `<nav class="hw-crumbs" aria-label="Breadcrumb"><a href="index.html">${esc(U[lang].home)}</a>${trail
  .map(t => t.href ? `<a href="${t.href}">${esc(t.name)}</a>` : `<span aria-current="page">${esc(t.name)}</span>`).join('')}</nav>`;

function hero({ art, tag, h1, lead, chips, crumb }, lang, A) {
  const t = U[lang];
  const chipList = chips.map(c => `<li>${icon(c.icon, 20)}<div><strong>${esc(tr(c.title, lang))}</strong><span>${esc(tr(c.text, lang))}</span></div></li>`).join('');
  return `<section class="imp-hero"><img class="imp-hero-bg" src="${A}assets/images/webapp/${art}" alt="" width="1536" height="1024" loading="eager" fetchpriority="high" aria-hidden="true"><div class="site-container imp-hero-inner">${crumbNav(lang, crumb)}<span class="imp-tag">${esc(tr(tag, lang))}</span><h1>${esc(tr(h1, lang))}</h1><p>${esc(tr(lead, lang))}</p><div class="imp-actions"><a class="${BTN_PRIMARY}" href="book-a-demo.html">${esc(t.startProject)} ${icon('arrow-up-right', 15)}</a><a class="${BTN_GHOST}" href="webapp.html">${esc(t.allServices)} ${icon('arrow-right', 15)}</a></div><ul class="imp-chips">${chipList}</ul></div></section>`;
}

const heading = (eyebrow, h2, lead, id, lang) =>
  `<div class="imp-heading"><span class="eyebrow">${esc(tr(eyebrow, lang))}</span><h2${id ? ` id="${id}"` : ''}>${esc(tr(h2, lang))}</h2>${lead ? `<p>${esc(tr(lead, lang))}</p>` : ''}</div>`;

function matrixSection(s, lang) {
  const cards = s.matrix.map(m => `<article><div class="imp-matrix-top">${icon(m.icon, 22)}</div><h3>${esc(tr(m.h3, lang))}</h3><p class="imp-config">${esc(tr(m.config, lang))}</p><p class="imp-impact">${icon('circle-check', 16)}${esc(tr(m.impact, lang))}</p></article>`).join('');
  return `<section class="imp-section" aria-labelledby="wa-inc-h"><div class="site-container">${heading(s.matrixEyebrow, s.matrixH2, s.matrixLead, 'wa-inc-h', lang)}<div class="imp-matrix">${cards}</div></div></section>`;
}

function flowSection(s, art, lang, A) {
  const steps = s.flow.map((f, i) => `<li><span>0${i + 1}</span><div><h3>${esc(tr(f.h3, lang))}</h3><p>${esc(tr(f.p, lang))}</p></div></li>`).join('');
  return `<section class="imp-section imp-tint" aria-labelledby="wa-flow-h"><div class="site-container imp-flow-grid"><div>${heading(s.flowEyebrow, s.flowH2, '', 'wa-flow-h', lang).replace('imp-heading', 'imp-heading imp-left')}<ol class="imp-flow">${steps}</ol></div><figure class="imp-figure"><img src="${A}assets/images/webapp/${art}" alt="" width="1200" height="860" loading="lazy" decoding="async" aria-hidden="true"></figure></div></section>`;
}

function scenarioSection(s, lang) {
  const cols = s.scenarioCols.map(c => `<div><strong class="block text-lg">${esc(tr(c.strong, lang))}</strong><p>${esc(tr(c.p, lang))}</p></div>`).join('');
  return `<section class="imp-section" aria-labelledby="wa-sce-h"><div class="site-container">${heading(s.scenarioEyebrow, s.scenarioH2, s.scenarioLead, 'wa-sce-h', lang)}<div class="grid gap-5 md:grid-cols-3">${cols}</div></div></section>`;
}

function stackSection(s, lang) {
  const t = U[lang];
  const arts = s.stack.map((g, i) => `<article${i === 0 ? ' class="imp-wide"' : ' class=""'}><h3>${esc(tr(g.h3, lang))}</h3><p>${esc(tr(g.p, lang))}</p><ul class="wa-chips">${g.items.map(x => `<li>${esc(tr(x, lang))}</li>`).join('')}</ul></article>`).join('');
  return `<section class="imp-section imp-tint" aria-labelledby="wa-stack-h"><div class="site-container">${heading(s.stackEyebrow, s.stackH2, s.stackLead, 'wa-stack-h', lang)}<div class="imp-integrations">${arts}</div><div class="imp-center"><a class="${BTN_GHOST}" href="contact-us.html">${esc(t.askStack)} ${icon('arrow-right', 15)}</a></div></div></section>`;
}

function demoSection(s, lang) {
  const t = U[lang];
  const bullets = s.demoBullets.map(b => `<li>${icon('circle-check', 18)}${esc(tr(b, lang))}</li>`).join('');
  return `<section class="imp-section imp-dark" aria-labelledby="wa-demo-h"><div class="site-container imp-demo"><div><span class="imp-tag">${esc(tr(s.demoTag, lang))}</span><h2 id="wa-demo-h">${esc(tr(s.demoH2, lang))}</h2><p>${esc(tr(s.demoLead, lang))}</p><div class="imp-actions"><a class="${BTN_PRIMARY}" href="book-a-demo.html">${esc(t.bookSession)} ${icon('arrow-up-right', 15)}</a><a class="${BTN_GHOST}" href="contact-us.html">${icon('mail', 15)} ${esc(t.emailTeam)}</a></div></div><ul>${bullets}</ul></div></section>`;
}

let faqSeq = 0;
function faqSection(faq, lang) {
  const t = U[lang];
  const items = faq.map(f => {
    const id = 'wa-faq-' + (++faqSeq);
    return `<div data-state="closed" data-orientation="vertical" class="border-b pr-faq-item"><h3 data-orientation="vertical" data-state="closed" class="flex"><button type="button" aria-expanded="false" data-state="closed" data-orientation="vertical" id="${id}" aria-controls="${id}-p" class="flex flex-1 items-center justify-between py-4 text-sm font-medium cursor-pointer transition-all hover:underline text-left [&amp;[data-state=open]&gt;svg]:rotate-180 pr-faq-q">${esc(tr(f.q, lang))}${icon('chevron-down', 16)}</button></h3><div data-state="closed" id="${id}-p" hidden role="region" aria-labelledby="${id}" data-orientation="vertical" class="overflow-hidden text-sm"></div></div>`;
  }).join('');
  return `<div class="payroll-sample pr cst-faq-wrap"><section class="pr-section pr-band" id="faq" aria-labelledby="wa-faq-h"><div class="site-container pr-faq"><div class="pr-intro"><span class="eyebrow">FAQ</span><h2 id="wa-faq-h">${esc(t.faqH2)}</h2><p>${esc(t.faqLeadA(t.clients))}<a href="contact-us.html">${esc(t.faqTalk)}</a>.</p></div><div data-orientation="vertical">${items}</div></div></section></div>`;
}

const closing = (h2, lang) => { const t = U[lang]; return `<section class="imp-closing"><div class="site-container imp-closing-inner"><h2>${esc(tr(h2, lang))}</h2><div class="imp-actions"><a class="${BTN_PRIMARY}" href="book-a-demo.html">${esc(t.startProject)} ${icon('arrow-up-right', 15)}</a><a class="${BTN_GHOST}" href="contact-us.html">${esc(t.talkTeam)} ${icon('arrow-right', 15)}</a></div></div></section>`; };

const relatedStrip = (s, lang) => { const t = U[lang]; return `<section class="imp-section" aria-label="Related web app services"><div class="site-container"><p class="pr-mod-also"><span>${esc(t.seeAlso)}</span>${s.related.map(r => `<a href="${bySlug(r).file}">${esc(tr(bySlug(r).nav, lang))}</a>`).join('')}<a class="pr-mod-all" href="webapp.html">${esc(t.allServices)} ${icon('arrow-up-right', 15)}</a></p></div></section>`; };

// ------------------------------------------------------------------ SVG art
// Both files are abstract, generated, and ours; nothing is downloaded or traced.
// Hue stays inside the brand's violet band (CLS-Soft primary #6730cc ≈ 264°),
// so twelve pages vary without any of them drifting to pink or blue.
function heroArt(seed) {
  const h = 250 + seed * 2;
  let blocks = '';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 137 + seed * 53) % 1400) + 40;
    const y = ((i * 211 + seed * 97) % 880) + 60;
    const w = 90 + ((i * 59 + seed * 31) % 260);
    const hh = 14 + ((i * 23 + seed * 13) % 46);
    const o = (0.05 + ((i * 7 + seed) % 9) / 70).toFixed(3);
    blocks += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${(hh / 2).toFixed(0)}" fill="#ffffff" opacity="${o}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024" role="presentation">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 58% 16%)"/><stop offset="0.55" stop-color="hsl(${h + 10} 52% 24%)"/><stop offset="1" stop-color="hsl(${h + 22} 56% 38%)"/></linearGradient>
<radialGradient id="r" cx="0.78" cy="0.18" r="0.7"><stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
<rect width="1536" height="1024" fill="url(#g)"/><rect width="1536" height="1024" fill="url(#r)"/>
<g>${blocks}</g>
<g fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2">
<rect x="840" y="190" width="600" height="420" rx="18"/><path d="M840 250h600"/><circle cx="872" cy="220" r="7"/><circle cx="898" cy="220" r="7"/><circle cx="924" cy="220" r="7"/>
<rect x="872" y="286" width="250" height="160" rx="10"/><path d="M1160 290h240M1160 330h240M1160 370h180M872 486h528M872 522h380"/></g>
</svg>
`;
}

function flowArt(seed) {
  const h = 252 + seed * 2;
  const accent = `hsl(${h} 62% 52%)`;
  const soft = `hsl(${h} 70% 95%)`;
  let rows = '';
  for (let i = 0; i < 5; i++) {
    const w = 320 - ((i * 61 + seed * 23) % 150);
    rows += `<rect x="96" y="${500 + i * 46}" width="${w}" height="18" rx="9" fill="${accent}" opacity="${(0.42 - i * 0.06).toFixed(2)}"/>`;
  }
  let tiles = '';
  for (let i = 0; i < 6; i++) {
    const x = 560 + (i % 3) * 182;
    const y = 470 + Math.floor(i / 3) * 150;
    tiles += `<rect x="${x}" y="${y}" width="158" height="126" rx="14" fill="#ffffff" stroke="${accent}" stroke-opacity="0.35"/><rect x="${x + 20}" y="${y + 22}" width="52" height="52" rx="12" fill="${accent}" opacity="${(0.18 + ((i * 7 + seed) % 5) / 18).toFixed(2)}"/><rect x="${x + 20}" y="${y + 90}" width="${70 + ((i * 29 + seed * 11) % 60)}" height="12" rx="6" fill="${accent}" opacity="0.3"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 860" width="1200" height="860" role="presentation">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${soft}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
<rect width="1200" height="860" rx="28" fill="url(#bg)"/>
<rect x="64" y="60" width="1072" height="740" rx="22" fill="#ffffff" stroke="${accent}" stroke-opacity="0.25"/>
<path d="M64 140h1072" stroke="${accent}" stroke-opacity="0.2" stroke-width="2"/>
<circle cx="104" cy="100" r="9" fill="${accent}" opacity="0.5"/><circle cx="134" cy="100" r="9" fill="${accent}" opacity="0.32"/><circle cx="164" cy="100" r="9" fill="${accent}" opacity="0.2"/>
<rect x="220" y="88" width="620" height="24" rx="12" fill="${accent}" opacity="0.1"/>
<rect x="96" y="190" width="420" height="230" rx="16" fill="${accent}" opacity="0.14"/>
<rect x="560" y="190" width="544" height="230" rx="16" fill="${accent}" opacity="0.07"/>
<rect x="600" y="230" width="300" height="22" rx="11" fill="${accent}" opacity="0.32"/>
<rect x="600" y="268" width="420" height="14" rx="7" fill="${accent}" opacity="0.2"/>
<rect x="600" y="294" width="380" height="14" rx="7" fill="${accent}" opacity="0.2"/>
<rect x="600" y="340" width="150" height="38" rx="19" fill="${accent}" opacity="0.6"/>
${rows}${tiles}
</svg>
`;
}

// -------------------------------------------------------------------- pages
function servicePage(s, L) {
  const lang = L.lang, A = L.A;
  const crumb = [{ name: tr('Web App', lang), href: 'webapp.html' }, { name: tr(s.nav, lang) }];
  const main = `<main id="main-content" class="imp wa-page" data-webapp="${s.slug}">
${hero({ art: `hero-${s.slug}.svg`, tag: s.tag, h1: s.h1, lead: s.lead, chips: s.chips, crumb }, lang, A)}
${matrixSection(s, lang)}
${flowSection(s, `flow-${s.slug}.svg`, lang, A)}
${scenarioSection(s, lang)}
${stackSection(s, lang)}
${demoSection(s, lang)}
${faqSection(s.faq, lang)}
${closing(s.closingH2, lang)}
${relatedStrip(s, lang)}
</main>`;
  const ld = [
    orgGraph,
    crumbs([
      { name: tr('Home', lang), item: LIVE },
      { name: tr('Web App', lang), item: LIVE + 'web-app' },
      { name: plain(tr(s.nav, lang)), item: LIVE + s.livePath }
    ]),
    serviceLd(s, lang),
    faqLd(s.faq, lang),
    webPage(s.livePath, tr(s.name, lang), tr(s.description, lang))
  ];
  return page({ self: s.file, lang, A, title: tr(s.title, lang), description: tr(s.description, lang), ld, main });
}

function hubCard(s, lang) {
  const t = U[lang];
  return `<article><div class="imp-matrix-top">${icon(s.icon, 22)}</div><h3>${esc(tr(s.nav, lang))}</h3><p class="imp-config">${esc(tr(s.lead, lang))}</p><p class="imp-impact">${icon('circle-check', 16)}${esc(tr(s.chips[0].title, lang))} · ${esc(tr(s.chips[1].title, lang))}</p><a href="${s.file}">${esc(t.explore(tr(s.nav, lang)))} ${icon('arrow-right', 15)}</a></article>`;
}

function hubPage(L) {
  const lang = L.lang, A = L.A, t = U[lang];
  const h = HUB;
  const group = key => {
    const g = h.groupHeadings[key];
    const list = SERVICES.filter(s => s.group === key);
    return `<section class="imp-section${key === 'industry' ? ' imp-tint' : ''}" aria-labelledby="wa-g-${key}"><div class="site-container">${heading(g.eyebrow, g.h2, g.lead, 'wa-g-' + key, lang)}<div class="imp-matrix">${list.map(s => hubCard(s, lang)).join('')}</div></div></section>`;
  };
  const steps = h.flow.map((f, i) => `<li><span>0${i + 1}</span><div><h3>${esc(tr(f.h3, lang))}</h3><p>${esc(tr(f.p, lang))}</p></div></li>`).join('');
  const cols = h.scenarioCols.map(c => `<div><strong class="block text-lg">${esc(tr(c.strong, lang))}</strong><p>${esc(tr(c.p, lang))}</p></div>`).join('');
  const bullets = h.demoBullets.map(b => `<li>${icon('circle-check', 18)}${esc(tr(b, lang))}</li>`).join('');
  const main = `<main id="main-content" class="imp wa-page" data-webapp="hub">
${hero({ art: 'hero-webapp.svg', tag: h.tag, h1: h.h1, lead: h.lead, chips: h.chips, crumb: [{ name: tr('Web App', lang) }] }, lang, A)}
${group('platform')}
${group('industry')}
<section class="imp-section imp-tint" aria-labelledby="wa-flow-h"><div class="site-container imp-flow-grid"><div>${heading(h.flowEyebrow, h.flowH2, '', 'wa-flow-h', lang).replace('imp-heading', 'imp-heading imp-left')}<ol class="imp-flow">${steps}</ol></div><figure class="imp-figure"><img src="${A}assets/images/webapp/flow-webapp.svg" alt="" width="1200" height="860" loading="lazy" decoding="async" aria-hidden="true"></figure></div></section>
<section class="imp-section" aria-labelledby="wa-sce-h"><div class="site-container">${heading(h.scenarioEyebrow, h.scenarioH2, h.scenarioLead, 'wa-sce-h', lang)}<div class="grid gap-5 md:grid-cols-3">${cols}</div></div></section>
<section class="imp-section imp-dark" aria-labelledby="wa-demo-h"><div class="site-container imp-demo"><div><span class="imp-tag">${esc(tr(h.demoTag, lang))}</span><h2 id="wa-demo-h">${esc(tr(h.demoH2, lang))}</h2><p>${esc(tr(h.demoLead, lang))}</p><div class="imp-actions"><a class="${BTN_PRIMARY}" href="book-a-demo.html">${esc(t.bookCall)} ${icon('arrow-up-right', 15)}</a><a class="${BTN_GHOST}" href="contact-us.html">${icon('mail', 15)} ${esc(t.emailTeam)}</a></div></div><ul>${bullets}</ul></div></section>
${faqSection(h.faq, lang)}
${closing(h.closingH2, lang)}
</main>`;
  const ld = [
    orgGraph,
    crumbs([{ name: tr('Home', lang), item: LIVE }, { name: tr('Web App', lang), item: LIVE + 'web-app' }]),
    {
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'CLS-Soft Web App Services',
      itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: plain(tr(s.name, lang)), url: LIVE + s.livePath }))
    },
    faqLd(h.faq, lang),
    webPage(h.livePath, tr('Web App and Website Development', lang), tr(h.description, lang))
  ];
  return page({ self: h.file, lang, A, title: tr(h.title, lang), description: tr(h.description, lang), ld, main });
}

// ---------------------------------------------------------------------- run
fs.mkdirSync(path.join(ROOT, 'assets/images/webapp'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });

// SVG art is language-independent — write it once.
fs.writeFileSync(path.join(ROOT, 'assets/images/webapp', 'hero-webapp.svg'), heroArt(0));
fs.writeFileSync(path.join(ROOT, 'assets/images/webapp', 'flow-webapp.svg'), flowArt(0));
SERVICES.forEach((s, i) => {
  fs.writeFileSync(path.join(ROOT, 'assets/images/webapp', `hero-${s.slug}.svg`), heroArt(i + 1));
  fs.writeFileSync(path.join(ROOT, 'assets/images/webapp', `flow-${s.slug}.svg`), flowArt(i + 1));
});

const LANGS = [
  { lang: 'en', dir: 'en/', A: '../' },
  { lang: 'de', dir: '', A: '' }
];
let n = 0;
for (const L of LANGS) {
  fs.writeFileSync(path.join(ROOT, L.dir + HUB.file), hubPage(L)); n++;
  SERVICES.forEach(s => { fs.writeFileSync(path.join(ROOT, L.dir + s.file), servicePage(s, L)); n++; });
}
if (MISS.size) {
  console.error(`\n⚠ ${MISS.size} string(s) missing from assets/data/i18n-webapp.json — German pages shipped English for these:`);
  for (const m of MISS) console.error('   • ' + JSON.stringify(m));
}
console.log(`Wrote ${n} page(s) across 2 languages and ${(SERVICES.length + 1) * 2} SVG file(s). Run \`node sync-partials.js\` next.`);
