import { TOP_WALL_H, getArenaHeight, getArenaWidth } from "../engine/arenas.js";
import { audio } from "../core/audio.js";
import { isNetMode, state } from "../core/state.js";

const GRAVITY = 1950;
const JUMP_VEL = 720;
const SPRITE_SCALE = 0.72;

const MOVE_CONFIG = {
  melee: {
    duration: 0.34,
    activeStart: 0.25,
    activeEnd: 0.75,
    damage: 62,
    rangeX: 98,
    rangeY: 85,
    knockX: 210,
    knockY: -120,
    hitstun: 0.24,
    energyCost: 0,
    energyGain: 12,
    hitstop: 0.035,
    shake: 4,
    lunge: 150,
  },
  attack: {
    duration: 0.46,
    activeStart: 0.28,
    activeEnd: 0.78,
    damage: 105,
    rangeX: 125,
    rangeY: 95,
    knockX: 340,
    knockY: -220,
    hitstun: 0.34,
    energyCost: 0,
    energyGain: 16,
    hitstop: 0.06,
    shake: 8,
    lunge: 280,
  },
  skill1: {
    duration: 0.58,
    activeStart: 0.2,
    activeEnd: 0.82,
    damage: 50, // multi-hit (up to 3 ticks = 150)
    multiHitInterval: 0.14,
    rangeX: 120,
    rangeY: 115,
    knockX: 260,
    knockY: -260,
    hitstun: 0.28,
    energyCost: 35,
    energyGain: 0,
    hitstop: 0.04,
    shake: 7,
    lunge: 200,
  },
  skill2: {
    duration: 0.68,
    activeStart: 0.42,
    activeEnd: 0.82,
    damage: 215,
    rangeX: 165,
    rangeY: 130,
    knockX: 480,
    knockY: -440,
    hitstun: 0.5,
    energyCost: 65,
    energyGain: 0,
    hitstop: 0.11,
    shake: 16,
    lunge: 160,
  },
  secret: {
    duration: 1.6, // 32 frames @ 20 FPS
    activeStart: 0.24,
    activeEnd: 0.9,
    damage: 66, // up to 5-6 ticks (~330-396 base dmg)
    multiHitInterval: 0.2,
    rangeX: 195,
    rangeY: 145,
    knockX: 520,
    knockY: -440,
    hitstun: 0.56,
    energyCost: 75,
    energyGain: 0,
    hitstop: 0.055,
    shake: 14,
    lunge: 260,
  },
};

export class Fighter {
  constructor({
    slot,
    meta,
    image,
    ultImage = null,
    x,
    y = 520,
    facing,
    isAI = false,
    aiDiff = "normal",
    label = null,
    hpScale = 1,
    regenRate = 0,
    isBoss = false,
    team = null,
    lives = 1,
  }) {
    this.slot = slot; // 1..N
    this.meta = meta;
    this.image = image;
    this.ultImage = ultImage;
    this.pendingCutin = null;
    this.secretClimaxVfxDone = false;
    this.isAI = isAI;
    this.aiDiff = aiDiff;
    this.label = label;
    this.regenRate = regenRate;
    this.isBoss = isBoss;
    this.team = team; // null = FFA, number = team ID
    this.lives = lives;
    this.maxLives = lives;
    this.enraged = false;
    this.scale = meta.scale || 1;

    this.maxHp = Math.round(meta.hp * hpScale);
    this.hp = this.maxHp;
    this.energy = isBoss ? 65 : 50;
    this.maxEnergy = 100;

    // Battle Royale stats
    this.kills = 0;
    this.deaths = 0;
    this.damageDealt = 0;
    this.survivalTime = 0;
    this.eliminated = false;
    this.respawnTimer = 0;
    this.lastAttacker = null;

    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.aimX = facing;
    this.aimY = 0;

    this.grounded = true;
    this.jumpsLeft = 2;
    this.dropThroughTimer = 0;

    this.state = "idle"; // idle, run, jump, dash, block, hitstun, melee, attack, skill1, skill2, ko, victory
    this.stateTime = 0;
    this.animTime = 0;

    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.hitFlash = 0;
    this.hitstunTimer = 0;

    this.moveHitDone = false;
    this.multiHitTimer = 0;
    this.projectileFired = false;

    this.comboCount = 0;
    this.comboTimer = 0;

    this.afterimages = [];
    this.aiTimer = 0;
    this.aiAction = null;

    // Buffs, map hazards & training behavior
    this.powerBuffTimer = 0;
    this.speedBuffTimer = 0;
    this.awakenedTimer = 0;
    this.hazardCooldown = 0;
    this.trainingBehavior = "idle"; // idle | block | jump | fight
  }

  resetForRound(x, facing, y = 520) {
    this.hp = this.maxHp;
    this.energy = 50;
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facing = facing;
    this.aimX = facing;
    this.aimY = 0;
    this.grounded = true;
    this.jumpsLeft = 2;
    this.state = "idle";
    this.stateTime = 0;
    this.animTime = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.hitFlash = 0;
    this.hitstunTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.afterimages.length = 0;
    this.powerBuffTimer = 0;
    this.speedBuffTimer = 0;
    this.awakenedTimer = 0;
    this.hazardCooldown = 0;
  }

  isAttacking() {
    return (
      this.state === "melee" ||
      this.state === "attack" ||
      this.state === "skill1" ||
      this.state === "skill2" ||
      this.state === "secret"
    );
  }

  canAct() {
    return (
      this.state !== "hitstun" &&
      this.state !== "ko" &&
      this.state !== "victory" &&
      this.state !== "dash" &&
      !this.isAttacking()
    );
  }

  startMove(moveName, vfx) {
    const cfg = MOVE_CONFIG[moveName];
    if (!cfg) return false;
    if (this.energy < cfg.energyCost) return false;

    this.energy = Math.max(0, this.energy - cfg.energyCost);
    this.state = moveName;
    this.stateTime = 0;
    this.animTime = 0;
    this.moveHitDone = false;
    this.multiHitTimer = 0;
    this.projectileFired = false;
    this.secretClimaxVfxDone = false;

    if (moveName === "secret") {
      this.invulnTimer = Math.max(this.invulnTimer, 0.85);
      audio.powerup();
      audio.skill();
      vfx.spawnRing(this.x, this.y - this.z - 45, this.meta.color, 130, 0.36);
      vfx.spawnRing(this.x, this.y - this.z - 45, this.meta.accent, 90, 0.28);
      vfx.spawnHitSparks(this.x, this.y - this.z - 60, this.meta.accent, 20, 360);
      const skillName = this.meta.skills?.secret || "TUYỆT KỸ BÍ TRUYỀN";
      vfx.spawnDamageText(this.x, this.y - this.z - 140, `🌟 ${skillName}!`, "#fde047", true);
      this.pendingCutin = {
        name: this.meta.name,
        skillName,
        color: this.meta.color,
        accent: this.meta.accent,
      };
    } else if (moveName === "skill2" && this.grounded) {
      this.vz = 340;
      this.grounded = false;
      audio.skill();
      vfx.spawnRing(this.x, this.y - this.z - 20, this.meta.color, 90, 0.25);
    } else if (moveName === "skill1") {
      audio.skill();
      vfx.spawnRing(this.x, this.y - this.z - 35, this.meta.accent, 85, 0.25);
    } else {
      audio.whoosh();
    }

    const len = Math.hypot(this.aimX, this.aimY) || 1;
    this.vx = (this.aimX / len) * cfg.lunge;
    this.vy = (this.aimY / len) * cfg.lunge * 0.7;
    return true;
  }

  startDash(dirX, dirY, vfx) {
    if (this.dashCooldown > 0) return false;
    this.state = "dash";
    this.stateTime = 0;
    this.dashCooldown = 0.55;
    this.invulnTimer = 0.18;
    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    if (nx !== 0) this.facing = nx > 0 ? 1 : -1;
    this.aimX = nx;
    this.aimY = ny;
    this.vx = nx * 820;
    this.vy = ny * 720;
    audio.dash();
    vfx.spawnDust(this.x, this.y, this.facing, 7);
    return true;
  }

  takeDamage({ dmg, knockX, knockY, hitstun, attacker, vfx, isSkill = false }) {
    if (this.state === "ko" || this.invulnTimer > 0) return { hit: false, blocked: false };
    if (!isNetMode() && !this.isAI && this.slot === 1 && state.cheats?.godMode) {
      vfx.spawnDamageText(this.x, this.y - this.z - 115, "👑 BẤT TỬ!", "#fde047", false);
      return { hit: false, blocked: true, dmg: 0 };
    }

    const isBlocking = this.state === "block" && Math.sign(attacker.x - this.x) === this.facing;
    const dx = this.x - attacker.x;
    const dy = this.y - attacker.y;
    const dLen = Math.hypot(dx, dy) || 1;
    const nx = dx / dLen;
    const ny = dy / dLen;

    if (isBlocking) {
      // Perfect Parry: blocking within the first 0.18s negates all damage and stuns the attacker
      if (this.stateTime <= 0.18) {
        this.energy = Math.min(100, this.energy + 25);
        this.hitFlash = 0.12;
        if (attacker && attacker.state !== "ko") {
          attacker.hitstunTimer = 0.48;
          attacker.state = "hitstun";
          attacker.stateTime = 0;
          attacker.vx = -nx * 360;
          attacker.vy = -ny * 220;
        }
        audio.block();
        vfx.spawnRing(this.x, this.y - this.z - 55, "#38bdf8", 95, 0.3);
        vfx.spawnHitSparks(this.x + this.facing * 24, this.y - this.z - 55, "#7dd3fc", 14, 340);
        vfx.spawnDamageText(this.x, this.y - this.z - 125, "PARRY! +25⚡", "#38bdf8", true);
        return { hit: false, blocked: true, parried: true, dmg: 0 };
      }

      const chip = Math.max(4, Math.round(dmg * 0.22));
      this.hp = Math.max(1, this.hp - chip);
      this.vx = nx * knockX * 0.45;
      this.vy = ny * knockX * 0.35;
      this.hitFlash = 0.08;
      audio.block();
      vfx.spawnHitSparks(this.x + this.facing * 24, this.y - this.z - 55, "#94a3b8", 8, 240);
      vfx.spawnDamageText(this.x, this.y - this.z - 110, `ĐỠ! -${chip}`, "#cbd5e1", false);
      return { hit: true, blocked: true, dmg: chip };
    }

    // Backstab Crit passive for agile assassin roles
    const isAssassin = ["Sát Thủ", "Nhẫn Giả", "Đặc Vụ", "Áp Sát"].includes(attacker?.meta?.role);
    const isBackstab = isAssassin && Math.sign(this.x - attacker.x) === this.facing;
    if (isBackstab) {
      dmg = Math.round(dmg * 1.25);
    }

    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = 0.14;
    this.energy = Math.min(this.maxEnergy, this.energy + 7);
    this.lastAttacker = attacker;
    attacker.damageDealt += dmg;
    attacker.comboCount += 1;
    attacker.comboTimer = 1.65;

    this.vx = nx * knockX;
    this.vy = ny * knockX * 0.75;
    if (knockY < -50) {
      this.vz = Math.abs(knockY);
      this.grounded = false;
    }

    if (this.hp <= 0) {
      this.state = "ko";
      this.stateTime = 0;
      this.deaths += 1;
      attacker.kills += 1;
      this.vz = 420;
      this.vx = nx * 380;
      this.vy = ny * 260;
      this.grounded = false;
      audio.ko();
      vfx.spawnRing(this.x, this.y - this.z - 55, "#ef4444", 170, 0.45);
      vfx.spawnHitSparks(this.x, this.y - this.z - 55, "#fde047", 28, 520);
      vfx.spawnDamageText(this.x, this.y - this.z - 120, "K.O.!", "#facc15", true);
    } else if (
      (this.isBoss || ["Đấu Sĩ", "Cyborg", "Ngư Nhân", "Stand"].includes(this.meta?.role)) &&
      (this.state === "skill1" || this.state === "skill2")
    ) {
      audio.hit(isSkill || dmg >= 100);
      vfx.spawnHitSparks(this.x, this.y - this.z - 75, attacker.meta.accent, 10, 280);
      vfx.spawnDamageText(
        this.x,
        this.y - this.z - 140,
        isBackstab ? `CRIT! -${dmg}` : `-${dmg}`,
        isBackstab ? "#fb7185" : "#fde047",
        isBackstab
      );
    } else {
      this.state = "hitstun";
      this.hitstunTimer = this.isBoss ? hitstun * 0.55 : hitstun;
      this.stateTime = 0;
      audio.hit(isSkill || dmg >= 100);
      vfx.spawnHitSparks(
        this.x,
        this.y - this.z - 58,
        attacker.meta.accent,
        isSkill ? 20 : 12,
        isSkill ? 460 : 320
      );
      vfx.spawnDamageText(
        this.x,
        this.y - this.z - 115,
        `-${dmg}`,
        dmg >= 140 ? "#facc15" : "#ffffff",
        dmg >= 140
      );
    }

    return { hit: true, blocked: false, dmg };
  }

  getActiveAttackBox() {
    if (!this.isAttacking()) return null;
    const cfg = MOVE_CONFIG[this.state];
    const progress = this.stateTime / cfg.duration;
    if (progress < cfg.activeStart || progress > cfg.activeEnd) return null;

    const rx = cfg.rangeX * this.scale;
    const ry = cfg.rangeY * 0.55 * this.scale;

    if (this.state === "skill1" || this.state === "skill2" || this.state === "secret") {
      return {
        x: this.x - rx,
        y: this.y - ry,
        w: rx * 2,
        h: ry * 2,
        z: this.z,
        cfg,
      };
    }

    const x0 = this.facing > 0 ? this.x - 12 : this.x - rx;
    return {
      x: x0,
      y: this.y - ry,
      w: rx + 12,
      h: ry * 2,
      z: this.z,
      cfg,
    };
  }

  getHurtbox() {
    const hw = 28 * this.scale;
    const hh = 24 * this.scale;
    return {
      x: this.x - hw,
      y: this.y - hh,
      w: hw * 2,
      h: hh * 2,
      z: this.z,
    };
  }

  pickNearestTarget(opponentOrList) {
    if (!Array.isArray(opponentOrList)) return opponentOrList;
    let best = null;
    let bestDist = Infinity;
    for (const f of opponentOrList) {
      if (f === this || f.eliminated || f.state === "ko") continue;
      if (this.team !== null && f.team === this.team) continue;
      const d = Math.hypot(f.x - this.x, f.y - this.y);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }

  respawn(x, y = 520) {
    this.hp = this.maxHp;
    this.energy = 50;
    this.x = x;
    this.y = y;
    this.z = 220;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.grounded = false;
    this.jumpsLeft = 2;
    this.state = "jump";
    this.stateTime = 0;
    this.invulnTimer = 1.6;
    this.lastAttacker = null;
    this.powerBuffTimer = 0;
    this.speedBuffTimer = 0;
    this.awakenedTimer = 0;
    this.hazardCooldown = 0;
  }

  startAwakening(vfx) {
    if (this.energy < 100 || this.awakenedTimer > 0 || this.state === "ko") return false;
    this.energy = Math.max(0, this.energy - 100);
    this.awakenedTimer = 10;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.15));
    this.invulnTimer = Math.max(this.invulnTimer, 0.45);
    audio.powerup();
    vfx.spawnRing(this.x, this.y - this.z - 55, "#facc15", 130, 0.42);
    vfx.spawnHitSparks(this.x, this.y - this.z - 55, "#fde047", 18, 360);
    vfx.spawnDamageText(this.x, this.y - this.z - 135, "⚡ THỨC TỈNH!", "#facc15", true);
    return true;
  }

  update(dt, input, opponentOrList, arena, vfx, projectiles, trainingMode = false, allowAct = true) {
    if (this.eliminated) return;
    const isCheatP1 = !isNetMode() && !this.isAI && this.slot === 1;
    this.scale = (this.meta.scale || 1) * (isCheatP1 && state.cheats?.giant ? 1.4 : 1);
    if (isCheatP1 && state.cheats?.infEnergy && this.state !== "ko") {
      this.energy = this.maxEnergy;
    }
    const opponent = this.pickNearestTarget(opponentOrList);
    this.stateTime += dt;
    this.animTime += dt;
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.powerBuffTimer > 0) this.powerBuffTimer = Math.max(0, this.powerBuffTimer - dt);
    if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
    if (this.awakenedTimer > 0) this.awakenedTimer = Math.max(0, this.awakenedTimer - dt);
    if (this.hazardCooldown > 0) this.hazardCooldown = Math.max(0, this.hazardCooldown - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Passive energy regen + optional HP regen + training mode perks
    if (trainingMode) {
      this.energy = this.maxEnergy;
      if (this.state === "idle" && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 260 * dt);
      }
    } else if (this.state !== "ko") {
      const enRate = this.isBoss ? (this.enraged ? 18 : 11) : 4.5;
      this.energy = Math.min(this.maxEnergy, this.energy + enRate * dt);
      if (this.regenRate > 0 && this.state !== "hitstun" && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.regenRate * dt);
      }
    }

    // Update dash afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // AI decision making or Training Dummy behavior (disabled during intro/ko)
    let ctrl = allowAct ? input : {};
    if (allowAct) {
      if (this.isAI) {
        ctrl = this.computeAI(dt, opponent);
      } else if (trainingMode && this.slot === 2) {
        ctrl = this.computeTrainingBehavior(dt, opponent);
      }
    }

    // State machine
    if (this.state === "ko" || this.state === "victory") {
      this.vx *= Math.pow(0.08, dt);
      this.vy *= Math.pow(0.08, dt);
    } else if (this.state === "hitstun") {
      this.hitstunTimer -= dt;
      this.vx *= Math.pow(0.04, dt);
      this.vy *= Math.pow(0.04, dt);
      if (this.hitstunTimer <= 0) {
        this.state = this.grounded ? "idle" : "jump";
        this.stateTime = 0;
      }
    } else if (this.state === "dash") {
      if (Math.floor(this.stateTime * 60) % 2 === 0) {
        this.afterimages.push({
          x: this.x,
          y: this.y - this.z,
          facing: this.facing,
          frame: this.getCurrentFrame(),
          life: 0.16,
          maxLife: 0.16,
        });
      }
      if (this.stateTime >= 0.18) {
        this.state = this.grounded ? "idle" : "jump";
        this.stateTime = 0;
        this.vx *= 0.4;
        this.vy *= 0.4;
      }
    } else if (this.isAttacking()) {
      const cfg = MOVE_CONFIG[this.state];
      const damp = this.grounded ? Math.pow(0.03, dt) : Math.pow(0.35, dt);
      this.vx *= damp;
      this.vy *= damp;

      // Projectile for ranged fighters or signature attack slash wave
      if (this.state === "attack" && !this.projectileFired && this.stateTime >= cfg.duration * 0.35) {
        this.projectileFired = true;
        if (this.meta.ranged) {
          let pdx = this.aimX;
          let pdy = this.aimY;
          if (opponent && Math.hypot(opponent.x - this.x, opponent.y - this.y) < 620) {
            pdx = opponent.x - this.x;
            pdy = opponent.y - this.y;
          }
          const plen = Math.hypot(pdx, pdy) || 1;
          projectiles.push({
            owner: this,
            x: this.x + (pdx / plen) * 40,
            y: this.y - this.z - 52 + (pdy / plen) * 20,
            groundY: this.y + (pdy / plen) * 24,
            vx: (pdx / plen) * 680,
            vy: (pdy / plen) * 680,
            radius: 22,
            damage: Math.round(92 * this.getPowerMult()),
            color: this.meta.accent,
            life: 1.15,
          });
        } else {
          vfx.spawnSlash(this.x + this.facing * 42, this.y - this.z - 60, this.facing, this.meta.accent, 68);
        }
      }

      // Ground slam landing shockwave
      if (this.state === "skill2" && !this.moveHitDone && this.stateTime >= cfg.duration * 0.44) {
        audio.slam();
        vfx.spawnRing(this.x, this.y - 6, this.meta.color, 165, 0.35);
        vfx.spawnHitSparks(this.x, this.y - 10, this.meta.accent, 18, 420);
      }

      // Secret Combo Skill trails & climax burst across its 32 frames
      if (this.state === "secret") {
        if (this.stateTime > 0.22 && this.stateTime < 1.25 && Math.floor(this.stateTime * 30) % 2 === 0) {
          this.afterimages.push({
            x: this.x,
            y: this.y - this.z,
            facing: this.facing,
            frame: this.getCurrentFrame(),
            life: 0.2,
            maxLife: 0.2,
            useUlt: Boolean(this.ultImage),
          });
        }
        if (!this.secretClimaxVfxDone && this.stateTime >= cfg.duration * 0.76) {
          this.secretClimaxVfxDone = true;
          audio.slam();
          vfx.spawnRing(this.x, this.y - this.z - 28, this.meta.color, 210, 0.42);
          vfx.spawnRing(this.x, this.y - this.z - 28, this.meta.accent, 145, 0.34);
          vfx.spawnHitSparks(this.x, this.y - this.z - 40, this.meta.accent, 26, 460);
        }
      }

      // Startup cancel (0..0.14s) so simultaneous key chords (K+L / H+J) cleanly trigger Secret Skill
      if (ctrl.secret && this.state !== "secret" && this.stateTime <= 0.14) {
        const refund = cfg.energyCost || 0;
        if (this.energy + refund >= MOVE_CONFIG.secret.energyCost) {
          this.energy = Math.min(this.maxEnergy, this.energy + refund);
          if (this.startMove("secret", vfx)) return;
        }
      }

      // Combo cancel: melee can cancel into attack/skill1/skill2 after 55%
      if (this.state === "melee" && this.stateTime >= cfg.duration * 0.55) {
        if (ctrl.secret && this.startMove("secret", vfx)) return;
        if (ctrl.skill2 && this.startMove("skill2", vfx)) return;
        if (ctrl.skill1 && this.startMove("skill1", vfx)) return;
        if (ctrl.attack && this.startMove("attack", vfx)) return;
      }

      if (this.stateTime >= cfg.duration) {
        this.state = this.grounded ? "idle" : "jump";
        this.stateTime = 0;
      }
    } else {
      // Neutral 4-way Top-Down movement & actions
      const moveX = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
      const moveY = (ctrl.down ? 1 : 0) - (ctrl.up ? 1 : 0);

      if (ctrl.dash) {
        const dx = moveX !== 0 || moveY !== 0 ? moveX : this.facing;
        const dy = moveX !== 0 || moveY !== 0 ? moveY : 0;
        if (this.startDash(dx, dy, vfx)) return;
      }

      if (ctrl.ult) this.startAwakening(vfx);
      if (ctrl.secret && this.startMove("secret", vfx)) return;
      if (ctrl.skill2 && this.startMove("skill2", vfx)) return;
      if (ctrl.skill1 && this.startMove("skill1", vfx)) return;
      if (ctrl.attack && this.startMove("attack", vfx)) return;
      if (ctrl.melee && this.startMove("melee", vfx)) return;

      if (ctrl.block && this.grounded) {
        this.state = "block";
        this.vx = 0;
        this.vy = 0;
        if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
      } else {
        if (ctrl.jumpPressed && this.jumpsLeft > 0) {
          this.vz = JUMP_VEL;
          this.grounded = false;
          this.jumpsLeft -= 1;
          audio.jump();
          vfx.spawnDust(this.x, this.y, moveX || this.facing, 5);
        }

        const speedMult =
          (this.speedBuffTimer > 0 ? 1.32 : 1) *
          (this.awakenedTimer > 0 ? 1.3 : 1) *
          (!isNetMode() && !this.isAI && this.slot === 1 && state.cheats?.superSpeed ? 1.75 : 1);
        const len = Math.hypot(moveX, moveY);
        if (len > 0) {
          const nx = moveX / len;
          const ny = moveY / len;
          this.vx = nx * this.meta.speed * speedMult;
          this.vy = ny * this.meta.speed * 0.85 * speedMult;
          if (moveX !== 0) this.facing = moveX > 0 ? 1 : -1;
          this.aimX = nx;
          this.aimY = ny;
          this.state = this.grounded ? "run" : "jump";
        } else {
          this.vx = 0;
          this.vy = 0;
          this.state = this.grounded ? "idle" : "jump";
          if (opponent && this.grounded) {
            this.facing = opponent.x >= this.x ? 1 : -1;
            this.aimX = this.facing;
            this.aimY = 0;
          }
        }
      }
    }

    // 2.5D Physics integration (X, Y ground plane + Z height)
    if (!this.grounded) {
      this.vz -= GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        this.grounded = true;
        this.jumpsLeft = 2;
        vfx.spawnDust(this.x, this.y, 0, 4);
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Arena 2D ground bounds + Wall Bounce in hitstun
    const arenaW = getArenaWidth(arena);
    const arenaH = getArenaHeight(arena);
    const minX = 55;
    const maxX = arenaW - 55;
    const minY = TOP_WALL_H + 28;
    const maxY = arenaH - 34;
    const hitX = this.x < minX || this.x > maxX;
    const hitY = this.y < minY || this.y > maxY;
    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, Math.min(maxY, this.y));

    if ((hitX || hitY) && this.state === "hitstun" && Math.hypot(this.vx, this.vy) > 320) {
      if (hitX) this.vx *= -0.7;
      if (hitY) this.vy *= -0.7;
      this.hp = Math.max(0, this.hp - 28);
      audio.slam();
      vfx.spawnRing(this.x, this.y - this.z - 40, "#f97316", 75, 0.26);
      vfx.spawnDamageText(this.x, this.y - this.z - 115, "ĐẬP TƯỜNG! -28", "#fb923c", true);
      if (this.hp <= 0) {
        this.state = "ko";
        this.stateTime = 0;
        this.vz = 320;
        this.grounded = false;
        if (this.lastAttacker) this.lastAttacker.koCount++;
      }
    }
  }

  computeAI(dt, opponent) {
    const out = {
      up: false,
      down: false,
      left: false,
      right: false,
      jumpPressed: false,
      block: false,
      dash: false,
      melee: false,
      attack: false,
      skill1: false,
      skill2: false,
    };
    if (!opponent || opponent.state === "ko") return out;

    const dx = opponent.x - this.x;
    const dy = opponent.y - this.y;
    const dist = Math.hypot(dx, dy);

    const reaction =
      this.aiDiff === "insane"
        ? 0.04
        : this.aiDiff === "hard"
        ? 0.08
        : this.aiDiff === "normal"
        ? 0.16
        : 0.28;
    this.aiTimer -= dt;

    if (opponent.isAttacking() && dist < 140) {
      const blockChance =
        this.aiDiff === "insane"
          ? 0.82
          : this.aiDiff === "hard"
          ? 0.65
          : this.aiDiff === "normal"
          ? 0.35
          : 0.12;
      if (Math.random() < blockChance) {
        out.block = true;
        return out;
      }
    }

    if (this.aiTimer <= 0) {
      this.aiTimer = reaction + Math.random() * (this.aiDiff === "insane" ? 0.05 : 0.12);
      const roll = Math.random();

      if (dist > 125) {
        if (this.meta.ranged && dist < 440 && roll < 0.4) {
          out.attack = true;
        } else if (
          dist > 250 &&
          roll < (this.aiDiff === "insane" ? 0.45 : 0.22) &&
          this.dashCooldown <= 0
        ) {
          out.dash = true;
        }
      } else {
        if (
          this.energy >= 75 &&
          roll < (this.aiDiff === "insane" ? 0.42 : this.aiDiff === "hard" ? 0.24 : 0.08)
        ) {
          out.secret = true;
        } else if (
          this.energy >= 65 &&
          roll < (this.aiDiff === "insane" ? 0.65 : this.aiDiff === "hard" ? 0.5 : 0.28)
        ) {
          out.skill2 = true;
        } else if (this.energy >= 35 && roll < (this.aiDiff === "insane" ? 0.6 : 0.48)) {
          out.skill1 = true;
        } else if (roll < 0.72) {
          out.melee = true;
        } else if (roll < 0.94) {
          out.attack = true;
        }
      }
    }

    if (Math.abs(dx) > 72) {
      if (dx > 0) out.right = true;
      else out.left = true;
    }
    if (Math.abs(dy) > 26) {
      if (dy > 0) out.down = true;
      else out.up = true;
    }

    return out;
  }

  getCurrentFrame() {
    const anims = this.meta.animations;
    let animName = "idle";
    let fps = 11;
    let loop = true;

    if (this.state === "run" || this.state === "dash") {
      animName = "run";
      fps = 14;
    } else if (this.state === "jump") {
      animName = "run";
      fps = 8;
    } else if (this.state === "block") {
      animName = "idle";
      fps = 6;
    } else if (this.state === "hitstun" || this.state === "ko") {
      animName = "victory";
      fps = 4;
      loop = false;
    } else if (this.state === "victory") {
      animName = "victory";
      fps = 8;
      loop = true;
    } else if (this.isAttacking()) {
      animName = this.state;
      const frames = anims[animName] || anims.idle;
      const cfg = MOVE_CONFIG[this.state];
      const idx = Math.min(
        frames.length - 1,
        Math.floor((this.stateTime / cfg.duration) * frames.length)
      );
      return frames[idx];
    }

    const frames = anims[animName] || anims.idle;
    const rawIdx = Math.floor(this.animTime * fps);
    const idx = loop ? rawIdx % frames.length : Math.min(frames.length - 1, rawIdx);
    return frames[idx];
  }

  draw(ctx) {
    if (this.eliminated) return;
    const drawY = this.y - this.z;
    // Ground shadow
    const shadowScale = Math.max(0.4, 1 - this.z / 320);
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 3, 38 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dash & Secret afterimages
    for (const g of this.afterimages) {
      const a = (g.life / g.maxLife) * 0.42;
      this.drawFrame(
        ctx,
        g.frame,
        g.x,
        g.y,
        g.facing,
        a,
        this.meta.color,
        g.useUlt ? this.ultImage : null
      );
    }

    // Enrage aura for Boss
    if (this.isBoss && this.enraged && this.state !== "ko") {
      ctx.save();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
      ctx.fillStyle = "rgba(245, 158, 11, 0.12)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(this.x, drawY - 75, 58, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Main sprite
    const frame = this.getCurrentFrame();
    const blink = this.invulnTimer > 0 && Math.floor(this.animTime * 16) % 2 === 0;
    const alpha = this.state === "ko" ? 0.72 : blink ? 0.45 : 1;
    const activeAtlas = this.state === "secret" && this.ultImage ? this.ultImage : this.image;
    this.drawFrame(
      ctx,
      frame,
      this.x,
      drawY,
      this.facing,
      alpha,
      this.hitFlash > 0 ? "#ffffff" : null,
      activeAtlas
    );

    // Block shield aura
    if (this.state === "block") {
      ctx.save();
      ctx.strokeStyle = this.slot === 1 ? "#38bdf8" : "#fb7185";
      ctx.fillStyle = this.slot === 1 ? "rgba(56,189,248,0.16)" : "rgba(251,113,133,0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x + this.facing * 12, drawY - 58, 52, -1.1, 1.1, this.facing < 0);
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    // Awakening aura (100 energy burst)
    if (this.awakenedTimer > 0 && this.state !== "ko") {
      const pulse = 1 + Math.sin(this.animTime * 14) * 0.08;
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
      ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(
        this.x,
        drawY - 58 * this.scale,
        48 * this.scale * pulse,
        74 * this.scale * pulse,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Power / Speed buff aura
    if ((this.powerBuffTimer > 0 || this.speedBuffTimer > 0) && this.state !== "ko") {
      ctx.save();
      ctx.strokeStyle = this.powerBuffTimer > 0 ? "rgba(249, 115, 22, 0.7)" : "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(this.x, drawY - 58 * this.scale, 42 * this.scale, 64 * this.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Player indicator tag above head
    ctx.save();
    ctx.font = "900 12px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = !this.isAI && this.slot === 1 ? "#38bdf8" : !this.isAI ? "#fb7185" : this.meta.accent;
    ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.lineWidth = 3;
    const tag = this.label || (this.isAI ? "AI" : `P${this.slot}`);
    const tagY = drawY - 134 * this.scale;
    ctx.strokeText(tag, this.x, tagY);
    ctx.fillText(tag, this.x, tagY);
    ctx.restore();
  }

  drawFrame(ctx, frame, x, y, facing, alpha = 1, tint = null, customImg = null) {
    const img = customImg || this.image;
    if (!frame || !img) return;
    const s = SPRITE_SCALE * this.scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * s, s);
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      -frame.anchorX,
      -frame.anchorY,
      frame.w,
      frame.h
    );
    if (tint) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha * 0.65;
      ctx.drawImage(
        img,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        -frame.anchorX,
        -frame.anchorY,
        frame.w,
        frame.h
      );
    }
    ctx.restore();
  }

  getPowerMult() {
    const isCheatP1 = !isNetMode() && !this.isAI && this.slot === 1;
    const cheatMult =
      isCheatP1 && state.cheats?.oneHit
        ? 20
        : isCheatP1 && state.cheats?.godMode
        ? 3
        : 1;
    return (
      this.meta.power *
      (this.powerBuffTimer > 0 ? 1.32 : 1) *
      (this.awakenedTimer > 0 ? 1.35 : 1) *
      cheatMult
    );
  }

  computeTrainingBehavior(dt, opponent) {
    if (this.trainingBehavior === "block") {
      return { block: true };
    }
    if (this.trainingBehavior === "jump") {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.grounded) {
        this.aiTimer = 1.1;
        return { jumpPressed: true };
      }
      return {};
    }
    if (this.trainingBehavior === "fight") {
      return this.computeAI(dt, opponent);
    }
    return {};
  }

  drawDebugBoxes(ctx) {
    if (this.eliminated) return;
    const hurt = this.getHurtbox();
    ctx.save();
    ctx.strokeStyle = "#22c55e";
    ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
    ctx.lineWidth = 2;
    ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
    ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

    const atk = this.getActiveAttackBox();
    if (atk) {
      ctx.strokeStyle = "#ef4444";
      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      ctx.fillRect(atk.x, atk.y, atk.w, atk.h);
      ctx.strokeRect(atk.x, atk.y, atk.w, atk.h);
    }
    ctx.restore();
  }
}

export { MOVE_CONFIG };
