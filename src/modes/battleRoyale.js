import { ARENAS, FLOOR_Y, getArenaWidth } from "../arenas.js";
import { audio } from "../audio.js";
import { checkHit, separateFighters, updateProjectiles } from "../combat.js";
import { Fighter } from "../fighter.js";
import { readPlayerInput } from "../input.js";
import { $, arenaRenderer, hideAnnouncer, showAnnouncer, showScreen, state, vfx } from "../state.js";

export function startBattleRoyale() {
  state.brFighters = [];
  state.projectiles = [];
  vfx.clear();

  const total = state.brCount;
  const used = new Set([state.p1Idx]);
  if (state.brTwoPlayers) used.add(state.p2Idx);

  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  for (let i = 0; i < total; i++) {
    const x = 140 + ((arenaW - 280) * i) / Math.max(1, total - 1);
    const facing = x < arenaW / 2 ? 1 : -1;
    let idx;
    let isAI = true;
    let label = `BOT ${i + 1}`;
    if (i === 0) {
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

    const meta = state.roster[idx];
    state.brFighters.push(
      new Fighter({
        slot: i + 1,
        meta,
        image: state.images.get(meta.id),
        x,
        facing,
        isAI,
        aiDiff: state.aiDiff,
        label,
        hpScale: state.hpScale,
        regenRate: state.hpRegen ? 25 : 0,
      })
    );
  }

  state.paused = false;
  state.matchOver = false;
  state.brElapsed = 0;
  state.timer = state.maxTime > 0 ? state.maxTime : state.brSubMode === "infinite" ? 90 : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = FLOOR_Y - 140;
  state.camZoom = arenaW > 1800 ? 0.58 : 0.78;

  $("#battle-modal").classList.add("hidden");
  $("#br-mode-badge").textContent =
    state.brSubMode === "one-life" ? "SINH TỒN • CHẾT 1 LẦN" : "VÔ HẠN MẠNG • ĐẾN CUỐI GIỜ";
  $("#hud-p2-hint").textContent = state.brTwoPlayers
    ? "P1: WASD+FGHJ • P2: Mũi tên+KLUI • Chúc sống sót!"
    : "P1: WASD + F(Đánh) G(Chiêu) H(Xoáy 35⚡) J(Địa chấn 65⚡) S(Đỡ) Shift(Lướt)";

  const strip = $("#br-roster-strip");
  strip.innerHTML = "";
  state.brFighters.forEach((f, idx) => {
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
  });

  showScreen("battle");
  showAnnouncer(state.brSubMode === "one-life" ? "SINH TỒN!" : "BATTLE ROYALE!");
  audio.roundStart();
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

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    for (const f of fighters) f.update(dt, {}, fighters, arena, vfx, state.projectiles, false);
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
          f.respawn(140 + Math.random() * (getArenaWidth(arena) - 280));
          vfx.spawnRing(f.x, f.y - 40, f.meta.accent, 85, 0.3);
        }
        continue;
      }

      f.survivalTime += dt;
      const inp = !f.isAI ? readPlayerInput(f.slot) : {};
      f.update(dt, inp, fighters, arena, vfx, state.projectiles, false);
    }

    for (let i = 0; i < fighters.length; i++) {
      const a = fighters[i];
      if (a.eliminated || a.state === "ko") continue;
      for (let j = 0; j < fighters.length; j++) {
        if (i === j) continue;
        const b = fighters[j];
        if (b.eliminated || b.state === "ko") continue;
        if (i < j) separateFighters(a, b, 48, 85);
        checkHit(a, b, dt);
      }
    }

    updateProjectiles(dt, arena, () => fighters);

    if (state.brSubMode === "one-life" && fighters.filter((f) => !f.eliminated).length <= 1) {
      finishBattleRoyale();
    } else if ((state.maxTime > 0 || state.brSubMode === "infinite") && state.timer <= 0) {
      finishBattleRoyale();
    }
  }

  updateCamera(dt);
  updateBattleRoyaleHUD();
}

function updateBattleRoyaleHUD() {
  const fighters = state.brFighters;
  const aliveCount = fighters.filter((f) => !f.eliminated).length;
  $("#br-alive-badge").textContent = `Còn sống: ${aliveCount}/${fighters.length}`;
  $("#br-timer").textContent =
    state.maxTime === 0 && state.brSubMode === "one-life" ? "∞" : Math.ceil(state.timer);

  fighters.forEach((f, idx) => {
    const card = $(`#br-card-${idx}`);
    if (!card) return;
    card.classList.toggle("dead", f.eliminated);
    const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
    $(`#br-card-hp-${idx}`).style.width = `${pct}%`;
    $(`#br-card-status-${idx}`).textContent = f.eliminated ? "LOẠI" : `${pct}%`;
    $(`#br-card-k-${idx}`).textContent = `⚔️ ${f.kills}`;
    $(`#br-card-d-${idx}`).textContent = `☠️ ${f.deaths}`;
  });
}

function finishBattleRoyale() {
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();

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
