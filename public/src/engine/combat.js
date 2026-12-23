import { TOP_WALL_H, getArenaHeight, getArenaWidth } from "./arenas.js";
import { damageDestructibles } from "./mapObjects.js";
import { state, vfx } from "../core/state.js";

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function separateFighters(a, b, minDist = 52) {
  if (a.eliminated || b.eliminated || a.state === "ko" || b.state === "ko") return;
  if (Math.abs((a.z || 0) - (b.z || 0)) > 75) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0 && dist < minDist) {
    const push = (minDist - dist) * 0.5;
    const nx = dx / dist;
    const ny = dy / dist;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
  } else if (dist === 0) {
    a.x -= minDist * 0.5;
    b.x += minDist * 0.5;
  }
}

export function checkHit(attacker, defender, dt) {
  const box = attacker.getActiveAttackBox();
  if (!box) return;

  if (attacker._propState !== attacker.state || attacker.stateTime < dt * 2.5) {
    attacker._propState = attacker.state;
    attacker._propHits = new Set();
  }
  const activeList =
    state.mode === "br"
      ? state.brFighters
      : state.mode === "boss" && state.bossEntity
      ? [...state.bossHeroes, state.bossEntity]
      : [state.p1, state.p2];
  damageDestructibles(
    box,
    Math.round(box.cfg.damage * attacker.getPowerMult() * 0.5),
    activeList,
    attacker,
    attacker._propHits
  );

  const hurt = defender.getHurtbox();
  if (Math.abs((box.z || 0) - (hurt.z || 0)) > 140) return;
  if (!rectsOverlap(box, hurt)) return;

  const cfg = box.cfg;
  if (attacker.state === "skill1" || attacker.state === "secret") {
    attacker.multiHitTimer -= dt;
    if (attacker.multiHitTimer <= 0) {
      attacker.multiHitTimer = cfg.multiHitInterval;
      const isFinalSecret =
        attacker.state === "secret" && attacker.stateTime >= cfg.duration * 0.76;
      const dmg = Math.round(cfg.damage * attacker.getPowerMult() * (isFinalSecret ? 1.35 : 1));
      const kx =
        attacker.state === "secret"
          ? isFinalSecret
            ? cfg.knockX
            : cfg.knockX * 0.25
          : cfg.knockX * 0.55;
      const ky =
        attacker.state === "secret"
          ? isFinalSecret
            ? cfg.knockY
            : -90
          : cfg.knockY * 0.65;
      const res = defender.takeDamage({
        dmg,
        knockX: kx,
        knockY: ky,
        hitstun: cfg.hitstun,
        attacker,
        vfx,
        isSkill: true,
      });
      if (res.hit) {
        state.hitstop = cfg.hitstop;
        state.shake = Math.max(state.shake, cfg.shake);
      }
    }
  } else if (!attacker.moveHitDone) {
    attacker.moveHitDone = true;
    const dmg = Math.round(cfg.damage * attacker.getPowerMult());
    const res = defender.takeDamage({
      dmg,
      knockX: cfg.knockX,
      knockY: cfg.knockY,
      hitstun: cfg.hitstun,
      attacker,
      vfx,
      isSkill: attacker.state === "skill2",
    });
    if (res.hit) {
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + cfg.energyGain);
      state.hitstop = cfg.hitstop;
      state.shake = Math.max(state.shake, cfg.shake);
    }
  }
}

/**
 * Shared projectile update & collision loop across 1v1, Battle Royale, and Boss Raid.
 */
export function updateProjectiles(dt, arena, getTargets) {
  const arenaW = getArenaWidth(arena);
  const arenaH = getArenaHeight(arena);
  const list = state.projectiles;

  for (let i = list.length - 1; i >= 0; i--) {
    const proj = list[i];
    proj.life -= dt;
    proj.x += proj.vx * dt;
    proj.y += (proj.vy || 0) * dt;
    if (proj.groundY !== undefined) proj.groundY += (proj.vy || 0) * dt;

    if (
      proj.life <= 0 ||
      proj.x < 0 ||
      proj.x > arenaW ||
      proj.y < TOP_WALL_H - 40 ||
      proj.y > arenaH + 20
    ) {
      list.splice(i, 1);
      continue;
    }

    const targets = getTargets(proj);
    const py = proj.groundY ?? proj.y;
    const projRect = {
      x: proj.x - proj.radius,
      y: py - proj.radius,
      w: proj.radius * 2,
      h: proj.radius * 2,
    };
    if (damageDestructibles(projRect, proj.damage, targets, proj.owner)) {
      list.splice(i, 1);
      continue;
    }

    for (const target of targets) {
      if (!target || target === proj.owner || target.eliminated || target.state === "ko") continue;
      const hurt = target.getHurtbox();
      if (
        proj.x + proj.radius > hurt.x &&
        proj.x - proj.radius < hurt.x + hurt.w &&
        py + proj.radius > hurt.y &&
        py - proj.radius < hurt.y + hurt.h &&
        (target.z || 0) < 75
      ) {
        const res = target.takeDamage({
          dmg: proj.damage,
          knockX: 250,
          knockY: -140,
          hitstun: 0.28,
          attacker: proj.owner,
          vfx,
        });
        if (res.hit) {
          state.hitstop = 0.04;
          state.shake = Math.max(state.shake, 6);
          list.splice(i, 1);
          break;
        }
      }
    }
  }
}
