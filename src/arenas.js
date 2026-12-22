/**
 * Arena definitions and tilemap-based rendering using extracted assets in assets/map/.
 */
export const ARENA_WIDTH = 1400;
export const ARENA_HEIGHT = 760;
export const FLOOR_Y = 635;

export const ARENAS = [
  {
    id: "colosseum",
    name: "Đấu Trường Cổ Đại",
    skyTop: "#0f172a",
    skyBot: "#334155",
    glowColor: "rgba(251, 191, 36, 0.25)",
    floorColor: "#3a352f",
    floorTop: "#fbbf24",
    platformColor: "#57534e",
    platformTop: "#f59e0b",
    particleColor: "rgba(253, 224, 71, 0.65)",
    floorTiles: [
      "floor_stone_cobble",
      "floor_stone_cracked",
      "floor_sand_blood",
      "floor_stone_emblem",
      "floor_sand_blood2",
      "floor_stone_cracked2",
      "floor_stone_cobble2",
    ],
    platformTile: "bridge_arch",
    wallPattern: [
      "wall_battlement_l",
      "wall_window",
      "wall_solid",
      "wall_arch_gate",
      "wall_solid",
      "wall_window",
      "wall_battlement_r",
    ],
    edgeWall: "wall_palisade",
    props: [
      { tile: "banner_red_dragon", x: 165, y: FLOOR_Y - 132, w: 62, h: 132 },
      { tile: "rack_spears", x: 255, y: FLOOR_Y - 115, w: 86, h: 115 },
      { tile: "brazier_1", x: 385, y: FLOOR_Y - 78, w: 48, h: 78, glow: "#f97316" },
      { tile: "pillar_1", x: 525, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "podium", x: 605, y: FLOOR_Y - 76, w: 190, h: 76 },
      { tile: "pillar_1", x: 825, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "brazier_2", x: 965, y: FLOOR_Y - 78, w: 48, h: 78, glow: "#f97316" },
      { tile: "dummy_1", x: 1065, y: FLOOR_Y - 122, w: 64, h: 122 },
      { tile: "banner_blue_eagle", x: 1170, y: FLOOR_Y - 132, w: 62, h: 132 },
      { tile: "fence_1", x: 70, y: FLOOR_Y - 62, w: 115, h: 62 },
      { tile: "fence_2", x: 1215, y: FLOOR_Y - 62, w: 115, h: 62 },
    ],
    platforms: [
      { x: 250, y: 470, w: 230 },
      { x: 920, y: 470, w: 230 },
    ],
  },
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
    floorTiles: [
      "floor_checker",
      "floor_rune_blue",
      "floor_stone_circle",
      "floor_checker2",
      "floor_rune_red",
      "floor_checker",
    ],
    platformTile: "ledge_stone",
    wallPattern: [
      "wall_battlement",
      "wall_open_arch",
      "wall_iron_bars",
      "wall_arch_gate",
      "wall_iron_bars",
      "wall_open_arch",
      "wall_battlement2",
    ],
    edgeWall: "wall_iron_spikes",
    props: [
      { tile: "chains", x: 190, y: FLOOR_Y - 220, w: 130, h: 86 },
      { tile: "banner_blue_eagle", x: 140, y: FLOOR_Y - 135, w: 60, h: 135 },
      { tile: "torch_1", x: 325, y: FLOOR_Y - 88, w: 46, h: 88, glow: "#38bdf8" },
      { tile: "rune_pad_blue", x: 375, y: FLOOR_Y - 28, w: 110, h: 56, glow: "#38bdf8" },
      { tile: "pillar_2", x: 540, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "fountain", x: 640, y: FLOOR_Y - 125, w: 120, h: 125, glow: "#60a5fa" },
      { tile: "pillar_2", x: 810, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "rune_pad_red", x: 915, y: FLOOR_Y - 28, w: 110, h: 56, glow: "#f43f5e" },
      { tile: "torch_2", x: 1030, y: FLOOR_Y - 88, w: 46, h: 88, glow: "#f43f5e" },
      { tile: "banner_red_lion", x: 1200, y: FLOOR_Y - 135, w: 60, h: 135 },
      { tile: "chains", x: 1080, y: FLOOR_Y - 220, w: 130, h: 86 },
    ],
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
    floorTiles: [
      "floor_cracked_heavy",
      "tile_lava",
      "floor_cracked_heavy",
      "floor_stone_cracked",
      "floor_cracked_heavy",
      "tile_lava",
      "floor_cracked_heavy",
    ],
    platformTile: "ledge_stone",
    wallPattern: [
      "wall_ruin_l",
      "wall_cell_bars",
      "wall_ruin_r",
      "wall_wood_door",
      "wall_ruin_l",
      "wall_cell_door",
      "wall_ruin_r",
    ],
    edgeWall: "wall_iron_spikes",
    props: [
      { tile: "spikes_blood", x: 85, y: FLOOR_Y - 54, w: 96, h: 54 },
      { tile: "barricade_1", x: 215, y: FLOOR_Y - 68, w: 88, h: 68 },
      { tile: "brazier_1", x: 350, y: FLOOR_Y - 80, w: 50, h: 80, glow: "#f97316" },
      { tile: "fire_vent", x: 470, y: FLOOR_Y - 66, w: 62, h: 66, glow: "#fb923c" },
      { tile: "lava_core", x: 640, y: FLOOR_Y - 40, w: 120, h: 62, glow: "#ef4444" },
      { tile: "fire_vent", x: 868, y: FLOOR_Y - 66, w: 62, h: 66, glow: "#fb923c" },
      { tile: "brazier_2", x: 1000, y: FLOOR_Y - 80, w: 50, h: 80, glow: "#f97316" },
      { tile: "barricade_2", x: 1095, y: FLOOR_Y - 68, w: 92, h: 68 },
      { tile: "spikes_steel", x: 1225, y: FLOOR_Y - 56, w: 64, h: 56 },
    ],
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
    floorTiles: [
      "floor_stone_cobble",
      "tile_water",
      "floor_stone_emblem",
      "floor_stone_circle",
      "floor_stone_emblem",
      "tile_water",
      "floor_stone_cobble2",
    ],
    platformTile: "bridge_arch",
    wallPattern: [
      "wall_parapet",
      "wall_open_arch",
      "wall_battlement_l",
      "wall_arch_gate",
      "wall_battlement_r",
      "wall_open_arch",
      "wall_parapet",
    ],
    edgeWall: "wall_parapet",
    props: [
      { tile: "banner_blue_horse", x: 130, y: FLOOR_Y - 135, w: 60, h: 135 },
      { tile: "torch_3", x: 245, y: FLOOR_Y - 88, w: 44, h: 88, glow: "#34d399" },
      { tile: "stairs_front", x: 350, y: FLOOR_Y - 110, w: 112, h: 110 },
      { tile: "pillar_2", x: 525, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "fountain", x: 640, y: FLOOR_Y - 122, w: 120, h: 122, glow: "#6ee7b7" },
      { tile: "pillar_2", x: 825, y: FLOOR_Y - 175, w: 50, h: 175 },
      { tile: "stairs_front2", x: 938, y: FLOOR_Y - 110, w: 112, h: 110 },
      { tile: "torch_3", x: 1110, y: FLOOR_Y - 88, w: 44, h: 88, glow: "#34d399" },
      { tile: "banner_blue_eagle", x: 1210, y: FLOOR_Y - 135, w: 60, h: 135 },
    ],
    platforms: [
      { x: 310, y: 460, w: 240 },
      { x: 850, y: 460, w: 240 },
    ],
  },
];

const TILE_NAMES = [
  "floor_stone_cobble", "floor_stone_cobble2", "floor_stone_cracked", "floor_stone_cracked2",
  "floor_sand_blood", "floor_sand_blood2", "floor_stone_emblem", "floor_stone_circle",
  "floor_checker", "floor_checker2", "floor_rune_red", "floor_rune_blue", "floor_cracked_heavy",
  "wall_window", "wall_solid", "wall_wood_door", "wall_iron_spikes", "wall_palisade", "wall_palisade2",
  "wall_arch_gate", "wall_cell_bars", "wall_cell_door", "wall_iron_bars",
  "wall_battlement_r", "wall_battlement_l", "wall_battlement", "wall_battlement2",
  "wall_open_arch", "wall_parapet", "wall_ruin_l", "wall_ruin_r",
  "stairs_front", "stairs_front2", "ledge_stone", "bridge_arch", "tile_water", "tile_lava",
  "spikes_steel", "spikes_blood", "fire_vent", "rune_pad_red", "lava_core", "rune_pad_blue", "fountain",
  "banner_red_dragon", "banner_red_lion", "banner_blue_eagle", "banner_blue_horse",
  "rack_spears", "rack_axes", "dummy_1", "dummy_2", "chains",
  "barricade_1", "barricade_2", "brazier_1", "brazier_2", "torch_1", "torch_2", "torch_3",
  "fence_1", "fence_2", "podium", "pillar_1", "pillar_2",
];

export class ArenaRenderer {
  constructor() {
    this.tiles = new Map();
    for (const name of TILE_NAMES) {
      const img = new Image();
      img.src = `assets/map/${name}.png`;
      this.tiles.set(name, img);
    }

    this.motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * ARENA_WIDTH,
      y: Math.random() * FLOOR_Y,
      r: 1.5 + Math.random() * 2.8,
      vy: -12 - Math.random() * 28,
      vx: (Math.random() - 0.5) * 20,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  getTile(name) {
    const img = this.tiles.get(name);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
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
    const grad = ctx.createLinearGradient(0, -150, 0, ARENA_HEIGHT);
    grad.addColorStop(0, arena.skyTop);
    grad.addColorStop(1, arena.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(-350, -250, ARENA_WIDTH + 700, ARENA_HEIGHT + 450);

    // Parallax celestial body / portal
    const px = ARENA_WIDTH * 0.5 + (ARENA_WIDTH * 0.5 - camX) * 0.22;
    ctx.save();
    const rg = ctx.createRadialGradient(px, 200, 20, px, 200, 260);
    rg.addColorStop(0, arena.glowColor);
    rg.addColorStop(1, "transparent");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, 200, 260, 0, Math.PI * 2);
    ctx.fill();

    if (arena.id === "moonlight") {
      ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
      ctx.beginPath();
      ctx.arc(px, 185, 68, 0, Math.PI * 2);
      ctx.fill();
    } else if (arena.id === "multiverse") {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, 210, 110 + Math.sin(time * 2) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.22)";
      ctx.beginPath();
      ctx.arc(px, 210, 145 - Math.sin(time * 2) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Distant parallax battlements silhouettes
    ctx.save();
    ctx.globalAlpha = 0.28;
    const parallaxOffset = (ARENA_WIDTH * 0.5 - camX) * 0.12;
    const bgWallImg = this.getTile("wall_battlement");
    if (bgWallImg) {
      for (let bx = -220; bx < ARENA_WIDTH + 220; bx += 220) {
        ctx.drawImage(bgWallImg, bx + parallaxOffset, FLOOR_Y - 300, 220, 180);
      }
    }
    ctx.restore();

    // Main Arena Back Wall (tiled across arena width)
    const wallPattern = arena.wallPattern || ["wall_solid"];
    const wallW = 200;
    const wallH = 185;
    const wallY = FLOOR_Y - wallH;
    // Center the 7-tile wall pattern over ARENA_WIDTH (1400 = 7 * 200)
    for (let i = -1; i <= 7; i++) {
      const idx = ((i % wallPattern.length) + wallPattern.length) % wallPattern.length;
      const wImg = this.getTile(wallPattern[idx]);
      const wx = i * wallW;
      if (wImg) {
        ctx.drawImage(wImg, wx, wallY, wallW, wallH);
      } else {
        ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
        ctx.fillRect(wx, wallY, wallW - 2, wallH);
      }
    }

    // Subtle atmospheric darkening over the back wall so fighters pop clearly
    ctx.fillStyle = "rgba(6, 10, 20, 0.28)";
    ctx.fillRect(-200, wallY, ARENA_WIDTH + 400, wallH);

    // Arena Props & Decor
    if (arena.props) {
      for (const p of arena.props) {
        if (p.glow) {
          const pulse = 0.75 + Math.sin(time * 6 + p.x * 0.05) * 0.2;
          const cx = p.x + p.w * 0.5;
          const cy = p.y + p.h * 0.4;
          const r = Math.max(p.w, p.h) * 0.9;
          const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
          g.addColorStop(0, p.glow + "55");
          g.addColorStop(1, "transparent");
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const pImg = this.getTile(p.tile);
        if (pImg) {
          ctx.drawImage(pImg, p.x, p.y, p.w, p.h);
        }
      }
    }

    // Left & Right Boundary Walls
    const edgeImg = this.getTile(arena.edgeWall || "wall_palisade");
    if (edgeImg) {
      ctx.drawImage(edgeImg, -95, FLOOR_Y - 140, 140, 140);
      ctx.drawImage(edgeImg, ARENA_WIDTH - 45, FLOOR_Y - 140, 140, 140);
    }

    // Ambient motes
    ctx.fillStyle = arena.particleColor;
    for (const m of this.motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Platforms (using tiled ledge_stone / bridge_arch)
    const platImg = this.getTile(arena.platformTile || "ledge_stone");
    for (const p of arena.platforms) {
      if (platImg) {
        const segW = 92;
        const count = Math.max(2, Math.round(p.w / segW));
        const actualSegW = p.w / count;
        for (let i = 0; i < count; i++) {
          ctx.drawImage(platImg, p.x + i * actualSegW, p.y, actualSegW + 1, 56);
        }
      } else {
        ctx.fillStyle = arena.platformColor;
        ctx.fillRect(p.x, p.y, p.w, 16);
      }
      // Crisp top collision ledge highlight
      ctx.fillStyle = arena.platformTop;
      ctx.fillRect(p.x, p.y, p.w, 3);
    }

    // Main Arena Floor (tiled across floor width)
    const floorTiles = arena.floorTiles || ["floor_stone_cobble"];
    const tileSize = 112;
    ctx.fillStyle = arena.floorColor;
    ctx.fillRect(-350, FLOOR_Y, ARENA_WIDTH + 700, 320);

    for (let row = 0; row < 2; row++) {
      const fy = FLOOR_Y + row * tileSize;
      let col = 0;
      for (let fx = -224; fx < ARENA_WIDTH + 224; fx += tileSize) {
        const idx = ((col + row * 2) % floorTiles.length + floorTiles.length) % floorTiles.length;
        const fImg = this.getTile(floorTiles[idx]);
        if (fImg) {
          ctx.drawImage(fImg, fx, fy, tileSize, tileSize);
        }
        col++;
      }
    }

    // Subtle top rim along FLOOR_Y so fighters & shadows read cleanly
    ctx.fillStyle = arena.floorTop;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-350, FLOOR_Y, ARENA_WIDTH + 700, 3);
    ctx.globalAlpha = 1;

    ctx.restore();
  }
}
