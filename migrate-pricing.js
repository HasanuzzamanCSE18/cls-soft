#!/usr/bin/env node
/*
 * migrate-pricing.js — ONE-TIME: split the English pricing.html into a
 * bilingual pair.
 *
 *   en/pricing.html   English, unchanged wording, relocated one folder deep
 *                     (assets -> ../assets, internal links -> ../, lang="en",
 *                     self canonical + hreflang).
 *   pricing.html      German (base language) at the root: static wording
 *                     translated from assets/data/i18n-pricing.json, lang="de",
 *                     the <!-- i18n:de --> marker so sync-partials gives it the
 *                     German chrome, self canonical + hreflang.
 *
 * The two GENERATED sections (plan cards + comparison table) are left to
 * build-pricing.js, which fills both files per language. So the full order is:
 *   node migrate-pricing.js && node build-pricing.js && node build-i18n-partials.js && node sync-partials.js
 *
 * Guard: refuses to run if pricing.html is already German (marker present), so
 * it can't double-translate. After this, both files are ordinary hand-editable
 * pages; only the generated sections stay script-owned.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

const SRC = path.join(ROOT, 'pricing.html');
let src = fs.readFileSync(SRC, 'utf8');
if (src.includes('<!-- i18n:de -->')) {
  console.error('pricing.html already carries the German marker — nothing to do. '
    + 'Delete en/pricing.html and restore the English pricing.html to re-run.');
  process.exit(1);
}

const DICT = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/i18n-pricing.json'), 'utf8'));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CANON_RE = /<link rel="canonical" href="[^"]*">/;

/* ---------- English page under en/ ---------- */
function buildEn(html) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="en">');
  // assets one folder deep
  html = html.replace(/([("\s,])assets\//g, '$1../assets/');
  html = html.replace(/href="favicon\.ico"/g, 'href="../favicon.ico"');
  // internal page links fall back to the root (German) pages until en/ copies exist
  html = html.replace(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g, (m, f, h) => `href="../${f}${h || ''}"`);
  // self canonical (relative to en/) + hreflang
  const head = '<link rel="canonical" href="pricing.html">'
    + '<link rel="alternate" hreflang="de" href="../pricing.html">'
    + '<link rel="alternate" hreflang="en" href="pricing.html">'
    + '<link rel="alternate" hreflang="x-default" href="../pricing.html">';
  html = html.replace(CANON_RE, head);
  return html;
}

/* ---------- German page at the root ---------- */
function deepReplace(obj, map) {
  if (typeof obj === 'string') return map[obj] ?? obj;
  if (Array.isArray(obj)) return obj.map(v => deepReplace(v, map));
  if (obj && typeof obj === 'object') {
    const o = {};
    for (const k of Object.keys(obj)) o[k] = deepReplace(obj[k], map);
    return o;
  }
  return obj;
}

function buildDe(html) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="de">');

  // visible text nodes
  for (const [en, de] of Object.entries(DICT.text)) {
    html = html.replace(new RegExp('(>)(\\s*)' + esc(en) + '(\\s*)(<)', 'g'),
      (_, a, w1, w2, b) => a + w1 + de + w2 + b);
  }
  // selected attribute values
  for (const [en, de] of Object.entries(DICT.attr)) {
    for (const attr of ['aria-label', 'alt', 'placeholder', 'title']) {
      html = html.replace(new RegExp(attr + '="' + esc(en) + '"', 'g'), attr + '="' + de + '"');
    }
  }
  // <title>
  for (const [en, de] of Object.entries(DICT.title)) {
    html = html.replace(new RegExp('<title>' + esc(en) + '</title>'), '<title>' + de + '</title>');
  }
  // meta description
  for (const [en, de] of Object.entries(DICT.meta)) {
    html = html.replace(new RegExp('(<meta name="description" content=")' + esc(en) + '(")'), '$1' + de + '$2');
  }
  // JSON-LD blocks (parse → deep replace → re-serialize)
  html = html.replace(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (m, open, body, close) => {
      let data;
      try { data = JSON.parse(body); } catch (e) { return m; }
      return open + JSON.stringify(deepReplace(data, DICT.jsonld)) + close;
    });
  // German chrome marker (sync-partials keys off it)
  html = html.replace('<!-- header:start -->', '<!-- i18n:de --><!-- header:start -->');
  // self canonical + hreflang
  const head = '<link rel="canonical" href="pricing.html">'
    + '<link rel="alternate" hreflang="de" href="pricing.html">'
    + '<link rel="alternate" hreflang="en" href="en/pricing.html">'
    + '<link rel="alternate" hreflang="x-default" href="pricing.html">';
  html = html.replace(CANON_RE, head);
  return html;
}

fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'en', 'pricing.html'), buildEn(src));
fs.writeFileSync(SRC, buildDe(src));
console.log('Wrote en/pricing.html (English) and pricing.html (German static). '
  + 'Now run: node build-pricing.js && node build-i18n-partials.js && node sync-partials.js');
