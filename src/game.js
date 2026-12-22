import { ARENAS, ARENA_HEIGHT, ARENA_WIDTH, ArenaRenderer, FLOOR_Y, getArenaWidth } from "./arenas.js";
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
  mode: "pvp", // pvp | ai | lan | online | br | training
  aiDiff: "normal",
  hpScale: 1,
  hpRegen: false,
  maxTime: 90,
  brSubMode: "one-life", // one-life | infinite
  brCount: 6,
  brTwoPlayers: false,
  brElapsed: 0,
  bossCoop: false,
  bossAiAllies: 0,
  bossMeta: null,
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
let brFighters = [];
let bossEntity = null;
let bossHeroes = [];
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
        $("#br-options-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "PLAYER 2 (ONLINE)";
        openLobby("online");
      } else if (m === "br") {
        state.mode = "br";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — BATTLE ROYALE";
        $("#ai-diff-wrap").classList.remove("hidden");
        $("#br-options-wrap").classList.remove("hidden");
        $("#boss-options-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = state.brTwoPlayers ? "PLAYER 2" : "BOTS (AI)";
        enterSelectScreen();
      } else if (m === "boss") {
        state.mode = "boss";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — ĐÁNH BOSS MAHORAGA";
        $("#ai-diff-wrap").classList.remove("hidden");
        $("#br-options-wrap").classList.add("hidden");
        $("#boss-options-wrap").classList.remove("hidden");
        $("#p2-panel-tag").textContent = state.bossCoop ? "PLAYER 2 (CO-OP)" : "BOSS TỐI THƯỢNG";
        enterSelectScreen();
      } else {
        state.mode = "training";
        $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — LUYỆN TẬP";
        $("#ai-diff-wrap").classList.add("hidden");
        $("#br-options-wrap").classList.add("hidden");
        $("#boss-options-wrap").classList.add("hidden");
        $("#p2-panel-tag").textContent = "DUMMY";
        enterSelectScreen();
      }
    });
  });

  // Hide BR & Boss options for non-BR/Boss modes
  $$(".btn-mode[data-mode='pvp'], .btn-mode[data-mode='ai'], .btn-mode[data-mode='lan']").forEach((b) => {
    b.addEventListener("click", () => {
      $("#br-options-wrap").classList.add("hidden");
      $("#boss-options-wrap").classList.add("hidden");
    });
  });

  $$(".boss-coop-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".boss-coop-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.bossCoop = btn.dataset.bosscoop === "2p";
      $("#p2-panel-tag").textContent = state.bossCoop ? "PLAYER 2 (CO-OP)" : "BOSS TỐI THƯỢNG";
      updateRosterSelectionUI();
    });
  });

  $$(".boss-ai-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".boss-ai-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.bossAiAllies = Number(btn.dataset.bossai);
    });
  });

  $("#btn-boss-mute")?.addEventListener("click", () => {
    const muted = audio.toggleMute();
    $("#btn-boss-mute").textContent = muted ? "🔇" : "🔊";
    $("#btn-mute").textContent = muted ? "🔇" : "🔊";
  });
  $("#btn-boss-pause")?.addEventListener("click", () => {
    if (!state.matchOver) togglePause();
  });

  $$(".br-sub-btn[data-brsub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".br-sub-btn[data-brsub]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.brSubMode = btn.dataset.brsub;
    });
  });

  $$(".br-cnt-btn[data-brcnt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".br-cnt-btn[data-brcnt]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.brCount = Number(btn.dataset.brcnt);
    });
  });

  $("#btn-br-2p").addEventListener("click", () => {
    audio.click();
    state.brTwoPlayers = !state.brTwoPlayers;
    $("#btn-br-2p").classList.toggle("active", state.brTwoPlayers);
    $("#btn-br-2p").textContent = `+ P2 Local: ${state.brTwoPlayers ? "Bật" : "Tắt"}`;
    $("#p2-panel-tag").textContent = state.brTwoPlayers ? "PLAYER 2" : "BOTS (AI)";
  });

  $("#btn-br-mute")?.addEventListener("click", () => {
    const muted = audio.toggleMute();
    $("#btn-br-mute").textContent = muted ? "🔇" : "🔊";
    $("#btn-mute").textContent = muted ? "🔇" : "🔊";
  });
  $("#btn-br-pause")?.addEventListener("click", () => {
    if (!state.matchOver) togglePause();
  });

  $$(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      $$(".diff-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.aiDiff = btn.dataset.diff;
    });
  });

  $$(".hp-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isNetMode() && net.role === "client") return;
      audio.click();
      $$(".hp-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.hpScale = Number(btn.dataset.hpscale);
    });
  });

  $("#btn-hp-regen").addEventListener("click", () => {
    if (isNetMode() && net.role === "client") return;
    audio.click();
    state.hpRegen = !state.hpRegen;
    $("#btn-hp-regen").classList.toggle("active", state.hpRegen);
    $("#btn-hp-regen").textContent = state.hpRegen ? "Hồi máu: Bật (+25/s)" : "Hồi máu: Tắt";
  });

  $$(".time-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isNetMode() && net.role === "client") return;
      audio.click();
      $$(".time-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.maxTime = Number(btn.dataset.time);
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
      hpScale: state.hpScale,
      hpRegen: state.hpRegen,
      maxTime: state.maxTime,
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

  try {
    const bRes = await fetch("assets/fighters/boss.json");
    if (bRes.ok) state.bossMeta = await bRes.json();
  } catch {}

  const toLoad = [...state.roster];
  if (state.bossMeta) toLoad.push(state.bossMeta);

  await Promise.all(
    toLoad.map(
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
  const p2Meta =
    state.mode === "boss" && !state.bossCoop && state.bossMeta
      ? state.bossMeta
      : state.roster[state.p2Idx];
  fillPreviewPanel(2, p2Meta);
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
  const p2Meta =
    state.mode === "boss" && !state.bossCoop && state.bossMeta
      ? state.bossMeta
      : state.roster[state.p2Idx];
  drawPreviewCanvas("#preview-p2", p2Meta, -1);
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
  $("#br-leaderboard").classList.add("hidden");
  $("#modal-card").classList.remove("wide");

  if (state.mode === "br") {
    $("#hud-1v1").classList.add("hidden");
    $("#hud-br").classList.remove("hidden");
    $("#hud-boss").classList.add("hidden");
    startBattleRoyale();
    return;
  }

  if (state.mode === "boss") {
    $("#hud-1v1").classList.add("hidden");
    $("#hud-br").classList.add("hidden");
    $("#hud-boss").classList.remove("hidden");
    startBossRaid();
    return;
  }

  $("#hud-1v1").classList.remove("hidden");
  $("#hud-br").classList.add("hidden");
  $("#hud-boss").classList.add("hidden");

  const f1 = state.roster[state.p1Idx];
  const f2 = state.roster[state.p2Idx];

  const regenRate = state.hpRegen ? 25 : 0;

  p1 = new Fighter({
    slot: 1,
    meta: f1,
    image: state.images.get(f1.id),
    x: 380,
    facing: 1,
    isAI: false,
    hpScale: state.hpScale,
    regenRate,
  });

  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  p2 = new Fighter({
    slot: 2,
    meta: f2,
    image: state.images.get(f2.id),
    x: arenaW * 0.5 + 300,
    facing: -1,
    isAI: state.mode === "ai",
    aiDiff: state.aiDiff,
    hpScale: state.hpScale,
    regenRate,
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
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  p1.resetForRound(arenaW * 0.5 - 300, 1);
  p2.resetForRound(arenaW * 0.5 + 300, -1);
  projectiles = [];
  vfx.clear();
  state.timer = state.maxTime > 0 ? state.maxTime : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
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

    if (proj.life <= 0 || proj.x < 0 || proj.x > getArenaWidth(ARENAS[state.arenaIdx])) {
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
  $("#hud-timer").textContent =
    state.mode === "training" || state.maxTime === 0 ? "∞" : Math.ceil(state.timer);
}

// ==================== MAIN LOOP ====================
let lastTime = performance.now();

function startBattleRoyale() {
  brFighters = [];
  projectiles = [];
  vfx.clear();

  const total = state.brCount;
  const used = new Set([state.p1Idx]);
  if (state.brTwoPlayers) used.add(state.p2Idx);

  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  for (let i = 0; i < total; i++) {
    const x = 140 + ((arenaW - 280) * i) / Math.max(1, total - 1);
    const facing = x < arenaW / 2 ? 1 : -1;
    let idx;
    let isAI = true;
    let label = `BOT ${i + 1}`;
    if (i === 0) {
      idx = state.p1Idx;
      isAI = false;
      label = "P1";
    } else if (i === 1 && state.brTwoPlayers) {
      idx = state.p2Idx;
      isAI = false;
      label = "P2";
    } else {
      idx = pool.length ? pool.pop() : Math.floor(Math.random() * state.roster.length);
      label = `AI ${state.brTwoPlayers ? i - 1 : i}`;
    }

    const meta = state.roster[idx];
    brFighters.push(
      new Fighter({
        slot: i + 1,
        meta,
        image: state.images.get(meta.id),
        x,
        facing,
        isAI,
        aiDiff: state.aiDiff,
        label,
        hpScale: state.hpScale,
        regenRate: state.hpRegen ? 25 : 0,
      })
    );
  }

  state.paused = false;
  state.matchOver = false;
  state.brElapsed = 0;
  state.timer = state.maxTime > 0 ? state.maxTime : state.brSubMode === "infinite" ? 90 : 0;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = FLOOR_Y - 140;
  state.camZoom = arenaW > 1800 ? 0.58 : 0.78;

  $("#battle-modal").classList.add("hidden");
  $("#br-mode-badge").textContent =
    state.brSubMode === "one-life" ? "SINH TỒN • CHẾT 1 LẦN" : "VÔ HẠN MẠNG • ĐẾN CUỐI GIỜ";
  $("#hud-p2-hint").textContent = state.brTwoPlayers
    ? "P1: WASD+FGHJ • P2: Mũi tên+KLUI • Chúc sống sót!"
    : "P1: WASD + F(Đánh) G(Chiêu) H(Xoáy 35⚡) J(Địa chấn 65⚡) S(Đỡ) Shift(Lướt)";

  // Build BR HUD mini-cards
  const strip = $("#br-roster-strip");
  strip.innerHTML = "";
  brFighters.forEach((f, idx) => {
    const card = document.createElement("div");
    card.className = "br-mini-card" + (!f.isAI ? " is-human" : "");
    card.id = `br-card-${idx}`;
    card.innerHTML = `
      <div class="br-mini-top">
        <span class="br-mini-name">${f.label}: ${f.meta.name}</span>
        <span id="br-card-status-${idx}">100%</span>
      </div>
      <div class="br-mini-hp-outer"><div class="br-mini-hp-fill" id="br-card-hp-${idx}" style="width:100%"></div></div>
      <div class="br-mini-stats">
        <span id="br-card-k-${idx}">⚔️ 0</span>
        <span id="br-card-d-${idx}">☠️ 0</span>
      </div>
    `;
    strip.appendChild(card);
  });

  showScreen("battle");
  showAnnouncer(state.brSubMode === "one-life" ? "SINH TỒN!" : "BATTLE ROYALE!");
  audio.roundStart();
}

function updateBattleRoyale(dt) {
  if (state.paused) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);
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
    for (const f of brFighters) f.update(dt, {}, brFighters, arena, vfx, projectiles, false);
  } else if (state.roundPhase === "fight") {
    state.brElapsed += dt;
    const hasTimer = state.maxTime > 0 || state.brSubMode === "infinite";
    if (hasTimer) state.timer = Math.max(0, state.timer - dt);

    for (const f of brFighters) {
      if (f.eliminated) continue;
      if (f.state === "ko") {
        f.update(dt, {}, brFighters, arena, vfx, projectiles, false);
        f.respawnTimer += dt;
        if (state.brSubMode === "one-life") {
          if (f.respawnTimer >= 0.75) {
            f.eliminated = true;
            showAnnouncer(`${f.label} (${f.meta.name}) BỊ LOẠI!`);
            setTimeout(() => {
              if (state.roundPhase === "fight") hideAnnouncer();
            }, 1100);
          }
        } else {
          if (f.respawnTimer >= 1.6) {
            f.respawnTimer = 0;
            f.respawn(140 + Math.random() * (getArenaWidth(arena) - 280));
            vfx.spawnRing(f.x, f.y - 40, f.meta.accent, 85, 0.3);
          }
        }
        continue;
      }

      f.survivalTime += dt;
      const inp = !f.isAI ? readPlayerInput(f.slot) : {};
      f.update(dt, inp, brFighters, arena, vfx, projectiles, false);
    }

    resolveBattleRoyaleCombat(dt);

    const alive = brFighters.filter((f) => !f.eliminated && f.state !== "ko");
    if (state.brSubMode === "one-life" && brFighters.filter((f) => !f.eliminated).length <= 1) {
      finishBattleRoyale();
    } else if ((state.maxTime > 0 || state.brSubMode === "infinite") && state.timer <= 0) {
      finishBattleRoyale();
    }
  }

  updateCamera(dt);
  updateBattleRoyaleHUD();
}

function resolveBattleRoyaleCombat(dt) {
  for (let i = 0; i < brFighters.length; i++) {
    const a = brFighters[i];
    if (a.eliminated || a.state === "ko") continue;
    for (let j = 0; j < brFighters.length; j++) {
      if (i === j) continue;
      const b = brFighters[j];
      if (b.eliminated || b.state === "ko") continue;

      if (i < j) {
        const dx = b.x - a.x;
        const dy = Math.abs(b.y - a.y);
        if (Math.abs(dx) < 48 && dy < 85) {
          const push = (48 - Math.abs(dx)) * 0.5;
          const sign = dx >= 0 ? 1 : -1;
          a.x -= sign * push;
          b.x += sign * push;
        }
      }
      checkHit(a, b, dt);
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    proj.life -= dt;
    proj.x += proj.vx * dt;
    if (proj.life <= 0 || proj.x < 0 || proj.x > getArenaWidth(arena)) {
      projectiles.splice(i, 1);
      continue;
    }
    for (const target of brFighters) {
      if (target === proj.owner || target.eliminated || target.state === "ko") continue;
      const hurt = target.getHurtbox();
      if (
        proj.x + proj.radius > hurt.x &&
        proj.x - proj.radius < hurt.x + hurt.w &&
        proj.y + proj.radius > hurt.y &&
        proj.y - proj.radius < hurt.y + hurt.h
      ) {
        const res = target.takeDamage({
          dmg: proj.damage,
          knockX: 240,
          knockY: -130,
          hitstun: 0.26,
          attacker: proj.owner,
          vfx,
        });
        if (res.hit) {
          state.hitstop = 0.03;
          state.shake = Math.max(state.shake, 5);
          projectiles.splice(i, 1);
          break;
        }
      }
    }
  }
}

function updateBattleRoyaleHUD() {
  const aliveCount = brFighters.filter((f) => !f.eliminated).length;
  $("#br-alive-badge").textContent = `Còn sống: ${aliveCount}/${brFighters.length}`;
  $("#br-timer").textContent =
    state.maxTime === 0 && state.brSubMode === "one-life" ? "∞" : Math.ceil(state.timer);

  brFighters.forEach((f, idx) => {
    const card = $(`#br-card-${idx}`);
    if (!card) return;
    card.classList.toggle("dead", f.eliminated);
    const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
    $(`#br-card-hp-${idx}`).style.width = `${pct}%`;
    $(`#br-card-status-${idx}`).textContent = f.eliminated ? "LOẠI" : `${pct}%`;
    $(`#br-card-k-${idx}`).textContent = `⚔️ ${f.kills}`;
    $(`#br-card-d-${idx}`).textContent = `☠️ ${f.deaths}`;
  });
}

function finishBattleRoyale() {
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();

  const sorted = [...brFighters].sort((a, b) => {
    if (state.brSubMode === "one-life") {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (!a.eliminated && !b.eliminated && b.hp !== a.hp) return b.hp - a.hp;
      if (Math.abs(b.survivalTime - a.survivalTime) > 0.05) return b.survivalTime - a.survivalTime;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.damageDealt - a.damageDealt;
    } else {
      if (a.deaths !== b.deaths) return a.deaths - b.deaths; // Chết ít mạng nhất
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.damageDealt - a.damageDealt;
    }
  });

  const winner = sorted[0];
  $("#modal-card").classList.add("wide");
  $("#modal-title").textContent = `🏆 ${winner.label} (${winner.meta.name}) HẠNG 1!`;
  $("#modal-sub").textContent =
    state.brSubMode === "one-life"
      ? "Xếp hạng theo thời gian sống sót lâu nhất"
      : "Xếp hạng theo số mạng chết ít nhất đến cuối giờ";

  const lb = $("#br-leaderboard");
  lb.classList.remove("hidden");
  lb.innerHTML = `
    <div class="br-lb-row head">
      <span>Hạng</span><span>Đấu sĩ</span><span>Chết</span><span>Hạ gục</span><span>Sống sót</span><span>Sát thương</span>
    </div>
  `;

  const medals = ["🥇", "🥈", "🥉"];
  sorted.forEach((f, idx) => {
    const row = document.createElement("div");
    row.className =
      "br-lb-row" + (idx === 0 ? " rank-1" : "") + (!f.isAI ? " is-human" : "");
    row.innerHTML = `
      <strong>${medals[idx] || `#${idx + 1}`}</strong>
      <span><b>${f.label}</b> — ${f.meta.name}</span>
      <span>☠️ ${f.deaths}</span>
      <span>⚔️ ${f.kills}</span>
      <span>${f.survivalTime.toFixed(1)}s</span>
      <span>${Math.round(f.damageDealt)}</span>
    `;
    lb.appendChild(row);
  });

  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}

// ==================== BOSS RAID ====================
function startBossRaid() {
  if (!state.bossMeta) return;
  bossHeroes = [];
  projectiles = [];
  vfx.clear();

  const regenRate = state.hpRegen ? 25 : 0;
  const f1 = state.roster[state.p1Idx];
  bossHeroes.push(
    new Fighter({
      slot: 1,
      meta: f1,
      image: state.images.get(f1.id),
      x: 240,
      facing: 1,
      isAI: false,
      label: "P1",
      team: 1,
      lives: 3,
      hpScale: state.hpScale,
      regenRate,
    })
  );

  if (state.bossCoop) {
    const f2 = state.roster[state.p2Idx];
    bossHeroes.push(
      new Fighter({
        slot: 2,
        meta: f2,
        image: state.images.get(f2.id),
        x: 370,
        facing: 1,
        isAI: false,
        label: "P2",
        team: 1,
        lives: 3,
        hpScale: state.hpScale,
        regenRate,
      })
    );
  }

  const used = new Set([state.p1Idx]);
  if (state.bossCoop) used.add(state.p2Idx);
  const pool = state.roster.map((_, i) => i).filter((i) => !used.has(i));
  for (let a = 0; a < state.bossAiAllies; a++) {
    const idx = pool.length
      ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      : Math.floor(Math.random() * state.roster.length);
    const meta = state.roster[idx];
    bossHeroes.push(
      new Fighter({
        slot: bossHeroes.length + 1,
        meta,
        image: state.images.get(meta.id),
        x: 160 + a * 110,
        facing: 1,
        isAI: true,
        aiDiff: state.aiDiff,
        label: `ĐỒNG ĐỘI ${a + 1}`,
        team: 1,
        lives: 2,
        hpScale: state.hpScale,
        regenRate,
      })
    );
  }

  // Scale boss HP slightly by team size so solo & co-op both feel balanced
  const bossScale = state.hpScale * (1 + (bossHeroes.length - 1) * 0.45);
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  bossEntity = new Fighter({
    slot: 99,
    meta: state.bossMeta,
    image: state.images.get(state.bossMeta.id),
    x: arenaW - 280,
    facing: -1,
    isAI: true,
    aiDiff: state.aiDiff === "easy" ? "normal" : "insane",
    label: "BOSS",
    team: 2,
    lives: 1,
    hpScale: bossScale,
    regenRate: 0,
    isBoss: true,
  });

  state.paused = false;
  state.matchOver = false;
  state.timer = state.maxTime > 0 ? state.maxTime : 150;
  state.roundPhase = "intro";
  state.phaseTimer = 1.6;
  state.camX = arenaW / 2;
  state.camY = FLOOR_Y - 135;
  state.camZoom = arenaW > 1800 ? 0.65 : 0.85;

  $("#battle-modal").classList.add("hidden");
  $("#boss-enrage-tag").classList.add("hidden");
  $("#hud-p2-hint").textContent = state.bossCoop
    ? "CO-OP: P1 (WASD+FGHJ) & P2 (Mũi tên+KLUI) cùng tiêu diệt Mahoraga!"
    : "SOLO: WASD + F(Đánh) G(Chiêu) H(Xoáy 35⚡) J(Địa chấn 65⚡) S(Đỡ) Shift(Lướt)";

  const strip = $("#boss-heroes-strip");
  strip.innerHTML = "";
  bossHeroes.forEach((h, idx) => {
    const card = document.createElement("div");
    card.className = "br-mini-card" + (!h.isAI ? " is-human" : "");
    card.id = `boss-hero-${idx}`;
    card.innerHTML = `
      <div class="br-mini-top">
        <span class="br-mini-name">${h.label}: ${h.meta.name}</span>
        <span id="boss-hero-lives-${idx}">❤️${h.lives}</span>
      </div>
      <div class="br-mini-hp-outer"><div class="br-mini-hp-fill" id="boss-hero-hp-${idx}" style="width:100%"></div></div>
      <div class="br-mini-stats">
        <span id="boss-hero-dmg-${idx}">⚔️ 0 DMG</span>
      </div>
    `;
    strip.appendChild(card);
  });

  showScreen("battle");
  showAnnouncer("BOSS: MAHORAGA!");
  audio.roundStart();
}

function updateBossRaid(dt) {
  if (state.paused || !bossEntity) return;

  arenaRenderer.update(dt);
  vfx.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 38);
  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return;
  }

  const arena = ARENAS[state.arenaIdx];
  const all = [...bossHeroes, bossEntity];

  if (state.roundPhase === "intro") {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0.5 && $("#announcer").textContent !== "FIGHT!") {
      showAnnouncer("FIGHT!");
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = "fight";
      hideAnnouncer();
    }
    for (const f of all) f.update(dt, {}, all, arena, vfx, projectiles, false);
  } else if (state.roundPhase === "fight") {
    if (state.maxTime > 0) state.timer = Math.max(0, state.timer - dt);

    // Enrage check at 50% HP
    if (!bossEntity.enraged && bossEntity.hp > 0 && bossEntity.hp <= bossEntity.maxHp * 0.5) {
      bossEntity.enraged = true;
      bossEntity.meta = {
        ...bossEntity.meta,
        speed: Math.round(bossEntity.meta.speed * 1.2),
        power: bossEntity.meta.power * 1.2,
      };
      $("#boss-enrage-tag").classList.remove("hidden");
      vfx.spawnRing(bossEntity.x, bossEntity.y - 60, "#ef4444", 220, 0.5);
      showAnnouncer("MAHORAGA CUỒNG NỘ!");
      audio.slam();
      setTimeout(() => {
        if (state.roundPhase === "fight") hideAnnouncer();
      }, 1400);
    }

    for (const h of bossHeroes) {
      if (h.eliminated) continue;
      if (h.state === "ko") {
        h.update(dt, {}, all, arena, vfx, projectiles, false);
        h.respawnTimer += dt;
        if (h.respawnTimer >= 1.8) {
          h.respawnTimer = 0;
          if (h.lives > 1) {
            h.lives -= 1;
            h.respawn(180 + Math.random() * 240);
            vfx.spawnRing(h.x, h.y - 40, "#38bdf8", 85, 0.3);
          } else {
            h.lives = 0;
            h.eliminated = true;
          }
        }
        continue;
      }
      const inp = !h.isAI ? readPlayerInput(h.slot) : {};
      h.update(dt, inp, all, arena, vfx, projectiles, false);
    }

    bossEntity.update(dt, {}, all, arena, vfx, projectiles, false);

    // Combat: Heroes vs Boss
    for (const h of bossHeroes) {
      if (h.eliminated || h.state === "ko") continue;
      if (bossEntity.state !== "ko") {
        checkHit(h, bossEntity, dt);
        checkHit(bossEntity, h, dt);
      }
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const proj = projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      if (proj.life <= 0 || proj.x < 0 || proj.x > getArenaWidth(arena)) {
        projectiles.splice(i, 1);
        continue;
      }
      const targets = proj.owner.team === 1 ? [bossEntity] : bossHeroes;
      for (const target of targets) {
        if (!target || target.eliminated || target.state === "ko") continue;
        const hurt = target.getHurtbox();
        if (
          proj.x + proj.radius > hurt.x &&
          proj.x - proj.radius < hurt.x + hurt.w &&
          proj.y + proj.radius > hurt.y &&
          proj.y - proj.radius < hurt.y + hurt.h
        ) {
          const res = target.takeDamage({
            dmg: proj.damage,
            knockX: 220,
            knockY: -120,
            hitstun: 0.25,
            attacker: proj.owner,
            vfx,
          });
          if (res.hit) {
            state.hitstop = 0.03;
            state.shake = Math.max(state.shake, 5);
            projectiles.splice(i, 1);
            break;
          }
        }
      }
    }

    if (bossEntity.hp <= 0) {
      finishBossRaid(true);
    } else if (bossHeroes.every((h) => h.eliminated) || (state.maxTime > 0 && state.timer <= 0)) {
      finishBossRaid(false);
    }
  }

  updateCamera(dt);
  updateBossHUD();
}

function updateBossHUD() {
  if (!bossEntity) return;
  const bpct = Math.max(0, (bossEntity.hp / bossEntity.maxHp) * 100);
  $("#boss-hp-fill").style.width = `${bpct}%`;
  $("#boss-hp-text").textContent = `${Math.ceil(bossEntity.hp)} / ${bossEntity.maxHp}`;
  $("#boss-timer").textContent = state.maxTime === 0 ? "∞" : Math.ceil(state.timer);

  bossHeroes.forEach((h, idx) => {
    const card = $(`#boss-hero-${idx}`);
    if (!card) return;
    card.classList.toggle("dead", h.eliminated);
    const pct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
    $(`#boss-hero-hp-${idx}`).style.width = `${pct}%`;
    $(`#boss-hero-lives-${idx}`).textContent = h.eliminated ? "LOẠI" : `❤️${h.lives}`;
    $(`#boss-hero-dmg-${idx}`).textContent = `⚔️ ${Math.round(h.damageDealt)} DMG`;
  });
}

function finishBossRaid(heroesWon) {
  state.matchOver = true;
  state.roundPhase = "over";
  hideAnnouncer();

  if (heroesWon) {
    bossEntity.eliminated = false;
    bossHeroes.forEach((h) => {
      if (!h.eliminated) h.state = "victory";
    });
  } else {
    bossEntity.state = "victory";
  }

  $("#modal-card").classList.add("wide");
  $("#modal-title").textContent = heroesWon
    ? "🏆 ĐÃ HẠ GỤC BOSS MAHORAGA!"
    : "💀 BOSS MAHORAGA CHIẾN THẮNG!";
  $("#modal-sub").textContent = heroesWon
    ? "Chiến thắng vang dội! Bảng đóng góp sát thương:"
    : `Boss còn ${Math.ceil(bossEntity.hp)} / ${bossEntity.maxHp} HP`;

  const sorted = [...bossHeroes].sort((a, b) => b.damageDealt - a.damageDealt);
  const lb = $("#br-leaderboard");
  lb.classList.remove("hidden");
  lb.innerHTML = `
    <div class="br-lb-row head">
      <span>Hạng</span><span>Anh hùng</span><span>Mạng</span><span>Hạ gục</span><span>Máu còn</span><span>Sát thương</span>
    </div>
  `;
  sorted.forEach((h, idx) => {
    const row = document.createElement("div");
    row.className = "br-lb-row" + (idx === 0 ? " rank-1" : "") + (!h.isAI ? " is-human" : "");
    row.innerHTML = `
      <strong>#${idx + 1}</strong>
      <span><b>${h.label}</b> — ${h.meta.name}</span>
      <span>❤️ ${h.lives}</span>
      <span>⚔️ ${h.kills}</span>
      <span>${h.eliminated ? "0%" : Math.round((h.hp / h.maxHp) * 100) + "%"}</span>
      <span>${Math.round(h.damageDealt)}</span>
    `;
    lb.appendChild(row);
  });

  $("#btn-resume").classList.add("hidden");
  $("#battle-modal").classList.remove("hidden");
}

function loop(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.totalTime += rawDt;

  if (state.screen === "select") {
    renderSelectPreviews();
  } else if (state.screen === "battle") {
    if (state.mode === "br" && brFighters.length > 0) {
      updateBattleRoyale(rawDt);
      renderBattle();
    } else if (state.mode === "boss" && bossEntity) {
      updateBossRaid(rawDt);
      renderBattle();
    } else if (p1 && p2) {
      updateBattle(rawDt);
      renderBattle();
    }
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
      if (data.hpScale !== undefined) state.hpScale = data.hpScale;
      if (data.hpRegen !== undefined) state.hpRegen = data.hpRegen;
      if (data.maxTime !== undefined) state.maxTime = data.maxTime;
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
      if (state.maxTime > 0) state.timer = Math.max(0, state.timer - dt);
      if (p1.hp <= 0 && p2.hp <= 0) {
        endRound(0, "DOUBLE K.O.!");
      } else if (p2.hp <= 0) {
        endRound(1, "K.O.!");
      } else if (p1.hp <= 0) {
        endRound(2, "K.O.!");
      } else if (state.maxTime > 0 && state.timer <= 0) {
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
  let list = [];
  if (state.mode === "br") {
    list = brFighters.filter((f) => !f.eliminated);
    if (list.length === 0) list = brFighters;
  } else if (state.mode === "boss" && bossEntity) {
    list = [...bossHeroes.filter((h) => !h.eliminated), bossEntity];
  } else if (p1 && p2) {
    list = [p1, p2];
  }
  if (list.length === 0) return;

  let minX = Infinity, maxX = -Infinity, sumY = 0;
  for (const f of list) {
    if (f.x < minX) minX = f.x;
    if (f.x > maxX) maxX = f.x;
    sumY += f.y;
  }
  const midX = (minX + maxX) * 0.5;
  const midY = Math.min(FLOOR_Y - 125, sumY / list.length - 85);
  const span = maxX - minX;
  const arenaW = getArenaWidth(ARENAS[state.arenaIdx]);
  const minZoom = arenaW > 1800 ? 0.50 : state.mode === "br" ? 0.68 : 0.82;
  const targetZoom = Math.max(minZoom, Math.min(1.22, 940 / Math.max(460, span + 300)));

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

  if (state.mode === "br") {
    for (const f of brFighters) f.draw(ctx);
  } else if (state.mode === "boss" && bossEntity) {
    for (const h of bossHeroes) h.draw(ctx);
    bossEntity.draw(ctx);
  } else {
    p1.draw(ctx);
    p2.draw(ctx);
  }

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
