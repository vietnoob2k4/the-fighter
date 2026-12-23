#!/usr/bin/env node
/**
 * Rebuilds public/assets/fighters/roster.json and boss.json from individual
 * public/assets/fighters/<folder>/character.json files.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fightersDir = path.join(root, "public", "assets", "fighters");

const roster = [];
let boss = null;

for (const entry of fs.readdirSync(fightersDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const charJson = path.join(fightersDir, entry.name, "character.json");
  if (!fs.existsSync(charJson)) continue;
  const data = JSON.parse(fs.readFileSync(charJson, "utf8"));
  if (data.id === "boss_mahoraga") boss = data;
  else roster.push(data);
}

roster.sort((a, b) => Number(a.id) - Number(b.id));
fs.writeFileSync(path.join(fightersDir, "roster.json"), JSON.stringify(roster, null, 2), "utf8");
if (boss) {
  fs.writeFileSync(path.join(fightersDir, "boss.json"), JSON.stringify(boss, null, 2), "utf8");
}
console.log(`Rebuilt roster.json (${roster.length} fighters)${boss ? " + boss.json" : ""}`);
