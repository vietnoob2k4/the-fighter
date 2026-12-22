import { FLOOR_Y, getArenaWidth } from "./arenas.js";
import { audio } from "./audio.js";

const GRAVITY = 1950;
const JUMP_VEL = -760;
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
};

export class Fighter {
  constructor({
    slot,
    meta,
    image,
    x,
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
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left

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
    this.hazardCooldown = 0;
    this.trainingBehavior = "idle"; // idle | block | jump | fight
  }

  resetForRound(x, facing) {
    this.hp = this.maxHp;
    this.energy = 50;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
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
    this.hazardCooldown = 0;
  }

  isAttacking() {
    return (
      this.state === "melee" ||
      this.state === "attack" ||
      this.state === "skill1" ||
      this.state === "skill2"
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

    if (moveName === "skill2" && this.grounded) {
      this.vy = -340;
      this.grounded = false;
      audio.skill();
      vfx.spawnRing(this.x, this.y - 30, this.meta.color, 90, 0.25);
    } else if (moveName === "skill1") {
      audio.skill();
      vfx.spawnRing(this.x, this.y - 45, this.meta.accent, 85, 0.25);
    } else {
      audio.whoosh();
    }

    this.vx = this.facing * cfg.lunge;
    return true;
  }

  startDash(dir, vfx) {
    if (this.dashCooldown > 0) return false;
    this.state = "dash";
    this.stateTime = 0;
    this.dashCooldown = 0.55;
    this.invulnTimer = 0.18;
    this.facing = dir;
    this.vx = dir * 820;
    this.vy = Math.min(this.vy, 0);
    audio.dash();
    vfx.spawnDust(this.x, this.y, dir, 7);
    return true;
  }

  takeDamage({ dmg, knockX, knockY, hitstun, attacker, vfx, isSkill = false }) {
    if (this.state === "ko" || this.invulnTimer > 0) return { hit: false, blocked: false };

    const isBlocking = this.state === "block" && Math.sign(attacker.x - this.x) === this.facing;
    if (isBlocking) {
      const chip = Math.max(4, Math.round(dmg * 0.22));
      this.hp = Math.max(1, this.hp - chip);
      this.vx = Math.sign(this.x - attacker.x || 1) * knockX * 0.45;
      this.hitFlash = 0.08;
      audio.block();
      vfx.spawnHitSparks(this.x + this.facing * 24, this.y - 60, "#94a3b8", 8, 240);
      vfx.spawnDamageText(this.x, this.y - 110, `ĐỠ! -${chip}`, "#cbd5e1", false);
      return { hit: true, blocked: true, dmg: chip };
    }

    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = 0.14;
    this.energy = Math.min(this.maxEnergy, this.energy + 7);
    this.lastAttacker = attacker;
    attacker.damageDealt += dmg;
    attacker.comboCount += 1;
    attacker.comboTimer = 1.65;

    const pushDir = this.x >= attacker.x ? 1 : -1;
    this.vx = pushDir * knockX;
    this.vy = knockY;
    if (knockY < -50) this.grounded = false;

    if (this.hp <= 0) {
      this.state = "ko";
      this.stateTime = 0;
      this.deaths += 1;
      attacker.kills += 1;
      this.vy = -420;
      this.vx = pushDir * 380;
      this.grounded = false;
      audio.ko();
      vfx.spawnRing(this.x, this.y - 55, "#ef4444", 170, 0.45);
      vfx.spawnHitSparks(this.x, this.y - 55, "#fde047", 28, 520);
      vfx.spawnDamageText(this.x, this.y - 120, "K.O.!", "#facc15", true);
    } else if (this.isBoss && (this.state === "skill1" || this.state === "skill2")) {
      // Boss has Super Armor during heavy skills (takes damage without flinching)
      audio.hit(isSkill || dmg >= 100);
      vfx.spawnHitSparks(this.x, this.y - 75, attacker.meta.accent, 10, 280);
      vfx.spawnDamageText(this.x, this.y - 140, `-${dmg}`, "#fde047", false);
    } else {
      this.state = "hitstun";
      this.hitstunTimer = this.isBoss ? hitstun * 0.55 : hitstun;
      this.stateTime = 0;
      audio.hit(isSkill || dmg >= 100);
      vfx.spawnHitSparks(
        this.x,
        this.y - 58,
        attacker.meta.accent,
        isSkill ? 20 : 12,
        isSkill ? 460 : 320
      );
      vfx.spawnDamageText(
        this.x,
        this.y - 115,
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
    const ry = cfg.rangeY * this.scale;

    if (this.state === "skill1" || this.state === "skill2") {
      return {
        x: this.x - rx,
        y: this.y - ry - 10,
        w: rx * 2,
        h: ry + 20,
        cfg,
      };
    }

    const x0 = this.facing > 0 ? this.x - 10 : this.x - rx;
    return {
      x: x0,
      y: this.y - ry - 15,
      w: rx + 10,
      h: ry + 15,
      cfg,
    };
  }

  getHurtbox() {
    const hw = 28 * this.scale;
    const hh = 112 * this.scale;
    return {
      x: this.x - hw,
      y: this.y - hh,
      w: hw * 2,
      h: hh,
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

  respawn(x) {
    this.hp = this.maxHp;
    this.energy = 50;
    this.x = x;
    this.y = 260;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.jumpsLeft = 2;
    this.state = "jump";
    this.stateTime = 0;
    this.invulnTimer = 1.6;
    this.lastAttacker = null;
  }

  update(dt, input, opponentOrList, arena, vfx, projectiles, trainingMode = false) {
    if (this.eliminated) return;
    const opponent = this.pickNearestTarget(opponentOrList);
    this.stateTime += dt;
    this.animTime += dt;
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.powerBuffTimer > 0) this.powerBuffTimer = Math.max(0, this.powerBuffTimer - dt);
    if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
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

    // AI decision making or Training Dummy behavior
    let ctrl = input;
    if (this.isAI) {
      ctrl = this.computeAI(dt, opponent);
    } else if (trainingMode && this.slot === 2) {
      ctrl = this.computeTrainingBehavior(dt, opponent);
    }

    // State machine
    if (this.state === "ko" || this.state === "victory") {
      this.vx *= Math.pow(0.08, dt);
    } else if (this.state === "hitstun") {
      this.hitstunTimer -= dt;
      this.vx *= Math.pow(0.04, dt);
      if (this.hitstunTimer <= 0) {
        this.state = this.grounded ? "idle" : "jump";
        this.stateTime = 0;
      }
    } else if (this.state === "dash") {
      if (Math.floor(this.stateTime * 60) % 2 === 0) {
        this.afterimages.push({
          x: this.x,
          y: this.y,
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
      }
    } else if (this.isAttacking()) {
      const cfg = MOVE_CONFIG[this.state];
      this.vx *= Math.pow(0.03, dt);

      // Projectile for ranged fighters or signature attack slash wave
      if (this.state === "attack" && !this.projectileFired && this.stateTime >= cfg.duration * 0.35) {
        this.projectileFired = true;
        if (this.meta.ranged) {
          projectiles.push({
            owner: this,
            x: this.x + this.facing * 45,
            y: this.y - 64,
            vx: this.facing * 680,
            radius: 22,
            damage: Math.round(92 * this.getPowerMult()),
            color: this.meta.accent,
            life: 1.1,
          });
        } else {
          vfx.spawnSlash(this.x + this.facing * 42, this.y - 60, this.facing, this.meta.accent, 68);
        }
      }

      // Ground slam landing shockwave
      if (this.state === "skill2" && !this.moveHitDone && this.stateTime >= cfg.duration * 0.44) {
        audio.slam();
        vfx.spawnRing(this.x, this.y - 6, this.meta.color, 165, 0.35);
        vfx.spawnHitSparks(this.x, this.y - 10, this.meta.accent, 18, 420);
      }

      // Combo cancel: melee can cancel into attack/skill1/skill2 after 55%
      if (this.state === "melee" && this.stateTime >= cfg.duration * 0.55) {
        if (ctrl.skill2 && this.startMove("skill2", vfx)) return;
        if (ctrl.skill1 && this.startMove("skill1", vfx)) return;
        if (ctrl.attack && this.startMove("attack", vfx)) return;
      }

      if (this.stateTime >= cfg.duration) {
        this.state = this.grounded ? "idle" : "jump";
        this.stateTime = 0;
      }
    } else {
      // Neutral movement & actions
      const moveDir = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);

      if (ctrl.dash) {
        const dDir = moveDir !== 0 ? moveDir : this.facing;
        if (this.startDash(dDir, vfx)) return;
      }

      if (ctrl.skill2 && this.startMove("skill2", vfx)) return;
      if (ctrl.skill1 && this.startMove("skill1", vfx)) return;
      if (ctrl.attack && this.startMove("attack", vfx)) return;
      if (ctrl.melee && this.startMove("melee", vfx)) return;

      if (ctrl.block && this.grounded) {
        this.state = "block";
        this.vx = 0;
        if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
      } else {
        if (ctrl.down && this.grounded && this.y < FLOOR_Y - 5) {
          this.dropThroughTimer = 0.22;
          this.grounded = false;
        }

        if (ctrl.jumpPressed && this.jumpsLeft > 0) {
          this.vy = JUMP_VEL;
          this.grounded = false;
          this.jumpsLeft -= 1;
          audio.jump();
          vfx.spawnDust(this.x, this.y, moveDir || this.facing, 5);
        }

        const speedMult = this.speedBuffTimer > 0 ? 1.32 : 1;
        this.vx = moveDir * this.meta.speed * speedMult;
        if (moveDir !== 0) {
          this.facing = moveDir;
          this.state = this.grounded ? "run" : "jump";
        } else {
          this.state = this.grounded ? "idle" : "jump";
          if (opponent && this.grounded) {
            this.facing = opponent.x >= this.x ? 1 : -1;
          }
        }
      }
    }

    // Physics integration
    const prevY = this.y;
    if (!this.grounded) {
      this.vy += GRAVITY * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Arena horizontal bounds
    const arenaW = getArenaWidth(arena);
    this.x = Math.max(55, Math.min(arenaW - 55, this.x));

    // Platform & floor collisions
    let landed = false;
    if (this.vy >= 0 && this.dropThroughTimer <= 0 && this.state !== "ko") {
      for (const plat of arena.platforms) {
        if (
          this.x >= plat.x - 10 &&
          this.x <= plat.x + plat.w + 10 &&
          prevY <= plat.y + 8 &&
          this.y >= plat.y
        ) {
          this.y = plat.y;
          this.vy = 0;
          landed = true;
          break;
        }
      }
    }

    if (!landed && this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      landed = true;
    }

    if (landed) {
      if (!this.grounded && this.vy === 0) {
        vfx.spawnDust(this.x, this.y, 0, 4);
      }
      this.grounded = true;
      this.jumpsLeft = 2;
    } else if (this.y < FLOOR_Y) {
      // Check if walked off platform
      let onPlat = false;
      for (const plat of arena.platforms) {
        if (this.x >= plat.x - 10 && this.x <= plat.x + plat.w + 10 && Math.abs(this.y - plat.y) < 3) {
          onPlat = true;
          break;
        }
      }
      if (!onPlat) this.grounded = false;
    }
  }

  computeAI(dt, opponent) {
    const out = {
      left: false,
      right: false,
      jumpPressed: false,
      down: false,
      block: false,
      dash: false,
      melee: false,
      attack: false,
      skill1: false,
      skill2: false,
    };
    if (!opponent || opponent.state === "ko") return out;

    const dx = opponent.x - this.x;
    const dist = Math.abs(dx);
    const dy = opponent.y - this.y;

    const reaction =
      this.aiDiff === "insane"
        ? 0.04
        : this.aiDiff === "hard"
        ? 0.08
        : this.aiDiff === "normal"
        ? 0.16
        : 0.28;
    this.aiTimer -= dt;

    // Reactive defense
    if (opponent.isAttacking() && dist < 145) {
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

      if (dist > 140) {
        if (this.meta.ranged && dist < 420 && roll < 0.38) {
          out.attack = true;
        } else if (
          dist > 240 &&
          roll < (this.aiDiff === "insane" ? 0.45 : 0.22) &&
          this.dashCooldown <= 0
        ) {
          out.dash = true;
        }
        this.aiAction = dx > 0 ? "right" : "left";
      } else {
        this.aiAction = null;
        if (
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

      if (dy < -80 && roll < 0.35) {
        out.jumpPressed = true;
      }
    }

    if (this.aiAction === "right") out.right = true;
    if (this.aiAction === "left") out.left = true;
    if (dist > 95) {
      if (dx > 0) out.right = true;
      else out.left = true;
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
    // Ground shadow
    const shadowScale = Math.max(0.35, 1 - (FLOOR_Y - this.y) / 420);
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(this.x, FLOOR_Y + 3, 38 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dash afterimages
    for (const g of this.afterimages) {
      const a = (g.life / g.maxLife) * 0.42;
      this.drawFrame(ctx, g.frame, g.x, g.y, g.facing, a, this.meta.color);
    }

    // Enrage aura for Boss
    if (this.isBoss && this.enraged && this.state !== "ko") {
      ctx.save();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
      ctx.fillStyle = "rgba(245, 158, 11, 0.12)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 75, 58, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Main sprite
    const frame = this.getCurrentFrame();
    const blink = this.invulnTimer > 0 && Math.floor(this.animTime * 16) % 2 === 0;
    const alpha = this.state === "ko" ? 0.72 : blink ? 0.45 : 1;
    this.drawFrame(
      ctx,
      frame,
      this.x,
      this.y,
      this.facing,
      alpha,
      this.hitFlash > 0 ? "#ffffff" : null
    );

    // Block shield aura
    if (this.state === "block") {
      ctx.save();
      ctx.strokeStyle = this.slot === 1 ? "#38bdf8" : "#fb7185";
      ctx.fillStyle = this.slot === 1 ? "rgba(56,189,248,0.16)" : "rgba(251,113,133,0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x + this.facing * 12, this.y - 58, 52, -1.1, 1.1, this.facing < 0);
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    // Power / Speed buff aura
    if ((this.powerBuffTimer > 0 || this.speedBuffTimer > 0) && this.state !== "ko") {
      ctx.save();
      ctx.strokeStyle = this.powerBuffTimer > 0 ? "rgba(249, 115, 22, 0.7)" : "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 58 * this.scale, 42 * this.scale, 64 * this.scale, 0, 0, Math.PI * 2);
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
    const tagY = this.y - 134 * this.scale;
    ctx.strokeText(tag, this.x, tagY);
    ctx.fillText(tag, this.x, tagY);
    ctx.restore();
  }

  drawFrame(ctx, frame, x, y, facing, alpha = 1, tint = null) {
    if (!frame || !this.image) return;
    const s = SPRITE_SCALE * this.scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * s, s);
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      this.image,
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
        this.image,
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
    return this.meta.power * (this.powerBuffTimer > 0 ? 1.32 : 1);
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
