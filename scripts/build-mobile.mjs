#!/usr/bin/env node
/**
 * Builds clean web bundle in ./www for Capacitor Android / iOS apps.
 * Only copies runtime frontend files (omits 400+ MB of raw sprite/map/boss source images).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "www");

const FILES = ["index.html", "styles.css", "manifest.json", "sw.js"];
const DIRS = ["src", "assets"];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const f of FILES) {
  const src = path.join(root, f);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outDir, f));
  }
}

for (const d of DIRS) {
  const src = path.join(root, d);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(outDir, d), { recursive: true });
  }
}

function calcSize(dir) {
  let bytes = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) bytes += calcSize(full);
    else bytes += fs.statSync(full).size;
  }
  return bytes;
}

const mb = (calcSize(outDir) / (1024 * 1024)).toFixed(1);
console.log(`Built ./www mobile web bundle (${mb} MB)`);
