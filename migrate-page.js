#!/usr/bin/env node
/*
 * migrate-page.js <file.html> [...more files] — GENERALIZED bilingual split for
 * hand-authored content pages, the same shape as migrate-index.js but driven by
 * dictionaries instead of a bespoke script per page:
 *
 *   assets/data/i18n-common.json          shared strings (reviews/customers/FAQ
 *                                          scaffold, CTAs, chips) — applied to
 *                                          every page, silently.
 *   assets/data/i18n-pages/<base>.json    this page's own strings — applied with
 *                                          a miss-report so a near-miss is loud.
 *
 * For each <file.html> it writes:
 *   en/<file.html>   English, relocated one folder deep, "Germanyi" fixed to
 *                    "German". lang="en". Self canonical + hreflang.
 *   <file.html>      German (base) at the root: lang="de", the <!-- i18n:de -->
 *                    marker, dictionaries applied, self canonical + hreflang.
 *
 * Whitespace-flexible (the source is pretty-printed). Customer REVIEW bodies,
 * reviewer names and logo alts are left in English (not in any dictionary).
 * Per-item aria-labels (View X's review, "opens in a new tab") handled by regex.
 *
 *   node migrate-page.js hr-software.html && node sync-partials.js
 *
 * Guard: skips a file that already carries the German marker. Refuses to write a
 * file if its own dictionary is missing, or if any of its dictionary keys did
 * not match (nothing is written for that file until the keys are fixed).
 * Generated pages (hardware-*, webapp-*, pricing) must NOT go through here —
 * they are rebuilt by their generators.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

const files = process.argv.slice(2).filter(a => a.endsWith('.html'));
if (!files.length) { console.error('Usage: node migrate-page.js <file.html> [...]'); process.exit(1); }

const COMMON = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/i18n-common.json'), 'utf8'));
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

// whole-node text replace, whitespace-flexible between words; returns [html, matched?]
function replaceText(html, en, de) {
  const flex = en.trim().split(/\s+/).map(esc).join('\\s+');
  const re = new RegExp('(>)(\\s*)' + flex + '(\\s*)(<)', 'g');
  let hit = false;
  html = html.replace(re, (_, a, w1, w2, b) => { hit = true; return a + w1 + de + w2 + b; });
  return [html, hit];
}
function replaceAttr(html, en, de) {
  let hit = false;
  for (const attr of ['aria-label', 'alt', 'placeholder', 'title']) {
    const re = new RegExp(attr + '="' + esc(en) + '"', 'g');
    html = html.replace(re, () => { hit = true; return attr + '="' + de + '"'; });
  }
  return [html, hit];
}

function buildEn(html, NAME) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="en">');
  html = html.replace(/([("\s,])assets\//g, '$1../assets/');
  html = html.replace(/href="favicon\.ico"/g, 'href="../favicon.ico"');
  html = html.replace(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g, (m, f, h) => `href="../${f}${h || ''}"`);
  html = html.replace(/Germanyi\b/g, 'German');
  const head = '<link rel="canonical" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="de" href="../' + NAME + '">'
    + '<link rel="alternate" hreflang="en" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="x-default" href="../' + NAME + '">';
  return html.replace(CANON_RE, head);
}

function buildDe(html, NAME, PAGE, misses) {
  html = html.replace(/<html lang="[^"]*">/, '<html lang="de">');

  // Common text/attr first, silently (absence on a page is normal)
  for (const [en, de] of Object.entries(COMMON.text || {})) [html] = replaceText(html, en, de);
  for (const [en, de] of Object.entries(COMMON.attr || {})) [html] = replaceAttr(html, en, de);

  // Page text/attr with miss-tracking
  for (const [en, de] of Object.entries(PAGE.text || {})) {
    let hit; [html, hit] = replaceText(html, en, de); if (!hit) misses.push('text: ' + en);
  }
  for (const [en, de] of Object.entries(PAGE.attr || {})) {
    let hit; [html, hit] = replaceAttr(html, en, de); if (!hit) misses.push('attr: ' + en);
  }
  // data-label attributes mirror visible text (e.g. vs-table column headers shown
  // on mobile); translate them silently from the combined text maps.
  const dlmap = Object.assign({}, COMMON.text || {}, PAGE.text || {});
  for (const [en, de] of Object.entries(dlmap)) {
    html = html.split('data-label="' + en + '"').join('data-label="' + de + '"');
  }
  for (const [en, de] of Object.entries(PAGE.title || {})) {
    const re = new RegExp('<title>' + esc(en) + '</title>');
    if (!re.test(html)) misses.push('title: ' + en);
    html = html.replace(re, '<title>' + de + '</title>');
  }
  for (const [en, de] of Object.entries(PAGE.meta || {})) {
    const re = new RegExp('(<meta name="description"\\s+content=")' + esc(en) + '(")');
    if (!re.test(html)) misses.push('meta: ' + en);
    html = html.replace(re, '$1' + de + '$2');
  }

  // Per-item aria-labels with an embedded name
  html = html.replace(/ \(opens in (?:a )?new tab\)/g, ' (öffnet in neuem Tab)');
  html = html.replace(/aria-label="View (.+?)'s review"/g, 'aria-label="Bewertung von $1 ansehen"');

  // JSON-LD (common + page jsonld maps, raw characters)
  const jmap = Object.assign({}, COMMON.jsonld || {}, PAGE.jsonld || {});
  html = html.replace(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (m, open, body, close) => {
      let data; try { data = JSON.parse(body); } catch (e) { return m; }
      return open + JSON.stringify(deepReplace(data, jmap)) + close;
    });

  // Visible FAQ questions are static text in the page, while their answers are
  // injected by custom-nav.js from the JSON-LD. The JSON-LD already carries the
  // German question text (jmap), so translate the visible question nodes from it.
  // JSON-LD keys use raw '&'; visible text uses '&amp;' — try both forms.
  for (const [en, de] of Object.entries(jmap)) {
    if (!en.trim().endsWith('?')) continue;
    const deVis = de.replace(/&(?!amp;)/g, '&amp;');
    for (const v of new Set([en, en.replace(/&(?!amp;)/g, '&amp;')])) {
      [html] = replaceText(html, v, deVis);
    }
  }

  html = html.replace(/Germanyi\b/g, 'German');
  html = html.replace('<!-- header:start -->', '<!-- i18n:de --><!-- header:start -->');
  const head = '<link rel="canonical" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="de" href="' + NAME + '">'
    + '<link rel="alternate" hreflang="en" href="en/' + NAME + '">'
    + '<link rel="alternate" hreflang="x-default" href="' + NAME + '">';
  return html.replace(CANON_RE, head);
}

let okCount = 0;
for (const NAME of files) {
  const SRC = path.join(ROOT, NAME);
  if (!fs.existsSync(SRC)) { console.error('SKIP ' + NAME + ': file not found'); continue; }
  let src = fs.readFileSync(SRC, 'utf8');
  if (src.includes('<!-- i18n:de -->')) { console.log('SKIP ' + NAME + ': already has German marker'); continue; }

  const base = NAME.replace(/\.html$/, '');
  const dictPath = path.join(ROOT, 'assets/data/i18n-pages', base + '.json');
  if (!fs.existsSync(dictPath)) { console.error('SKIP ' + NAME + ': no dictionary at assets/data/i18n-pages/' + base + '.json'); continue; }
  const PAGE = JSON.parse(fs.readFileSync(dictPath, 'utf8'));

  const misses = [];
  const en = buildEn(src, NAME);
  const de = buildDe(src, NAME, PAGE, misses);
  if (misses.length) {
    console.error('\n' + NAME + ': ' + misses.length + ' dictionary key(s) did not match — nothing written:');
    for (const m of misses) console.error('  - ' + m);
    continue;
  }
  fs.mkdirSync(path.join(ROOT, 'en'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'en', NAME), en);
  fs.writeFileSync(SRC, de);
  console.log('OK   ' + NAME + ' -> en/' + NAME + ' (en) + ' + NAME + ' (de)');
  okCount++;
}
console.log('\nDone: ' + okCount + '/' + files.length + ' written. Now run: node sync-partials.js');
