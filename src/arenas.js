/**
 * Arena definitions and tilemap-based rendering using extracted assets in assets/map/.
 */
export const ARENA_WIDTH = 1400;
export const ARENA_HEIGHT = 760;
export const FLOOR_Y = 635;

export function getArenaWidth(arena) {
  return arena && arena.width ? arena.width : ARENA_WIDTH;
}

export const ARENAS = [
  {
    id: "colosseum",
    name: "Đấu Trường Cổ Đại",
    width: 1400,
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
    zones: [
      { x: 700, y: FLOOR_Y, radius: 68, kind: "power", label: "BỤC CHIẾN THẦN (+DMG)" },
    ],
  },
  {
    id: "jungle",
    name: "Rừng Rậm Cổ Đại (Rộng)",
    width: 2400,
    style: "jungle",
    skyTop: "#052e16",
    skyBot: "#14532d",
    glowColor: "rgba(74, 222, 128, 0.24)",
    floorColor: "#2e2418",
    floorTop: "#4ade80",
    platformColor: "#3f3222",
    platformTop: "#86efac",
    particleColor: "rgba(163, 230, 53, 0.75)",
    floorTiles: [
      "jungle_floor_grass",
      "jungle_floor_moss",
      "jungle_floor_dirt_grass",
      "jungle_floor_flowers",
      "jungle_floor_stones",
      "jungle_floor_river",
      "jungle_floor_lily",
      "jungle_floor_steps",
      "jungle_floor_stones",
      "jungle_floor_roots",
      "jungle_floor_fern",
      "jungle_floor_moss",
    ],
    platformTile: "jungle_cliff_plat",
    edgeWall: "jungle_palisade",
    props: [
      // Left Jungle Camp (x: 60..540)
      { tile: "jungle_watchtower", x: 65, y: FLOOR_Y - 250, w: 120, h: 250 },
      { tile: "jungle_tent1", x: 195, y: FLOOR_Y - 120, w: 155, h: 120 },
      { tile: "jungle_crates", x: 355, y: FLOOR_Y - 92, w: 110, h: 92 },
      { tile: "jungle_campfire", x: 470, y: FLOOR_Y - 68, w: 74, h: 68, glow: "#f97316" },
      { tile: "jungle_torch", x: 550, y: FLOOR_Y - 108, w: 40, h: 108, glow: "#fb923c" },

      // Waterfall & River Zone (x: 600..1020)
      { tile: "jungle_waterfall_wide", x: 635, y: FLOOR_Y - 220, w: 295, h: 220 },
      { tile: "jungle_palm1", x: 585, y: FLOOR_Y - 230, w: 145, h: 230 },
      { tile: "jungle_fern_big", x: 925, y: FLOOR_Y - 105, w: 110, h: 105 },

      // Ancient Temple Center (x: 1030..1460)
      { tile: "jungle_ruin_pillar", x: 1040, y: FLOOR_Y - 185, w: 78, h: 185 },
      { tile: "jungle_ruin_arch", x: 1125, y: FLOOR_Y - 195, w: 225, h: 195 },
      { tile: "jungle_statue_totem", x: 1365, y: FLOOR_Y - 195, w: 84, h: 195 },
      { tile: "jungle_ruin_stairs", x: 1045, y: FLOOR_Y - 76, w: 125, h: 76 },
      { tile: "jungle_torch", x: 1110, y: FLOOR_Y - 110, w: 40, h: 110, glow: "#4ade80" },
      { tile: "jungle_torch", x: 1335, y: FLOOR_Y - 110, w: 40, h: 110, glow: "#4ade80" },

      // Deep Jungle & Canopy (x: 1470..2330)
      { tile: "jungle_tree_giant1", x: 1470, y: FLOOR_Y - 255, w: 215, h: 255 },
      { tile: "jungle_vines1", x: 1580, y: FLOOR_Y - 290, w: 180, h: 120 },
      { tile: "jungle_log", x: 1695, y: FLOOR_Y - 92, w: 155, h: 92 },
      { tile: "jungle_plant_trap", x: 1865, y: FLOOR_Y - 96, w: 104, h: 96 },
      { tile: "jungle_tree_giant2", x: 1955, y: FLOOR_Y - 245, w: 205, h: 245 },
      { tile: "jungle_vines2", x: 1915, y: FLOOR_Y - 285, w: 195, h: 165 },
      { tile: "jungle_tent2", x: 2155, y: FLOOR_Y - 118, w: 155, h: 118 },
      { tile: "jungle_totem", x: 2290, y: FLOOR_Y - 135, w: 85, h: 135 },
      { tile: "jungle_banana", x: 1795, y: FLOOR_Y - 125, w: 125, h: 125 },
      { tile: "jungle_stump", x: 1455, y: FLOOR_Y - 72, w: 102, h: 72 },
    ],
    platforms: [
      { x: 180, y: 485, w: 255, tile: "jungle_bridge_log", h: 76 },
      { x: 645, y: 415, w: 280, tile: "jungle_bridge_rope", h: 92 },
      { x: 1065, y: 355, w: 270, tile: "jungle_cliff_plat2", h: 112 },
      { x: 1030, y: 510, w: 340, tile: "jungle_cliff_plat", h: 102 },
      { x: 1520, y: 425, w: 275, tile: "jungle_bridge_rope", h: 92 },
      { x: 1930, y: 485, w: 265, tile: "jungle_cliff_plat2", h: 108 },
    ],
    hazards: [
      { x: 1865, y: FLOOR_Y - 56, w: 104, h: 56, dmg: 38, knockY: -360, label: "CÂY ĂN THỊT!" },
    ],
    zones: [
      { x: 507, y: FLOOR_Y, radius: 58, kind: "heal", label: "LỬA TRẠI (+HP)" },
      { x: 1235, y: FLOOR_Y, radius: 75, kind: "energy", label: "ĐỀN CỔ (+⚡)" },
    ],
  },
  {
    id: "multiverse",
    name: "Đấu Trường Đa Vũ Trụ",
    width: 1400,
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
    zones: [
      { x: 430, y: FLOOR_Y, radius: 55, kind: "energy", label: "RUNE XANH (+⚡)" },
      { x: 700, y: FLOOR_Y, radius: 60, kind: "heal", label: "ĐÀI NƯỚC (+HP)" },
      { x: 970, y: FLOOR_Y, radius: 55, kind: "power", label: "RUNE ĐỎ (+DMG)" },
    ],
  },
  {
    id: "volcano",
    name: "Thung Lũng Dung Nham",
    width: 1400,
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
    hazards: [
      { x: 85, y: FLOOR_Y - 46, w: 96, h: 46, dmg: 34, knockY: -340, label: "GAI MÁU!" },
      { x: 470, y: FLOOR_Y - 50, w: 62, h: 50, dmg: 38, knockY: -410, label: "PHUN LỬA!" },
      { x: 640, y: FLOOR_Y - 30, w: 120, h: 32, dmg: 45, knockY: -450, label: "DUNG NHAM!" },
      { x: 868, y: FLOOR_Y - 50, w: 62, h: 50, dmg: 38, knockY: -410, label: "PHUN LỬA!" },
      { x: 1225, y: FLOOR_Y - 46, w: 64, h: 46, dmg: 34, knockY: -340, label: "GAI THÉP!" },
    ],
  },
  {
    id: "moonlight",
    name: "Đấu Trường Đêm Trăng",
    width: 1400,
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
    zones: [
      { x: 700, y: FLOOR_Y, radius: 64, kind: "heal", label: "SUỐI ÁNH TRĂNG (+HP)" },
    ],
  },
  {
    id: "beach",
    name: "Bãi Biển Nhiệt Đới (Rộng)",
    width: 2000,
    style: "beach",
    skyTop: "#0284c7",
    skyBot: "#7dd3fc",
    glowColor: "rgba(253, 224, 71, 0.35)",
    floorColor: "#d6b072",
    floorTop: "#fde047",
    platformColor: "#92400e",
    platformTop: "#fbbf24",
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
    platformTile: "beach_boardwalk",
    edgeWall: "beach_cliff_l",
    props: [
      { tile: "beach_palm_pair", x: 75, y: FLOOR_Y - 220, w: 135, h: 220 },
      { tile: "beach_lifeguard", x: 225, y: FLOOR_Y - 205, w: 145, h: 205 },
      { tile: "beach_surfboards", x: 390, y: FLOOR_Y - 115, w: 185, h: 115 },
      { tile: "beach_umbrella_blue", x: 590, y: FLOOR_Y - 145, w: 105, h: 145 },
      { tile: "beach_sandcastle", x: 715, y: FLOOR_Y - 95, w: 96, h: 95 },
      { tile: "beach_volleyball", x: 855, y: FLOOR_Y - 135, w: 205, h: 135 },
      { tile: "beach_tiki_hut", x: 1105, y: FLOOR_Y - 195, w: 175, h: 195 },
      { tile: "beach_umbrella_red", x: 1300, y: FLOOR_Y - 145, w: 105, h: 145 },
      { tile: "beach_hammock", x: 1425, y: FLOOR_Y - 145, w: 205, h: 145 },
      { tile: "beach_boat", x: 1650, y: FLOOR_Y - 135, w: 215, h: 135 },
      { tile: "beach_palm_single", x: 1850, y: FLOOR_Y - 200, w: 115, h: 200 },
      { tile: "beach_sign", x: 515, y: FLOOR_Y - 82, w: 72, h: 82 },
    ],
    platforms: [
      { x: 190, y: 485, w: 260, tile: "beach_pier_wide", h: 95, singleSprite: true },
      { x: 640, y: 410, w: 240, tile: "beach_deck_plat", h: 72 },
      { x: 1120, y: 410, w: 240, tile: "beach_deck_plat", h: 72 },
      { x: 1550, y: 485, w: 260, tile: "beach_pier_wide", h: 95, singleSprite: true },
    ],
    zones: [
      { x: 1192, y: FLOOR_Y, radius: 75, kind: "heal", label: "CHÒI NGHỈ (+HP)" },
      { x: 955, y: FLOOR_Y, radius: 65, kind: "energy", label: "BÃI BIỂN (+⚡)" },
    ],
  },
  {
    id: "prison",
    name: "Nhà Tù An Ninh (Rộng)",
    width: 2000,
    skyTop: "#090d16",
    skyBot: "#1e293b",
    glowColor: "rgba(239, 68, 68, 0.22)",
    floorColor: "#334155",
    floorTop: "#f59e0b",
    platformColor: "#475569",
    platformTop: "#fbbf24",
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
    platformTile: "prison_wall_chainlink",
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
      { tile: "prison_watchtower", x: 70, y: FLOOR_Y - 265, w: 145, h: 265 },
      { tile: "prison_spotlight", x: 225, y: FLOOR_Y - 245, w: 115, h: 90, glow: "#fef08a" },
      { tile: "prison_bunk", x: 235, y: FLOOR_Y - 135, w: 130, h: 135 },
      { tile: "prison_detector", x: 430, y: FLOOR_Y - 150, w: 100, h: 150 },
      { tile: "prison_console", x: 560, y: FLOOR_Y - 120, w: 120, h: 120, glow: "#38bdf8" },
      { tile: "prison_barbed_roll", x: 720, y: FLOOR_Y - 68, w: 185, h: 68 },
      { tile: "prison_sandbags", x: 945, y: FLOOR_Y - 64, w: 175, h: 64 },
      { tile: "prison_gym_bench", x: 1165, y: FLOOR_Y - 125, w: 130, h: 125 },
      { tile: "prison_hoop", x: 1345, y: FLOOR_Y - 185, w: 125, h: 185 },
      { tile: "prison_locker", x: 1515, y: FLOOR_Y - 130, w: 80, h: 130 },
      { tile: "prison_crates", x: 1625, y: FLOOR_Y - 82, w: 125, h: 82 },
      { tile: "prison_yard_gate", x: 1765, y: FLOOR_Y - 140, w: 185, h: 140 },
      { tile: "prison_siren", x: 980, y: FLOOR_Y - 235, w: 50, h: 62, glow: "#ef4444" },
    ],
    platforms: [
      { x: 220, y: 480, w: 240, tile: "prison_table", h: 78, singleSprite: true },
      { x: 650, y: 395, w: 260, tile: "prison_wall_chainlink", h: 82 },
      { x: 1100, y: 395, w: 260, tile: "prison_wall_chainlink", h: 82 },
      { x: 1540, y: 480, w: 240, tile: "prison_table", h: 78, singleSprite: true },
    ],
    hazards: [
      { x: 720, y: FLOOR_Y - 52, w: 185, h: 52, dmg: 32, knockY: -330, label: "KẼM GAI!" },
    ],
    zones: [
      { x: 620, y: FLOOR_Y, radius: 60, kind: "energy", label: "TRẠM ĐIỆN (+⚡)" },
    ],
  },
  {
    id: "cave",
    name: "Hang Đá Pha Lê (Rộng)",
    width: 2000,
    style: "cave",
    skyTop: "#05070e",
    skyBot: "#1a1429",
    glowColor: "rgba(168, 85, 247, 0.25)",
    floorColor: "#1f1d24",
    floorTop: "#a855f7",
    platformColor: "#312e3d",
    platformTop: "#38bdf8",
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
    platformTile: "cave_plat_wood",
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
      { tile: "cave_crystal_purple", x: 95, y: FLOOR_Y - 115, w: 92, h: 115, glow: "#a855f7" },
      { tile: "cave_cart_gems", x: 210, y: FLOOR_Y - 96, w: 105, h: 96, glow: "#38bdf8" },
      { tile: "cave_support_beam", x: 350, y: FLOOR_Y - 135, w: 120, h: 135 },
      { tile: "cave_lantern", x: 485, y: FLOOR_Y - 125, w: 72, h: 125, glow: "#facc15" },
      { tile: "cave_crystal_blue", x: 585, y: FLOOR_Y - 120, w: 96, h: 120, glow: "#38bdf8" },
      { tile: "cave_pillar1", x: 735, y: FLOOR_Y - 170, w: 85, h: 170 },
      { tile: "cave_campfire", x: 875, y: FLOOR_Y - 82, w: 92, h: 82, glow: "#f97316" },
      { tile: "cave_chest", x: 1005, y: FLOOR_Y - 82, w: 88, h: 82, glow: "#facc15" },
      { tile: "cave_pillar2", x: 1145, y: FLOOR_Y - 175, w: 95, h: 175 },
      { tile: "cave_crystal_green", x: 1295, y: FLOOR_Y - 115, w: 90, h: 115, glow: "#4ade80" },
      { tile: "cave_barrel_tnt", x: 1425, y: FLOOR_Y - 92, w: 95, h: 92 },
      { tile: "cave_skeleton", x: 1555, y: FLOOR_Y - 76, w: 92, h: 76 },
      { tile: "cave_mushroom_blue", x: 1685, y: FLOOR_Y - 85, w: 76, h: 85, glow: "#60a5fa" },
      { tile: "cave_cart_empty", x: 1785, y: FLOOR_Y - 92, w: 105, h: 92 },
      { tile: "cave_stalagmite", x: 1895, y: FLOOR_Y - 115, w: 85, h: 115 },
    ],
    platforms: [
      { x: 175, y: 485, w: 235, tile: "cave_plat_wood", h: 64 },
      { x: 560, y: 405, w: 255, tile: "cave_bridge_stone", h: 84, singleSprite: true },
      { x: 960, y: 350, w: 235, tile: "cave_bridge_rope", h: 76, singleSprite: true },
      { x: 1260, y: 425, w: 245, tile: "cave_plat_wood", h: 64 },
      { x: 1605, y: 485, w: 245, tile: "cave_bridge_stone", h: 84, singleSprite: true },
    ],
    hazards: [
      { x: 1425, y: FLOOR_Y - 68, w: 95, h: 68, dmg: 42, knockY: -400, label: "THÙNG TNT!" },
    ],
    zones: [
      { x: 633, y: FLOOR_Y, radius: 60, kind: "energy", label: "PHA LÊ XANH (+⚡)" },
      { x: 921, y: FLOOR_Y, radius: 58, kind: "heal", label: "LỬA TRẠI (+HP)" },
      { x: 140, y: FLOOR_Y, radius: 58, kind: "power", label: "PHA LÊ TÍM (+DMG)" },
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
    if (a.platformTile) names.add(a.platformTile);
    if (a.edgeWall) names.add(a.edgeWall);
    for (const p of a.props || []) if (p.tile) names.add(p.tile);
    for (const p of a.platforms || []) if (p.tile) names.add(p.tile);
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
    const ox = 450;
    const oy = 120;
    const totalW = arenaW + 900;
    const staticH = FLOOR_Y + 320 + oy;

    // 1. Pre-render static layer (back wall, static foliage, props, edge walls, platforms, floor)
    const staticCanvas = document.createElement("canvas");
    staticCanvas.width = totalW;
    staticCanvas.height = staticH;
    const sctx = staticCanvas.getContext("2d");
    sctx.imageSmoothingEnabled = false;
    sctx.translate(ox, oy);

    // 2. Pre-render parallax backdrop layer
    const bgY = FLOOR_Y - 340;
    const bgH = 350;
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = totalW;
    bgCanvas.height = bgH;
    const bctx = bgCanvas.getContext("2d");
    bctx.imageSmoothingEnabled = false;
    bctx.translate(ox, -bgY);

    let stalactiteCanvas = null;

    if (arena.style === "beach") {
      bctx.fillStyle = "#0369a1";
      bctx.fillRect(-450, FLOOR_Y - 125, arenaW + 900, 125);
      const waterTile = this.getTile("beach_floor_water");
      if (waterTile) {
        bctx.globalAlpha = 0.72;
        for (let bx = -240; bx < arenaW + 240; bx += 110) {
          bctx.drawImage(waterTile, bx, FLOOR_Y - 115, 110, 115);
        }
        bctx.globalAlpha = 1;
      }
    } else if (arena.style === "jungle") {
      bctx.globalAlpha = 0.34;
      const canopyImg = this.getTile("jungle_tree_canopy");
      const palmImg = this.getTile("jungle_palm2");
      for (let bx = -240; bx < arenaW + 240; bx += 220) {
        if (canopyImg) bctx.drawImage(canopyImg, bx, FLOOR_Y - 310, 220, 270);
        if (palmImg) bctx.drawImage(palmImg, bx + 110, FLOOR_Y - 250, 120, 230);
      }
      bctx.globalAlpha = 1;

      // Midground jungle foliage silhouettes (static)
      sctx.save();
      sctx.globalAlpha = 0.45;
      const bushImg = this.getTile("jungle_bush");
      const fernImg = this.getTile("jungle_fern_big");
      for (let bx = -120; bx < arenaW + 120; bx += 180) {
        if (bushImg) sctx.drawImage(bushImg, bx, FLOOR_Y - 96, 130, 96);
        if (fernImg) sctx.drawImage(fernImg, bx + 85, FLOOR_Y - 90, 110, 90);
      }
      sctx.restore();
    } else {
      // Distant parallax battlements silhouettes
      bctx.globalAlpha = 0.28;
      const bgWallImg = this.getTile("wall_battlement");
      if (bgWallImg) {
        for (let bx = -220; bx < arenaW + 220; bx += 220) {
          bctx.drawImage(bgWallImg, bx, FLOOR_Y - 300, 220, 180);
        }
      }
      bctx.globalAlpha = 1;

      // Main Arena Back Wall (static)
      const wallPattern = arena.wallPattern || ["wall_solid"];
      const wallW = 200;
      const wallH = 185;
      const wallY = FLOOR_Y - wallH;
      const wallCols = Math.ceil(arenaW / wallW);
      for (let i = -1; i <= wallCols; i++) {
        const idx = ((i % wallPattern.length) + wallPattern.length) % wallPattern.length;
        const wImg = this.getTile(wallPattern[idx]);
        const wx = i * wallW;
        if (wImg) {
          sctx.drawImage(wImg, wx, wallY, wallW, wallH);
        } else {
          sctx.fillStyle = "rgba(15, 23, 42, 0.65)";
          sctx.fillRect(wx, wallY, wallW - 2, wallH);
        }
      }

      sctx.fillStyle = arena.style === "cave" ? "rgba(5, 4, 14, 0.36)" : "rgba(6, 10, 20, 0.28)";
      sctx.fillRect(-200, wallY, arenaW + 400, wallH);

      if (arena.style === "cave") {
        stalactiteCanvas = document.createElement("canvas");
        stalactiteCanvas.width = totalW;
        stalactiteCanvas.height = 140;
        const stctx = stalactiteCanvas.getContext("2d");
        stctx.imageSmoothingEnabled = false;
        stctx.translate(ox, -(wallY - 45));
        const s1 = this.getTile("cave_stalactite1");
        const s2 = this.getTile("cave_stalactite2");
        for (let sx = -100; sx < arenaW + 100; sx += 190) {
          if (s1) stctx.drawImage(s1, sx, wallY - 40, 95, 105);
          if (s2) stctx.drawImage(s2, sx + 95, wallY - 30, 88, 95);
        }
      }
    }

    // Static Arena Props & Decor
    if (arena.props) {
      for (const p of arena.props) {
        const pImg = this.getTile(p.tile);
        if (pImg) {
          sctx.drawImage(pImg, p.x, p.y, p.w, p.h);
        }
      }
    }

    // Left & Right Boundary Walls
    const edgeImg = this.getTile(arena.edgeWall || "wall_palisade");
    if (edgeImg) {
      sctx.drawImage(edgeImg, -95, FLOOR_Y - 140, 140, 140);
      sctx.drawImage(edgeImg, arenaW - 45, FLOOR_Y - 140, 140, 140);
    }

    // Platforms
    for (const p of arena.platforms) {
      const platImg = this.getTile(p.tile || arena.platformTile || "ledge_stone");
      const platH = p.h || 56;
      if (platImg) {
        if (p.singleSprite || (p.tile && p.tile.startsWith("jungle_"))) {
          sctx.drawImage(platImg, p.x, p.y, p.w, platH);
        } else {
          const segW = 92;
          const count = Math.max(2, Math.round(p.w / segW));
          const actualSegW = p.w / count;
          for (let i = 0; i < count; i++) {
            sctx.drawImage(platImg, p.x + i * actualSegW, p.y, actualSegW + 1, platH);
          }
        }
      } else {
        sctx.fillStyle = arena.platformColor;
        sctx.fillRect(p.x, p.y, p.w, 16);
      }
      sctx.fillStyle = arena.platformTop;
      sctx.fillRect(p.x, p.y, p.w, 3);
    }

    // Main Arena Floor
    const floorTiles = arena.floorTiles || ["floor_stone_cobble"];
    const tileSize = 112;
    sctx.fillStyle = arena.floorColor;
    sctx.fillRect(-450, FLOOR_Y, arenaW + 900, 320);

    for (let row = 0; row < 2; row++) {
      const fy = FLOOR_Y + row * tileSize;
      let col = 0;
      for (let fx = -224; fx < arenaW + 224; fx += tileSize) {
        const idx = ((col + row * 2) % floorTiles.length + floorTiles.length) % floorTiles.length;
        const fImg = this.getTile(floorTiles[idx]);
        if (fImg) {
          sctx.drawImage(fImg, fx, fy, tileSize, tileSize);
        }
        col++;
      }
    }

    sctx.fillStyle = arena.floorTop;
    sctx.globalAlpha = 0.55;
    sctx.fillRect(-450, FLOOR_Y, arenaW + 900, 3);
    sctx.globalAlpha = 1;

    // 3. Pre-render celestial glow
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 600;
    glowCanvas.height = 600;
    const gctx = glowCanvas.getContext("2d");
    const rg = gctx.createRadialGradient(300, 300, 20, 300, 300, 300);
    rg.addColorStop(0, arena.glowColor);
    rg.addColorStop(1, "transparent");
    gctx.fillStyle = rg;
    gctx.fillRect(0, 0, 600, 600);

    // 4. Pre-render sky gradient
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 4;
    skyCanvas.height = ARENA_HEIGHT + 550;
    const skyCtx = skyCanvas.getContext("2d");
    const grad = skyCtx.createLinearGradient(0, 120, 0, ARENA_HEIGHT + 300);
    grad.addColorStop(0, arena.skyTop);
    grad.addColorStop(1, arena.skyBot);
    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, 4, skyCanvas.height);

    const cache = {
      tileVersion: this.tileVersion,
      ox,
      oy,
      bgY,
      staticCanvas,
      bgCanvas,
      stalactiteCanvas,
      glowCanvas,
      skyCanvas,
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
      if (m.y < -10) m.y = FLOOR_Y + 5;
      if (m.x < 0) m.x = 2400;
      if (m.x > 2400) m.x = 0;
    }
  }

  draw(ctx, arena, camX, time) {
    const arenaW = getArenaWidth(arena);
    const cache = this.getArenaCache(arena);

    // Sky gradient (cached 4px strip stretched across sky)
    ctx.drawImage(cache.skyCanvas, -450, -300, arenaW + 900, ARENA_HEIGHT + 550);

    // Parallax celestial body / portal
    const px = arenaW * 0.5 + (arenaW * 0.5 - camX) * 0.22;
    ctx.drawImage(cache.glowCanvas, px - 300, -100);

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
    } else if (arena.style === "beach") {
      ctx.fillStyle = "rgba(254, 240, 138, 0.92)";
      ctx.beginPath();
      ctx.arc(px, 145, 58, 0, Math.PI * 2);
      ctx.fill();
    }

    const parallaxOffset = (arenaW * 0.5 - camX) * 0.14;
    const bgParallax = arena.style === "beach" ? parallaxOffset * 0.5 : parallaxOffset;

    // Cached parallax backdrop
    ctx.drawImage(cache.bgCanvas, -cache.ox + bgParallax, cache.bgY);

    // Cached static arena layer (walls, foliage, props, edges, platforms, floor)
    ctx.drawImage(cache.staticCanvas, -cache.ox, -cache.oy);

    // Cached cave stalactites
    if (cache.stalactiteCanvas) {
      ctx.drawImage(cache.stalactiteCanvas, -cache.ox + parallaxOffset * 0.4, FLOOR_Y - 185 - 45);
    }

    // Animated pulsing prop glows (using pre-rendered glow sprite)
    if (cache.glowProps.length > 0) {
      const prevAlpha = ctx.globalAlpha;
      for (const p of cache.glowProps) {
        const pulse = 0.75 + Math.sin(time * 6 + p.x * 0.05) * 0.2;
        const cx = p.x + p.w * 0.5;
        const cy = p.y + p.h * 0.4;
        const r = Math.max(p.w, p.h) * 0.9;
        ctx.globalAlpha = pulse;
        ctx.drawImage(this.getGlowSprite(p.glow), cx - r, cy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = prevAlpha;
    }

    // Ambient motes (batched into a single path)
    ctx.fillStyle = arena.particleColor;
    ctx.beginPath();
    for (const m of this.motes) {
      if (m.x <= arenaW) {
        ctx.moveTo(m.x + m.r, m.y);
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
}
