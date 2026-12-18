#!/usr/bin/env node
/*
 * build-i18n-partials.js — generate the language variants of the shared chrome.
 *
 * Reads the base (English) partials/header.html and partials/footer.html and
 * writes four files that sync-partials.js then copies into pages:
 *
 *   partials/header.de.html  partials/footer.de.html   (German, for root pages)
 *   partials/header.en.html  partials/footer.en.html   (English, for en/ pages)
 *
 *   - German text comes from assets/data/i18n-chrome.json (keyed by the exact
 *     English source string, HTML entities included).
 *   - The English (en/) variants get ../ in front of asset paths (they live one
 *     folder deep) and their internal page links rewritten: a link to a page
 *     that already exists under en/ stays relative (resolves inside en/),
 *     every other link gets ../ so it falls back to the German root page.
 *   - Both header variants gain a DE/EN language switcher before the Log in
 *     link, with a {{ALT_URL}} token that sync-partials.js fills per page.
 *
 * The base partials/header.html and footer.html are left untouched, so pages
 * that are not yet migrated keep their current English chrome.
 *
 * Run after editing the base partials or the dictionary, or after adding a
 * page under en/:   node build-i18n-partials.js && node sync-partials.js
 */
"use strict";

const fs = require("fs");
const path = require("path");
const ROOT = __dirname;

const dict = JSON.parse(
  fs.readFileSync(path.join(ROOT, "assets/data/i18n-chrome.json"), "utf8")
);
delete dict._note;

const ATTRS = ["aria-label", "alt", "placeholder", "title"];

function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Replace each dictionary key, but only where it is a whole text node
// (>...<) or a whole attribute value. Whitespace around a text node is kept.
function applyDict(html) {
  const keys = Object.keys(dict).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const val = dict[key];
    const k = esc(key);
    html = html.replace(new RegExp("(>)(\\s*)" + k + "(\\s*)(<)", "g"),
      (_, a, w1, w2, b) => a + w1 + val + w2 + b);
    for (const attr of ATTRS) {
      html = html.replace(new RegExp(attr + '="' + k + '"', "g"),
        attr + '="' + val + '"');
    }
  }
  return html;
}

// en/ pages sit one folder deep: assets need ../.
function enAssets(html) {
  return html.replace(/\b(src|href|srcset)="(assets\/[^"]*)"/g,
    (_, a, p) => a + '="../' + p + '"');
}

// Rewrite internal page links for a page that lives under en/.
function enLinks(html, enExists) {
  return html.replace(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g, (m, file, hash) => {
    const target = enExists.has(file) ? file : "../" + file;
    return 'href="' + target + (hash || "") + '"';
  });
}

function switcher(lang) {
  const de = '<a class="lang-opt" href="{{ALT_URL}}" hreflang="de" lang="de">DE</a>';
  const en = '<a class="lang-opt" href="{{ALT_URL}}" hreflang="en" lang="en">EN</a>';
  const deActive = '<span class="lang-opt is-active" aria-current="page">DE</span>';
  const enActive = '<span class="lang-opt is-active" aria-current="page">EN</span>';
  const label = lang === "de" ? "Sprache" : "Language";
  const inner = lang === "de" ? deActive + en : de + enActive;
  return '<div class="lang-switch" role="group" aria-label="' + label + '">' +
    inner + '</div><span class="nav-sep" aria-hidden="true"></span>';
}

const LOGIN_ANCHOR = '<a class="nav-text-link login-btn"';
function injectSwitcher(html, lang) {
  if (!html.includes(LOGIN_ANCHOR)) {
    throw new Error("login-btn anchor not found in header — cannot place switcher");
  }
  return html.replace(LOGIN_ANCHOR, switcher(lang) + LOGIN_ANCHOR);
}

function main() {
  const baseHeader = fs.readFileSync(path.join(ROOT, "partials/header.html"), "utf8");
  const baseFooter = fs.readFileSync(path.join(ROOT, "partials/footer.html"), "utf8");

  const enDir = path.join(ROOT, "en");
  const enExists = new Set(
    fs.existsSync(enDir)
      ? fs.readdirSync(enDir).filter((f) => f.endsWith(".html"))
      : []
  );

  const out = {
    "partials/header.de.html": injectSwitcher(applyDict(baseHeader), "de"),
    "partials/footer.de.html": applyDict(baseFooter),
    "partials/header.en.html": injectSwitcher(enLinks(enAssets(baseHeader), enExists), "en"),
    "partials/footer.en.html": enLinks(enAssets(baseFooter), enExists),
  };

  for (const [rel, body] of Object.entries(out)) {
    fs.writeFileSync(path.join(ROOT, rel), body.trim() + "\n");
  }

  console.log(
    "Wrote 4 partial variants. en/ pages that exist: " +
      (enExists.size ? [...enExists].join(", ") : "(none yet)")
  );
}

main();
