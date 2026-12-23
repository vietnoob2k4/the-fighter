import { ARENAS, TOP_WALL_H, getArenaHeight, getArenaWidth } from "../engine/arenas.js";
import { audio } from "../core/audio.js";
import { checkHit, updateProjectiles } from "../engine/combat.js";
import { Fighter } from "../entities/fighter.js";
import { readPlayerInput } from "../input/input.js";
import { resetMapObjects, updateMapObjects } from "../engine/mapObjects.js";
import { ensureFightersLoaded } from "../ui/select.js";
import { $, arenaRenderer, hideAnnouncer, showAnnouncer, showScreen, state, vfx } from "../core/state.js";
import { recordMatchResult } from "../core/storage.js";

export async function startBossRaid() {
  if (!state.bossMeta) return;
  state.bossHeroes = [];
  state.projectiles = [];
  state.bossElapsed = 0;
  resetMapObjects();
  vfx.clear();

  const regenRate = state.hpRegen ? 25 : 0;
  const arena = ARENAS[state.arenaIdx];
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  const midY = (TOP_WALL_H + arenaH) * 0.5;

  const f1 = state.roster[state.p1Idx];
  const f2 = state.bossCoop ? state.roster[state.p2Idx] : null;
  const used = new Set([state.p1Idx]);
  if (state.bossCoop) used.add(state.p2Idx);
  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  const allyMetas = [];
  for (let a = 0; a < state.bossAiAllies; a++) {
    const idx = pool.length
      ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      : Math.floor(Math.random() * state.roster.length);
    allyMetas.push(state.roster[idx]);
  }

  await ensureFightersLoaded([f1, f2, state.bossMeta, ...allyMetas]);

  state.bossHeroes.push(
    new Fighter({
      slot: 1,
      meta: f1,
      image: state.images.get(f1.id),
      ultImage: state.ultImages.get(f1.id),
      x: 240,
      y: midY - 60,
      facing: 1,
      isAI: false,
      label: "P1",
      team: 1,
      lives: 3,
      hpScale: state.hpScale,
      regenRate,
    })
  );

  if (f2) {
    state.bossHeroes.push(
      new Fighter({
        slot: 2,
        meta: f2,
        image: state.images.get(f2.id),
        ultImage: state.ultImages.get(f2.id),
        x: 340,
        y: midY + 60,
        facing: 1,
        isAI: false,
        label: "P2",
        team: 1,
        lives: 3,
        hpScale: state.hpScale,
        regenRate,
      })
    );
  }

  allyMetas.forEach((meta, a) => {
    state.bossHeroes.push(
      new Fighter({
        slot: state.bossHeroes.length + 1,
        meta,
        image: state.images.get(meta.id),
        ultImage: state.ultImages.get(meta.id),
        x: 180 + a * 110,
        y: midY + (a % 2 === 0 ? -110 : 110),
        facing: 1,
        isAI: true,
        aiDiff: state.aiDiff,
        label: `ĐỒNG ĐỘI ${a + 1}`,
        team: 1,
        lives: 2,
        hpScale: state.hpScale,
        regenRate,
      })
    );
  });

  const bossScale = state.hpScale * (1 + (state.bossHeroes.length - 1) * 0.45);
  state.bossEntity = new Fighter({
    slot: 99,
    meta: state.bossMeta,
    image: state.images.get(state.bossMeta.id),
    ultImage: state.ultImages.get(state.bossMeta.id),
    x: arenaW - 280,
    y: midY,
    facing: -1,
    isAI: true,
    aiDiff: state.aiDiff === "easy" ? "normal" : "insane",
    label: "BOSS",
    team: 2,
    lives: 1,
    hpScale: bossScale,
    regenRate: 0,
    isBoss: true,
  });

  state.paused = false;
  state.matchOver = false;
  state.timer = state.maxTime > 0 ? state.maxTime : 150;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = midY;
  state.camZoom = arenaW > 1800 ? 0.65 : 0.85;

  $("#battle-modal").classList.add("hidden");
  $("#boss-enrage-tag").classList.add("hidden");
  $("#hud-p2-hint").textContent = state.bossCoop
    ? "CO-OP: P1 (WASD+Space+FGHJ) & P2 (↑←↓→+Num0+KLUI) cùng tiêu diệt Mahoraga!"
    : "SOLO: WASD/↑←↓→(Đi) • Space(Nhảy) Q(Đỡ) Shift(Lướt) • H(Đánh) J(Chiêu) K(35⚡) L(65⚡)";

  const strip = $("#boss-heroes-strip");
  strip.innerHTML = "";
  state.bossHudCards = state.bossHeroes.map((h, idx) => {
    const card = document.createElement("div");
    card.className = "br-mini-card" + (!h.isAI ? " is-human" : "");
    card.id = `boss-hero-${idx}`;
    card.innerHTML = `
      <div class="br-mini-top">
        <span class="br-mini-name">${h.label}: ${h.meta.name}</span>
        <span id="boss-hero-lives-${idx}">❤️${h.lives}</span>
      </div>
      <div class="br-mini-hp-outer"><div class="br-mini-hp-fill" id="boss-hero-hp-${idx}" style="width:100%"></div></div>
      <div class="br-mini-stats">
        <span id="boss-hero-dmg-${idx}">⚔️ 0 DMG</span>
      </div>
    `;
    strip.appendChild(card);
    return {
      card,
      lives: card.querySelector(`#boss-hero-lives-${idx}`),
      hp: card.querySelector(`#boss-hero-hp-${idx}`),
      dmg: card.querySelector(`#boss-hero-dmg-${idx}`),
      lastDead: false,
      lastPct: 100,
      lastLives: h.lives,
      lastDmg: 0,
    };
  });
  state.bossHudHpFill = $("#boss-hp-fill");
  state.bossHudHpText = $("#boss-hp-text");
  state.bossHudTimer = $("#boss-timer");
  state.bossLastHp = -1;
  state.bossLastTimer = "";

  showScreen("battle");
  showAnnouncer("BOSS: MAHORAGA!");
  audio.roundStart();
  audio.startBGM("boss");
}

export function updateBossRaid(dt, updateCamera) {
  const boss = state.bossEntity;
  const heroes = state.bossHeroes;
  if (state.paused || !boss) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);
  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return;
  }

  const arena = ARENAS[state.arenaIdx];
  const all = [...heroes, boss];

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    for (const f of all) f.update(dt, {}, all, arena, vfx, state.projectiles, false, false);
  } else if (state.roundPhase === "fight") {
    state.bossElapsed += dt;
    if (state.maxTime > 0) state.timer = Math.max(0, state.timer - dt);

    if (!boss.enraged && boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
      boss.enraged = true;
      boss.meta = {
        ...boss.meta,
        speed: Math.round(boss.meta.speed * 1.2),
        power: boss.meta.power * 1.2,
      };
      $("#boss-enrage-tag").classList.remove("hidden");
      vfx.spawnRing(boss.x, boss.y - 60, "#ef4444", 220, 0.5);
      showAnnouncer("MAHORAGA CUỒNG NỘ!");
      audio.slam();
      setTimeout(() => {
        if (state.roundPhase === "fight") hideAnnouncer();
      }, 1400);
    }

    for (const h of heroes) {
      if (h.eliminated) continue;
      if (h.state === "ko") {
        h.update(dt, {}, all, arena, vfx, state.projectiles, false);
        h.respawnTimer += dt;
        if (h.respawnTimer >= 1.8) {
          h.respawnTimer = 0;
          if (h.lives > 1) {
            h.lives -= 1;
            const arenaH = getArenaHeight(arena);
            h.respawn(
              180 + Math.random() * 260,
              TOP_WALL_H + 100 + Math.random() * (arenaH - TOP_WALL_H - 200)
            );
            vfx.spawnRing(h.x, h.y - 40, "#38bdf8", 85, 0.3);
          } else {
            h.lives = 0;
            h.eliminated = true;
          }
        }
        continue;
      }
      const inp = !h.isAI ? readPlayerInput(h.slot) : {};
      h.update(dt, inp, all, arena, vfx, state.projectiles, false);
    }

    boss.update(dt, {}, all, arena, vfx, state.projectiles, false);

    for (const h of heroes) {
      if (h.eliminated || h.state === "ko") continue;
      if (boss.state !== "ko") {
        checkHit(h, boss, dt);
        checkHit(boss, h, dt);
      }
    }

    updateProjectiles(dt, arena, (proj) => (proj.owner.team === 1 ? [boss] : heroes));
    updateMapObjects(dt, arena, all);

    if (boss.hp <= 0) {
      finishBossRaid(true);
    } else if (heroes.every((h) => h.eliminated) || (state.maxTime > 0 && state.timer <= 0)) {
      finishBossRaid(false);
    }
  }

  updateCamera(dt);
  updateBossHUD();
}

function updateBossHUD() {
  const boss = state.bossEntity;
  if (!boss) return;
  const bossHpCeil = Math.ceil(boss.hp);
  if (state.bossLastHp !== bossHpCeil) {
    state.bossLastHp = bossHpCeil;
    const bpct = Math.max(0, (boss.hp / boss.maxHp) * 100);
    state.bossHudHpFill.style.width = `${bpct.toFixed(2)}%`;
    state.bossHudHpText.textContent = `${bossHpCeil} / ${boss.maxHp}`;
  }
  const timerStr = state.maxTime === 0 ? "∞" : String(Math.ceil(state.timer));
  if (state.bossLastTimer !== timerStr) {
    state.bossLastTimer = timerStr;
    state.bossHudTimer.textContent = timerStr;
  }

  const cards = state.bossHudCards || [];
  for (let idx = 0; idx < state.bossHeroes.length; idx++) {
    const h = state.bossHeroes[idx];
    const c = cards[idx];
    if (!c) continue;
    if (c.lastDead !== h.eliminated) {
      c.lastDead = h.eliminated;
      c.card.classList.toggle("dead", h.eliminated);
    }
    const pct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
    if (c.lastPct !== pct) {
      c.lastPct = pct;
      c.hp.style.width = `${pct}%`;
    }
    if (c.lastLives !== h.lives || h.eliminated !== c.lastDeadLives) {
      c.lastLives = h.lives;
      c.lastDeadLives = h.eliminated;
      c.lives.textContent = h.eliminated ? "LOẠI" : `❤️${h.lives}`;
    }
    const dmgRound = Math.round(h.damageDealt);
    if (c.lastDmg !== dmgRound) {
      c.lastDmg = dmgRound;
      c.dmg.textContent = `⚔️ ${dmgRound} DMG`;
    }
  }
}

function finishBossRaid(heroesWon) {
  const boss = state.bossEntity;
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();
  audio.stopBGM();
  recordMatchResult({
    mode: "boss",
    winnerName: heroesWon ? `Hạ Mahoraga (${state.bossElapsed.toFixed(1)}s)` : "Boss Mahoraga",
    fighterId: heroesWon && state.bossHeroes[0] ? state.bossHeroes[0].meta.id : null,
    isHumanWin: heroesWon,
    bossTime: heroesWon ? state.bossElapsed : null,
  });

  if (heroesWon) {
    boss.eliminated = false;
    state.bossHeroes.forEach((h) => {
      if (!h.eliminated) h.state = "victory";
    });
  } else {
    boss.state = "victory";
  }

  $("#modal-card").classList.add("wide");
  $("#modal-title").textContent = heroesWon
    ? "🏆 ĐÃ HẠ GỤC BOSS MAHORAGA!"
    : "💀 BOSS MAHORAGA CHIẾN THẮNG!";
  $("#modal-sub").textContent = heroesWon
    ? "Chiến thắng vang dội! Bảng đóng góp sát thương:"
    : `Boss còn ${Math.ceil(boss.hp)} / ${boss.maxHp} HP`;

  const sorted = [...state.bossHeroes].sort((a, b) => b.damageDealt - a.damageDealt);
  const lb = $("#br-leaderboard");
  lb.classList.remove("hidden");
  lb.innerHTML = `
    <div class="br-lb-row head">
      <span>Hạng</span><span>Anh hùng</span><span>Mạng</span><span>Hạ gục</span><span>Máu còn</span><span>Sát thương</span>
    </div>
  `;
  sorted.forEach((h, idx) => {
    const row = document.createElement("div");
    row.className = "br-lb-row" + (idx === 0 ? " rank-1" : "") + (!h.isAI ? " is-human" : "");
    row.innerHTML = `
      <strong>#${idx + 1}</strong>
      <span><b>${h.label}</b> — ${h.meta.name}</span>
      <span>❤️ ${h.lives}</span>
      <span>⚔️ ${h.kills}</span>
      <span>${h.eliminated ? "0%" : Math.round((h.hp / h.maxHp) * 100) + "%"}</span>
      <span>${Math.round(h.damageDealt)}</span>
    `;
    lb.appendChild(row);
  });

  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}
