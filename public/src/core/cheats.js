import { audio } from "./audio.js";
import { $, isNetMode, state, vfx } from "./state.js";
import { toggleTaimaninRoster } from "../ui/select.js";

export const CHEAT_CODES = [
  {
    code: "taimanin",
    aliases: ["unlockall", "shinobi"],
    desc: "Mở khóa / Ẩn toàn bộ 157 nhân vật Taimanin (thay cho Ctrl+Shift+N)",
    offlineOnly: false,
  },
  {
    code: "godmode",
    aliases: ["immortal", "whosyourdaddy"],
    desc: "Bật/tắt Bất tử + Sát thương x3 cho P1",
    offlineOnly: true,
  },
  {
    code: "fullpower",
    aliases: ["chakra", "maxki"],
    desc: "Bật/tắt Năng lượng 100⚡ vô hạn cho P1",
    offlineOnly: true,
  },
  {
    code: "hesoyam",
    aliases: ["heal"],
    desc: "Hồi 100% Máu + 100⚡ + Buff +DMG & +SPD trong 15s",
    offlineOnly: true,
  },
  {
    code: "awaken",
    aliases: ["supersaiyan"],
    desc: "Kích hoạt ngay trạng thái Thức Tỉnh (25s hào quang vàng)",
    offlineOnly: true,
  },
  {
    code: "onehit",
    aliases: ["saitama"],
    desc: "Bật/tắt Đấm 1 Phát (Sát thương x20) cho P1",
    offlineOnly: true,
  },
  {
    code: "superspeed",
    aliases: ["flash", "turbo"],
    desc: "Bật/tắt Tăng tốc độ chạy x1.75 cho P1",
    offlineOnly: true,
  },
  {
    code: "giant",
    aliases: ["titan"],
    desc: "Bật/tắt Khổng lồ hóa (x1.4 kích thước) cho P1",
    offlineOnly: true,
  },
  {
    code: "resetcheat",
    aliases: ["nocheat"],
    desc: "Tắt toàn bộ cheat chiến đấu đang bật",
    offlineOnly: false,
  },
];

let toastTimer = null;
let keyBuffer = "";
let lastKeyTime = 0;

export function showCheatToast(msg) {
  const el = $("#secret-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function getLocalPlayer1() {
  if (state.mode === "br") {
    return state.brFighters.find((f) => !f.isAI && f.slot === 1) || state.brFighters[0] || null;
  }
  if (state.mode === "boss") {
    return state.bossHeroes[0] || null;
  }
  return state.p1 || null;
}

export function executeCheatCode(raw) {
  const clean = (raw || "").trim().toLowerCase().replace(/\s+/g, "");
  if (!clean) return { ok: false, msg: "Chưa nhập mã cheat!" };

  const entry = CHEAT_CODES.find(
    (c) => c.code === clean || (c.aliases && c.aliases.includes(clean))
  );
  if (!entry) return { ok: false, msg: `❌ Mã "${raw}" không tồn tại!` };

  if (entry.offlineOnly && isNetMode()) {
    showCheatToast("⚠️ Cheat chiến đấu chỉ dùng ở chế độ Offline / Solo!");
    return { ok: false, msg: "Cheat chiến đấu bị khóa trong LAN / Online." };
  }

  const p1 = getLocalPlayer1();
  const c = state.cheats;
  let msg = "";

  switch (entry.code) {
    case "taimanin": {
      const unlocked = toggleTaimaninRoster();
      return {
        ok: true,
        msg: unlocked
          ? `🔓 Đã mở khóa 157 nhân vật Taimanin (${state.roster.length} tướng)!`
          : `🔒 Đã ẩn nhân vật Taimanin (${state.roster.length} tướng)`,
      };
    }
    case "godmode": {
      c.godMode = !c.godMode;
      msg = c.godMode ? "👑 BẬT GOD MODE (Bất tử + x3 DMG)!" : "👑 TẮT God Mode";
      break;
    }
    case "fullpower": {
      c.infEnergy = !c.infEnergy;
      if (c.infEnergy && p1) p1.energy = p1.maxEnergy;
      msg = c.infEnergy ? "⚡ BẬT NĂNG LƯỢNG VÔ HẠN (100⚡)!" : "⚡ TẮT Năng lượng vô hạn";
      break;
    }
    case "hesoyam": {
      if (p1 && p1.state !== "ko") {
        p1.hp = p1.maxHp;
        p1.energy = p1.maxEnergy;
        p1.powerBuffTimer = Math.max(p1.powerBuffTimer, 15);
        p1.speedBuffTimer = Math.max(p1.speedBuffTimer, 15);
        vfx.spawnRing(p1.x, p1.y - p1.z - 50, "#4ade80", 120, 0.4);
        vfx.spawnDamageText(p1.x, p1.y - p1.z - 130, "💚 HESOYAM!", "#4ade80", true);
      }
      msg = "💚 HESOYAM: Hồi 100% Máu + 100⚡ + Buff 15s!";
      break;
    }
    case "awaken": {
      if (p1 && p1.state !== "ko") {
        p1.awakenedTimer = 25;
        p1.energy = p1.maxEnergy;
        vfx.spawnRing(p1.x, p1.y - p1.z - 50, "#facc15", 130, 0.42);
        vfx.spawnDamageText(p1.x, p1.y - p1.z - 135, "⚡ SIÊU THỨC TỈNH!", "#facc15", true);
      }
      msg = "🌟 Kích hoạt Thức Tỉnh 25s!";
      break;
    }
    case "onehit": {
      c.oneHit = !c.oneHit;
      msg = c.oneHit ? "🥊 BẬT ONE-PUNCH (x20 Sát thương)!" : "🥊 TẮT One-Punch";
      break;
    }
    case "superspeed": {
      c.superSpeed = !c.superSpeed;
      msg = c.superSpeed ? "💨 BẬT SIÊU TỐC ĐỘ (x1.75)!" : "💨 TẮT Siêu tốc độ";
      break;
    }
    case "giant": {
      c.giant = !c.giant;
      msg = c.giant ? "🗿 BẬT KHỔNG LỒ HÓA (x1.4)!" : "🗿 TẮT Khổng lồ hóa";
      break;
    }
    case "resetcheat": {
      c.godMode = false;
      c.infEnergy = false;
      c.oneHit = false;
      c.superSpeed = false;
      c.giant = false;
      msg = "🧹 Đã tắt toàn bộ cheat chiến đấu!";
      break;
    }
  }

  audio.powerup();
  showCheatToast(msg);
  return { ok: true, msg };
}

export function feedCheatChar(key) {
  if (!key || key.length !== 1 || !/[a-zA-Z]/.test(key)) return;
  const now = performance.now();
  if (now - lastKeyTime > 2400) keyBuffer = "";
  lastKeyTime = now;
  keyBuffer = (keyBuffer + key.toLowerCase()).slice(-18);

  for (const c of CHEAT_CODES) {
    const names = [c.code, ...(c.aliases || [])];
    for (const alias of names) {
      if (keyBuffer.endsWith(alias)) {
        keyBuffer = "";
        executeCheatCode(alias);
        return;
      }
    }
  }
}
