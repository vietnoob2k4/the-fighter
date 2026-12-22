/**
 * Persistent stats, match history, and keybind storage via localStorage.
 */
const STATS_KEY = "mv_brawl_stats_v1";
const KEYS_KEY = "mv_brawl_keybinds_v2";

export const DEFAULT_KEYBINDS = {
  1: {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
    jump: "Space",
    block: "KeyQ",
    dash: "ShiftLeft",
    melee: "KeyF",
    attack: "KeyG",
    skill1: "KeyH",
    skill2: "KeyJ",
    ult: "KeyE",
  },
  2: {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
    jump: "Numpad0",
    block: "Slash",
    dash: "ShiftRight",
    melee: "KeyK",
    attack: "KeyL",
    skill1: "KeyU",
    skill2: "KeyI",
    ult: "KeyO",
  },
};

export function loadKeybinds() {
  try {
    const raw = localStorage.getItem(KEYS_KEY);
    if (!raw) return structuredClone(DEFAULT_KEYBINDS);
    const parsed = JSON.parse(raw);
    return {
      1: { ...DEFAULT_KEYBINDS[1], ...(parsed[1] || {}) },
      2: { ...DEFAULT_KEYBINDS[2], ...(parsed[2] || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_KEYBINDS);
  }
}

export function saveKeybinds(binds) {
  try {
    localStorage.setItem(KEYS_KEY, JSON.stringify(binds));
  } catch {}
}

export function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    matches: 0,
    p1Wins: 0,
    p2Wins: 0,
    aiWins: 0,
    brWins: 0,
    bossClears: 0,
    bestBossTime: null,
    winStreak: 0,
    bestStreak: 0,
    fighterWins: {},
    history: [],
  };
}

export function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
}

export function recordMatchResult({ mode, winnerName, fighterId, isHumanWin = false, bossTime = null }) {
  const stats = loadStats();
  stats.matches += 1;

  if (mode === "br") {
    if (isHumanWin) stats.brWins += 1;
  } else if (mode === "boss") {
    if (isHumanWin) {
      stats.bossClears += 1;
      if (bossTime != null && (stats.bestBossTime === null || bossTime < stats.bestBossTime)) {
        stats.bestBossTime = Math.round(bossTime * 10) / 10;
      }
    }
  } else if (mode === "ai") {
    if (isHumanWin) stats.p1Wins += 1;
    else stats.aiWins += 1;
  } else if (mode === "pvp" || mode === "lan" || mode === "online") {
    if (isHumanWin) stats.p1Wins += 1;
    else stats.p2Wins += 1;
  }

  if (isHumanWin) {
    stats.winStreak += 1;
    if (stats.winStreak > stats.bestStreak) stats.bestStreak = stats.winStreak;
  } else if (mode !== "training") {
    stats.winStreak = 0;
  }

  if (fighterId) {
    stats.fighterWins[fighterId] = (stats.fighterWins[fighterId] || 0) + 1;
  }

  stats.history.unshift({
    mode: mode.toUpperCase(),
    winner: winnerName,
    at: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
  });
  if (stats.history.length > 10) stats.history.length = 10;

  saveStats(stats);
  return stats;
}

export function resetStats() {
  try {
    localStorage.removeItem(STATS_KEY);
  } catch {}
  return loadStats();
}
