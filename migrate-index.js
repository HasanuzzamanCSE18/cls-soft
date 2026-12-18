#!/usr/bin/env node
/*
 * migrate-index.js — ONE-TIME: split index.html (home) into a bilingual pair,
 * the same way migrate-pricing.js / migrate-book-a-demo.js do.
 *
 *   en/index.html   English, relocated one folder deep, "Germanyi" typo fixed
 *                   to "German". lang="en". Self canonical + hreflang.
 *   index.html      German (base) at the root: static wording from
 *                   assets/data/i18n-index.json, lang="de", the <!-- i18n:de -->
 *                   marker, self canonical + hreflang.
 *
 * Customer REVIEW bodies and reviewer/company names are NOT in the dictionary,
 * so they stay English (they are real attributed quotes). Per-item aria-labels
 * (Play X story / View X's review / Article N of 10 / Go to article N /
 * "opens in a new tab") are handled by regex below. There are no generated
 * sections here.
 *
 *   node migrate-index.js && node build-i18n-partials.js && node sync-partials.js
 *
 * Guard: refuses to run if index.html already carries the German marker.
 * The script reports any dictionary key it could NOT find (apostrophe / entity
 * mismatches), so a near-miss never passes silently.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

const NAME = 'index.html';
const SRC = path.join(ROOT, NAME);
let src = fs.readFileSync(SRC, 'utf8');
if (src.includes('<!-- i18n:de -->')) {
  console.error(NAME + ' already carries the German marker — nothing to do.');
  process.exit(1);
}

const DICT = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/i18n-index.json'), 'utf8'));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CANON_RE = /<link rel="canonical" href="[^"]*">/;
const misses = [];

function deepReplace(obj, map) {
  if (typeof obj === 'string') return map[obj] ?? obj;
  if (Array.isArray(obj)) return obj.map(v => deepReplace(v, map));
  if (obj && typeof obj === 'object') {
    const o = {}; for (const k of Object.keys(obj)) o[k] = deepReplace(obj[k], map); return o;
  }
  return obj;
}

function buildEn(html) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="en">');
  html = html.replace(/([("\s,])assets\//g, '$1../assets/');
  html = html.replace(/href="favicon\.ico"/g, 'href="../favicon.ico"');
  html = html.replace(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g, (m, f, h) => `href="../${f}${h || ''}"`);
  html = html.replace(/Germanyi\b/g, 'German'); // leftover from the Pakistan copy
  const head = '<link rel="canonical" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="de" href="../' + NAME + '">'
    + '<link rel="alternate" hreflang="en" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="x-default" href="../' + NAME + '">';
  html = html.replace(CANON_RE, head);
  return html;
}

function buildDe(html) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="de">');

  // Visible text nodes: whole-node match >…<, whitespace-flexible between words
  // (the source is pretty-printed, so "Automate Payroll." can be "Automate\n   Payroll.")
  for (const [en, de] of Object.entries(DICT.text)) {
    const flex = en.trim().split(/\s+/).map(esc).join('\\s+');
    const re = new RegExp('(>)(\\s*)' + flex + '(\\s*)(<)', 'g');
    let hit = false;
    html = html.replace(re, (_, a, w1, w2, b) => { hit = true; return a + w1 + de + w2 + b; });
    if (!hit) misses.push('text: ' + en);
  }
  // Attributes
  for (const [en, de] of Object.entries(DICT.attr)) {
    let hit = false;
    for (const attr of ['aria-label', 'alt', 'placeholder', 'title']) {
      const re = new RegExp(attr + '="' + esc(en) + '"', 'g');
      html = html.replace(re, () => { hit = true; return attr + '="' + de + '"'; });
    }
    if (!hit) misses.push('attr: ' + en);
  }
  for (const [en, de] of Object.entries(DICT.title)) {
    const re = new RegExp('<title>' + esc(en) + '</title>');
    if (!re.test(html)) misses.push('title: ' + en);
    html = html.replace(re, '<title>' + de + '</title>');
  }
  for (const [en, de] of Object.entries(DICT.meta)) {
    const re = new RegExp('(<meta name="description"\\s+content=")' + esc(en) + '(")');
    if (!re.test(html)) misses.push('meta: ' + en);
    html = html.replace(re, '$1' + de + '$2');
  }

  // Per-item aria-labels with an embedded name/number (regex, not dictionary)
  html = html.replace(/ \(opens in a new tab\)/g, ' (öffnet in neuem Tab)');
  html = html.replace(/aria-label="Article (\d+) of 10"/g, 'aria-label="Artikel $1 von 10"');
  html = html.replace(/aria-label="Go to article (\d+)"/g, 'aria-label="Zu Artikel $1"');
  html = html.replace(/aria-label="Play (.+?) customer story"/g, 'aria-label="$1-Kundenstory abspielen"');
  html = html.replace(/aria-label="View (.+?)'s review"/g, 'aria-label="Bewertung von $1 ansehen"');

  // JSON-LD (raw characters, not HTML entities)
  html = html.replace(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (m, open, body, close) => {
      let data; try { data = JSON.parse(body); } catch (e) { return m; }
      return open + JSON.stringify(deepReplace(data, DICT.jsonld)) + close;
    });

  html = html.replace(/Germanyi\b/g, 'German'); // stray leftover in untranslated alts
  html = html.replace('<!-- header:start -->', '<!-- i18n:de --><!-- header:start -->');
  const head = '<link rel="canonical" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="de" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="en" href="en/' + NAME + '">'
    + '<link rel="alternate" hreflang="x-default" href="' + NAME + '">';
  html = html.replace(CANON_RE, head);
  return html;
}

const en = buildEn(src);
const de = buildDe(src);

if (misses.length) {
  console.error('\nWARNING: ' + misses.length + ' dictionary key(s) did not match anything in ' + NAME + ':');
  for (const m of misses) console.error('  - ' + m);
  console.error('\nNothing was written. Fix the keys in assets/data/i18n-index.json and re-run.');
  process.exit(1);
}

fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'en', NAME), en);
fs.writeFileSync(SRC, de);
console.log('Wrote en/' + NAME + ' (English) and ' + NAME + ' (German). '
  + 'Now run: node build-i18n-partials.js && node sync-partials.js');
