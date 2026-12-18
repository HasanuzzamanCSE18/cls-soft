#!/usr/bin/env node
/*
 * build-sitemap.js — write sitemap.xml from every root + en/ page.
 *
 *   node build-sitemap.js                        https://cls-soft.de (default)
 *   node build-sitemap.js https://example.com    a different origin
 *
 * Lists the literal served file path (root/*.html, en/*.html), matching how
 * set-canonical.js resolves absolute URLs — this site has no clean-URL
 * rewriting. Re-run whenever a page is added or removed.
 */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const EN_DIR = path.join(ROOT, "en");

function main() {
  const origin = (process.argv[2] || "https://cls-soft.de").replace(/\/+$/, "");

  const rootFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).sort();
  const enFiles = fs.existsSync(EN_DIR)
    ? fs.readdirSync(EN_DIR).filter((f) => f.endsWith(".html")).sort()
    : [];

  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    ...rootFiles.map((f) => origin + "/" + f),
    ...enFiles.map((f) => origin + "/en/" + f),
  ];

  const body = urls
    .map((u) => "  <url><loc>" + u + "</loc><lastmod>" + today + "</lastmod></url>")
    .join("\n");
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    body +
    "\n</urlset>\n";

  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml);
  console.log("wrote sitemap.xml with " + urls.length + " urls — origin " + origin);
}

main();
