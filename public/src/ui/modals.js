import { audio } from "../core/audio.js";
import {
  formatKeyCode,
  keybinds,
  resetAllKeybinds,
  setRebindListener,
  updateKeybind,
} from "../input/input.js";
import { $, state } from "../core/state.js";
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
