import { ARENA_WIDTH, ArenaRenderer, FLOOR_Y } from "../engine/arenas.js";
import { NetManager } from "../network/net.js";
import { VFXManager } from "../engine/vfx.js";

export const $ = (sel) => document.querySelector(sel);
export const $$ = (sel) => Array.from(document.querySelectorAll(sel));

export const net = new NetManager();
export const vfx = new VFXManager();
export const arenaRenderer = new ArenaRenderer();

export const state = {
  screen: "menu", // menu | lobby | select | battle
  mode: "pvp", // pvp | ai | lan | online | br | boss | training
  aiDiff: "normal",
  hpScale: 1,
  hpRegen: false,
  maxTime: 90,
  brSubMode: "one-life", // one-life | infinite
  brCount: 6,
  brTwoPlayers: false,
  brOnline: false,
  brMembers: {}, // peerId -> { peerId, fighterIdx, ready }
  brRemoteInputs: {}, // peerId -> input
  brElapsed: 0,
  bossCoop: false,
  bossAiAllies: 0,
  bossMeta: null,
  fullRoster: [],
  roster: [],
  taimaninUnlocked: false,
  images: new Map(),
  ultImages: new Map(),
  secretCutin: null,
  p1Idx: 0,
  p2Idx: 1,
  pickTarget: 1, // 1 or 2
  arenaIdx: 0,
  paused: false,
  matchOver: false,
  round: 1,
  p1Wins: 0,
  p2Wins: 0,
  timer: 99,
  roundPhase: "intro", // intro | fight | ko | over
  phaseTimer: 0,
  hitstop: 0,
  shake: 0,
  camX: ARENA_WIDTH / 2,
  camY: FLOOR_Y - 120,
  camZoom: 1,
  totalTime: 0,
  // Active runtime entities
  p1: null,
  p2: null,
  brFighters: [],
  bossEntity: null,
  bossHeroes: [],
  projectiles: [],
  powerups: [],
  powerupTimer: 8,
  zoneTickTimer: 0,
  showHitboxes: false,
  trainingBotMode: "idle",
  netPingMs: null,
  readyP1: false,
  readyP2: false,
  bossElapsed: 0,
  remoteInput: {},
  cheats: {
    godMode: false,
    infEnergy: false,
    oneHit: false,
    superSpeed: false,
    giant: false,
  },
};

export function isNetMode() {
  return state.mode === "lan" || state.mode === "online" || (state.mode === "br" && state.brOnline);
}

export function showScreen(name) {
  if (
    document.activeElement &&
    (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")
  ) {
    document.activeElement.blur();
  }
  state.screen = name;
  $$(".screen").forEach((s) => s.classList.remove("active"));
  $(`#screen-${name}`).classList.add("active");
}

export function showAnnouncer(text) {
  const el = $("#announcer");
  el.textContent = text;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
}

export function hideAnnouncer() {
  $("#announcer").classList.add("hidden");
}
