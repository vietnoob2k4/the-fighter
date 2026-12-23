import { audio } from "../core/audio.js";
import {
  formatKeyCode,
  keybinds,
  resetAllKeybinds,
  setRebindListener,
  updateKeybind,
} from "../input/input.js";
import { $, state } from "../core/state.js";
import { CHEAT_CODES, executeCheatCode } from "../core/cheats.js";
import { loadStats, resetStats } from "../core/storage.js";

const ACTION_LABELS = [
  ["up", "Đi lên"],
  ["down", "Đi xuống"],
  ["left", "Sang trái"],
  ["right", "Sang phải"],
  ["jump", "Nhảy"],
  ["block", "Đỡ đòn"],
  ["dash", "Lướt"],
  ["melee", "Đánh thường"],
  ["attack", "Tuyệt chiêu"],
  ["skill1", "Xoáy (35⚡)"],
  ["skill2", "Địa chấn (65⚡)"],
  ["ult", "Thức Tỉnh (100⚡)"],
];

export function setupModals() {
  // Stats modal
  $("#btn-open-stats")?.addEventListener("click", () => {
    audio.click();
    renderStatsModal();
    $("#stats-modal").classList.remove("hidden");
  });
  $("#btn-close-stats")?.addEventListener("click", () => {
    audio.click();
    $("#stats-modal").classList.add("hidden");
  });
  $("#btn-reset-stats")?.addEventListener("click", () => {
    audio.click();
    resetStats();
    renderStatsModal();
  });

  // Keybinds modal
  $("#btn-open-keys")?.addEventListener("click", () => {
    audio.click();
    renderKeybindsModal();
    $("#keys-modal").classList.remove("hidden");
  });

  // Cheat Code Modal
  const openCheat = () => {
    renderCheatModal();
    $("#cheat-modal")?.classList.remove("hidden");
    setTimeout(() => $("#cheat-input")?.focus(), 40);
  };
  $("#btn-open-cheat")?.addEventListener("click", () => {
    audio.click();
    openCheat();
  });
  $("#btn-close-cheat")?.addEventListener("click", () => {
    audio.click();
    $("#cheat-modal")?.classList.add("hidden");
  });
  const submitCheat = () => {
    const inp = $("#cheat-input");
    if (!inp) return;
    const res = executeCheatCode(inp.value);
    const msgEl = $("#cheat-feedback");
    if (msgEl) {
      msgEl.textContent = res.msg;
      msgEl.style.color = res.ok ? "#4ade80" : "#fb7185";
    }
    if (res.ok) {
      inp.value = "";
      renderCheatModal();
    }
  };
  $("#btn-cheat-apply")?.addEventListener("click", submitCheat);
  $("#cheat-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitCheat();
    }
  });

  // 5 rapid taps on hero badge opens Cheat modal on touch devices
  let badgeTapCount = 0;
  let badgeTapTimer = null;
  document.querySelector(".badge-top")?.addEventListener("click", () => {
    badgeTapCount += 1;
    clearTimeout(badgeTapTimer);
    badgeTapTimer = setTimeout(() => { badgeTapCount = 0; }, 1200);
    if (badgeTapCount >= 5) {
      badgeTapCount = 0;
      audio.powerup();
      openCheat();
    }
  });
  $("#btn-close-keys")?.addEventListener("click", () => {
    audio.click();
    setRebindListener(null);
    $("#keys-modal").classList.add("hidden");
  });
  $("#btn-reset-keys")?.addEventListener("click", () => {
    audio.click();
    setRebindListener(null);
    resetAllKeybinds();
    renderKeybindsModal();
  });

  // Gamepad detection indicator
  const syncPadStatus = () => {
    const pill = $("#gamepad-status-pill");
    if (!pill) return;
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    if (pads.length > 0) {
      pill.textContent = `🎮 Đã kết nối ${pads.length} tay cầm`;
      pill.classList.add("connected");
    } else {
      pill.textContent = "🎮 Tay cầm: Chưa cắm";
      pill.classList.remove("connected");
    }
  };
  window.addEventListener("gamepadconnected", syncPadStatus);
  window.addEventListener("gamepaddisconnected", syncPadStatus);
  setInterval(syncPadStatus, 2500);
}

export function openCheatModal() {
  renderCheatModal();
  $("#cheat-modal")?.classList.remove("hidden");
  setTimeout(() => $("#cheat-input")?.focus(), 40);
}

function renderCheatModal() {
  const list = $("#cheat-list");
  if (!list) return;
  list.innerHTML = CHEAT_CODES.map((c) => {
    const active =
      (c.code === "taimanin" && state.taimaninUnlocked) ||
      (c.code === "godmode" && state.cheats.godMode) ||
      (c.code === "fullpower" && state.cheats.infEnergy) ||
      (c.code === "onehit" && state.cheats.oneHit) ||
      (c.code === "superspeed" && state.cheats.superSpeed) ||
      (c.code === "giant" && state.cheats.giant);
    return `
      <div class="kb-row" style="gap:8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.04);">
        <div>
          <strong style="color:${active ? "#4ade80" : "#fde047"};">${c.code.toUpperCase()}</strong>
          <div style="font-size:11px;color:#94a3b8;">${c.desc}</div>
        </div>
        <button class="kb-btn cheat-quick-btn" data-cheat="${c.code}">${active ? "✓ Đang Bật" : "Kích hoạt"}</button>
      </div>
    `;
  }).join("");
  list.querySelectorAll(".cheat-quick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = executeCheatCode(btn.dataset.cheat);
      const msgEl = $("#cheat-feedback");
      if (msgEl) {
        msgEl.textContent = res.msg;
        msgEl.style.color = res.ok ? "#4ade80" : "#fb7185";
      }
      renderCheatModal();
    });
  });
}

function renderStatsModal() {
  const s = loadStats();
  const favEntry = Object.entries(s.fighterWins || {}).sort((a, b) => b[1] - a[1])[0];
  const favMeta = favEntry ? state.roster.find((f) => f.id === favEntry[0]) : null;

  $("#stats-summary-grid").innerHTML = `
    <div class="stat-tile"><strong>${s.matches}</strong><span>Tổng Số Trận</span></div>
    <div class="stat-tile"><strong>${s.p1Wins} / ${s.p2Wins}</strong><span>Thắng P1 / P2</span></div>
    <div class="stat-tile"><strong>${s.bestStreak}</strong><span>Chuỗi Thắng Tốt Nhất</span></div>
    <div class="stat-tile"><strong>${s.bestBossTime !== null ? s.bestBossTime + "s" : "--"}</strong><span>Kỷ Lục Hạ Boss</span></div>
    <div class="stat-tile"><strong>${s.brWins}</strong><span>Top 1 Battle Royale</span></div>
    <div class="stat-tile"><strong>${s.bossClears}</strong><span>Số Lần Hạ Boss</span></div>
    <div class="stat-tile"><strong>${s.aiWins}</strong><span>Số Trận AI Thắng</span></div>
    <div class="stat-tile"><strong>${favMeta ? favMeta.name : "--"}</strong><span>Tướng Hay Thắng Nhất</span></div>
  `;

  const hist = $("#stats-history-list");
  if (!s.history || s.history.length === 0) {
    hist.innerHTML = `<div style="color:var(--text-muted);text-align:center;">Chưa có lịch sử đấu nào.</div>`;
    return;
  }
  hist.innerHTML = s.history
    .map((h) => `<div>[${h.at}] <b>${h.mode}</b> — Thắng: <span style="color:var(--gold)">${h.winner}</span></div>`)
    .join("");
}

function renderKeybindsModal() {
  const grid = $("#keybinds-grid");
  grid.innerHTML = "";
  [1, 2].forEach((slot) => {
    const col = document.createElement("div");
    col.className = "kb-col";
    col.innerHTML = `<h3 style="font-size:13px;color:${slot === 1 ? "var(--p1-color)" : "var(--p2-color)"}">PLAYER ${slot}</h3>`;
    ACTION_LABELS.forEach(([act, label]) => {
      const row = document.createElement("div");
      row.className = "kb-row";
      row.innerHTML = `<span>${label}</span>`;
      const btn = document.createElement("button");
      btn.className = "kb-btn";
      btn.textContent = formatKeyCode(keybinds[slot][act]);
      btn.addEventListener("click", () => {
        audio.click();
        grid.querySelectorAll(".kb-btn").forEach((b) => b.classList.remove("listening"));
        btn.classList.add("listening");
        btn.textContent = "Nhấn phím...";
        $("#keybind-hint").textContent = `Đang đổi phím "${label}" cho Player ${slot}...`;
        setRebindListener((code) => {
          updateKeybind(slot, act, code);
          $("#keybind-hint").textContent =
            "Bấm vào phím muốn đổi rồi nhấn phím mới trên bàn phím. Gamepad (Xbox/PS) tự động nhận!";
          renderKeybindsModal();
        });
      });
      row.appendChild(btn);
      col.appendChild(row);
    });
    grid.appendChild(col);
  });
}
