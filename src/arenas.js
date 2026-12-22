/**
 * Arena definitions and procedural parallax rendering.
 */
export const ARENA_WIDTH = 1400;
export const ARENA_HEIGHT = 760;
export const FLOOR_Y = 635;

export const ARENAS = [
  {
    id: "multiverse",
    name: "Đấu Trường Đa Vũ Trụ",
    skyTop: "#090d24",
    skyBot: "#1e1b4b",
    glowColor: "rgba(56, 189, 248, 0.28)",
    floorColor: "#1e293b",
    floorTop: "#38bdf8",
    platformColor: "#334155",
    platformTop: "#818cf8",
    particleColor: "rgba(147, 197, 253, 0.7)",
    platforms: [
      { x: 260, y: 470, w: 230 },
      { x: 910, y: 470, w: 230 },
    ],
  },
  {
    id: "volcano",
    name: "Thung Lũng Dung Nham",
    skyTop: "#1a0608",
    skyBot: "#450a0a",
    glowColor: "rgba(249, 115, 22, 0.32)",
    floorColor: "#291815",
    floorTop: "#f97316",
    platformColor: "#3f221c",
    platformTop: "#fb923c",
    particleColor: "rgba(251, 146, 60, 0.85)",
    platforms: [
      { x: 210, y: 485, w: 210 },
      { x: 585, y: 390, w: 230 },
      { x: 980, y: 485, w: 210 },
    ],
  },
  {
    id: "moonlight",
    name: "Đấu Trường Đêm Trăng",
    skyTop: "#040b14",
    skyBot: "#0f2942",
    glowColor: "rgba(167, 243, 208, 0.22)",
    floorColor: "#16202a",
    floorTop: "#34d399",
    platformColor: "#1e2e3b",
    platformTop: "#6ee7b7",
    particleColor: "rgba(244, 114, 182, 0.75)",
    platforms: [
      { x: 310, y: 460, w: 240 },
      { x: 850, y: 460, w: 240 },
    ],
  },
];

export class ArenaRenderer {
  constructor() {
    this.motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * ARENA_WIDTH,
      y: Math.random() * FLOOR_Y,
      r: 1.5 + Math.random() * 2.8,
      vy: -12 - Math.random() * 28,
      vx: (Math.random() - 0.5) * 20,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  update(dt) {
    for (const m of this.motes) {
      m.y += m.vy * dt;
      m.x += (m.vx + Math.sin(m.phase) * 10) * dt;
      m.phase += dt * 2;
      if (m.y < -10) m.y = FLOOR_Y + 5;
      if (m.x < 0) m.x = ARENA_WIDTH;
      if (m.x > ARENA_WIDTH) m.x = 0;
    }
  }

  draw(ctx, arena, camX, time) {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
    grad.addColorStop(0, arena.skyTop);
    grad.addColorStop(1, arena.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(-300, -200, ARENA_WIDTH + 600, ARENA_HEIGHT + 400);

    // Parallax celestial body / portal
    const px = ARENA_WIDTH * 0.5 + (ARENA_WIDTH * 0.5 - camX) * 0.25;
    ctx.save();
    const rg = ctx.createRadialGradient(px, 220, 20, px, 220, 260);
    rg.addColorStop(0, arena.glowColor);
    rg.addColorStop(1, "transparent");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, 220, 260, 0, Math.PI * 2);
    ctx.fill();

    if (arena.id === "moonlight") {
      ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
      ctx.beginPath();
      ctx.arc(px, 200, 72, 0, Math.PI * 2);
      ctx.fill();
    } else if (arena.id === "multiverse") {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, 230, 110 + Math.sin(time * 2) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.2)";
      ctx.beginPath();
      ctx.arc(px, 230, 145 - Math.sin(time * 2) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Distant pillars / silhouettes
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    for (let i = 0; i < 8; i++) {
      const bx = i * 210 - 60 + (ARENA_WIDTH * 0.5 - camX) * 0.12;
      const bh = 180 + ((i * 73) % 140);
      ctx.fillRect(bx, FLOOR_Y - bh, 85, bh);
    }

    // Ambient motes
    ctx.fillStyle = arena.particleColor;
    for (const m of this.motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Platforms
    for (const p of arena.platforms) {
      ctx.fillStyle = arena.platformColor;
      ctx.fillRect(p.x, p.y, p.w, 16);
      ctx.fillStyle = arena.platformTop;
      ctx.fillRect(p.x, p.y, p.w, 4);
    }

    // Main Arena Floor
    ctx.fillStyle = arena.floorColor;
    ctx.fillRect(-300, FLOOR_Y, ARENA_WIDTH + 600, 300);
    ctx.fillStyle = arena.floorTop;
    ctx.fillRect(-300, FLOOR_Y, ARENA_WIDTH + 600, 5);

    // Subtle grid lines on floor
    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= ARENA_WIDTH; gx += 70) {
      ctx.beginPath();
      ctx.moveTo(gx, FLOOR_Y + 5);
      ctx.lineTo(gx + (gx - ARENA_WIDTH / 2) * 0.25, FLOOR_Y + 140);
      ctx.stroke();
    }

    // Arena Boundary Glows
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(36, FLOOR_Y - 120, 4, 120);
    ctx.fillRect(ARENA_WIDTH - 40, FLOOR_Y - 120, 4, 120);
  }
}
