#!/usr/bin/env node
/*
 * migrate-book-a-demo.js — ONE-TIME: split book-a-demo.html into a bilingual
 * pair, the same way migrate-pricing.js does.
 *
 *   en/book-a-demo.html  English, relocated one folder deep, with the leftover
 *                        "Germanyi" typo fixed to "German". lang="en".
 *   book-a-demo.html     German (base) at the root, static wording from
 *                        assets/data/i18n-book-a-demo.json, lang="de", the
 *                        <!-- i18n:de --> marker, self canonical + hreflang.
 *
 * The two-step form's JS strings are localised separately in demo-form.js,
 * which reads <html lang>. There are no generated sections here.
 *
 *   node migrate-book-a-demo.js && node build-i18n-partials.js && node sync-partials.js
 *
 * Guard: refuses to run if book-a-demo.html already carries the German marker.
 * Note: the City <option> list is still the original Pakistani cities — a
 * content fix for Germany to make separately; option VALUES are left untouched.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

const NAME = 'book-a-demo.html';
const SRC = path.join(ROOT, NAME);
let src = fs.readFileSync(SRC, 'utf8');
if (src.includes('<!-- i18n:de -->')) {
  console.error(NAME + ' already carries the German marker — nothing to do.');
  process.exit(1);
}

const DICT = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/i18n-book-a-demo.json'), 'utf8'));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CANON_RE = /<link rel="canonical" href="[^"]*">/;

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
  for (const [en, de] of Object.entries(DICT.text)) {
    html = html.replace(new RegExp('(>)(\\s*)' + esc(en) + '(\\s*)(<)', 'g'),
      (_, a, w1, w2, b) => a + w1 + de + w2 + b);
  }
  for (const [en, de] of Object.entries(DICT.attr)) {
    for (const attr of ['aria-label', 'alt', 'placeholder', 'title']) {
      html = html.replace(new RegExp(attr + '="' + esc(en) + '"', 'g'), attr + '="' + de + '"');
    }
  }
  for (const [en, de] of Object.entries(DICT.title)) {
    html = html.replace(new RegExp('<title>' + esc(en) + '</title>'), '<title>' + de + '</title>');
  }
  for (const [en, de] of Object.entries(DICT.meta)) {
    html = html.replace(new RegExp('(<meta name="description" content=")' + esc(en) + '(")'), '$1' + de + '$2');
  }
  html = html.replace(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (m, open, body, close) => {
      let data; try { data = JSON.parse(body); } catch (e) { return m; }
      return open + JSON.stringify(deepReplace(data, DICT.jsonld)) + close;
    });
  html = html.replace(/Germanyi\b/g, 'deutsch'); // safety: any stray leftover
  html = html.replace('<!-- header:start -->', '<!-- i18n:de --><!-- header:start -->');
  const head = '<link rel="canonical" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="de" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="en" href="en/' + NAME + '">'
    + '<link rel="alternate" hreflang="x-default" href="' + NAME + '">';
  html = html.replace(CANON_RE, head);
  return html;
}

fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'en', NAME), buildEn(src));
fs.writeFileSync(SRC, buildDe(src));
console.log('Wrote en/' + NAME + ' (English) and ' + NAME + ' (German). '
  + 'Now run: node build-i18n-partials.js && node sync-partials.js');
