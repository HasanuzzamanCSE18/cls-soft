#!/usr/bin/env node
/*
 * set-canonical.js — write the <link rel="canonical"> and, where present, the
 * <link rel="alternate" hreflang="..."> tags of every page, root and en/.
 *
 *   node set-canonical.js                        self-referencing, relative
 *                                                  pricing.html -> pricing.html
 *   node set-canonical.js https://example.com    absolute, on your own domain
 *                                                  pricing.html -> https://example.com/pricing.html
 *                                                  en/pricing.html -> https://example.com/en/pricing.html
 *
 * The site has no URL rewriting: every page is served at its literal file
 * path (confirmed against the live site), so the absolute URL is simply the
 * origin plus that path — never a "clean" path guessed from JSON-LD (some
 * JSON-LD WebPage `url` values, e.g. the Hardware pages' "/hardware/compare",
 * are inherited from the original site's routing and do not exist as real
 * directories here). Run it again whenever the domain changes — it replaces
 * any canonical/hreflang already there rather than adding a second one.
 */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const EN_DIR = path.join(ROOT, "en");

const ANCHOR_RE = /<link rel="icon" href="[^"]*favicon\.ico" sizes="any">/;
const CANONICAL_RE = /\s*<link\b[^>]*rel=(["'])canonical\1[^>]*>/gi;
const HREFLANG_RE = /\s*<link\b[^>]*rel=(["'])alternate\1[^>]*hreflang=(["'])[^"']*\2[^>]*>/gi;

function processFile(full, file, { origin, isEn, hasEnCounterpart }) {
  let html = fs.readFileSync(full, "utf8");

  const deHref = origin ? origin + "/" + file : null;
  const enHref = origin ? origin + "/en/" + file : null;
  const selfHref = origin ? (isEn ? enHref : deHref) : file;

  html = html.replace(CANONICAL_RE, "");
  const anchorMatch = html.match(ANCHOR_RE);
  if (!anchorMatch) return "no anchor";
  const anchor = anchorMatch[0];
  const canonicalTag = '<link rel="canonical" href="' + selfHref + '">';
  html = html.replace(anchor, anchor + canonicalTag);

  if (HREFLANG_RE.test(html)) {
    html = html.replace(HREFLANG_RE, "");
    if (isEn || hasEnCounterpart) {
      const deRel = isEn ? "../" + file : file;
      const enRel = isEn ? file : "en/" + file;
      const tags =
        '<link rel="alternate" hreflang="de" href="' + (origin ? deHref : deRel) + '">' +
        '<link rel="alternate" hreflang="en" href="' + (origin ? enHref : enRel) + '">' +
        '<link rel="alternate" hreflang="x-default" href="' + (origin ? deHref : deRel) + '">';
      html = html.replace(anchor + canonicalTag, anchor + canonicalTag + tags);
    }
  }

  fs.writeFileSync(full, html);
  return "written";
}

function main() {
  const origin = (process.argv[2] || "").replace(/\/+$/, "");
  if (origin && !/^https?:\/\//.test(origin)) {
    console.error('Give a full origin, e.g. "https://example.com" — got: ' + origin);
    process.exit(1);
  }

  const rootFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
  const enFiles = fs.existsSync(EN_DIR)
    ? new Set(fs.readdirSync(EN_DIR).filter((f) => f.endsWith(".html")))
    : new Set();

  const unresolved = [];
  let written = 0;

  for (const file of rootFiles) {
    const result = processFile(path.join(ROOT, file), file, {
      origin,
      isEn: false,
      hasEnCounterpart: enFiles.has(file),
    });
    if (result === "written") written++;
    else unresolved.push(file + " (no anchor link to insert after)");
  }

  for (const file of enFiles) {
    const result = processFile(path.join(EN_DIR, file), file, {
      origin,
      isEn: true,
      hasEnCounterpart: true,
    });
    if (result === "written") written++;
    else unresolved.push("en/" + file + " (no anchor link to insert after)");
  }

  console.log(
    "canonical/hreflang set on " +
      written +
      " page(s) — " +
      (origin ? "absolute on " + origin : "self-referencing, relative")
  );
  if (unresolved.length) {
    console.error("could not resolve: " + unresolved.join(", "));
    process.exitCode = 1;
  }
}

main();
