/**
 * Visual effects manager: particles, shockwaves, slash arcs, and floating damage numbers.
 */
const MAX_PARTICLES = 180;

export class VFXManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.slashes = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.slashes.length = 0;
  }

  spawnHitSparks(x, y, color = "#fde047", count = 14, speed = 380) {
    const room = MAX_PARTICLES - this.particles.length;
    const n = Math.min(count, Math.max(0, room));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2.5 + Math.random() * 4.5,
        color,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.44,
        gravity: 520,
      });
    }
  }

  spawnDust(x, y, dir = 1, count = 6) {
    const room = MAX_PARTICLES - this.particles.length;
    const n = Math.min(count, Math.max(0, room));
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 8,
        vx: -dir * (30 + Math.random() * 90),
        vy: -20 - Math.random() * 60,
        size: 4 + Math.random() * 6,
        color: "rgba(226, 232, 240, 0.55)",
        life: 0.25 + Math.random() * 0.15,
        maxLife: 0.4,
        gravity: -20,
      });
    }
  }

  spawnRing(x, y, color = "#38bdf8", maxRadius = 110, duration = 0.3) {
    this.rings.push({
      x,
      y,
      color,
      radius: 12,
      maxRadius,
      life: duration,
      maxLife: duration,
    });
  }

  spawnSlash(x, y, dir = 1, color = "#e879f9", radius = 75) {
    this.slashes.push({
      x,
      y,
      dir,
      color,
      radius,
      life: 0.18,
      maxLife: 0.18,
    });
  }

  spawnDamageText(x, y, text, color = "#fff", big = false) {
    this.texts.push({
      x: x + (Math.random() - 0.5) * 24,
      y,
      vy: big ? -130 : -95,
      text: String(text),
      color,
      big,
      life: big ? 0.85 : 0.65,
      maxLife: big ? 0.85 : 0.65,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 14 + (r.maxRadius - 14) * (1 - Math.pow(1 - t, 2));
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }

  draw(ctx) {
    const prevAlpha = ctx.globalAlpha;

    // Rings
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Slashes
    if (this.slashes.length > 0) {
      const prevCap = ctx.lineCap;
      ctx.lineCap = "round";
      for (const s of this.slashes) {
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(s.dir, 1);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 8 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, -0.85, 0.85);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 0.95, -0.65, 0.65);
        ctx.stroke();
        ctx.restore();
      }
      ctx.lineCap = prevCap;
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }

    // Damage texts
    if (this.texts.length > 0) {
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      for (const t of this.texts) {
        const alpha = Math.min(1, (t.life / t.maxLife) * 1.5);
        ctx.globalAlpha = alpha;
        ctx.font = t.big ? "900 28px Inter, sans-serif" : "800 20px Inter, sans-serif";
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
    }

    ctx.globalAlpha = prevAlpha;
  }
}
