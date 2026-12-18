// Copies the shared header/footer into every page, between the markers
//   <!-- header:start --> … <!-- header:end -->   and   <!-- footer:start --> … <!-- footer:end -->
// Usage: node sync-partials.js
//
// Language variants (see build-i18n-partials.js):
//   - a file under en/            → English chrome  (partials/header.en.html / footer.en.html)
//   - a root file containing the marker <!-- i18n:de --> → German chrome (header.de.html / footer.de.html)
//   - any other root file         → the original English chrome (partials/header.html / footer.html), unchanged
// The de/en variants carry a {{ALT_URL}} token for the language switcher; it is
// filled per page here: a German page x.html points at en/x.html, an English
// page en/x.html points back at ../x.html.
const fs = require('fs');
const path = require('path');
const dir = __dirname;

function readPart(name) {
  return fs.readFileSync(path.join(dir, 'partials', name + '.html'), 'utf8').trim();
}

// Lazily load each variant's header+footer once.
const cache = {};
function partsFor(variant) {
  if (cache[variant]) return cache[variant];
  const suffix = variant === 'base' ? '' : '.' + variant;
  cache[variant] = [
    ['header', readPart('header' + suffix)],
    ['footer', readPart('footer' + suffix)],
  ];
  return cache[variant];
}

// List root pages and en/ pages.
const files = [];
for (const f of fs.readdirSync(dir)) {
  if (f.endsWith('.html')) files.push(f);
}
const enDir = path.join(dir, 'en');
if (fs.existsSync(enDir)) {
  for (const f of fs.readdirSync(enDir)) {
    if (f.endsWith('.html')) files.push('en/' + f);
  }
}

let changed = 0;
for (const rel of files) {
  const p = path.join(dir, rel);
  let html = fs.readFileSync(p, 'utf8');
  const before = html;

  const inEn = rel.startsWith('en/') || rel.startsWith('en\\');
  const base = path.basename(rel);
  let variant, altUrl;
  if (inEn) {
    variant = 'en';
    altUrl = '../' + base;
  } else if (html.includes('<!-- i18n:de -->')) {
    variant = 'de';
    altUrl = 'en/' + base;
  } else {
    variant = 'base';
    altUrl = null;
  }

  for (const [name, body] of partsFor(variant)) {
    const filled = altUrl ? body.split('{{ALT_URL}}').join(altUrl) : body;
    const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
    html = html.replace(re, (_, a, b) => `${a}\n${filled}\n${b}`);
  }

  if (html !== before) { fs.writeFileSync(p, html); changed++; }
}
console.log(`Updated ${changed} page(s).`);
