import { ARENAS, TOP_WALL_H, getArenaHeight, getArenaWidth } from "../engine/arenas.js";
import { audio } from "../core/audio.js";
import { checkHit, separateFighters, updateProjectiles } from "../engine/combat.js";
import { Fighter } from "../entities/fighter.js";
import { readNetClientInput, readPlayerInput } from "../input/input.js";
import { applyFighterSnap, serializeFighter } from "../ui/lobby.js";
import { ensureFightersLoaded } from "../ui/select.js";
import { resetMapObjects, updateBrZone, updateMapObjects } from "../engine/mapObjects.js";
import { $, arenaRenderer, hideAnnouncer, net, showAnnouncer, showScreen, state, vfx } from "../core/state.js";
import { recordMatchResult } from "../core/storage.js";

let brNetStateTimer = 0;
let brNetInputTimer = 0;
let lastBrInputJson = "";

export async function startBattleRoyale() {
  state.brFighters = [];
  state.projectiles = [];
  resetMapObjects();
  vfx.clear();

  const humanEntries = state.brOnline
    ? Object.values(state.brMembers).sort((a, b) => a.peerId - b.peerId)
    : [];
  const total = state.brOnline ? Math.max(state.brCount, humanEntries.length) : state.brCount;
  const used = new Set(
    state.brOnline ? humanEntries.map((m) => m.fighterIdx ?? 0) : [state.p1Idx]
  );
  if (!state.brOnline && state.brTwoPlayers) used.add(state.p2Idx);

  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  const arenaH = getArenaHeight(ARENAS[state.arenaIdx]);
  const cx = arenaW * 0.5;
  const cy = (TOP_WALL_H + arenaH) * 0.5;
  const rx = arenaW * 0.36;
  const ry = (arenaH - TOP_WALL_H) * 0.34;

  const specs = [];
  for (let i = 0; i < total; i++) {
    const ang = (i / Math.max(1, total)) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(ang) * rx);
    const y = Math.round(cy + Math.sin(ang) * ry);
    const facing = x <= cx ? 1 : -1;
    let idx;
    let isAI = true;
    let label = `BOT ${i + 1}`;
    let peerId = null;

    if (state.brOnline) {
      if (i < humanEntries.length) {
        const m = humanEntries[i];
        idx = m.fighterIdx ?? 0;
        isAI = false;
        peerId = m.peerId;
        label = m.peerId === net.peerId ? `P${m.peerId} (BẠN)` : `P${m.peerId}`;
      } else {
        idx = pool.length ? pool.pop() : Math.floor(Math.random() * state.roster.length);
        label = `AI ${i - humanEntries.length + 1}`;
      }
    } else if (i === 0) {
      idx = state.p1Idx;
      isAI = false;
      label = "P1";
    } else if (i === 1 && state.brTwoPlayers) {
      idx = state.p2Idx;
      isAI = false;
      label = "P2";
    } else {
      idx = pool.length ? pool.pop() : Math.floor(Math.random() * state.roster.length);
      label = `AI ${state.brTwoPlayers ? i - 1 : i}`;
    }

    specs.push({ slot: i + 1, meta: state.roster[idx], x, y, facing, isAI, label, peerId });
  }

  await ensureFightersLoaded(specs.map((s) => s.meta));

  for (const s of specs) {
    const fighter = new Fighter({
      slot: s.slot,
      meta: s.meta,
      image: state.images.get(s.meta.id),
      ultImage: state.ultImages.get(s.meta.id),
      x: s.x,
      y: s.y,
      facing: s.facing,
      isAI: s.isAI,
      aiDiff: state.aiDiff,
      label: s.label,
      hpScale: state.hpScale,
      regenRate: state.hpRegen ? 25 : 0,
    });
    fighter.peerId = s.peerId;
    state.brFighters.push(fighter);
  }

  state.paused = false;
  state.matchOver = false;
  state.brElapsed = 0;
  state.timer = state.maxTime > 0 ? state.maxTime : state.brSubMode === "infinite" ? 90 : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = arenaH / 2;
  state.camZoom = arenaW > 1800 ? 0.58 : 0.78;

  $("#battle-modal").classList.add("hidden");
  $("#br-mode-badge").textContent =
    state.brSubMode === "one-life" ? "SINH TỒN • CHẾT 1 LẦN" : "VÔ HẠN MẠNG • ĐẾN CUỐI GIỜ";
  $("#hud-p2-hint").textContent = state.brTwoPlayers && !state.brOnline
    ? "P1: WASD+Space+FGHJ • P2: ↑←↓→+Num0+KLUI • Chúc sống sót!"
    : "Chơi 1 mình: WASD/↑←↓→(Đi) • Space(Nhảy) Q(Đỡ) Shift(Lướt) • H(Đánh) J(Chiêu) K(35⚡) L(65⚡)";

  const strip = $("#br-roster-strip");
  strip.innerHTML = "";
  state.brHudCards = state.brFighters.map((f, idx) => {
    const card = document.createElement("div");
    card.className = "br-mini-card" + (!f.isAI ? " is-human" : "");
    card.id = `br-card-${idx}`;
    card.innerHTML = `
      <div class="br-mini-top">
        <span class="br-mini-name">${f.label}: ${f.meta.name}</span>
        <span id="br-card-status-${idx}">100%</span>
      </div>
      <div class="br-mini-hp-outer"><div class="br-mini-hp-fill" id="br-card-hp-${idx}" style="width:100%"></div></div>
      <div class="br-mini-stats">
        <span id="br-card-k-${idx}">⚔️ 0</span>
        <span id="br-card-d-${idx}">☠️ 0</span>
      </div>
    `;
    strip.appendChild(card);
    return {
      card,
      status: card.querySelector(`#br-card-status-${idx}`),
      hp: card.querySelector(`#br-card-hp-${idx}`),
      k: card.querySelector(`#br-card-k-${idx}`),
      d: card.querySelector(`#br-card-d-${idx}`),
      lastPct: 100,
      lastDead: false,
      lastK: 0,
      lastD: 0,
    };
  });
  state.brHudAliveEl = $("#br-alive-badge");
  state.brHudTimerEl = $("#br-timer");
  state.brLastAlive = -1;
  state.brLastTimer = "";

  showScreen("battle");
  showAnnouncer(state.brSubMode === "one-life" ? "SINH TỒN!" : "BATTLE ROYALE!");
  audio.roundStart();
  audio.startBGM(ARENAS[state.arenaIdx].id);
}

export function updateBattleRoyale(dt, updateCamera) {
  if (state.paused) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);
  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return;
  }

  const arena = ARENAS[state.arenaIdx];
  const fighters = state.brFighters;

  if (state.brOnline && net.role === "client") {
    const inp = readNetClientInput();
    const inpJson = JSON.stringify(inp);
    brNetInputTimer += dt;
    if (inpJson !== lastBrInputJson || brNetInputTimer >= 1 / 30) {
      lastBrInputJson = inpJson;
      brNetInputTimer = 0;
      net.send({ type: "br_input", peerId: net.peerId, input: inp }, 1);
    }
    for (const f of fighters) {
      if (!f.eliminated && f.state !== "ko") {
        f.animTime += dt;
        f.stateTime += dt;
        f.x += f.vx * dt;
      }
    }
    updateCamera(dt);
    updateBattleRoyaleHUD();
    return;
  }

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    for (const f of fighters) f.update(dt, {}, fighters, arena, vfx, state.projectiles, false, false);
  } else if (state.roundPhase === "fight") {
    state.brElapsed += dt;
    const hasTimer = state.maxTime > 0 || state.brSubMode === "infinite";
    if (hasTimer) state.timer = Math.max(0, state.timer - dt);

    for (const f of fighters) {
      if (f.eliminated) continue;
      if (f.state === "ko") {
        f.update(dt, {}, fighters, arena, vfx, state.projectiles, false);
        f.respawnTimer += dt;
        if (state.brSubMode === "one-life") {
          if (f.respawnTimer >= 0.75) {
            f.eliminated = true;
            showAnnouncer(`${f.label} (${f.meta.name}) BỊ LOẠI!`);
            setTimeout(() => {
              if (state.roundPhase === "fight") hideAnnouncer();
            }, 1100);
          }
        } else if (f.respawnTimer >= 1.6) {
          f.respawnTimer = 0;
          const arenaH = getArenaHeight(arena);
          f.respawn(
            140 + Math.random() * (getArenaWidth(arena) - 280),
            TOP_WALL_H + 80 + Math.random() * (arenaH - TOP_WALL_H - 160)
          );
          vfx.spawnRing(f.x, f.y - 40, f.meta.accent, 85, 0.3);
        }
        continue;
      }

      f.survivalTime += dt;
      let inp = {};
      if (!f.isAI) {
        if (state.brOnline) {
          if (f.peerId === 1) inp = readPlayerInput(1);
          else {
            inp = state.brRemoteInputs[f.peerId] || {};
            state.brRemoteInputs[f.peerId] = {};
          }
        } else {
          inp = readPlayerInput(f.slot);
        }
      }
      f.update(dt, inp, fighters, arena, vfx, state.projectiles, false);
    }

    for (let i = 0; i < fighters.length; i++) {
      const a = fighters[i];
      if (a.eliminated || a.state === "ko") continue;
      for (let j = 0; j < fighters.length; j++) {
        if (i === j) continue;
        const b = fighters[j];
        if (b.eliminated || b.state === "ko") continue;
        if (i < j) separateFighters(a, b, 48);
        checkHit(a, b, dt);
      }
    }

    updateProjectiles(dt, arena, () => fighters);
    updateMapObjects(dt, arena, fighters);
    updateBrZone(dt, arena, fighters);

    if (state.brSubMode === "one-life" && fighters.filter((f) => !f.eliminated).length <= 1) {
      finishBattleRoyale();
    } else if ((state.maxTime > 0 || state.brSubMode === "infinite") && state.timer <= 0) {
      finishBattleRoyale();
    }
  }

  if (state.brOnline && net.role === "host") {
    brNetStateTimer += dt;
    if (brNetStateTimer >= 1 / 30 || state.matchOver) {
      brNetStateTimer = 0;
      const annEl = $("#announcer");
      net.send({
        type: "br_state",
        timer: state.timer,
        roundPhase: state.roundPhase,
        announcer: annEl.classList.contains("hidden") ? null : annEl.textContent,
        fighters: fighters.map((f) => ({
          ...serializeFighter(f),
          kills: f.kills,
          deaths: f.deaths,
          damageDealt: Math.round(f.damageDealt),
          survivalTime: Math.round(f.survivalTime * 10) / 10,
          eliminated: f.eliminated,
        })),
        projectiles: state.projectiles.map((pr) => ({
          x: Math.round(pr.x),
          y: Math.round(pr.y),
          radius: pr.radius,
          color: pr.color,
          ownerSlot: pr.owner ? pr.owner.slot : 1,
        })),
        powerups: (state.powerups || []).map((p) => ({
          x: Math.round(p.x),
          y: Math.round(p.y),
          z: Math.round(p.z || 0),
          kind: p.kind,
          color: p.color,
          icon: p.icon,
          label: p.label,
          bob: p.bob,
        })),
        brZone: state.brZone
          ? {
              active: state.brZone.active,
              cx: Math.round(state.brZone.cx),
              cy: Math.round(state.brZone.cy),
              radius: Math.round(state.brZone.radius),
            }
          : null,
      });
    }
  }

  updateCamera(dt);
  updateBattleRoyaleHUD();
}

export function applyBrState(data) {
  if (!data || !state.brFighters.length) return;
  state.timer = data.timer;
  state.roundPhase = data.roundPhase;
  (data.fighters || []).forEach((snap, idx) => {
    const f = state.brFighters[idx];
    if (!f) return;
    applyFighterSnap(f, snap);
    f.kills = snap.kills;
    f.deaths = snap.deaths;
    f.damageDealt = snap.damageDealt;
    f.survivalTime = snap.survivalTime;
    f.eliminated = snap.eliminated;
  });
  state.projectiles = (data.projectiles || []).map((pr) => ({
    ...pr,
    owner: state.brFighters[pr.ownerSlot - 1] || state.brFighters[0],
  }));
  state.powerups = data.powerups || [];
  if (data.brZone !== undefined) state.brZone = data.brZone;
  if (data.announcer) showAnnouncer(data.announcer);
  else hideAnnouncer();
  if (data.roundPhase === "over" && !state.matchOver) {
    finishBattleRoyale();
  }
}

function updateBattleRoyaleHUD() {
  const fighters = state.brFighters;
  const aliveCount = fighters.filter((f) => !f.eliminated).length;
  if (state.brLastAlive !== aliveCount && state.brHudAliveEl) {
    state.brLastAlive = aliveCount;
    state.brHudAliveEl.textContent = `Còn sống: ${aliveCount}/${fighters.length}`;
  }
  const timerStr =
    state.maxTime === 0 && state.brSubMode === "one-life" ? "∞" : String(Math.ceil(state.timer));
  if (state.brLastTimer !== timerStr && state.brHudTimerEl) {
    state.brLastTimer = timerStr;
    state.brHudTimerEl.textContent = timerStr;
  }

  const cards = state.brHudCards || [];
  for (let idx = 0; idx < fighters.length; idx++) {
    const f = fighters[idx];
    const c = cards[idx];
    if (!c) continue;
    if (c.lastDead !== f.eliminated) {
      c.lastDead = f.eliminated;
      c.card.classList.toggle("dead", f.eliminated);
    }
    const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
    if (c.lastPct !== pct || f.eliminated !== c.lastDeadStatus) {
      c.lastPct = pct;
      c.lastDeadStatus = f.eliminated;
      c.hp.style.width = `${pct}%`;
      c.status.textContent = f.eliminated ? "LOẠI" : `${pct}%`;
    }
    if (c.lastK !== f.kills) {
      c.lastK = f.kills;
      c.k.textContent = `⚔️ ${f.kills}`;
    }
    if (c.lastD !== f.deaths) {
      c.lastD = f.deaths;
      c.d.textContent = `☠️ ${f.deaths}`;
    }
  }
}

function finishBattleRoyale() {
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();
  audio.stopBGM();

  const sorted = [...state.brFighters].sort((a, b) => {
    if (state.brSubMode === "one-life") {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (!a.eliminated && !b.eliminated && b.hp !== a.hp) return b.hp - a.hp;
      if (Math.abs(b.survivalTime - a.survivalTime) > 0.05) return b.survivalTime - a.survivalTime;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.damageDealt - a.damageDealt;
    }
    if (a.deaths !== b.deaths) return a.deaths - b.deaths;
    if (b.kills !== a.kills) return b.kills - a.kills;
    return b.damageDealt - a.damageDealt;
  });

  const winner = sorted[0];
  recordMatchResult({
    mode: "br",
    winnerName: `${winner.label} (${winner.meta.name})`,
    fighterId: !winner.isAI ? winner.meta.id : null,
    isHumanWin: !winner.isAI,
  });
  $("#modal-card").classList.add("wide");
  $("#modal-title").textContent = `🏆 ${winner.label} (${winner.meta.name}) HẠNG 1!`;
  $("#modal-sub").textContent =
    state.brSubMode === "one-life"
      ? "Xếp hạng theo thời gian sống sót lâu nhất"
      : "Xếp hạng theo số mạng chết ít nhất đến cuối giờ";

  const lb = $("#br-leaderboard");
  lb.classList.remove("hidden");
  lb.innerHTML = `
    <div class="br-lb-row head">
      <span>Hạng</span><span>Đấu sĩ</span><span>Chết</span><span>Hạ gục</span><span>Sống sót</span><span>Sát thương</span>
    </div>
  `;

  const medals = ["🥇", "🥈", "🥉"];
  sorted.forEach((f, idx) => {
    const row = document.createElement("div");
    row.className = "br-lb-row" + (idx === 0 ? " rank-1" : "") + (!f.isAI ? " is-human" : "");
    row.innerHTML = `
      <strong>${medals[idx] || `#${idx + 1}`}</strong>
      <span><b>${f.label}</b> — ${f.meta.name}</span>
      <span>☠️ ${f.deaths}</span>
      <span>⚔️ ${f.kills}</span>
      <span>${f.survivalTime.toFixed(1)}s</span>
      <span>${Math.round(f.damageDealt)}</span>
    `;
    lb.appendChild(row);
  });

  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}
