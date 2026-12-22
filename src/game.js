import { ARENAS, ARENA_HEIGHT, ARENA_WIDTH, ArenaRenderer, FLOOR_Y } from "./arenas.js";
import { audio } from "./audio.js";
import { Fighter } from "./fighter.js";
import { NetManager } from "./net.js";
import { VFXManager } from "./vfx.js";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const net = new NetManager();
let remoteInput = {};
let lanRefreshTimer = null;

const state = {
  screen: "menu", // menu | lobby | select | battle
  mode: "pvp", // pvp | ai | lan | online | training
  aiDiff: "normal",
  roster: [],
  images: new Map(),
  p1Idx: 0,
  p2Idx: 1,
  pickTarget: 1, // 1 or 2
  arenaIdx: 0,
  paused: false,
  matchOver: false,
  round: 1,
  p1Wins: 0,
  p2Wins: 0,
  timer: 99,
  roundPhase: "intro", // intro | fight | ko | over
  phaseTimer: 0,
  hitstop: 0,
  shake: 0,
  camX: ARENA_WIDTH / 2,
  camY: FLOOR_Y - 120,
  camZoom: 1,
  totalTime: 0,
};

const keysDown = new Set();
const keysPressed = new Set();

const vfx = new VFXManager();
const arenaRenderer = new ArenaRenderer();
let p1 = null;
let p2 = null;
let projectiles = [];

// ==================== INPUT ====================
window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (!keysDown.has(e.code)) {
    keysPressed.add(e.code);
  }
  keysDown.add(e.code);

  if (e.code === "Escape" && state.screen === "battle" && !state.matchOver) {
    togglePause();
  }
  if (e.code === "Enter" && state.screen === "select") {
    if (!isNetMode() || net.role === "host") {
      audio.click();
      triggerStartMatch();
    }
  }
});

function isNetMode() {
  return state.mode === "lan" || state.mode === "online";
}

function readNetClientInput() {
  // Allow Client (P2) to use either WASD+FGHJ or Arrows+KLUI comfortably
  return {
    left: keysDown.has("KeyA") || keysDown.has("ArrowLeft"),
    right: keysDown.has("KeyD") || keysDown.has("ArrowRight"),
    jumpPressed: keysPressed.has("KeyW") || keysPressed.has("ArrowUp"),
    down: keysDown.has("KeyS") || keysDown.has("ArrowDown"),
    block: keysDown.has("KeyS") || keysDown.has("ArrowDown"),
    dash: keysPressed.has("ShiftLeft") || keysPressed.has("ShiftRight") || keysPressed.has("Slash"),
    melee: keysPressed.has("KeyF") || keysPressed.has("KeyK") || keysPressed.has("Numpad1"),
    attack: keysPressed.has("KeyG") || keysPressed.has("KeyL") || keysPressed.has("Numpad2"),
    skill1: keysPressed.has("KeyH") || keysPressed.has("KeyU") || keysPressed.has("Numpad3"),
    skill2: keysPressed.has("KeyJ") || keysPressed.has("KeyI") || keysPressed.has("Numpad4"),
  };
}

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.code);
});

function readPlayerInput(slot) {
  if (slot === 1) {
    return {
      left: keysDown.has("KeyA"),
      right: keysDown.has("KeyD"),
      jumpPressed: keysPressed.has("KeyW"),
      down: keysDown.has("KeyS"),
      block: keysDown.has("KeyS"),
      dash: keysPressed.has("ShiftLeft"),
      melee: keysPressed.has("KeyF"),
      attack: keysPressed.has("KeyG"),
      skill1: keysPressed.has("KeyH"),
      skill2: keysPressed.has("KeyJ"),
    };
  }
  return {
    left: keysDown.has("ArrowLeft"),
    right: keysDown.has("ArrowRight"),
    jumpPressed: keysPressed.has("ArrowUp"),
    down: keysDown.has("ArrowDown"),
    block: keysDown.has("ArrowDown"),
    dash: keysPressed.has("ShiftRight") || keysPressed.has("Slash"),
    melee: keysPressed.has("KeyK") || keysPressed.has("Numpad1"),
    attack: keysPressed.has("KeyL") || keysPressed.has("Numpad2"),
    skill1: keysPressed.has("KeyU") || keysPressed.has("Numpad3"),
    skill2: keysPressed.has("KeyI") || keysPressed.has("Numpad4"),
  };
}

// ==================== SCREEN NAVIGATION ====================
function showScreen(name) {
  state.screen = name;
  $$(".screen").forEach((s) => s.classList.remove("active"));
  $(`#screen-${name}`).classList.add("active");
}

function enterSelectScreen() {
  const netMode = isNetMode();
  const isClient = netMode && net.role === "client";
  $("#btn-start-fight").textContent = isClient
    ? "ĐANG CHỜ CHỦ PHÒNG BẮT ĐẦU..."
    : "BẮT ĐẦU CHIẾN ĐẤU! (ENTER)";
  $("#btn-start-fight").disabled = isClient;
  $("#btn-random").classList.toggle("hidden", netMode);
  $(".pick-toggle").classList.toggle("hidden", netMode);

  if (netMode) {
    setPickTarget(net.role === "host" ? 1 : 2);
    $("#pick-hint").innerHTML =
      net.role === "host"
        ? "Bạn là <strong>PLAYER 1 (Host)</strong> — Chọn nhân vật & đấu trường rồi bấm Bắt đầu!"
        : "Bạn là <strong>PLAYER 2 (Client)</strong> — Chọn nhân vật của bạn và chờ Host bắt đầu!";
  } else {
    setPickTarget(1);
    $("#pick-hint").innerHTML =
      "Click để chọn cho <strong>P1</strong> • Chuột phải hoặc bấm nút P2 để đổi lượt chọn";
  }

  showScreen("select");
  updateRosterSelectionUI();
  renderSelectPreviews();
}

function setupUI() {
  $$(".btn-mode").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      net.disconnect();
      const m = btn.dataset.mode;
      if (m === "pvp") {
        state.mode = "pvp";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — 2P LOCAL PVP";
        $("#ai-diff-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "PLAYER 2";
        enterSelectScreen();
      } else if (m === "ai") {
        state.mode = "ai";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — 1P VS AI";
        $("#ai-diff-wrap").classList.remove("hidden");
        $("#p2-panel-tag").textContent = "CPU / AI";
        enterSelectScreen();
      } else if (m === "lan") {
        state.mode = "lan";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — VS LAN";
        $("#ai-diff-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "PLAYER 2 (LAN)";
        openLobby("lan");
      } else if (m === "online") {
        state.mode = "online";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — VS ONLINE";
        $("#ai-diff-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "PLAYER 2 (ONLINE)";
        openLobby("online");
      } else {
        state.mode = "training";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — LUYỆN TẬP";
        $("#ai-diff-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "DUMMY";
        enterSelectScreen();
      }
    });
  });

  $$(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".diff-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.aiDiff = btn.dataset.diff;
    });
  });

  $("#btn-back-menu").addEventListener("click", () => {
    audio.click();
    net.disconnect();
    showScreen("menu");
  });

  $("#pick-for-p1").addEventListener("click", () => {
    audio.click();
    setPickTarget(1);
  });
  $("#pick-for-p2").addEventListener("click", () => {
    audio.click();
    setPickTarget(2);
  });

  $("#btn-random").addEventListener("click", () => {
    audio.click();
    state.p1Idx = Math.floor(Math.random() * state.roster.length);
    state.p2Idx = Math.floor(Math.random() * state.roster.length);
    if (state.p2Idx === state.p1Idx) {
      state.p2Idx = (state.p1Idx + 1) % state.roster.length;
    }
    updateRosterSelectionUI();
  });

  $("#btn-start-fight").addEventListener("click", () => {
    if (isNetMode() && net.role === "client") return;
    audio.click();
    triggerStartMatch();
  });

  $("#btn-mute").addEventListener("click", () => {
    const muted = audio.toggleMute();
    $("#btn-mute").textContent = muted ? "🔇" : "🔊";
  });

  $("#btn-pause").addEventListener("click", () => {
    if (!state.matchOver) togglePause();
  });

  $("#btn-resume").addEventListener("click", () => {
    audio.click();
    togglePause(false);
  });
  $("#btn-rematch").addEventListener("click", () => {
    audio.click();
    if (isNetMode()) {
      if (net.role === "host") triggerStartMatch();
      else net.send({ type: "request_rematch" });
    } else {
      startMatch();
    }
  });
  $("#btn-to-select").addEventListener("click", () => {
    audio.click();
    $("#battle-modal").classList.add("hidden");
    if (isNetMode()) {
      net.send({ type: "to_select" });
      enterSelectScreen();
    } else {
      showScreen("select");
    }
  });
  $("#btn-to-menu").addEventListener("click", () => {
    audio.click();
    net.disconnect();
    $("#battle-modal").classList.add("hidden");
    showScreen("menu");
  });

  setupLobbyUI();
}

function triggerStartMatch() {
  if (isNetMode() && net.role === "host") {
    net.send({
      type: "start_match",
      p1Idx: state.p1Idx,
      p2Idx: state.p2Idx,
      arenaIdx: state.arenaIdx,
    });
  }
  startMatch();
}

// ==================== LOBBY (LAN & ONLINE) ====================
function setLobbyStatus(text, ok = false) {
  const el = $("#lobby-status-pill");
  el.textContent = text;
  el.classList.toggle("ok", ok);
}

async function openLobby(kind) {
  showScreen("lobby");
  $("#lobby-title").textContent = kind === "lan" ? "ĐẤU QUA MẠNG LAN" : "ĐẤU ONLINE";
  $("#lobby-lan-panel").classList.toggle("hidden", kind !== "lan");
  $("#lobby-online-panel").classList.toggle("hidden", kind !== "online");
  $("#lan-host-wait").classList.add("hidden");
  $("#online-host-wait").classList.add("hidden");
  setLobbyStatus("Chưa kết nối", false);

  bindNetCallbacks();

  if (kind === "lan") {
    try {
      const infoRes = await fetch("/api/info");
      const info = await infoRes.json();
      if (info.lanIps && info.lanIps.length > 0) {
        $("#lan-ip-box").innerHTML = info.lanIps
          .map((ip) => `<div>Link cho máy khác: <strong>http://${ip}:${info.port}</strong></div>`)
          .join("");
      } else {
        $("#lan-ip-box").textContent = `Mở trình duyệt máy khác tới: http://${location.host}`;
      }
    } catch {
      $("#lan-ip-box").textContent = "Mở bằng Node server (node server.js) để dùng LAN!";
    }

    try {
      await net.connectWs();
      setLobbyStatus("Đã kết nối LAN Server", true);
      net.listRooms();
      clearInterval(lanRefreshTimer);
      lanRefreshTimer = setInterval(() => {
        if (state.screen === "lobby" && state.mode === "lan") net.listRooms();
      }, 2500);
    } catch {
      setLobbyStatus("Không tìm thấy LAN Server", false);
    }
  }
}

function bindNetCallbacks() {
  net.onRoomsList = (rooms) => {
    const list = $("#lan-rooms-list");
    if (!rooms.length) {
      list.innerHTML = `<div class="empty-rooms">Chưa có phòng LAN nào đang mở.</div>`;
      return;
    }
    list.innerHTML = "";
    rooms.forEach((r) => {
      const item = document.createElement("div");
      item.className = "room-item";
      item.innerHTML = `<span><b>${r.name}</b> <small>(Mã: ${r.code})</small></span>`;
      const btn = document.createElement("button");
      btn.className = "btn-small";
      btn.textContent = "Vào";
      btn.addEventListener("click", () => {
        audio.click();
        net.joinRoom(r.code);
      });
      item.appendChild(btn);
      list.appendChild(item);
    });
  };

  net.onRoomCreated = (code) => {
    setLobbyStatus(`Phòng ${code} — Đang chờ P2`, true);
    $("#lan-host-code").textContent = code;
    $("#lan-host-wait").classList.remove("hidden");
    $("#online-host-code").textContent = code;
    $("#online-host-wait").classList.remove("hidden");
  };

  net.onPeerConnected = () => {
    clearInterval(lanRefreshTimer);
    setLobbyStatus("Đã kết nối 2 người!", true);
    remoteInput = {};
    enterSelectScreen();
  };

  net.onPeerLeft = () => {
    clearInterval(lanRefreshTimer);
    if (state.screen === "battle" || state.screen === "select") {
      $("#modal-title").textContent = "MẤT KẾT NỐI";
      $("#modal-sub").textContent = "Đối thủ đã rời khỏi trận đấu.";
      $("#btn-resume").classList.add("hidden");
      $("#battle-modal").classList.remove("hidden");
      showScreen("battle");
      state.paused = true;
      state.matchOver = true;
    } else {
      setLobbyStatus("Đối thủ đã thoát", false);
    }
  };

  net.onError = (msg) => {
    setLobbyStatus(msg, false);
  };

  net.onData = handleNetData;
}

function setupLobbyUI() {
  $("#btn-lobby-back").addEventListener("click", () => {
    audio.click();
    clearInterval(lanRefreshTimer);
    net.disconnect();
    showScreen("menu");
  });

  $("#btn-lan-create").addEventListener("click", () => {
    audio.click();
    net.createRoom($("#lan-room-name").value.trim() || "Phòng Đấu LAN");
  });

  $("#btn-lan-refresh").addEventListener("click", () => {
    audio.click();
    net.listRooms();
  });

  $("#btn-lan-join").addEventListener("click", () => {
    audio.click();
    const code = $("#lan-join-code").value.trim();
    if (code) net.joinRoom(code);
  });

  // Online tabs
  $$(".online-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      audio.click();
      $$(".online-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const which = tab.dataset.otab;
      $("#otab-p2p").classList.toggle("hidden", which !== "p2p");
      $("#otab-server").classList.toggle("hidden", which !== "server");
    });
  });

  // WebRTC P2P
  $("#btn-p2p-offer").addEventListener("click", async () => {
    audio.click();
    setLobbyStatus("Đang tạo Mã Mời...", false);
    try {
      const code = await net.createP2POffer();
      $("#p2p-offer-out").value = code;
      setLobbyStatus("Đã tạo Mã Mời — Gửi cho bạn!", true);
    } catch {
      setLobbyStatus("Lỗi tạo WebRTC Offer", false);
    }
  });

  $("#btn-copy-offer").addEventListener("click", () => {
    navigator.clipboard?.writeText($("#p2p-offer-out").value);
    audio.click();
  });

  $("#btn-p2p-answer").addEventListener("click", async () => {
    audio.click();
    const offer = $("#p2p-offer-in").value.trim();
    if (!offer) return;
    setLobbyStatus("Đang tạo Mã Trả Lời...", false);
    try {
      const ans = await net.acceptP2POfferAndCreateAnswer(offer);
      $("#p2p-answer-out").value = ans;
      setLobbyStatus("Đã tạo Answer — Gửi lại Host!", true);
    } catch {
      setLobbyStatus("Mã Offer không hợp lệ!", false);
    }
  });

  $("#btn-copy-answer").addEventListener("click", () => {
    navigator.clipboard?.writeText($("#p2p-answer-out").value);
    audio.click();
  });

  $("#btn-p2p-connect").addEventListener("click", async () => {
    audio.click();
    const ans = $("#p2p-answer-in").value.trim();
    if (!ans) return;
    try {
      await net.acceptP2PAnswer(ans);
      setLobbyStatus("Đang thiết lập P2P...", true);
    } catch {
      setLobbyStatus("Mã Answer không hợp lệ!", false);
    }
  });

  // Online Server WS
  $("#btn-online-ws-connect").addEventListener("click", async () => {
    audio.click();
    const custom = $("#online-ws-url").value.trim() || null;
    try {
      await net.connectWs(custom);
      setLobbyStatus("Đã kết nối Server Online", true);
      $("#online-ws-actions").classList.remove("hidden");
    } catch {
      setLobbyStatus("Kết nối Server thất bại", false);
    }
  });

  $("#btn-online-create").addEventListener("click", () => {
    audio.click();
    net.createRoom("Phòng Online");
  });

  $("#btn-online-join").addEventListener("click", () => {
    audio.click();
    const code = $("#online-join-code").value.trim();
    if (code) net.joinRoom(code);
  });
}

function setPickTarget(slot) {
  state.pickTarget = slot;
  $("#pick-for-p1").classList.toggle("active", slot === 1);
  $("#pick-for-p2").classList.toggle("active", slot === 2);
}

// ==================== ROSTER & SELECT SCREEN ====================
async function loadRoster() {
  const res = await fetch("assets/fighters/roster.json");
  state.roster = await res.json();

  await Promise.all(
    state.roster.map(
      (f) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            state.images.set(f.id, img);
            resolve();
          };
          img.src = f.atlas;
        })
    )
  );

  buildRosterGrid();
  buildArenaPills();
  updateRosterSelectionUI();
}

function buildRosterGrid() {
  const grid = $("#roster-grid");
  grid.innerHTML = "";
  state.roster.forEach((f, idx) => {
    const card = document.createElement("div");
    card.className = "roster-card";
    card.dataset.idx = idx;

    const badges = document.createElement("div");
    badges.className = "card-badges";
    card.appendChild(badges);

    const cv = document.createElement("canvas");
    cv.width = 96;
    cv.height = 96;
    const ctx = cv.getContext("2d");
    const frame = f.animations.idle[0];
    const img = state.images.get(f.id);
    if (frame && img) {
      const scale = Math.min(82 / frame.w, 82 / frame.h);
      const dw = frame.w * scale;
      const dh = frame.h * scale;
      ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, (96 - dw) / 2, 92 - dh, dw, dh);
    }
    card.appendChild(cv);

    const name = document.createElement("div");
    name.className = "roster-card-name";
    name.textContent = f.name;
    card.appendChild(name);

    card.addEventListener("click", () => {
      audio.click();
      if (isNetMode()) {
        if (net.role === "host") state.p1Idx = idx;
        else state.p2Idx = idx;
        net.send({ type: "pick", p1Idx: state.p1Idx, p2Idx: state.p2Idx, arenaIdx: state.arenaIdx });
      } else {
        if (state.pickTarget === 1) {
          state.p1Idx = idx;
          setPickTarget(2);
        } else {
          state.p2Idx = idx;
        }
      }
      updateRosterSelectionUI();
    });

    card.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (isNetMode()) return;
      audio.click();
      state.p2Idx = idx;
      updateRosterSelectionUI();
    });

    grid.appendChild(card);
  });
}

function buildArenaPills() {
  const wrap = $("#arena-pills");
  wrap.innerHTML = "";
  ARENAS.forEach((a, idx) => {
    const btn = document.createElement("button");
    btn.className = "arena-pill" + (idx === state.arenaIdx ? " active" : "");
    btn.textContent = a.name;
    btn.addEventListener("click", () => {
      if (isNetMode() && net.role === "client") return;
      audio.click();
      state.arenaIdx = idx;
      $$(".arena-pill").forEach((b, i) => b.classList.toggle("active", i === idx));
      if (isNetMode()) {
        net.send({ type: "pick", p1Idx: state.p1Idx, p2Idx: state.p2Idx, arenaIdx: state.arenaIdx });
      }
    });
    wrap.appendChild(btn);
  });
}

function updateRosterSelectionUI() {
  $$(".roster-card").forEach((card, idx) => {
    card.classList.toggle("sel-p1", idx === state.p1Idx);
    card.classList.toggle("sel-p2", idx === state.p2Idx);
    const badges = card.querySelector(".card-badges");
    badges.innerHTML = "";
    if (idx === state.p1Idx) {
      const b = document.createElement("span");
      b.className = "card-badge b1";
      b.textContent = "P1";
      badges.appendChild(b);
    }
    if (idx === state.p2Idx) {
      const b = document.createElement("span");
      b.className = "card-badge b2";
      b.textContent = state.mode === "ai" ? "AI" : "P2";
      badges.appendChild(b);
    }
  });

  fillPreviewPanel(1, state.roster[state.p1Idx]);
  fillPreviewPanel(2, state.roster[state.p2Idx]);
}

function fillPreviewPanel(slot, meta) {
  if (!meta) return;
  $(`#p${slot}-arch`).textContent = meta.archetype;
  $(`#p${slot}-name`).textContent = meta.name;
  $(`#p${slot}-stat-hp`).style.width = `${Math.min(100, (meta.hp / 1300) * 100)}%`;
  $(`#p${slot}-stat-spd`).style.width = `${Math.min(100, (meta.speed / 440) * 100)}%`;
  $(`#p${slot}-stat-pwr`).style.width = `${Math.min(100, (meta.power / 1.2) * 100)}%`;
  $(`#p${slot}-skills`).innerHTML = `
    <div><b>Đánh thường:</b> ${meta.skills.melee}</div>
    <div><b>Tuyệt chiêu:</b> ${meta.skills.attack}</div>
    <div><b>Xoáy (35⚡):</b> ${meta.skills.skill1}</div>
    <div><b>Địa chấn (65⚡):</b> ${meta.skills.skill2}</div>
  `;
}

function renderSelectPreviews() {
  if (state.screen !== "select") return;
  drawPreviewCanvas("#preview-p1", state.roster[state.p1Idx], 1);
  drawPreviewCanvas("#preview-p2", state.roster[state.p2Idx], -1);
}

function drawPreviewCanvas(sel, meta, dir) {
  const cv = $(sel);
  if (!cv || !meta) return;
  const ctx = cv.getContext("2d");
  ctx.clearRect(0, 0, cv.width, cv.height);
  const frames = meta.animations.idle;
  const frame = frames[Math.floor(state.totalTime * 10) % frames.length];
  const img = state.images.get(meta.id);
  if (!frame || !img) return;
  const scale = Math.min(175 / frame.w, 175 / frame.h);
  ctx.save();
  ctx.translate(cv.width / 2, cv.height - 16);
  ctx.scale(dir * scale, scale);
  ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -frame.anchorX, -frame.anchorY, frame.w, frame.h);
  ctx.restore();
}

// ==================== MATCH & ROUND FLOW ====================
function startMatch() {
  const f1 = state.roster[state.p1Idx];
  const f2 = state.roster[state.p2Idx];

  p1 = new Fighter({
    slot: 1,
    meta: f1,
    image: state.images.get(f1.id),
    x: 380,
    facing: 1,
    isAI: false,
  });

  p2 = new Fighter({
    slot: 2,
    meta: f2,
    image: state.images.get(f2.id),
    x: ARENA_WIDTH - 380,
    facing: -1,
    isAI: state.mode === "ai",
    aiDiff: state.aiDiff,
  });

  state.round = 1;
  state.p1Wins = 0;
  state.p2Wins = 0;
  state.paused = false;
  state.matchOver = false;
  $("#battle-modal").classList.add("hidden");
  $("#hud-p1-name").textContent = f1.name + (isNetMode() && net.role === "host" ? " (BẠN)" : "");
  $("#hud-p2-name").textContent =
    f2.name +
    (state.mode === "ai" ? " (AI)" : isNetMode() && net.role === "client" ? " (BẠN)" : "");
  $("#hud-p2-hint").textContent =
    state.mode === "ai"
      ? "Chế độ 1P VS AI — Bấm ESC để tạm dừng"
      : isNetMode()
      ? `Chế độ ${state.mode.toUpperCase()} — Bạn có thể dùng WASD+FGHJ hoặc Mũi tên+KLUI`
      : "P2: Mũi tên + K(Đánh) L(Chiêu) U(Xoáy 35⚡) I(Địa chấn 65⚡) ↓(Đỡ) /(Lướt)";

  showScreen("battle");
  startRound();
}

function startRound() {
  p1.resetForRound(400, 1);
  p2.resetForRound(ARENA_WIDTH - 400, -1);
  projectiles = [];
  vfx.clear();
  state.timer = 99;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = ARENA_WIDTH / 2;
  state.camY = FLOOR_Y - 120;
  state.camZoom = 1;

  $("#hud-round").textContent = state.mode === "training" ? "LUYỆN TẬP" : `ROUND ${state.round}`;
  renderRoundPips();
  showAnnouncer(state.mode === "training" ? "TRAINING!" : `ROUND ${state.round}`);
  audio.roundStart();
}

function showAnnouncer(text) {
  const el = $("#announcer");
  el.textContent = text;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
}

function hideAnnouncer() {
  $("#announcer").classList.add("hidden");
}

function renderRoundPips() {
  const render = (el, wins) => {
    el.innerHTML = "";
    if (state.mode === "training") return;
    for (let i = 0; i < 2; i++) {
      const pip = document.createElement("span");
      pip.className = "pip" + (i < wins ? " won" : "");
      el.appendChild(pip);
    }
  };
  render($("#hud-p1-pips"), state.p1Wins);
  render($("#hud-p2-pips"), state.p2Wins);
}

function togglePause(force) {
  state.paused = force !== undefined ? force : !state.paused;
  $("#modal-title").textContent = "TẠM DỪNG";
  $("#modal-sub").textContent = "Trận đấu đang tạm dừng";
  $("#btn-resume").classList.remove("hidden");
  $("#battle-modal").classList.toggle("hidden", !state.paused);
}

function endRound(winnerSlot, reason = "K.O.!") {
  state.roundPhase = "ko";
  state.phaseTimer = 2.4;

  if (winnerSlot === 1) {
    state.p1Wins += 1;
    p1.state = "victory";
    p1.stateTime = 0;
  } else if (winnerSlot === 2) {
    state.p2Wins += 1;
    p2.state = "victory";
    p2.stateTime = 0;
  }

  renderRoundPips();
  showAnnouncer(reason);
}

function finishMatch(winnerSlot) {
  state.matchOver = true;
  state.roundPhase = "over";
  const winnerName =
    winnerSlot === 1
      ? `PLAYER 1 (${p1.meta.name})`
      : winnerSlot === 2
      ? `${state.mode === "ai" ? "AI" : "PLAYER 2"} (${p2.meta.name})`
      : "HÒA!";

  $("#modal-title").textContent = winnerSlot ? `${winnerName} CHIẾN THẮNG!` : "TRẬN ĐẤU HÒA!";
  $("#modal-sub").textContent = `Tỷ số: ${state.p1Wins} - ${state.p2Wins}`;
  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}

// ==================== COMBAT & PHYSICS ====================
function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resolveCombat(dt) {
  // Fighter pushbox separation
  const dx = p2.x - p1.x;
  const dy = Math.abs(p2.y - p1.y);
  if (Math.abs(dx) < 52 && dy < 90 && p1.state !== "ko" && p2.state !== "ko") {
    const push = (52 - Math.abs(dx)) * 0.5;
    const sign = dx >= 0 ? 1 : -1;
    p1.x -= sign * push;
    p2.x += sign * push;
  }

  // Melee / Skill hitboxes
  checkHit(p1, p2, dt);
  checkHit(p2, p1, dt);

  // Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    proj.life -= dt;
    proj.x += proj.vx * dt;

    if (proj.life <= 0 || proj.x < 0 || proj.x > ARENA_WIDTH) {
      projectiles.splice(i, 1);
      continue;
    }

    const target = proj.owner === p1 ? p2 : p1;
    const hurt = target.getHurtbox();
    if (
      proj.x + proj.radius > hurt.x &&
      proj.x - proj.radius < hurt.x + hurt.w &&
      proj.y + proj.radius > hurt.y &&
      proj.y - proj.radius < hurt.y + hurt.h
    ) {
      const res = target.takeDamage({
        dmg: proj.damage,
        knockX: 250,
        knockY: -140,
        hitstun: 0.28,
        attacker: proj.owner,
        vfx,
      });
      if (res.hit) {
        state.hitstop = 0.04;
        state.shake = Math.max(state.shake, 6);
        projectiles.splice(i, 1);
      }
    }
  }
}

function checkHit(attacker, defender, dt) {
  const box = attacker.getActiveAttackBox();
  if (!box) return;
  const hurt = defender.getHurtbox();
  if (!rectsOverlap(box, hurt)) return;

  const cfg = box.cfg;
  if (attacker.state === "skill1") {
    attacker.multiHitTimer -= dt;
    if (attacker.multiHitTimer <= 0) {
      attacker.multiHitTimer = cfg.multiHitInterval;
      const dmg = Math.round(cfg.damage * attacker.meta.power);
      const res = defender.takeDamage({
        dmg,
        knockX: cfg.knockX * 0.55,
        knockY: cfg.knockY * 0.65,
        hitstun: cfg.hitstun,
        attacker,
        vfx,
        isSkill: true,
      });
      if (res.hit) {
        state.hitstop = cfg.hitstop;
        state.shake = Math.max(state.shake, cfg.shake);
      }
    }
  } else if (!attacker.moveHitDone) {
    attacker.moveHitDone = true;
    const dmg = Math.round(cfg.damage * attacker.meta.power);
    const res = defender.takeDamage({
      dmg,
      knockX: cfg.knockX,
      knockY: cfg.knockY,
      hitstun: cfg.hitstun,
      attacker,
      vfx,
      isSkill: attacker.state === "skill2",
    });
    if (res.hit) {
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + cfg.energyGain);
      state.hitstop = cfg.hitstop;
      state.shake = Math.max(state.shake, cfg.shake);
    }
  }
}

// ==================== HUD SYNC ====================
function updateHUD() {
  const syncPlayer = (slot, f) => {
    const hpPct = Math.max(0, (f.hp / f.maxHp) * 100);
    $(`#hud-p${slot}-hp`).style.width = `${hpPct}%`;
    $(`#hud-p${slot}-trail`).style.width = `${hpPct}%`;
    $(`#hud-p${slot}-hp-text`).textContent = `${Math.ceil(f.hp)} / ${f.maxHp}`;

    const enPct = Math.max(0, (f.energy / f.maxEnergy) * 100);
    $(`#hud-p${slot}-en`).style.width = `${enPct}%`;
    $(`#hud-p${slot}-en-text`).textContent = `⚡ ${Math.floor(f.energy)}`;

    const comboEl = $(`#hud-p${slot}-combo`);
    if (f.comboCount >= 2) {
      comboEl.textContent = `${f.comboCount} HITS!`;
      comboEl.classList.remove("hidden");
    } else {
      comboEl.classList.add("hidden");
    }
  };

  syncPlayer(1, p1);
  syncPlayer(2, p2);
  $("#hud-timer").textContent = state.mode === "training" ? "∞" : Math.ceil(state.timer);
}

// ==================== MAIN LOOP ====================
let lastTime = performance.now();

function loop(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.totalTime += rawDt;

  if (state.screen === "select") {
    renderSelectPreviews();
  } else if (state.screen === "battle" && p1 && p2) {
    updateBattle(rawDt);
    renderBattle();
  }

  keysPressed.clear();
  requestAnimationFrame(loop);
}

function serializeFighter(f) {
  return {
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    vx: Math.round(f.vx),
    vy: Math.round(f.vy),
    facing: f.facing,
    hp: f.hp,
    energy: Math.round(f.energy * 10) / 10,
    state: f.state,
    stateTime: f.stateTime,
    animTime: f.animTime,
    hitFlash: f.hitFlash,
    comboCount: f.comboCount,
  };
}

function applyFighterSnap(f, s) {
  if (!f || !s) return;
  if (s.hp < f.hp) {
    vfx.spawnHitSparks(f.x, f.y - 58, "#fde047", 10, 300);
    audio.hit(f.hp - s.hp >= 100);
  }
  f.x = s.x;
  f.y = s.y;
  f.vx = s.vx;
  f.vy = s.vy;
  f.facing = s.facing;
  f.hp = s.hp;
  f.energy = s.energy;
  f.state = s.state;
  f.stateTime = s.stateTime;
  f.animTime = s.animTime;
  f.hitFlash = s.hitFlash;
  f.comboCount = s.comboCount;
}

function handleNetData(data) {
  if (!data || !data.type) return;
  switch (data.type) {
    case "pick": {
      if (net.role === "host") state.p2Idx = data.p2Idx;
      else {
        state.p1Idx = data.p1Idx;
        state.arenaIdx = data.arenaIdx;
        $$(".arena-pill").forEach((b, i) => b.classList.toggle("active", i === state.arenaIdx));
      }
      updateRosterSelectionUI();
      break;
    }
    case "start_match": {
      state.p1Idx = data.p1Idx;
      state.p2Idx = data.p2Idx;
      state.arenaIdx = data.arenaIdx;
      startMatch();
      break;
    }
    case "to_select": {
      $("#battle-modal").classList.add("hidden");
      enterSelectScreen();
      break;
    }
    case "request_rematch": {
      if (net.role === "host") triggerStartMatch();
      break;
    }
    case "input": {
      if (net.role === "host") {
        // Preserve edge-triggered presses until Host consumes them
        const prev = remoteInput;
        remoteInput = {
          ...data.input,
          jumpPressed: Boolean(data.input.jumpPressed || prev.jumpPressed),
          dash: Boolean(data.input.dash || prev.dash),
          melee: Boolean(data.input.melee || prev.melee),
          attack: Boolean(data.input.attack || prev.attack),
          skill1: Boolean(data.input.skill1 || prev.skill1),
          skill2: Boolean(data.input.skill2 || prev.skill2),
        };
      }
      break;
    }
    case "state": {
      if (net.role !== "client" || !p1 || !p2) return;
      applyFighterSnap(p1, data.p1);
      applyFighterSnap(p2, data.p2);
      state.timer = data.timer;
      state.round = data.round;
      state.p1Wins = data.p1Wins;
      state.p2Wins = data.p2Wins;
      state.roundPhase = data.roundPhase;
      projectiles = (data.projectiles || []).map((pr) => ({
        ...pr,
        owner: pr.ownerSlot === 1 ? p1 : p2,
      }));
      $("#hud-round").textContent = `ROUND ${state.round}`;
      renderRoundPips();
      if (data.announcer) showAnnouncer(data.announcer);
      else hideAnnouncer();
      if (data.roundPhase === "over" && !state.matchOver) {
        finishMatch(data.winnerSlot);
      }
      break;
    }
  }
}

function updateBattle(dt) {
  if (state.paused) return;

  arenaRenderer.update(dt);
  vfx.update(dt);

  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 38);
  }

  // Net Client: send input, wait for Host state snapshots
  if (isNetMode() && net.role === "client") {
    net.send({ type: "input", input: readNetClientInput() });
    updateCamera(dt);
    updateHUD();
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return;
  }

  const arena = ARENAS[state.arenaIdx];

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    p1.update(dt, {}, p2, arena, vfx, projectiles, state.mode === "training");
    p2.update(dt, {}, p1, arena, vfx, projectiles, state.mode === "training");
  } else if (state.roundPhase === "fight") {
    const in1 = readPlayerInput(1);
    let in2 = {};
    if (isNetMode()) {
      in2 = remoteInput;
      remoteInput = {};
    } else if (state.mode !== "training") {
      in2 = readPlayerInput(2);
    }

    p1.update(dt, in1, p2, arena, vfx, projectiles, state.mode === "training");
    p2.update(dt, in2, p1, arena, vfx, projectiles, state.mode === "training");
    resolveCombat(dt);

    if (state.mode !== "training") {
      state.timer = Math.max(0, state.timer - dt);
      if (p1.hp <= 0 && p2.hp <= 0) {
        endRound(0, "DOUBLE K.O.!");
      } else if (p2.hp <= 0) {
        endRound(1, "K.O.!");
      } else if (p1.hp <= 0) {
        endRound(2, "K.O.!");
      } else if (state.timer <= 0) {
        const w = p1.hp > p2.hp ? 1 : p2.hp > p1.hp ? 2 : 0;
        endRound(w, "HẾT GIỜ!");
      }
    }
  } else if (state.roundPhase === "ko") {
    p1.update(dt, {}, p2, arena, vfx, projectiles, false);
    p2.update(dt, {}, p1, arena, vfx, projectiles, false);
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      hideAnnouncer();
      if (state.p1Wins >= 2) {
        finishMatch(1);
      } else if (state.p2Wins >= 2) {
        finishMatch(2);
      } else {
        state.round += 1;
        startRound();
      }
    }
  }

  // Net Host: broadcast authoritative state
  if (isNetMode() && net.role === "host") {
    const annEl = $("#announcer");
    net.send({
      type: "state",
      p1: serializeFighter(p1),
      p2: serializeFighter(p2),
      timer: state.timer,
      round: state.round,
      p1Wins: state.p1Wins,
      p2Wins: state.p2Wins,
      roundPhase: state.roundPhase,
      announcer: annEl.classList.contains("hidden") ? null : annEl.textContent,
      winnerSlot: state.p1Wins >= 2 ? 1 : state.p2Wins >= 2 ? 2 : 0,
      projectiles: projectiles.map((pr) => ({
        x: Math.round(pr.x),
        y: Math.round(pr.y),
        radius: pr.radius,
        color: pr.color,
        ownerSlot: pr.owner === p1 ? 1 : 2,
      })),
    });
  }

  updateCamera(dt);
  updateHUD();
}

function updateCamera(dt) {
  const midX = (p1.x + p2.x) * 0.5;
  const midY = Math.min(FLOOR_Y - 125, (p1.y + p2.y) * 0.5 - 80);
  const dist = Math.abs(p1.x - p2.x);
  const targetZoom = Math.max(0.82, Math.min(1.22, 920 / Math.max(460, dist + 280)));

  state.camX += (midX - state.camX) * Math.min(1, dt * 7);
  state.camY += (midY - state.camY) * Math.min(1, dt * 7);
  state.camZoom += (targetZoom - state.camZoom) * Math.min(1, dt * 5);
}

function renderBattle() {
  const cv = $("#game-canvas");
  if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) {
    cv.width = cv.clientWidth;
    cv.height = cv.clientHeight;
  }
  const ctx = cv.getContext("2d");
  const arena = ARENAS[state.arenaIdx];

  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save();

  // Base scale to fit 1280x720 nicely in any viewport
  const baseScale = Math.min(cv.width / 1200, cv.height / 680);
  const zoom = baseScale * state.camZoom;

  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;

  ctx.translate(cv.width / 2 + shakeX, cv.height / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.camX, -state.camY);

  arenaRenderer.draw(ctx, arena, state.camX, state.totalTime);

  p1.draw(ctx);
  p2.draw(ctx);

  // Projectiles
  for (const proj of projectiles) {
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.shadowColor = proj.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  vfx.draw(ctx);
  ctx.restore();
}

// ==================== BOOT ====================
setupUI();
loadRoster().then(() => {
  requestAnimationFrame(loop);
});
