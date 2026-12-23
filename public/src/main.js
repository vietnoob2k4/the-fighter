import { ARENAS, TOP_WALL_H, getArenaHeight, getArenaWidth } from "./engine/arenas.js";
import { audio } from "./core/audio.js";
import { checkHit, separateFighters, updateProjectiles } from "./engine/combat.js";
import { Fighter } from "./entities/fighter.js";
import { keysPressed, readNetClientInput, readPlayerInput, setupInput } from "./input/input.js";
import { openLobby, serializeFighter, setupLobbyUI } from "./ui/lobby.js";
import {
  drawBattleRadar,
  drawBrZone,
  drawMapObjects,
  resetMapObjects,
  updateMapObjects,
} from "./engine/mapObjects.js";
import { openCheatModal, setupModals } from "./ui/modals.js";
import { applyBrState, startBattleRoyale, updateBattleRoyale } from "./modes/battleRoyale.js";
import { startBossRaid, updateBossRaid } from "./modes/bossRaid.js";
import {
  broadcastBrConfig,
  ensureFightersLoaded,
  enterSelectScreen,
  loadRoster,
  renderSelectPreviews,
  setPickTarget,
  toggleTaimaninRoster,
  updateRosterSelectionUI,
} from "./ui/select.js";
import {
  $,
  $$,
  arenaRenderer,
  hideAnnouncer,
  isNetMode,
  net,
  showAnnouncer,
  showScreen,
  state,
  vfx,
} from "./core/state.js";
import { recordMatchResult } from "./core/storage.js";
import {
  clearTouchPressed,
  resetAllTouchInputs,
  setupTouchControls,
  toggleTouchControls,
  updateTouchControlsHUD,
} from "./input/touchControls.js";

const MODE_CONFIG = {
  pvp: { title: "CHỌN CHIẾN BINH — 2P LOCAL PVP", p2Tag: "PLAYER 2", aiDiff: false, br: false, boss: false },
  ai: { title: "CHỌN CHIẾN BINH — 1P VS AI", p2Tag: "CPU / AI", aiDiff: true, br: false, boss: false },
  lan: { title: "CHỌN CHIẾN BINH — VS LAN", p2Tag: "PLAYER 2 (LAN)", aiDiff: false, br: false, boss: false, lobby: "lan" },
  online: { title: "CHỌN CHIẾN BINH — VS ONLINE", p2Tag: "PLAYER 2 (ONLINE)", aiDiff: false, br: false, boss: false, lobby: "online" },
  br: { title: "CHỌN CHIẾN BINH — BATTLE ROYALE", aiDiff: true, br: true, boss: false },
  boss: { title: "CHỌN CHIẾN BINH — ĐÁNH BOSS MAHORAGA", aiDiff: true, br: false, boss: true },
  training: { title: "CHỌN CHIẾN BINH — LUYỆN TẬP", p2Tag: "DUMMY", aiDiff: false, br: false, boss: false },
};

function bindSingleActiveGroup(selector, onSelect) {
  $$(selector).forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isNetMode() && net.role === "client") return;
      audio.click();
      $$(selector).forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      onSelect(btn);
    });
  });
}

function setupUI() {
  $$(".btn-mode").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      net.disconnect();
      const m = btn.dataset.mode;
      const cfg = MODE_CONFIG[m] || MODE_CONFIG.training;
      state.mode = m;
      state.brOnline = false;
      state.brMembers = {};
      state.brRemoteInputs = {};
      $("#select-mode-title").textContent = cfg.title;
      $("#ai-diff-wrap").classList.toggle("hidden", !cfg.aiDiff);
      $("#br-options-wrap").classList.toggle("hidden", !cfg.br);
      $("#boss-options-wrap").classList.toggle("hidden", !cfg.boss);

      if (m === "br") {
        $("#p2-panel-tag").textContent = state.brTwoPlayers ? "PLAYER 2" : "BOTS (AI)";
      } else if (m === "boss") {
        $("#p2-panel-tag").textContent = state.bossCoop ? "PLAYER 2 (CO-OP)" : "BOSS TỐI THƯỢNG";
      } else {
        $("#p2-panel-tag").textContent = cfg.p2Tag;
      }

      if (cfg.lobby) openLobby(cfg.lobby);
      else enterSelectScreen();
    });
  });

  bindSingleActiveGroup(".boss-coop-btn", (btn) => {
    state.bossCoop = btn.dataset.bosscoop === "2p";
    $("#p2-panel-tag").textContent = state.bossCoop ? "PLAYER 2 (CO-OP)" : "BOSS TỐI THƯỢNG";
    updateRosterSelectionUI();
  });

  bindSingleActiveGroup(".boss-ai-btn", (btn) => {
    state.bossAiAllies = Number(btn.dataset.bossai);
  });

  bindSingleActiveGroup(".br-sub-btn[data-brsub]", (btn) => {
    state.brSubMode = btn.dataset.brsub;
    broadcastBrConfig();
  });

  bindSingleActiveGroup(".br-cnt-btn[data-brcnt]", (btn) => {
    state.brCount = Number(btn.dataset.brcnt);
    broadcastBrConfig();
  });

  bindSingleActiveGroup(".diff-btn", (btn) => {
    state.aiDiff = btn.dataset.diff;
    broadcastBrConfig();
  });

  bindSingleActiveGroup(".hp-btn", (btn) => {
    state.hpScale = Number(btn.dataset.hpscale);
    broadcastBrConfig();
  });

  bindSingleActiveGroup(".time-btn", (btn) => {
    state.maxTime = Number(btn.dataset.time);
    broadcastBrConfig();
  });

  $("#btn-br-online-room")?.addEventListener("click", () => {
    audio.click();
    state.brOnline = true;
    openLobby("br");
  });

  $("#btn-br-2p").addEventListener("click", () => {
    audio.click();
    state.brTwoPlayers = !state.brTwoPlayers;
    $("#btn-br-2p").classList.toggle("active", state.brTwoPlayers);
    $("#btn-br-2p").textContent = `+ P2 Local: ${state.brTwoPlayers ? "Bật" : "Tắt"}`;
    $("#p2-panel-tag").textContent = state.brTwoPlayers ? "PLAYER 2" : "BOTS (AI)";
  });

  $("#btn-hp-regen").addEventListener("click", () => {
    if (isNetMode() && net.role === "client") return;
    audio.click();
    state.hpRegen = !state.hpRegen;
    $("#btn-hp-regen").classList.toggle("active", state.hpRegen);
    $("#btn-hp-regen").textContent = state.hpRegen ? "Hồi máu: Bật (+25/s)" : "Hồi máu: Tắt";
    broadcastBrConfig();
  });

  const syncMuteButtons = () => {
    const icon = audio.toggleMute() ? "🔇" : "🔊";
    ["#btn-mute", "#btn-br-mute", "#btn-boss-mute"].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = icon;
    });
  };
  ["#btn-mute", "#btn-br-mute", "#btn-boss-mute"].forEach((id) => {
    $(id)?.addEventListener("click", syncMuteButtons);
  });

  ["#btn-pause", "#btn-br-pause", "#btn-boss-pause"].forEach((id) => {
    $(id)?.addEventListener("click", () => {
      if (!state.matchOver) {
        resetAllTouchInputs();
        togglePause();
      }
    });
  });

  $$(".touch-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      toggleTouchControls();
    });
  });

  $("#btn-back-menu").addEventListener("click", () => {
    audio.click();
    net.disconnect();
    showScreen("menu");
  });

  $("#pick-for-p1").addEventListener("click", () => {
    audio.click();
    setPickTarget(1);
  });
  $("#pick-for-p2").addEventListener("click", () => {
    audio.click();
    setPickTarget(2);
  });

  $("#btn-random").addEventListener("click", () => {
    audio.click();
    state.p1Idx = Math.floor(Math.random() * state.roster.length);
    state.p2Idx = Math.floor(Math.random() * state.roster.length);
    if (state.p2Idx === state.p1Idx) {
      state.p2Idx = (state.p1Idx + 1) % state.roster.length;
    }
    updateRosterSelectionUI();
  });

  $("#btn-start-fight").addEventListener("click", () => {
    if (isNetMode() && net.role === "client") return;
    audio.click();
    triggerStartMatch();
  });

  $("#btn-resume").addEventListener("click", () => {
    audio.click();
    togglePause(false);
  });

  $("#btn-rematch").addEventListener("click", () => {
    audio.click();
    if (isNetMode()) {
      if (net.role === "host") triggerStartMatch();
      else net.send({ type: "request_rematch" });
    } else {
      startMatch();
    }
  });

  $("#btn-to-select").addEventListener("click", () => {
    audio.click();
    audio.stopBGM();
    $("#battle-modal").classList.add("hidden");
    if (isNetMode()) {
      net.send({ type: "to_select" });
      enterSelectScreen();
    } else {
      showScreen("select");
    }
  });

  $("#btn-to-menu").addEventListener("click", () => {
    audio.click();
    audio.stopBGM();
    net.disconnect();
    $("#battle-modal").classList.add("hidden");
    showScreen("menu");
  });

  // Training mode controls
  bindSingleActiveGroup(".tr-bot-btn[data-trbot]", (btn) => {
    state.trainingBotMode = btn.dataset.trbot;
    if (state.p2) state.p2.trainingBehavior = state.trainingBotMode;
  });

  $("#btn-tr-hitbox")?.addEventListener("click", () => {
    audio.click();
    state.showHitboxes = !state.showHitboxes;
    $("#btn-tr-hitbox").classList.toggle("active", state.showHitboxes);
    $("#btn-tr-hitbox").textContent = `Hitbox: ${state.showHitboxes ? "Bật" : "Tắt"}`;
  });

  $("#btn-tr-reset")?.addEventListener("click", () => {
    audio.click();
    if (state.p1 && state.p2) {
      const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
      state.p1.resetForRound(arenaW * 0.5 - 300, 1);
      state.p2.resetForRound(arenaW * 0.5 + 300, -1);
      state.p2.trainingBehavior = state.trainingBotMode;
      state.projectiles = [];
      vfx.clear();
    }
  });

  setupModals();

  setupLobbyUI({
    onStartMatch: startMatch,
    onTriggerStartMatch: triggerStartMatch,
    onRenderRoundPips: renderRoundPips,
    onFinishMatch: finishMatch,
    onBrState: applyBrState,
  });
}

function triggerStartMatch() {
  if (isNetMode() && net.role === "host") {
    net.send({
      type: "start_match",
      p1Idx: state.p1Idx,
      p2Idx: state.p2Idx,
      arenaIdx: state.arenaIdx,
      hpScale: state.hpScale,
      hpRegen: state.hpRegen,
      maxTime: state.maxTime,
      brSubMode: state.brSubMode,
      brCount: state.brCount,
      aiDiff: state.aiDiff,
      brMembers: state.brMembers,
    });
  }
  startMatch();
}

async function startMatch() {
  $("#br-leaderboard").classList.add("hidden");
  $("#modal-card").classList.remove("wide");

  const isBR = state.mode === "br";
  const isBoss = state.mode === "boss";
  $("#hud-1v1").classList.toggle("hidden", isBR || isBoss);
  $("#hud-br").classList.toggle("hidden", !isBR);
  $("#hud-boss").classList.toggle("hidden", !isBoss);
  $("#hud-training-bar").classList.toggle("hidden", state.mode !== "training");
  $("#hud-ping").classList.toggle("hidden", !isNetMode());

  if (isBR) return startBattleRoyale();
  if (isBoss) return startBossRaid();

  resetMapObjects();

  const f1 = state.roster[state.p1Idx];
  const f2 = state.roster[state.p2Idx];
  await ensureFightersLoaded([f1, f2]);
  const regenRate = state.hpRegen ? 25 : 0;
  const arena = ARENAS[state.arenaIdx];
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  const midY = (TOP_WALL_H + arenaH) * 0.5;

  state.p1 = new Fighter({
    slot: 1,
    meta: f1,
    image: state.images.get(f1.id),
    ultImage: state.ultImages.get(f1.id),
    x: arenaW * 0.5 - 280,
    y: midY,
    facing: 1,
    isAI: false,
    hpScale: state.hpScale,
    regenRate,
  });

  state.p2 = new Fighter({
    slot: 2,
    meta: f2,
    image: state.images.get(f2.id),
    ultImage: state.ultImages.get(f2.id),
    x: arenaW * 0.5 + 280,
    y: midY,
    facing: -1,
    isAI: state.mode === "ai",
    aiDiff: state.aiDiff,
    hpScale: state.hpScale,
    regenRate,
  });

  state.round = 1;
  state.p1Wins = 0;
  state.p2Wins = 0;
  state.paused = false;
  state.matchOver = false;
  $("#battle-modal").classList.add("hidden");
  $("#hud-p1-name").textContent = f1.name + (isNetMode() && net.role === "host" ? " (BẠN)" : "");
  $("#hud-p2-name").textContent =
    f2.name +
    (state.mode === "ai" ? " (AI)" : isNetMode() && net.role === "client" ? " (BẠN)" : "");
  $("#hud-p2-hint").textContent =
    state.mode === "ai" || state.mode === "training"
      ? "Chơi 1 mình: WASD/↑←↓→(Đi) • Space(Nhảy) Q(Đỡ) Shift(Lướt) • H(Đánh) J(Chiêu) K(35⚡) L(65⚡)"
      : isNetMode()
      ? `Chế độ ${state.mode.toUpperCase()} — WASD/↑←↓→ • Space(Nhảy) • Đánh: H J K L`
      : "P2: ↑←↓→(Đi) + K(Đánh) L(Chiêu) U(Xoáy 35⚡) I(Địa chấn 65⚡) /(Đỡ) R.Shift(Lướt)";

  const isSolo =
    state.mode === "ai" ||
    state.mode === "training" ||
    isNetMode();
  $("#hud-p1-sk1").textContent = isSolo ? "K Xoáy 35⚡" : "H Xoáy 35⚡";
  $("#hud-p1-sk2").textContent = isSolo ? "L Chấn 65⚡" : "J Chấn 65⚡";
  if ($("#hud-p1-sk3")) $("#hud-p1-sk3").textContent = isSolo ? "K+L Bí Kỹ 75⚡" : "H+J Bí Kỹ 75⚡";
  if ($("#hud-p2-sk3")) $("#hud-p2-sk3").textContent = "U+I Bí Kỹ 75⚡";
  hudLast.p1Hp = "";
  hudLast.p1En = "";
  hudLast.p1Combo = -1;
  hudLast.p2Hp = "";
  hudLast.p2En = "";
  hudLast.p2Combo = -1;
  hudLast.timer = "";

  showScreen("battle");
  startRound();
  audio.startBGM(ARENAS[state.arenaIdx].id);
}

function startRound() {
  const arena = ARENAS[state.arenaIdx];
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  const midY = (TOP_WALL_H + arenaH) * 0.5;
  state.p1.resetForRound(arenaW * 0.5 - 280, 1, midY);
  state.p2.resetForRound(arenaW * 0.5 + 280, -1, midY);
  state.p2.trainingBehavior = state.trainingBotMode;
  state.projectiles = [];
  resetMapObjects();
  vfx.clear();
  state.timer = state.maxTime > 0 ? state.maxTime : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = midY;
  state.camZoom = 1;

  $("#hud-round").textContent = state.mode === "training" ? "LUYỆN TẬP" : `ROUND ${state.round}`;
  renderRoundPips();
  showAnnouncer(state.mode === "training" ? "TRAINING!" : `ROUND ${state.round}`);
  audio.roundStart();
}

function renderRoundPips() {
  const render = (el, wins) => {
    el.innerHTML = "";
    if (state.mode === "training") return;
    for (let i = 0; i < 2; i++) {
      const pip = document.createElement("span");
      pip.className = "pip" + (i < wins ? " won" : "");
      el.appendChild(pip);
    }
  };
  render($("#hud-p1-pips"), state.p1Wins);
  render($("#hud-p2-pips"), state.p2Wins);
}

function togglePause(force) {
  state.paused = force !== undefined ? force : !state.paused;
  $("#modal-title").textContent = "TẠM DỪNG";
  $("#modal-sub").textContent = "Trận đấu đang tạm dừng";
  $("#btn-resume").classList.remove("hidden");
  $("#battle-modal").classList.toggle("hidden", !state.paused);
}

function endRound(winnerSlot, reason = "K.O.!") {
  state.roundPhase = "ko";
  state.phaseTimer = 2.4;

  if (winnerSlot === 1) {
    state.p1Wins += 1;
    state.p1.state = "victory";
    state.p1.stateTime = 0;
  } else if (winnerSlot === 2) {
    state.p2Wins += 1;
    state.p2.state = "victory";
    state.p2.stateTime = 0;
  }

  renderRoundPips();
  showAnnouncer(reason);
}

function finishMatch(winnerSlot) {
  state.matchOver = true;
  state.roundPhase = "over";
  audio.stopBGM();
  const winnerName =
    winnerSlot === 1
      ? `PLAYER 1 (${state.p1.meta.name})`
      : winnerSlot === 2
      ? `${state.mode === "ai" ? "AI" : "PLAYER 2"} (${state.p2.meta.name})`
      : "HÒA!";

  if (state.mode !== "training" && winnerSlot) {
    const winFighter = winnerSlot === 1 ? state.p1 : state.p2;
    const isHumanWin = winnerSlot === 1 || (winnerSlot === 2 && state.mode !== "ai");
    recordMatchResult({
      mode: state.mode,
      winnerName: winFighter.meta.name,
      fighterId: winFighter.meta.id,
      isHumanWin: state.mode === "ai" ? winnerSlot === 1 : isHumanWin,
    });
  }

  $("#modal-title").textContent = winnerSlot ? `${winnerName} CHIẾN THẮNG!` : "TRẬN ĐẤU HÒA!";
  $("#modal-sub").textContent = `Tỷ số: ${state.p1Wins} - ${state.p2Wins}`;
  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}

const NET_TICK_INTERVAL = 1 / 30;
let netStateTimer = 0;
let netInputTimer = 0;
let lastNetPhase = "";
let lastNetInputJson = "";

let hudCache = null;
const hudLast = {
  p1Hp: "", p1Max: 0, p1En: "", p1Combo: -1,
  p2Hp: "", p2Max: 0, p2En: "", p2Combo: -1,
  timer: "",
};

function getHudCache() {
  if (hudCache) return hudCache;
  hudCache = {
    1: {
      hp: $("#hud-p1-hp"),
      trail: $("#hud-p1-trail"),
      hpText: $("#hud-p1-hp-text"),
      en: $("#hud-p1-en"),
      enText: $("#hud-p1-en-text"),
      combo: $("#hud-p1-combo"),
      sk1: $("#hud-p1-sk1"),
      sk2: $("#hud-p1-sk2"),
      sk3: $("#hud-p1-sk3"),
      buff: $("#hud-p1-buff"),
    },
    2: {
      hp: $("#hud-p2-hp"),
      trail: $("#hud-p2-trail"),
      hpText: $("#hud-p2-hp-text"),
      en: $("#hud-p2-en"),
      enText: $("#hud-p2-en-text"),
      combo: $("#hud-p2-combo"),
      sk1: $("#hud-p2-sk1"),
      sk2: $("#hud-p2-sk2"),
      sk3: $("#hud-p2-sk3"),
      buff: $("#hud-p2-buff"),
    },
    timer: $("#hud-timer"),
    announcer: $("#announcer"),
  };
  return hudCache;
}

function updateHUD() {
  const hud = getHudCache();
  const syncPlayer = (slot, f, key) => {
    const els = hud[slot];
    const hpCeil = Math.ceil(f.hp);
    const hpKey = `${hpCeil}/${f.maxHp}`;
    if (hudLast[key + "Hp"] !== hpKey) {
      hudLast[key + "Hp"] = hpKey;
      const hpPct = `${Math.max(0, (f.hp / f.maxHp) * 100).toFixed(2)}%`;
      els.hp.style.width = hpPct;
      els.trail.style.width = hpPct;
      els.hpText.textContent = `${hpCeil} / ${f.maxHp}`;
    }

    const enFloor = Math.floor(f.energy);
    const enKey = `${enFloor}/${f.maxEnergy}`;
    if (hudLast[key + "En"] !== enKey) {
      hudLast[key + "En"] = enKey;
      els.en.style.width = `${Math.max(0, (f.energy / f.maxEnergy) * 100).toFixed(2)}%`;
      els.enText.textContent = `⚡ ${enFloor}`;
      els.sk1.classList.toggle("ready", enFloor >= 35);
      els.sk2.classList.toggle("ready", enFloor >= 65);
      els.sk3?.classList.toggle("ready", enFloor >= 75);
    }

    const buffLabel =
      f.awakenedTimer > 0
        ? "⚡ THỨC TỈNH"
        : f.powerBuffTimer > 0
        ? "🔥 +DMG"
        : f.speedBuffTimer > 0
        ? "💨 +SPD"
        : "";
    if (hudLast[key + "Buff"] !== buffLabel) {
      hudLast[key + "Buff"] = buffLabel;
      els.buff.classList.toggle("hidden", !buffLabel);
      if (buffLabel) els.buff.textContent = buffLabel;
    }

    if (hudLast[key + "Combo"] !== f.comboCount) {
      hudLast[key + "Combo"] = f.comboCount;
      if (f.comboCount >= 2) {
        els.combo.textContent = `${f.comboCount} HITS!`;
        els.combo.classList.remove("hidden");
      } else {
        els.combo.classList.add("hidden");
      }
    }
  };

  syncPlayer(1, state.p1, "p1");
  syncPlayer(2, state.p2, "p2");
  const timerStr =
    state.mode === "training" || state.maxTime === 0 ? "∞" : String(Math.ceil(state.timer));
  if (hudLast.timer !== timerStr) {
    hudLast.timer = timerStr;
    hud.timer.textContent = timerStr;
  }
}

function predictNetFighter(f, dt) {
  if (!f || f.state === "ko") return;
  f.animTime += dt;
  f.stateTime += dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
}

function updateBattle(dt) {
  if (state.paused) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);

  if (isNetMode() && net.role === "client") {
    const inp = readNetClientInput();
    const inpJson = JSON.stringify(inp);
    netInputTimer += dt;
    if (inpJson !== lastNetInputJson || netInputTimer >= NET_TICK_INTERVAL) {
      lastNetInputJson = inpJson;
      netInputTimer = 0;
      net.send({ type: "input", input: inp });
    }
    predictNetFighter(state.p1, dt);
    predictNetFighter(state.p2, dt);
    updateCamera(dt);
    updateHUD();
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return;
  }

  const arena = ARENAS[state.arenaIdx];
  const { p1, p2 } = state;

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    p1.update(dt, {}, p2, arena, vfx, state.projectiles, state.mode === "training", false);
    p2.update(dt, {}, p1, arena, vfx, state.projectiles, state.mode === "training", false);
  } else if (state.roundPhase === "fight") {
    const in1 = readPlayerInput(1);
    let in2 = {};
    if (isNetMode()) {
      in2 = state.remoteInput;
      state.remoteInput = {};
    } else if (state.mode !== "training") {
      in2 = readPlayerInput(2);
    }

    p1.update(dt, in1, p2, arena, vfx, state.projectiles, state.mode === "training");
    p2.update(dt, in2, p1, arena, vfx, state.projectiles, state.mode === "training");

    separateFighters(p1, p2, 52);
    checkHit(p1, p2, dt);
    checkHit(p2, p1, dt);
    updateProjectiles(dt, arena, (proj) => [proj.owner === p1 ? p2 : p1]);
    updateMapObjects(dt, arena, [p1, p2]);

    if (state.mode !== "training") {
      if (state.maxTime > 0) state.timer = Math.max(0, state.timer - dt);
      if (p1.hp <= 0 && p2.hp <= 0) endRound(0, "DOUBLE K.O.!");
      else if (p2.hp <= 0) endRound(1, "K.O.!");
      else if (p1.hp <= 0) endRound(2, "K.O.!");
      else if (state.maxTime > 0 && state.timer <= 0) {
        const w = p1.hp > p2.hp ? 1 : p2.hp > p1.hp ? 2 : 0;
        endRound(w, "HẾT GIỜ!");
      }
    }
  } else if (state.roundPhase === "ko") {
    p1.update(dt, {}, p2, arena, vfx, state.projectiles, false, false);
    p2.update(dt, {}, p1, arena, vfx, state.projectiles, false, false);
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      hideAnnouncer();
      if (state.p1Wins >= 2) finishMatch(1);
      else if (state.p2Wins >= 2) finishMatch(2);
      else {
        state.round += 1;
        startRound();
      }
    }
  }

  if (isNetMode() && net.role === "host") {
    const annEl = getHudCache().announcer;
    const annText = annEl.classList.contains("hidden") ? null : annEl.textContent;
    const phaseSig = `${state.roundPhase}:${annText || ""}:${state.p1Wins}:${state.p2Wins}`;
    netStateTimer += dt;
    if (netStateTimer >= NET_TICK_INTERVAL || phaseSig !== lastNetPhase) {
      netStateTimer = 0;
      lastNetPhase = phaseSig;
      net.send({
        type: "state",
        p1: serializeFighter(p1),
        p2: serializeFighter(p2),
        timer: state.timer,
        round: state.round,
        p1Wins: state.p1Wins,
        p2Wins: state.p2Wins,
        roundPhase: state.roundPhase,
        announcer: annText,
        winnerSlot: state.p1Wins >= 2 ? 1 : state.p2Wins >= 2 ? 2 : 0,
        projectiles: state.projectiles.map((pr) => ({
          x: Math.round(pr.x),
          y: Math.round(pr.y),
          radius: pr.radius,
          color: pr.color,
          ownerSlot: pr.owner === p1 ? 1 : 2,
        })),
      });
    }
  }

  updateCamera(dt);
  updateHUD();
}

function updateCamera(dt) {
  let list = [];
  if (state.mode === "br") {
    list = state.brFighters.filter((f) => !f.eliminated);
    if (list.length === 0) list = state.brFighters;
  } else if (state.mode === "boss" && state.bossEntity) {
    list = [...state.bossHeroes.filter((h) => !h.eliminated), state.bossEntity];
  } else if (state.p1 && state.p2) {
    list = [state.p1, state.p2];
  }
  if (list.length === 0) return;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const f of list) {
    if (f.x < minX) minX = f.x;
    if (f.x > maxX) maxX = f.x;
    if (f.y < minY) minY = f.y;
    if (f.y > maxY) maxY = f.y;
  }
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5 - 30;
  const span = Math.max(maxX - minX + 340, (maxY - minY + 260) * 1.55);
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  const minZoom = arenaW > 1800 ? 0.48 : state.mode === "br" ? 0.64 : 0.78;
  const targetZoom = Math.max(minZoom, Math.min(1.18, 980 / Math.max(520, span)));

  state.camX += (midX - state.camX) * Math.min(1, dt * 7);
  state.camY += (midY - state.camY) * Math.min(1, dt * 7);
  state.camZoom += (targetZoom - state.camZoom) * Math.min(1, dt * 5);
}

function renderBattle() {
  const cv = $("#game-canvas");
  if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) {
    cv.width = cv.clientWidth;
    cv.height = cv.clientHeight;
  }
  const ctx = cv.getContext("2d");
  const arena = ARENAS[state.arenaIdx];

  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save();

  const baseScale = Math.min(cv.width / 1200, cv.height / 680);
  const zoom = baseScale * state.camZoom;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;

  ctx.translate(cv.width / 2 + shakeX, cv.height / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.camX, -state.camY);

  arenaRenderer.draw(ctx, arena, state.camX, state.totalTime);
  drawMapObjects(ctx, arena, state.totalTime);

  const activeFighters =
    state.mode === "br"
      ? state.brFighters
      : state.mode === "boss" && state.bossEntity
      ? [...state.bossHeroes, state.bossEntity]
      : [state.p1, state.p2];

  // Y-sort props and fighters for true 2.5D top-down depth
  const renderList = [];
  const props = arena.props || [];
  for (let i = 0; i < props.length; i++) {
    if (state.destroyedProps?.has(i)) continue;
    const p = props[i];
    renderList.push({ sortY: p.y + p.h, type: "prop", prop: p });
  }
  for (const f of activeFighters) {
    if (f && f.pendingCutin) {
      state.secretCutin = { ...f.pendingCutin, timer: 1.25, maxTimer: 1.25 };
      f.pendingCutin = null;
    }
    if (f && !f.eliminated) {
      renderList.push({ sortY: f.y, type: "fighter", fighter: f });
    }
  }
  renderList.sort((a, b) => a.sortY - b.sortY);

  // Darken arena slightly when anyone unleashes a 32-frame Secret Skill
  if (activeFighters.some((f) => f && !f.eliminated && f.state === "secret")) {
    ctx.save();
    ctx.fillStyle = "rgba(3, 6, 18, 0.42)";
    ctx.fillRect(0, 0, getArenaWidth(arena), getArenaHeight(arena));
    ctx.restore();
  }

  for (const item of renderList) {
    if (item.type === "prop") {
      const p = item.prop;
      const pImg = arenaRenderer.getTile(p.tile);
      if (pImg) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pImg, p.x, p.y, p.w, p.h);
        ctx.restore();
      }
    } else {
      const f = item.fighter;
      f.draw(ctx);
      if (state.mode === "training" && state.showHitboxes) {
        f.drawDebugBoxes(ctx);
      }
    }
  }

  drawBrZone(ctx, arena);

  if (state.projectiles.length > 0) {
    const prevAlpha = ctx.globalAlpha;
    for (const proj of state.projectiles) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = prevAlpha;
  }

  vfx.draw(ctx);
  ctx.restore();

  drawBattleRadar(ctx, cv.width, cv.height, arena, activeFighters);

  // Secret Skill cinematic cut-in banner
  if (state.secretCutin) {
    const c = state.secretCutin;
    const t = Math.max(0, c.timer / c.maxTimer);
    const slide = Math.min(1, (1 - t) * 6);
    const alpha = Math.min(1, t * 3.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = Math.min(460, cv.width * 0.62);
    const bh = 62;
    const bx = (cv.width - bw) * 0.5 - (1 - slide) * 140;
    const by = cv.height * 0.22;
    ctx.fillStyle = "rgba(7, 10, 24, 0.88)";
    ctx.strokeStyle = c.accent || "#fde047";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "800 12px Inter, sans-serif";
    ctx.fillStyle = c.accent || "#fde047";
    ctx.fillText(`🌟 TUYỆT KỸ TỔ HỢP • ${c.name.toUpperCase()}`, bx + bw * 0.5, by + 22);
    ctx.font = "900 18px Inter, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(c.skillName, bx + bw * 0.5, by + 46);
    ctx.restore();
  }
}

let lastTime = performance.now();
function loop(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.totalTime += rawDt;
  if (state.secretCutin) {
    state.secretCutin.timer -= rawDt;
    if (state.secretCutin.timer <= 0) state.secretCutin = null;
  }

  if (state.screen === "select") {
    renderSelectPreviews();
  } else if (state.screen === "battle") {
    let localFighter = null;
    if (state.mode === "br" && state.brFighters.length > 0) {
      updateBattleRoyale(rawDt, updateCamera);
      renderBattle();
      localFighter =
        state.brFighters.find((f) =>
          state.brOnline ? f.peerId === net.myPeerId : !f.isAI && f.slot === 1
        ) || state.brFighters[0];
    } else if (state.mode === "boss" && state.bossEntity) {
      updateBossRaid(rawDt, updateCamera);
      renderBattle();
      localFighter = state.bossHeroes[0] || null;
    } else if (state.p1 && state.p2) {
      updateBattle(rawDt);
      renderBattle();
      localFighter = isNetMode() && net.role === "client" ? state.p2 : state.p1;
    }
    updateTouchControlsHUD(localFighter);
  }

  keysPressed.clear();
  clearTouchPressed();
  requestAnimationFrame(loop);
}

setupInput({
  onTogglePause: () => togglePause(),
  onStartMatch: triggerStartMatch,
  onToggleSecretRoster: () => toggleTaimaninRoster(),
  onOpenCheatModal: () => openCheatModal(),
});
setupTouchControls();
setupUI();
loadRoster().then(() => {
  requestAnimationFrame(loop);
});

if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:") && !window.Capacitor) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
