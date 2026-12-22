import { FLOOR_Y, getArenaWidth } from "./arenas.js";
import { audio } from "./audio.js";
import { state, vfx } from "./state.js";

const POWERUP_TYPES = [
  { kind: "hp", color: "#22c55e", icon: "💚", label: "+220 HP" },
  { kind: "energy", color: "#38bdf8", icon: "⚡", label: "+55 ⚡" },
  { kind: "fury", color: "#f97316", icon: "🔥", label: "CUỒNG NỘ (+DMG)" },
  { kind: "speed", color: "#a855f7", icon: "💨", label: "TĂNG TỐC (+SPD)" },
];

export function resetMapObjects() {
  state.powerups = [];
  state.powerupTimer = state.mode === "br" ? 5.5 : 8.5;
  state.zoneTickTimer = 0;
}

export function updateMapObjects(dt, arena, fighters) {
  if (!state.powerups) state.powerups = [];
  const arenaW = getArenaWidth(arena);

  // 1. Spawn random falling power-ups (disabled in training so combo tests stay pure)
  if (state.mode !== "training") {
    state.powerupTimer -= dt;
    const maxItems = state.mode === "br" || arenaW > 1600 ? 3 : 2;
    if (state.powerupTimer <= 0) {
      state.powerupTimer = state.mode === "br" ? 6.5 : 10.5;
      if (state.powerups.length < maxItems) {
        const cfg = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        state.powerups.push({
          ...cfg,
          x: 130 + Math.random() * (arenaW - 260),
          y: 120,
          vy: 0,
          grounded: false,
          life: 14,
          bob: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // 2. Update falling power-ups & pickup collisions
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const p = state.powerups[i];
    p.life -= dt;
    p.bob += dt * 4;
    if (p.life <= 0) {
      state.powerups.splice(i, 1);
      continue;
    }

    if (!p.grounded) {
      const prevY = p.y;
      p.vy += 900 * dt;
      p.y += p.vy * dt;
      for (const plat of arena.platforms || []) {
        if (p.x >= plat.x && p.x <= plat.x + plat.w && prevY <= plat.y && p.y >= plat.y) {
          p.y = plat.y;
          p.vy = 0;
          p.grounded = true;
          break;
        }
      }
      if (!p.grounded && p.y >= FLOOR_Y) {
        p.y = FLOOR_Y;
        p.vy = 0;
        p.grounded = true;
      }
    }

    let picked = false;
    for (const f of fighters) {
      if (!f || f.eliminated || f.state === "ko") continue;
      if (Math.abs(f.x - p.x) < 44 && Math.abs(f.y - p.y) < 76) {
        applyPowerup(f, p);
        picked = true;
        break;
      }
    }
    if (picked) state.powerups.splice(i, 1);
  }

  // 3. Process map hazards & buff zones
  state.zoneTickTimer = (state.zoneTickTimer || 0) + dt;
  const doZoneTick = state.zoneTickTimer >= 0.45;
  if (doZoneTick) state.zoneTickTimer = 0;

  for (const f of fighters) {
    if (!f || f.eliminated || f.state === "ko") continue;

    // Hazards
    if (arena.hazards && f.hazardCooldown <= 0 && f.invulnTimer <= 0) {
      for (const hz of arena.hazards) {
        if (
          f.x + 22 > hz.x &&
          f.x - 22 < hz.x + hz.w &&
          f.y > hz.y &&
          f.y - 60 < hz.y + hz.h
        ) {
          f.hazardCooldown = 1.15;
          f.hp = Math.max(1, f.hp - hz.dmg);
          f.vy = hz.knockY || -340;
          f.vx = (f.x < hz.x + hz.w * 0.5 ? -1 : 1) * 240;
          f.grounded = false;
          f.hitFlash = 0.16;
          audio.trap();
          vfx.spawnHitSparks(f.x, f.y - 30, "#f97316", 14, 340);
          vfx.spawnDamageText(f.x, f.y - 105, `${hz.label} -${hz.dmg}`, "#fb923c", false);
          state.shake = Math.max(state.shake, 7);
          break;
        }
      }
    }

    // Buff zones
    if (doZoneTick && arena.zones) {
      for (const z of arena.zones) {
        if (Math.abs(f.x - z.x) <= z.radius && Math.abs(f.y - z.y) <= 45) {
          if (z.kind === "heal" && f.hp < f.maxHp) {
            const gain = Math.round(f.maxHp * 0.015);
            f.hp = Math.min(f.maxHp, f.hp + gain);
            vfx.spawnDamageText(f.x, f.y - 115, `+${gain}`, "#4ade80", false);
          } else if (z.kind === "energy" && f.energy < f.maxEnergy) {
            f.energy = Math.min(f.maxEnergy, f.energy + 7);
            vfx.spawnHitSparks(f.x, f.y - 40, "#38bdf8", 4, 140);
          } else if (z.kind === "power") {
            f.powerBuffTimer = Math.max(f.powerBuffTimer, 2.5);
          }
        }
      }
    }
  }
}

function applyPowerup(f, p) {
  audio.powerup();
  vfx.spawnRing(p.x, p.y - 24, p.color, 95, 0.3);
  vfx.spawnHitSparks(p.x, p.y - 24, p.color, 16, 300);
  vfx.spawnDamageText(f.x, f.y - 125, p.label, p.color, true);

  if (p.kind === "hp") {
    f.hp = Math.min(f.maxHp, f.hp + 220);
  } else if (p.kind === "energy") {
    f.energy = Math.min(f.maxEnergy, f.energy + 55);
  } else if (p.kind === "fury") {
    f.powerBuffTimer = 8;
  } else if (p.kind === "speed") {
    f.speedBuffTimer = 8;
  }
}

export function drawMapObjects(ctx, arena, time) {
  // Draw Buff Zones on ground
  if (arena.zones) {
    for (const z of arena.zones) {
      const color =
        z.kind === "heal" ? "#4ade80" : z.kind === "energy" ? "#38bdf8" : "#f97316";
      const pulse = 0.45 + Math.sin(time * 4 + z.x * 0.02) * 0.2;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 2, z.radius, 11, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.9;
      ctx.font = "800 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillText(z.label, z.x, z.y + 20);
      ctx.restore();
    }
  }

  // Draw Hazard warning markers
  if (arena.hazards) {
    for (const hz of arena.hazards) {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(time * 6 + hz.x) * 0.15;
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      ctx.strokeRect(hz.x, hz.y, hz.w, hz.h);
      ctx.restore();
    }
  }

  // Draw Power-ups
  for (const p of state.powerups || []) {
    const py = p.y - 22 + Math.sin(p.bob) * 5;
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(9, 13, 28, 0.9)";
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, py, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = "18px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.icon, p.x, py + 1);
    ctx.restore();
  }
}

export function drawBattleRadar(ctx, cvWidth, cvHeight, arena, fighters) {
  const arenaW = getArenaWidth(arena);
  if (arenaW <= 1400 && state.mode !== "br") return;

  const rw = Math.min(280, cvWidth * 0.34);
  const rh = 34;
  const rx = (cvWidth - rw) * 0.5;
  const ry = cvHeight - 66;

  ctx.save();
  ctx.fillStyle = "rgba(7, 10, 22, 0.78)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 8);
  ctx.fill();
  ctx.stroke();

  // Floor & platforms
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.beginPath();
  ctx.moveTo(rx + 6, ry + rh - 6);
  ctx.lineTo(rx + rw - 6, ry + rh - 6);
  ctx.stroke();

  for (const plat of arena.platforms || []) {
    const px = rx + 6 + (plat.x / arenaW) * (rw - 12);
    const pw = (plat.w / arenaW) * (rw - 12);
    const py = ry + 6 + (plat.y / FLOOR_Y) * (rh - 14);
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.fillRect(px, py, Math.max(4, pw), 2);
  }

  // Powerups on radar
  for (const p of state.powerups || []) {
    const px = rx + 6 + (p.x / arenaW) * (rw - 12);
    const py = ry + 6 + Math.min(1, p.y / FLOOR_Y) * (rh - 13);
    ctx.fillStyle = p.color;
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  // Fighters
  for (const f of fighters) {
    if (!f || f.eliminated) continue;
    const fx = rx + 6 + (f.x / arenaW) * (rw - 12);
    const fy = ry + 6 + Math.min(1, f.y / FLOOR_Y) * (rh - 13);
    ctx.fillStyle = f.isBoss
      ? "#ef4444"
      : !f.isAI && f.slot === 1
      ? "#38bdf8"
      : !f.isAI
      ? "#fb7185"
      : "#facc15";
    ctx.beginPath();
    ctx.arc(fx, fy, f.isBoss ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
