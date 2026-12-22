import { ARENAS, FLOOR_Y, getArenaWidth } from "./arenas.js";
import { audio } from "./audio.js";
import { checkHit, separateFighters, updateProjectiles } from "./combat.js";
import { Fighter } from "./fighter.js";
import { keysPressed, readNetClientInput, readPlayerInput, setupInput } from "./input.js";
import { openLobby, serializeFighter, setupLobbyUI } from "./lobby.js";
import { startBattleRoyale, updateBattleRoyale } from "./modes/battleRoyale.js";
import { startBossRaid, updateBossRaid } from "./modes/bossRaid.js";
import {
  enterSelectScreen,
  loadRoster,
  renderSelectPreviews,
  setPickTarget,
  updateRosterSelectionUI,
} from "./select.js";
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
} from "./state.js";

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
  });

  bindSingleActiveGroup(".br-cnt-btn[data-brcnt]", (btn) => {
    state.brCount = Number(btn.dataset.brcnt);
  });

  bindSingleActiveGroup(".diff-btn", (btn) => {
    state.aiDiff = btn.dataset.diff;
  });

  bindSingleActiveGroup(".hp-btn", (btn) => {
    state.hpScale = Number(btn.dataset.hpscale);
  });

  bindSingleActiveGroup(".time-btn", (btn) => {
    state.maxTime = Number(btn.dataset.time);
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
      if (!state.matchOver) togglePause();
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
    net.disconnect();
    $("#battle-modal").classList.add("hidden");
    showScreen("menu");
  });

  setupLobbyUI({
    onStartMatch: startMatch,
    onTriggerStartMatch: triggerStartMatch,
    onRenderRoundPips: renderRoundPips,
    onFinishMatch: finishMatch,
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
    });
  }
  startMatch();
}

function startMatch() {
  $("#br-leaderboard").classList.add("hidden");
  $("#modal-card").classList.remove("wide");

  const isBR = state.mode === "br";
  const isBoss = state.mode === "boss";
  $("#hud-1v1").classList.toggle("hidden", isBR || isBoss);
  $("#hud-br").classList.toggle("hidden", !isBR);
  $("#hud-boss").classList.toggle("hidden", !isBoss);

  if (isBR) return startBattleRoyale();
  if (isBoss) return startBossRaid();

  const f1 = state.roster[state.p1Idx];
  const f2 = state.roster[state.p2Idx];
  const regenRate = state.hpRegen ? 25 : 0;
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);

  state.p1 = new Fighter({
    slot: 1,
    meta: f1,
    image: state.images.get(f1.id),
    x: arenaW * 0.5 - 300,
    facing: 1,
    isAI: false,
    hpScale: state.hpScale,
    regenRate,
  });

  state.p2 = new Fighter({
    slot: 2,
    meta: f2,
    image: state.images.get(f2.id),
    x: arenaW * 0.5 + 300,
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
    state.mode === "ai"
      ? "Chế độ 1P VS AI — Bấm ESC để tạm dừng"
      : isNetMode()
      ? `Chế độ ${state.mode.toUpperCase()} — Bạn có thể dùng WASD+FGHJ hoặc Mũi tên+KLUI`
      : "P2: Mũi tên + K(Đánh) L(Chiêu) U(Xoáy 35⚡) I(Địa chấn 65⚡) ↓(Đỡ) /(Lướt)";

  showScreen("battle");
  startRound();
}

function startRound() {
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  state.p1.resetForRound(arenaW * 0.5 - 300, 1);
  state.p2.resetForRound(arenaW * 0.5 + 300, -1);
  state.projectiles = [];
  vfx.clear();
  state.timer = state.maxTime > 0 ? state.maxTime : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = FLOOR_Y - 120;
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
  const winnerName =
    winnerSlot === 1
      ? `PLAYER 1 (${state.p1.meta.name})`
      : winnerSlot === 2
      ? `${state.mode === "ai" ? "AI" : "PLAYER 2"} (${state.p2.meta.name})`
      : "HÒA!";

  $("#modal-title").textContent = winnerSlot ? `${winnerName} CHIẾN THẮNG!` : "TRẬN ĐẤU HÒA!";
  $("#modal-sub").textContent = `Tỷ số: ${state.p1Wins} - ${state.p2Wins}`;
  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}

function updateHUD() {
  const syncPlayer = (slot, f) => {
    const hpPct = Math.max(0, (f.hp / f.maxHp) * 100);
    $(`#hud-p${slot}-hp`).style.width = `${hpPct}%`;
    $(`#hud-p${slot}-trail`).style.width = `${hpPct}%`;
    $(`#hud-p${slot}-hp-text`).textContent = `${Math.ceil(f.hp)} / ${f.maxHp}`;

    const enPct = Math.max(0, (f.energy / f.maxEnergy) * 100);
    $(`#hud-p${slot}-en`).style.width = `${enPct}%`;
    $(`#hud-p${slot}-en-text`).textContent = `⚡ ${Math.floor(f.energy)}`;

    const comboEl = $(`#hud-p${slot}-combo`);
    if (f.comboCount >= 2) {
      comboEl.textContent = `${f.comboCount} HITS!`;
      comboEl.classList.remove("hidden");
    } else {
      comboEl.classList.add("hidden");
    }
  };

  syncPlayer(1, state.p1);
  syncPlayer(2, state.p2);
  $("#hud-timer").textContent =
    state.mode === "training" || state.maxTime === 0 ? "∞" : Math.ceil(state.timer);
}

function updateBattle(dt) {
  if (state.paused) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);

  if (isNetMode() && net.role === "client") {
    net.send({ type: "input", input: readNetClientInput() });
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
    p1.update(dt, {}, p2, arena, vfx, state.projectiles, state.mode === "training");
    p2.update(dt, {}, p1, arena, vfx, state.projectiles, state.mode === "training");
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

    separateFighters(p1, p2, 52, 90);
    checkHit(p1, p2, dt);
    checkHit(p2, p1, dt);
    updateProjectiles(dt, arena, (proj) => [proj.owner === p1 ? p2 : p1]);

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
    p1.update(dt, {}, p2, arena, vfx, state.projectiles, false);
    p2.update(dt, {}, p1, arena, vfx, state.projectiles, false);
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
    const annEl = $("#announcer");
    net.send({
      type: "state",
      p1: serializeFighter(p1),
      p2: serializeFighter(p2),
      timer: state.timer,
      round: state.round,
      p1Wins: state.p1Wins,
      p2Wins: state.p2Wins,
      roundPhase: state.roundPhase,
      announcer: annEl.classList.contains("hidden") ? null : annEl.textContent,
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

  let minX = Infinity, maxX = -Infinity, sumY = 0;
  for (const f of list) {
    if (f.x < minX) minX = f.x;
    if (f.x > maxX) maxX = f.x;
    sumY += f.y;
  }
  const midX = (minX + maxX) * 0.5;
  const midY = Math.min(FLOOR_Y - 125, sumY / list.length - 85);
  const span = maxX - minX;
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  const minZoom = arenaW > 1800 ? 0.50 : state.mode === "br" ? 0.68 : 0.82;
  const targetZoom = Math.max(minZoom, Math.min(1.22, 940 / Math.max(460, span + 300)));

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

  if (state.mode === "br") {
    for (const f of state.brFighters) f.draw(ctx);
  } else if (state.mode === "boss" && state.bossEntity) {
    for (const h of state.bossHeroes) h.draw(ctx);
    state.bossEntity.draw(ctx);
  } else {
    state.p1.draw(ctx);
    state.p2.draw(ctx);
  }

  for (const proj of state.projectiles) {
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.shadowColor = proj.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  vfx.draw(ctx);
  ctx.restore();
}

let lastTime = performance.now();
function loop(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.totalTime += rawDt;

  if (state.screen === "select") {
    renderSelectPreviews();
  } else if (state.screen === "battle") {
    if (state.mode === "br" && state.brFighters.length > 0) {
      updateBattleRoyale(rawDt, updateCamera);
      renderBattle();
    } else if (state.mode === "boss" && state.bossEntity) {
      updateBossRaid(rawDt, updateCamera);
      renderBattle();
    } else if (state.p1 && state.p2) {
      updateBattle(rawDt);
      renderBattle();
    }
  }

  keysPressed.clear();
  requestAnimationFrame(loop);
}

setupInput({
  onTogglePause: () => togglePause(),
  onStartMatch: triggerStartMatch,
});
setupUI();
loadRoster().then(() => {
  requestAnimationFrame(loop);
});
