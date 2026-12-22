import { TOP_WALL_H, getArenaHeight, getArenaWidth } from "./arenas.js";
import { audio } from "../core/audio.js";
import { state, vfx } from "../core/state.js";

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
  state.destructibles = null;
  state.destroyedProps = new Set();
  state.brZone = null;
}

function ensureDestructibles(arena) {
  if (state.destructibles !== null) return;
  state.destructibles = [];
  if (!arena?.props) return;
  arena.props.forEach((p, idx) => {
    const t = p.tile || "";
    const isTnt = t.includes("barrel_tnt");
    const isCrate = t.includes("crates") || t.includes("barricade");
    if (!isTnt && !isCrate) return;
    const maxHp = isTnt ? 60 : 90;
    state.destructibles.push({
      propIdx: idx,
      type: isTnt ? "barrel_tnt" : "crate",
      x: p.x + p.w * 0.5,
      y: p.y + p.h * 0.5,
      w: p.w,
      h: p.h,
      hp: maxHp,
      maxHp,
    });
  });
}

export function damageDestructibles(hitRect, dmg, fighters, attacker = null, hitSet = null) {
  if (!state.destructibles || !hitRect) return false;
  let hitAny = false;
  for (const d of state.destructibles) {
    if (d.hp <= 0) continue;
    if (hitSet && hitSet.has(d)) continue;
    const dx1 = d.x - d.w * 0.45;
    const dy1 = d.y - d.h * 0.45;
    const overlap =
      hitRect.x < dx1 + d.w * 0.9 &&
      hitRect.x + hitRect.w > dx1 &&
      hitRect.y < dy1 + d.h * 0.9 &&
      hitRect.y + hitRect.h > dy1;
    if (!overlap) continue;
    if (hitSet) hitSet.add(d);
    d.hp = Math.max(0, d.hp - dmg);
    hitAny = true;
    audio.hit(false);
    vfx.spawnHitSparks(d.x, d.y - 24, d.type === "barrel_tnt" ? "#f97316" : "#d97706", 7, 200);
    if (d.hp <= 0) {
      state.destroyedProps?.add(d.propIdx);
      if (d.type === "barrel_tnt") {
        audio.slam();
        vfx.spawnRing(d.x, d.y - 20, "#ef4444", 170, 0.38);
        vfx.spawnHitSparks(d.x, d.y - 25, "#f97316", 24, 380);
        vfx.spawnDamageText(d.x, d.y - 80, "💥 NỔ TNT!", "#ef4444", true);
        for (const f of fighters || []) {
          if (!f || f.eliminated || f.state === "ko") continue;
          const dist = Math.hypot(f.x - d.x, f.y - d.y);
          if (dist <= 170) {
            f.takeDamage({
              dmg: 85,
              knockX: 460,
              knockY: 240,
              hitstun: 0.42,
              attacker: attacker || f,
              vfx,
              isSkill: true,
            });
          }
        }
      } else {
        const cfg = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        state.powerups.push({
          ...cfg,
          x: d.x,
          y: d.y,
          z: 0,
          vz: 0,
          grounded: true,
          life: 16,
          bob: 0,
        });
        vfx.spawnDamageText(d.x, d.y - 60, "📦 +VẬT PHẨM!", "#facc15", false);
      }
    }
  }
  return hitAny;
}

export function updateBrZone(dt, arena, fighters) {
  if (!arena) return;
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  if (!state.brZone) {
    state.brZone = {
      active: false,
      cx: arenaW * 0.5,
      cy: (TOP_WALL_H + arenaH) * 0.5,
      radius: Math.hypot(arenaW * 0.5, arenaH * 0.5),
      minRadius: 210,
      timer: 0,
      dmgTimer: 0,
    };
  }
  const z = state.brZone;
  z.timer += dt;
  if (z.timer >= 12) {
    if (!z.active) {
      z.active = true;
      vfx.spawnDamageText(z.cx, z.cy - 100, "⚠ VÒNG BO ĐANG THU HẸP!", "#f43f5e", true);
    }
    z.radius = Math.max(z.minRadius, z.radius - 26 * dt);
    z.dmgTimer += dt;
    if (z.dmgTimer >= 0.8) {
      z.dmgTimer = 0;
      for (const f of fighters) {
        if (!f || f.eliminated || f.state === "ko") continue;
        if (Math.hypot(f.x - z.cx, f.y - z.cy) > z.radius) {
          f.hp = Math.max(0, f.hp - 18);
          f.hitFlash = 0.08;
          vfx.spawnDamageText(f.x, f.y - (f.z || 0) - 100, "⚡ BO -18", "#fb7185", false);
          if (f.hp <= 0) {
            f.state = "ko";
            f.stateTime = 0;
            f.vz = 280;
            f.grounded = false;
            if (f.lastAttacker) f.lastAttacker.koCount++;
          }
        }
      }
    }
  }
}

export function drawBrZone(ctx, arena) {
  const z = state.brZone;
  if (!z || !z.active) return;
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  ctx.save();
  // Dark crimson storm tint outside the safe circle using even-odd fill
  ctx.fillStyle = "rgba(225, 29, 72, 0.16)";
  ctx.beginPath();
  ctx.rect(0, 0, arenaW, arenaH);
  ctx.arc(z.cx, z.cy, z.radius, 0, Math.PI * 2, true);
  ctx.fill("evenodd");

  ctx.strokeStyle = "#f43f5e";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(z.cx, z.cy, z.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function updateMapObjects(dt, arena, fighters) {
  if (!state.powerups) state.powerups = [];
  ensureDestructibles(arena);
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);

  // 1. Spawn random falling power-ups across the 2D arena
  if (state.mode !== "training") {
    state.powerupTimer -= dt;
    const maxItems = state.mode === "br" || arenaW > 1600 ? 4 : 2;
    if (state.powerupTimer <= 0) {
      state.powerupTimer = state.mode === "br" ? 6.0 : 10.0;
      if (state.powerups.length < maxItems) {
        const cfg = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        state.powerups.push({
          ...cfg,
          x: 130 + Math.random() * (arenaW - 260),
          y: TOP_WALL_H + 80 + Math.random() * (arenaH - TOP_WALL_H - 160),
          z: 240,
          vz: 0,
          grounded: false,
          life: 15,
          bob: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // 2. Update falling power-ups & 2D pickup collisions
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const p = state.powerups[i];
    p.life -= dt;
    p.bob += dt * 4;
    if (p.life <= 0) {
      state.powerups.splice(i, 1);
      continue;
    }

    if (!p.grounded) {
      p.vz -= 900 * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
        p.grounded = true;
      }
    }

    let picked = false;
    for (const f of fighters) {
      if (!f || f.eliminated || f.state === "ko") continue;
      if (Math.hypot(f.x - p.x, f.y - p.y) < 46 && Math.abs((f.z || 0) - (p.z || 0)) < 65) {
        applyPowerup(f, p);
        picked = true;
        break;
      }
    }
    if (picked) state.powerups.splice(i, 1);
  }

  // 3. Process 2D map hazards & buff zones
  state.zoneTickTimer = (state.zoneTickTimer || 0) + dt;
  const doZoneTick = state.zoneTickTimer >= 0.45;
  if (doZoneTick) state.zoneTickTimer = 0;

  for (const f of fighters) {
    if (!f || f.eliminated || f.state === "ko") continue;

    // Hazards (can jump over them if f.z >= 55!)
    if (arena.hazards && f.hazardCooldown <= 0 && f.invulnTimer <= 0 && (f.z || 0) < 55) {
      for (const hz of arena.hazards) {
        if (f.x + 20 > hz.x && f.x - 20 < hz.x + hz.w && f.y + 16 > hz.y && f.y - 16 < hz.y + hz.h) {
          f.hazardCooldown = 1.15;
          f.hp = Math.max(1, f.hp - hz.dmg);
          f.vz = Math.abs(hz.knockY || 340);
          f.vx = (f.x < hz.x + hz.w * 0.5 ? -1 : 1) * 220;
          f.grounded = false;
          f.hitFlash = 0.16;
          audio.trap();
          vfx.spawnHitSparks(f.x, f.y - 25, "#f97316", 14, 340);
          vfx.spawnDamageText(f.x, f.y - 105, `${hz.label} -${hz.dmg}`, "#fb923c", false);
          state.shake = Math.max(state.shake, 7);
          break;
        }
      }
    }

    // Buff zones
    if (doZoneTick && arena.zones && (f.z || 0) < 60) {
      for (const z of arena.zones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) <= z.radius) {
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
  vfx.spawnRing(p.x, p.y - 20, p.color, 95, 0.3);
  vfx.spawnHitSparks(p.x, p.y - 20, p.color, 16, 300);
  vfx.spawnDamageText(f.x, f.y - (f.z || 0) - 125, p.label, p.color, true);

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
      ctx.ellipse(z.x, z.y, z.radius, z.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.9;
      ctx.font = "800 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillText(z.label, z.x, z.y + z.radius * 0.55 + 14);
      ctx.restore();
    }
  }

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

  for (const d of state.destructibles || []) {
    if (d.hp <= 0 || d.hp >= d.maxHp) continue;
    const bw = 46;
    const bh = 6;
    const bx = d.x - bw * 0.5;
    const by = d.y - d.h * 0.5 - 12;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = d.type === "barrel_tnt" ? "#ef4444" : "#f59e0b";
    ctx.fillRect(bx, by, bw * (d.hp / d.maxHp), bh);
    ctx.restore();
  }

  for (const p of state.powerups || []) {
    const pz = (p.z || 0) + Math.sin(p.bob) * 5;
    const py = p.y - 22 - pz;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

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
  const arenaH = getArenaHeight(arena);
  if (arenaW <= 1600 && state.mode !== "br") return;

  const rw = Math.min(200, cvWidth * 0.25);
  const rh = Math.round(rw * (arenaH / arenaW));
  const rx = (cvWidth - rw) * 0.5;
  const ry = cvHeight - rh - 42;

  ctx.save();
  ctx.fillStyle = "rgba(7, 10, 22, 0.78)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 8);
  ctx.fill();
  ctx.stroke();

  // Powerups on 2D radar
  for (const d of state.destructibles || []) {
    if (d.hp <= 0 || d.hp >= d.maxHp) continue;
    const bw = 46;
    const bh = 6;
    const bx = d.x - bw * 0.5;
    const by = d.y - d.h * 0.5 - 12;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = d.type === "barrel_tnt" ? "#ef4444" : "#f59e0b";
    ctx.fillRect(bx, by, bw * (d.hp / d.maxHp), bh);
    ctx.restore();
  }

  for (const p of state.powerups || []) {
    const px = rx + 6 + (p.x / arenaW) * (rw - 12);
    const py = ry + 6 + (p.y / arenaH) * (rh - 12);
    ctx.fillStyle = p.color;
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  // BR safe zone ring on radar
  if (state.brZone?.active) {
    const zx = rx + 6 + (state.brZone.cx / arenaW) * (rw - 12);
    const zy = ry + 6 + (state.brZone.cy / arenaH) * (rh - 12);
    const zr = (state.brZone.radius / arenaW) * (rw - 12);
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(zx, zy, Math.max(4, zr), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fighters on 2D radar
  for (const f of fighters) {
    if (!f || f.eliminated) continue;
    const fx = rx + 6 + (f.x / arenaW) * (rw - 12);
    const fy = ry + 6 + (f.y / arenaH) * (rh - 12);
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
