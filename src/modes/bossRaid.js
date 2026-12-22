import { ARENAS, FLOOR_Y, getArenaWidth } from "../arenas.js";
import { audio } from "../audio.js";
import { checkHit, updateProjectiles } from "../combat.js";
import { Fighter } from "../fighter.js";
import { readPlayerInput } from "../input.js";
import { $, arenaRenderer, hideAnnouncer, showAnnouncer, showScreen, state, vfx } from "../state.js";

export function startBossRaid() {
  if (!state.bossMeta) return;
  state.bossHeroes = [];
  state.projectiles = [];
  vfx.clear();

  const regenRate = state.hpRegen ? 25 : 0;
  const f1 = state.roster[state.p1Idx];
  state.bossHeroes.push(
    new Fighter({
      slot: 1,
      meta: f1,
      image: state.images.get(f1.id),
      x: 240,
      facing: 1,
      isAI: false,
      label: "P1",
      team: 1,
      lives: 3,
      hpScale: state.hpScale,
      regenRate,
    })
  );

  if (state.bossCoop) {
    const f2 = state.roster[state.p2Idx];
    state.bossHeroes.push(
      new Fighter({
        slot: 2,
        meta: f2,
        image: state.images.get(f2.id),
        x: 370,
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

  const used = new Set([state.p1Idx]);
  if (state.bossCoop) used.add(state.p2Idx);
  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  for (let a = 0; a < state.bossAiAllies; a++) {
    const idx = pool.length
      ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      : Math.floor(Math.random() * state.roster.length);
    const meta = state.roster[idx];
    state.bossHeroes.push(
      new Fighter({
        slot: state.bossHeroes.length + 1,
        meta,
        image: state.images.get(meta.id),
        x: 160 + a * 110,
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
  }

  const bossScale = state.hpScale * (1 + (state.bossHeroes.length - 1) * 0.45);
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  state.bossEntity = new Fighter({
    slot: 99,
    meta: state.bossMeta,
    image: state.images.get(state.bossMeta.id),
    x: arenaW - 280,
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
  state.camY = FLOOR_Y - 135;
  state.camZoom = arenaW > 1800 ? 0.65 : 0.85;

  $("#battle-modal").classList.add("hidden");
  $("#boss-enrage-tag").classList.add("hidden");
  $("#hud-p2-hint").textContent = state.bossCoop
    ? "CO-OP: P1 (WASD+FGHJ) & P2 (Mũi tên+KLUI) cùng tiêu diệt Mahoraga!"
    : "SOLO: WASD + F(Đánh) G(Chiêu) H(Xoáy 35⚡) J(Địa chấn 65⚡) S(Đỡ) Shift(Lướt)";

  const strip = $("#boss-heroes-strip");
  strip.innerHTML = "";
  state.bossHeroes.forEach((h, idx) => {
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
  });

  showScreen("battle");
  showAnnouncer("BOSS: MAHORAGA!");
  audio.roundStart();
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
    for (const f of all) f.update(dt, {}, all, arena, vfx, state.projectiles, false);
  } else if (state.roundPhase === "fight") {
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
            h.respawn(180 + Math.random() * 240);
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
  const bpct = Math.max(0, (boss.hp / boss.maxHp) * 100);
  $("#boss-hp-fill").style.width = `${bpct}%`;
  $("#boss-hp-text").textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
  $("#boss-timer").textContent = state.maxTime === 0 ? "∞" : Math.ceil(state.timer);

  state.bossHeroes.forEach((h, idx) => {
    const card = $(`#boss-hero-${idx}`);
    if (!card) return;
    card.classList.toggle("dead", h.eliminated);
    const pct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
    $(`#boss-hero-hp-${idx}`).style.width = `${pct}%`;
    $(`#boss-hero-lives-${idx}`).textContent = h.eliminated ? "LOẠI" : `❤️${h.lives}`;
    $(`#boss-hero-dmg-${idx}`).textContent = `⚔️ ${Math.round(h.damageDealt)} DMG`;
  });
}

function finishBossRaid(heroesWon) {
  const boss = state.bossEntity;
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();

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
