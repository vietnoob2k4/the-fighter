/**
 * Top-Down 2.5D Arena definitions and cached tilemap rendering.
 */
export const ARENA_WIDTH = 1600;
export const ARENA_HEIGHT = 980;
export const TOP_WALL_H = 145;
export const FLOOR_Y = 635;

export function getArenaWidth(arena) {
  return arena && arena.width ? arena.width : ARENA_WIDTH;
}

export function getArenaHeight(arena) {
  return arena && arena.height ? arena.height : ARENA_HEIGHT;
}

export const ARENAS = [
  {
    id: "colosseum",
    name: "Đấu Trường Cổ Đại",
    width: 1600,
    height: 980,
    skyTop: "#0f172a",
    skyBot: "#1e293b",
    glowColor: "rgba(251, 191, 36, 0.25)",
    floorColor: "#3a352f",
    floorTop: "#fbbf24",
    particleColor: "rgba(253, 224, 71, 0.55)",
    floorTiles: [
      "floor_stone_cobble",
      "floor_stone_cracked",
      "floor_sand_blood",
      "floor_stone_emblem",
      "floor_sand_blood2",
      "floor_stone_cracked2",
      "floor_stone_cobble2",
    ],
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
      { tile: "banner_red_dragon", x: 180, y: 120, w: 62, h: 132 },
      { tile: "banner_blue_eagle", x: 1358, y: 120, w: 62, h: 132 },
      { tile: "pillar_1", x: 420, y: 310, w: 54, h: 175 },
      { tile: "pillar_1", x: 1126, y: 310, w: 54, h: 175 },
      { tile: "podium", x: 705, y: 470, w: 190, h: 76 },
      { tile: "brazier_1", x: 420, y: 690, w: 52, h: 82, glow: "#f97316" },
      { tile: "brazier_2", x: 1128, y: 690, w: 52, h: 82, glow: "#f97316" },
      { tile: "rack_spears", x: 170, y: 500, w: 86, h: 115 },
      { tile: "dummy_1", x: 1340, y: 500, w: 64, h: 122 },
      { tile: "fence_1", x: 120, y: 840, w: 120, h: 64 },
      { tile: "fence_2", x: 1360, y: 840, w: 120, h: 64 },
    ],
    zones: [
      { x: 800, y: 520, radius: 75, kind: "power", label: "BỤC CHIẾN THẦN (+DMG)" },
    ],
  },
  {
    id: "jungle",
    name: "Rừng Rậm Cổ Đại (Rộng)",
    width: 2400,
    height: 1350,
    style: "jungle",
    skyTop: "#052e16",
    skyBot: "#14532d",
    glowColor: "rgba(74, 222, 128, 0.24)",
    floorColor: "#2e2418",
    floorTop: "#4ade80",
    particleColor: "rgba(163, 230, 53, 0.65)",
    floorTiles: [
      "jungle_floor_grass",
      "jungle_floor_moss",
      "jungle_floor_dirt_grass",
      "jungle_floor_flowers",
      "jungle_floor_stones",
      "jungle_floor_roots",
      "jungle_floor_fern",
      "jungle_floor_moss",
    ],
    wallPattern: [
      "jungle_tree_canopy",
      "jungle_palm1",
      "jungle_tree_giant1",
      "jungle_waterfall_wide",
      "jungle_tree_giant2",
      "jungle_palm2",
      "jungle_tree_canopy",
    ],
    edgeWall: "jungle_palisade",
    props: [
      // Camp North-West
      { tile: "jungle_watchtower", x: 140, y: 170, w: 120, h: 250 },
      { tile: "jungle_tent1", x: 310, y: 260, w: 155, h: 120 },
      { tile: "jungle_crates", x: 220, y: 520, w: 110, h: 92 },
      { tile: "jungle_campfire", x: 430, y: 460, w: 78, h: 72, glow: "#f97316" },
      // River & Waterfall
      { tile: "jungle_waterfall_wide", x: 980, y: 80, w: 320, h: 230 },
      { tile: "jungle_bridge_rope", x: 640, y: 740, w: 260, h: 86 },
      { tile: "jungle_bridge_log", x: 1480, y: 740, w: 240, h: 76 },
      // Temple Center
      { tile: "jungle_ruin_pillar", x: 1020, y: 460, w: 78, h: 185 },
      { tile: "jungle_ruin_arch", x: 1120, y: 430, w: 225, h: 195 },
      { tile: "jungle_statue_totem", x: 1370, y: 460, w: 84, h: 195 },
      { tile: "jungle_torch", x: 1100, y: 630, w: 40, h: 110, glow: "#4ade80" },
      { tile: "jungle_torch", x: 1340, y: 630, w: 40, h: 110, glow: "#4ade80" },
      // Deep Jungle South & East
      { tile: "jungle_tree_giant1", x: 1820, y: 260, w: 215, h: 255 },
      { tile: "jungle_plant_trap", x: 1865, y: 890, w: 104, h: 96 },
      { tile: "jungle_plant_trap", x: 520, y: 960, w: 104, h: 96 },
      { tile: "jungle_tent2", x: 2040, y: 920, w: 155, h: 118 },
      { tile: "jungle_totem", x: 2180, y: 540, w: 85, h: 135 },
      { tile: "jungle_log", x: 820, y: 1040, w: 155, h: 92 },
      { tile: "jungle_fern_big", x: 1560, y: 1050, w: 110, h: 105 },
      { tile: "jungle_stump", x: 280, y: 1040, w: 102, h: 72 },
    ],
    hazards: [
      { x: 1865, y: 920, w: 104, h: 66, dmg: 38, knockY: -360, label: "CÂY ĂN THỊT!" },
      { x: 520, y: 990, w: 104, h: 66, dmg: 38, knockY: -360, label: "CÂY ĂN THỊT!" },
    ],
    zones: [
      { x: 469, y: 520, radius: 68, kind: "heal", label: "LỬA TRẠI (+HP)" },
      { x: 1232, y: 650, radius: 80, kind: "energy", label: "ĐỀN CỔ (+⚡)" },
    ],
  },
  {
    id: "multiverse",
    name: "Đấu Trường Đa Vũ Trụ",
    width: 1600,
    height: 980,
    skyTop: "#090d24",
    skyBot: "#1e1b4b",
    glowColor: "rgba(56, 189, 248, 0.28)",
    floorColor: "#1e293b",
    floorTop: "#38bdf8",
    particleColor: "rgba(147, 197, 253, 0.7)",
    floorTiles: [
      "floor_checker",
      "floor_rune_blue",
      "floor_stone_circle",
      "floor_checker2",
      "floor_rune_red",
      "floor_checker",
    ],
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
      { tile: "banner_blue_eagle", x: 180, y: 120, w: 60, h: 135 },
      { tile: "banner_red_lion", x: 1360, y: 120, w: 60, h: 135 },
      { tile: "rune_pad_blue", x: 340, y: 490, w: 120, h: 64, glow: "#38bdf8" },
      { tile: "fountain", x: 740, y: 450, w: 120, h: 125, glow: "#60a5fa" },
      { tile: "rune_pad_red", x: 1140, y: 490, w: 120, h: 64, glow: "#f43f5e" },
      { tile: "pillar_2", x: 540, y: 260, w: 50, h: 175 },
      { tile: "pillar_2", x: 1010, y: 260, w: 50, h: 175 },
      { tile: "torch_1", x: 340, y: 740, w: 46, h: 88, glow: "#38bdf8" },
      { tile: "torch_2", x: 1214, y: 740, w: 46, h: 88, glow: "#f43f5e" },
    ],
    zones: [
      { x: 400, y: 530, radius: 65, kind: "energy", label: "RUNE XANH (+⚡)" },
      { x: 800, y: 550, radius: 70, kind: "heal", label: "ĐÀI NƯỚC (+HP)" },
      { x: 1200, y: 530, radius: 65, kind: "power", label: "RUNE ĐỎ (+DMG)" },
    ],
  },
  {
    id: "volcano",
    name: "Thung Lũng Dung Nham",
    width: 1600,
    height: 980,
    skyTop: "#1a0608",
    skyBot: "#450a0a",
    glowColor: "rgba(249, 115, 22, 0.32)",
    floorColor: "#291815",
    floorTop: "#f97316",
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
      { tile: "spikes_blood", x: 240, y: 360, w: 96, h: 54 },
      { tile: "spikes_steel", x: 1260, y: 360, w: 72, h: 56 },
      { tile: "fire_vent", x: 470, y: 690, w: 66, h: 66, glow: "#fb923c" },
      { tile: "lava_core", x: 740, y: 500, w: 120, h: 64, glow: "#ef4444" },
      { tile: "fire_vent", x: 1064, y: 690, w: 66, h: 66, glow: "#fb923c" },
      { tile: "brazier_1", x: 350, y: 260, w: 50, h: 80, glow: "#f97316" },
      { tile: "brazier_2", x: 1200, y: 260, w: 50, h: 80, glow: "#f97316" },
      { tile: "barricade_1", x: 200, y: 740, w: 88, h: 68 },
      { tile: "barricade_2", x: 1310, y: 740, w: 92, h: 68 },
    ],
    hazards: [
      { x: 240, y: 365, w: 96, h: 48, dmg: 34, knockY: -340, label: "GAI MÁU!" },
      { x: 1260, y: 365, w: 72, h: 48, dmg: 34, knockY: -340, label: "GAI THÉP!" },
      { x: 470, y: 695, w: 66, h: 56, dmg: 38, knockY: -410, label: "PHUN LỬA!" },
      { x: 740, y: 505, w: 120, h: 56, dmg: 45, knockY: -450, label: "DUNG NHAM!" },
      { x: 1064, y: 695, w: 66, h: 56, dmg: 38, knockY: -410, label: "PHUN LỬA!" },
    ],
  },
  {
    id: "moonlight",
    name: "Đấu Trường Đêm Trăng",
    width: 1600,
    height: 980,
    skyTop: "#040b14",
    skyBot: "#0f2942",
    glowColor: "rgba(167, 243, 208, 0.22)",
    floorColor: "#16202a",
    floorTop: "#34d399",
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
      { tile: "banner_blue_horse", x: 180, y: 120, w: 60, h: 135 },
      { tile: "banner_blue_eagle", x: 1360, y: 120, w: 60, h: 135 },
      { tile: "torch_3", x: 350, y: 310, w: 44, h: 88, glow: "#34d399" },
      { tile: "torch_3", x: 1206, y: 310, w: 44, h: 88, glow: "#34d399" },
      { tile: "pillar_2", x: 520, y: 270, w: 50, h: 175 },
      { tile: "pillar_2", x: 1030, y: 270, w: 50, h: 175 },
      { tile: "fountain", x: 740, y: 470, w: 120, h: 122, glow: "#6ee7b7" },
      { tile: "stairs_front", x: 350, y: 690, w: 112, h: 110 },
      { tile: "stairs_front2", x: 1138, y: 690, w: 112, h: 110 },
    ],
    zones: [
      { x: 800, y: 560, radius: 70, kind: "heal", label: "SUỐI ÁNH TRĂNG (+HP)" },
    ],
  },
  {
    id: "beach",
    name: "Bãi Biển Nhiệt Đới (Rộng)",
    width: 2200,
    height: 1250,
    style: "beach",
    skyTop: "#0284c7",
    skyBot: "#7dd3fc",
    glowColor: "rgba(253, 224, 71, 0.35)",
    floorColor: "#d6b072",
    floorTop: "#fde047",
    particleColor: "rgba(255, 255, 255, 0.7)",
    floorTiles: [
      "beach_floor_sand",
      "beach_floor_sand_wave",
      "beach_floor_shells",
      "beach_floor_surf",
      "beach_floor_sand",
      "beach_floor_pebbles",
      "beach_floor_grass_sand",
    ],
    wallPattern: [
      "beach_floor_water",
      "beach_floor_coral",
      "beach_floor_water",
      "beach_floor_tidepool",
      "beach_floor_water",
    ],
    edgeWall: "beach_cliff_l",
    props: [
      { tile: "beach_palm_pair", x: 150, y: 180, w: 135, h: 220 },
      { tile: "beach_lifeguard", x: 360, y: 240, w: 145, h: 205 },
      { tile: "beach_surfboards", x: 560, y: 540, w: 185, h: 115 },
      { tile: "beach_umbrella_blue", x: 420, y: 790, w: 105, h: 145 },
      { tile: "beach_sandcastle", x: 760, y: 840, w: 96, h: 95 },
      { tile: "beach_volleyball", x: 990, y: 520, w: 205, h: 135 },
      { tile: "beach_tiki_hut", x: 1320, y: 280, w: 175, h: 195 },
      { tile: "beach_umbrella_red", x: 1560, y: 780, w: 105, h: 145 },
      { tile: "beach_hammock", x: 1780, y: 320, w: 205, h: 145 },
      { tile: "beach_boat", x: 1820, y: 880, w: 215, h: 135 },
      { tile: "beach_palm_single", x: 1980, y: 520, w: 115, h: 200 },
      { tile: "beach_pier_wide", x: 970, y: 980, w: 260, h: 95 },
    ],
    zones: [
      { x: 1408, y: 450, radius: 80, kind: "heal", label: "CHÒI NGHỈ (+HP)" },
      { x: 1090, y: 630, radius: 75, kind: "energy", label: "BÃI BIỂN (+⚡)" },
    ],
  },
  {
    id: "prison",
    name: "Nhà Tù An Ninh (Rộng)",
    width: 2200,
    height: 1250,
    skyTop: "#090d16",
    skyBot: "#1e293b",
    glowColor: "rgba(239, 68, 68, 0.22)",
    floorColor: "#334155",
    floorTop: "#f59e0b",
    particleColor: "rgba(148, 163, 184, 0.55)",
    floorTiles: [
      "prison_floor_concrete",
      "prison_floor_cracked",
      "prison_floor_grate",
      "prison_floor_hazard",
      "prison_floor_asphalt",
      "prison_floor_drain",
      "prison_floor_tile",
    ],
    wallPattern: [
      "prison_wall_barbed",
      "prison_wall_cell1",
      "prison_wall_bars",
      "prison_wall_gate",
      "prison_wall_concrete",
      "prison_wall_cell2",
      "prison_wall_bars",
      "prison_wall_barbed",
    ],
    edgeWall: "prison_door_steel",
    props: [
      { tile: "prison_watchtower", x: 120, y: 150, w: 145, h: 265 },
      { tile: "prison_bunk", x: 350, y: 310, w: 130, h: 135 },
      { tile: "prison_detector", x: 650, y: 290, w: 100, h: 150 },
      { tile: "prison_console", x: 820, y: 310, w: 120, h: 120, glow: "#38bdf8" },
      { tile: "prison_barbed_roll", x: 990, y: 580, w: 185, h: 68 },
      { tile: "prison_sandbags", x: 1280, y: 780, w: 175, h: 64 },
      { tile: "prison_table", x: 460, y: 780, w: 230, h: 78 },
      { tile: "prison_gym_bench", x: 1520, y: 460, w: 130, h: 125 },
      { tile: "prison_hoop", x: 1750, y: 260, w: 125, h: 185 },
      { tile: "prison_locker", x: 1920, y: 520, w: 80, h: 130 },
      { tile: "prison_crates", x: 1720, y: 880, w: 125, h: 82 },
      { tile: "prison_yard_gate", x: 1000, y: 960, w: 185, h: 140 },
    ],
    hazards: [
      { x: 990, y: 585, w: 185, h: 58, dmg: 32, knockY: -330, label: "KẼM GAI!" },
    ],
    zones: [
      { x: 880, y: 410, radius: 70, kind: "energy", label: "TRẠM ĐIỆN (+⚡)" },
    ],
  },
  {
    id: "cave",
    name: "Hang Đá Pha Lê (Rộng)",
    width: 2200,
    height: 1250,
    style: "cave",
    skyTop: "#05070e",
    skyBot: "#1a1429",
    glowColor: "rgba(168, 85, 247, 0.25)",
    floorColor: "#1f1d24",
    floorTop: "#a855f7",
    particleColor: "rgba(192, 132, 252, 0.78)",
    floorTiles: [
      "cave_floor_stone",
      "cave_floor_cracked",
      "cave_floor_cobble",
      "cave_floor_puddle",
      "cave_floor_moss",
      "cave_floor_dirt",
      "cave_floor_steps",
    ],
    wallPattern: [
      "cave_wall_1",
      "cave_wall_tunnel",
      "cave_wall_2",
      "cave_wall_arch",
      "cave_wall_moss",
      "cave_wall_ruin",
      "cave_wall_1",
    ],
    edgeWall: "cave_wall_1",
    props: [
      { tile: "cave_crystal_purple", x: 220, y: 310, w: 92, h: 115, glow: "#a855f7" },
      { tile: "cave_cart_gems", x: 420, y: 740, w: 105, h: 96, glow: "#38bdf8" },
      { tile: "cave_support_beam", x: 640, y: 270, w: 120, h: 135 },
      { tile: "cave_crystal_blue", x: 820, y: 480, w: 96, h: 120, glow: "#38bdf8" },
      { tile: "cave_pillar1", x: 1050, y: 290, w: 85, h: 170 },
      { tile: "cave_campfire", x: 1050, y: 690, w: 92, h: 82, glow: "#f97316" },
      { tile: "cave_chest", x: 1260, y: 520, w: 88, h: 82, glow: "#facc15" },
      { tile: "cave_pillar2", x: 1450, y: 290, w: 95, h: 175 },
      { tile: "cave_crystal_green", x: 1620, y: 760, w: 90, h: 115, glow: "#4ade80" },
      { tile: "cave_barrel_tnt", x: 1480, y: 820, w: 95, h: 92 },
      { tile: "cave_skeleton", x: 1850, y: 520, w: 92, h: 76 },
      { tile: "cave_mushroom_blue", x: 760, y: 920, w: 76, h: 85, glow: "#60a5fa" },
      { tile: "cave_stalagmite", x: 1960, y: 860, w: 85, h: 115 },
    ],
    hazards: [
      { x: 1480, y: 830, w: 95, h: 72, dmg: 42, knockY: -400, label: "THÙNG TNT!" },
    ],
    zones: [
      { x: 868, y: 570, radius: 68, kind: "energy", label: "PHA LÊ XANH (+⚡)" },
      { x: 1096, y: 750, radius: 68, kind: "heal", label: "LỬA TRẠI (+HP)" },
      { x: 266, y: 400, radius: 68, kind: "power", label: "PHA LÊ TÍM (+DMG)" },
    ],
  },
];

const BACKDROP_TILES = [
  "wall_battlement",
  "jungle_tree_canopy",
  "jungle_palm2",
  "jungle_bush",
  "jungle_fern_big",
  "beach_floor_water",
  "cave_stalactite1",
  "cave_stalactite2",
];

function collectArenaTileNames(arenas) {
  const names = new Set(BACKDROP_TILES);
  for (const a of arenas) {
    for (const t of a.floorTiles || []) names.add(t);
    for (const t of a.wallPattern || []) names.add(t);
    if (a.edgeWall) names.add(a.edgeWall);
    for (const p of a.props || []) if (p.tile) names.add(p.tile);
  }
  return names;
}

export class ArenaRenderer {
  constructor() {
    this.tiles = new Map();
    this.tileVersion = 0;
    this.arenaCaches = new Map();
    this.glowSprites = new Map();

    for (const name of collectArenaTileNames(ARENAS)) {
      const img = new Image();
      img.onload = () => {
        this.tileVersion++;
      };
      img.src = `assets/map/${name}.png`;
      this.tiles.set(name, img);
    }

    this.motes = Array.from({ length: 56 }, () => ({
      x: Math.random() * 2400,
      y: Math.random() * 1350,
      r: 1.5 + Math.random() * 2.8,
      vy: -12 - Math.random() * 24,
      vx: (Math.random() - 0.5) * 18,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  getTile(name) {
    const img = this.tiles.get(name);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getGlowSprite(color) {
    let sprite = this.glowSprites.get(color);
    if (sprite) return sprite;
    sprite = document.createElement("canvas");
    sprite.width = 128;
    sprite.height = 128;
    const gctx = sprite.getContext("2d");
    const g = gctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, color + "55");
    g.addColorStop(1, "transparent");
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 128, 128);
    this.glowSprites.set(color, sprite);
    return sprite;
  }

  getArenaCache(arena) {
    const existing = this.arenaCaches.get(arena.id);
    if (existing && existing.tileVersion === this.tileVersion) {
      return existing;
    }

    const arenaW = getArenaWidth(arena);
    const arenaH = getArenaHeight(arena);
    const pad = 280;
    const totalW = arenaW + pad * 2;
    const totalH = arenaH + pad * 2;

    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = totalW;
    floorCanvas.height = totalH;
    const fctx = floorCanvas.getContext("2d");
    fctx.imageSmoothingEnabled = false;
    fctx.translate(pad, pad);

    // Outer void / dark border
    fctx.fillStyle = arena.skyTop;
    fctx.fillRect(-pad, -pad, totalW, totalH);

    // Full 2D Top-Down Floor Grid (TOP_WALL_H .. arenaH)
    const floorTiles = arena.floorTiles || ["floor_stone_cobble"];
    const tileSize = 112;
    fctx.fillStyle = arena.floorColor;
    fctx.fillRect(0, TOP_WALL_H, arenaW, arenaH - TOP_WALL_H);

    let row = 0;
    for (let fy = TOP_WALL_H; fy < arenaH; fy += tileSize) {
      let col = 0;
      const drawH = Math.min(tileSize, arenaH - fy);
      for (let fx = 0; fx < arenaW; fx += tileSize) {
        const idx = ((col + row * 3) % floorTiles.length + floorTiles.length) % floorTiles.length;
        const fImg = this.getTile(floorTiles[idx]);
        const drawW = Math.min(tileSize, arenaW - fx);
        if (fImg) {
          fctx.drawImage(fImg, fx, fy, drawW, drawH);
        }
        col++;
      }
      row++;
    }

    // Top Border Wall (y = 0 .. TOP_WALL_H)
    const wallPattern = arena.wallPattern || ["wall_solid"];
    const wallW = 200;
    const wallCols = Math.ceil(arenaW / wallW);
    for (let i = 0; i < wallCols; i++) {
      const idx = i % wallPattern.length;
      const wImg = this.getTile(wallPattern[idx]);
      const wx = i * wallW;
      const w = Math.min(wallW, arenaW - wx);
      if (wImg) {
        fctx.drawImage(wImg, wx, 0, w, TOP_WALL_H + 10);
      }
    }

    // Crisp arena border frame
    fctx.strokeStyle = arena.floorTop;
    fctx.lineWidth = 4;
    fctx.globalAlpha = 0.65;
    fctx.strokeRect(2, TOP_WALL_H, arenaW - 4, arenaH - TOP_WALL_H - 2);
    fctx.globalAlpha = 1;

    const cache = {
      tileVersion: this.tileVersion,
      pad,
      floorCanvas,
      glowProps: (arena.props || []).filter((p) => p.glow),
    };
    this.arenaCaches.set(arena.id, cache);
    return cache;
  }

  update(dt) {
    for (const m of this.motes) {
      m.y += m.vy * dt;
      m.x += (m.vx + Math.sin(m.phase) * 10) * dt;
      m.phase += dt * 2;
      if (m.y < 0) m.y = 1350;
      if (m.x < 0) m.x = 2400;
      if (m.x > 2400) m.x = 0;
    }
  }

  draw(ctx, arena, _camX, time) {
    const arenaW = getArenaWidth(arena);
    const arenaH = getArenaHeight(arena);
    const cache = this.getArenaCache(arena);

    ctx.drawImage(cache.floorCanvas, -cache.pad, -cache.pad);

    // Animated prop glows
    for (const p of cache.glowProps) {
      const pulse = 0.72 + Math.sin(time * 6 + p.x * 0.05) * 0.2;
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.5;
      const r = Math.max(p.w, p.h) * 0.95;
      ctx.globalAlpha = pulse;
      ctx.drawImage(this.getGlowSprite(p.glow), cx - r, cy - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;

    // Ambient motes across 2D arena
    ctx.fillStyle = arena.particleColor;
    ctx.beginPath();
    for (const m of this.motes) {
      if (m.x <= arenaW && m.y <= arenaH) {
        ctx.moveTo(m.x + m.r, m.y);
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
}
