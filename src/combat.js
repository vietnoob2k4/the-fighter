import { getArenaWidth } from "./arenas.js";
import { state, vfx } from "./state.js";

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function separateFighters(a, b, minDist = 52, maxDy = 90) {
  if (a.eliminated || b.eliminated || a.state === "ko" || b.state === "ko") return;
  const dx = b.x - a.x;
  const dy = Math.abs(b.y - a.y);
  if (Math.abs(dx) < minDist && dy < maxDy) {
    const push = (minDist - Math.abs(dx)) * 0.5;
    const sign = dx >= 0 ? 1 : -1;
    a.x -= sign * push;
    b.x += sign * push;
  }
}

export function checkHit(attacker, defender, dt) {
  const box = attacker.getActiveAttackBox();
  if (!box) return;
  const hurt = defender.getHurtbox();
  if (!rectsOverlap(box, hurt)) return;

  const cfg = box.cfg;
  if (attacker.state === "skill1") {
    attacker.multiHitTimer -= dt;
    if (attacker.multiHitTimer <= 0) {
      attacker.multiHitTimer = cfg.multiHitInterval;
      const dmg = Math.round(cfg.damage * attacker.getPowerMult());
      const res = defender.takeDamage({
        dmg,
        knockX: cfg.knockX * 0.55,
        knockY: cfg.knockY * 0.65,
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
  const list = state.projectiles;

  for (let i = list.length - 1; i >= 0; i--) {
    const proj = list[i];
    proj.life -= dt;
    proj.x += proj.vx * dt;

    if (proj.life <= 0 || proj.x < 0 || proj.x > arenaW) {
      list.splice(i, 1);
      continue;
    }

    const targets = getTargets(proj);
    for (const target of targets) {
      if (!target || target === proj.owner || target.eliminated || target.state === "ko") continue;
      const hurt = target.getHurtbox();
      if (
        proj.x + proj.radius > hurt.x &&
        proj.x - proj.radius < hurt.x + hurt.w &&
        proj.y + proj.radius > hurt.y &&
        proj.y - proj.radius < hurt.y + hurt.h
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
