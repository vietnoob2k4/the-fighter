#!/usr/bin/env node
/**
 * Builds clean web bundle in ./www from ./public (or verifies bundle size).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const outDir = path.join(root, "www");

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(publicDir, outDir, { recursive: true });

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
console.log(`Built ./www mobile web bundle from ./public (${mb} MB)`);
