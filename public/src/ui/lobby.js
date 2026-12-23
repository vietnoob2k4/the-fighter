import { audio } from "../core/audio.js";
import {
  appendNetChat,
  broadcastBrConfig,
  enterSelectScreen,
  renderBrRoomMembers,
  syncReadyUI,
  syncRoomConfigUI,
  updateRosterSelectionUI,
} from "./select.js";
import { $, $$, hideAnnouncer, isNetMode, net, showAnnouncer, showScreen, state, vfx } from "../core/state.js";

let lanRefreshTimer = null;
let pingTimer = null;
let lanRoomMode = "1v1"; // "1v1" | "br"
let netHooks = {
  onStartMatch: () => {},
  onTriggerStartMatch: () => {},
  onRenderRoundPips: () => {},
  onFinishMatch: () => {},
  onBrState: () => {},
};

export function setLobbyStatus(text, ok = false) {
  const el = $("#lobby-status-pill");
  el.textContent = text;
  el.classList.toggle("ok", ok);
}

export function syncLanModeTabs(mode) {
  lanRoomMode = mode === "br" ? "br" : "1v1";
  $$("#lan-mode-tabs .online-tab").forEach((b) =>
    b.classList.toggle("active", b.dataset.lanmode === lanRoomMode)
  );
  if (lanRoomMode === "br") {
    $("#lobby-title").textContent = "PHÒNG LAN — BATTLE ROYALE (1 VS NHIỀU)";
    $("#btn-lan-create").textContent = "+ Tạo Phòng Battle Royale (2–8 Người)";
  } else {
    $("#lobby-title").textContent = "PHÒNG LAN — 1v1 ĐỐI KHÁNG";
    $("#btn-lan-create").textContent = "+ Tạo Phòng LAN (1v1)";
  }
}

const SERVER_URL_KEY = "mv_brawl_server_url";

function parseServerEndpoints(raw) {
  const clean = (raw || "").trim().replace(/\/+$/, "");
  if (!clean) {
    const isHttps = location.protocol === "https:";
    const canSameOrigin =
      (location.protocol === "http:" || location.protocol === "https:") && !window.Capacitor;
    if (canSameOrigin) {
      return { apiBase: "", wsUrl: null };
    }
    return { apiBase: null, wsUrl: null, isHttps };
  }
  const hasScheme = /^[a-z]+:\/\//i.test(clean);
  const wsProto = clean.startsWith("https://") || clean.startsWith("wss://") ? "wss://" : "ws://";
  const httpProto = clean.startsWith("https://") || clean.startsWith("wss://") ? "https://" : "http://";
  const hostPart = hasScheme ? clean.replace(/^[a-z]+:\/\//i, "").replace(/\/ws$/, "") : clean.replace(/\/ws$/, "");
  return {
    apiBase: `${httpProto}${hostPart}`,
    wsUrl: `${wsProto}${hostPart}/ws`,
  };
}

async function connectLanServer() {
  const input = $("#lan-server-url");
  const raw = input ? input.value.trim() : "";
  try {
    if (raw) localStorage.setItem(SERVER_URL_KEY, raw);
    else localStorage.removeItem(SERVER_URL_KEY);
  } catch {}

  const { apiBase, wsUrl } = parseServerEndpoints(raw);
  if (apiBase === null) {
    $("#lan-ip-box").textContent = "Đang chạy App Offline: Nhập IP máy chủ (VD: 192.168.1.80:8123) ở ô trên rồi bấm Kết nối!";
    setLobbyStatus("Cần nhập IP Server", false);
    return;
  }

  try {
    const infoRes = await fetch(`${apiBase}/api/info`);
    const info = await infoRes.json();
    if (info.lanIps && info.lanIps.length > 0) {
      $("#lan-ip-box").innerHTML = info.lanIps
        .map((ip) => `<div>Link mời người khác: <strong>http://${ip}:${info.port}</strong></div>`)
        .join("");
    } else {
      $("#lan-ip-box").textContent = `Mở trình duyệt máy khác tới: ${apiBase || location.origin}`;
    }
  } catch {
    $("#lan-ip-box").textContent = "Chưa kết nối được Server. Hãy kiểm tra node server.js hoặc IP!";
  }

  try {
    await net.connectWs(wsUrl);
    setLobbyStatus("Đã kết nối Server", true);
    net.listRooms(lanRoomMode);
    clearInterval(lanRefreshTimer);
    lanRefreshTimer = setInterval(() => {
      if (state.screen === "lobby" && !$("#lobby-lan-panel").classList.contains("hidden")) {
        net.listRooms(lanRoomMode);
      }
    }, 2500);
  } catch {
    setLobbyStatus("Không tìm thấy Server", false);
  }
}

export async function openLobby(kind) {
  showScreen("lobby");
  const isBr = kind === "br";
  const useRoomsPanel = kind === "lan" || isBr;
  syncLanModeTabs(isBr ? "br" : "1v1");
  if (!useRoomsPanel) {
    $("#lobby-title").textContent = "ĐẤU ONLINE";
  }
  $("#lobby-lan-panel").classList.toggle("hidden", !useRoomsPanel);
  $("#lobby-online-panel").classList.toggle("hidden", useRoomsPanel);
  $("#lan-host-wait").classList.add("hidden");
  $("#online-host-wait").classList.add("hidden");
  setLobbyStatus("Chưa kết nối", false);

  bindNetCallbacks();

  if (useRoomsPanel) {
    const saved = (() => {
      try { return localStorage.getItem(SERVER_URL_KEY) || ""; } catch { return ""; }
    })();
    if ($("#lan-server-url")) $("#lan-server-url").value = saved;
    await connectLanServer();
  }
}

function bindNetCallbacks() {
  net.onRoomsList = (rooms) => {
    const list = $("#lan-rooms-list");
    if (!rooms.length) {
      list.innerHTML = `<div class="empty-rooms">Chưa có phòng nào đang mở.</div>`;
      return;
    }
    list.innerHTML = "";
    rooms.forEach((r) => {
      const item = document.createElement("div");
      item.className = "room-item";
      const badge = r.mode === "br" ? `👑 BR • ${r.players}/${r.maxPlayers}` : "⚔️ 1v1";
      item.innerHTML = `<span><b>${r.name}</b> <small>(Mã: ${r.code} • ${badge})</small></span>`;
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

  net.onRoomCreated = (code, _name, msg) => {
    if (msg && msg.mode === "br") {
      clearInterval(lanRefreshTimer);
      state.mode = "br";
      state.brOnline = true;
      $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — BATTLE ROYALE (LAN/ONLINE)";
      $("#ai-diff-wrap").classList.remove("hidden");
      $("#br-options-wrap").classList.remove("hidden");
      $("#boss-options-wrap").classList.add("hidden");
      state.brMembers = { 1: { peerId: 1, fighterIdx: state.p1Idx, ready: true } };
      state.brRemoteInputs = {};
      enterSelectScreen();
      return;
    }
    state.mode = "lan";
    state.brOnline = false;
    setLobbyStatus(`Phòng ${code} — Đang chờ P2`, true);
    $("#lan-host-code").textContent = code;
    $("#lan-host-wait").classList.remove("hidden");
    $("#online-host-code").textContent = code;
    $("#online-host-wait").classList.remove("hidden");
  };

  net.onPeerConnected = (msg) => {
    if (net.roomMode === "br") {
      state.mode = "br";
      state.brOnline = true;
      $("#select-mode-title").textContent = "CHỌN CHIẾN BINH — BATTLE ROYALE (LAN/ONLINE)";
      $("#ai-diff-wrap").classList.remove("hidden");
      $("#br-options-wrap").classList.remove("hidden");
      $("#boss-options-wrap").classList.add("hidden");
      if (net.role === "host") {
        const pid = msg?.peerId;
        if (pid && !state.brMembers[pid]) {
          state.brMembers[pid] = { peerId: pid, fighterIdx: pid % state.roster.length, ready: false };
        }
        renderBrRoomMembers();
        broadcastBrConfig();
        appendNetChat("Hệ thống", `Player ${pid} đã vào phòng!`);
      } else {
        clearInterval(lanRefreshTimer);
        state.brMembers = {};
        for (const id of msg?.peers || [1, net.peerId]) {
          state.brMembers[id] = { peerId: id, fighterIdx: id === 1 ? state.p1Idx : state.p2Idx, ready: false };
        }
        enterSelectScreen();
      }
      clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (net.connected && isNetMode()) net.send({ type: "ping", ts: performance.now() });
      }, 2000);
      return;
    }

    clearInterval(lanRefreshTimer);
    clearInterval(pingTimer);
    setLobbyStatus("Đã kết nối 2 người!", true);
    state.remoteInput = {};
    pingTimer = setInterval(() => {
      if (net.connected && isNetMode()) {
        net.send({ type: "ping", ts: performance.now() });
      }
    }, 2000);
    enterSelectScreen();
  };

  net.onPeerLeft = (msg) => {
    if (net.roomMode === "br" && !msg?.isHost && net.role === "host") {
      const pid = msg?.peerId;
      if (pid) {
        delete state.brMembers[pid];
        delete state.brRemoteInputs[pid];
        renderBrRoomMembers();
        broadcastBrConfig();
        appendNetChat("Hệ thống", `Player ${pid} đã rời phòng.`);
      }
      return;
    }

    clearInterval(lanRefreshTimer);
    clearInterval(pingTimer);
    if (state.screen === "battle" || state.screen === "select") {
      $("#modal-title").textContent = "MẤT KẾT NỐI";
      $("#modal-sub").textContent = msg?.isHost
        ? "Trưởng phòng đã đóng phòng."
        : "Đối thủ đã rời khỏi trận đấu.";
      $("#btn-resume").classList.add("hidden");
      $("#battle-modal").classList.remove("hidden");
      showScreen("battle");
      state.paused = true;
      state.matchOver = true;
    } else {
      setLobbyStatus("Đối thủ đã thoát", false);
    }
  };

  net.onError = (msg) => setLobbyStatus(msg, false);
  net.onData = handleNetData;
}

export function setupLobbyUI(hooks) {
  netHooks = { ...netHooks, ...hooks };

  $("#btn-lobby-back").addEventListener("click", () => {
    audio.click();
    clearInterval(lanRefreshTimer);
    net.disconnect();
    showScreen("menu");
  });

  $$("#lan-mode-tabs .online-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      audio.click();
      syncLanModeTabs(tab.dataset.lanmode);
      net.listRooms(lanRoomMode);
    });
  });

  $("#btn-lan-create").addEventListener("click", () => {
    audio.click();
    const isBr = lanRoomMode === "br";
    net.createRoom(
      $("#lan-room-name").value.trim() || (isBr ? "Phòng Battle Royale" : "Phòng Đấu LAN"),
      isBr ? { mode: "br", maxPlayers: 8 } : { mode: "1v1", maxPlayers: 2 }
    );
  });

  $("#btn-lan-server-connect")?.addEventListener("click", () => {
    audio.click();
    connectLanServer();
  });

  $("#btn-lan-refresh").addEventListener("click", () => {
    audio.click();
    net.listRooms(lanRoomMode);
  });

  $("#btn-lan-join").addEventListener("click", () => {
    audio.click();
    const code = $("#lan-join-code").value.trim();
    if (code) net.joinRoom(code);
  });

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

  // Ready check & chat in Select screen
  $("#btn-net-ready")?.addEventListener("click", () => {
    if (!isNetMode()) return;
    audio.click();
    if (state.mode === "br" && state.brOnline) {
      const myId = net.peerId || 1;
      const cur = state.brMembers[myId] || { peerId: myId, fighterIdx: state.p1Idx, ready: false };
      cur.ready = !cur.ready;
      state.brMembers[myId] = cur;
      $("#btn-net-ready").classList.toggle("active", cur.ready);
      $("#btn-net-ready").textContent = cur.ready ? "✓ Đã Sẵn Sàng" : "✓ Sẵn sàng";
      renderBrRoomMembers();
      net.send({ type: "br_ready", peerId: myId, ready: cur.ready });
      return;
    }
    const mine = net.role === "host" ? "readyP1" : "readyP2";
    state[mine] = !state[mine];
    $("#btn-net-ready").classList.toggle("active", state[mine]);
    $("#btn-net-ready").textContent = state[mine] ? "✓ Đã Sẵn Sàng" : "✓ Sẵn sàng";
    syncReadyUI();
    net.send({ type: "ready", slot: net.role === "host" ? 1 : 2, ready: state[mine] });
  });

  const sendChat = () => {
    const inp = $("#net-chat-input");
    const txt = inp?.value.trim();
    if (!txt || !isNetMode()) return;
    const who =
      state.mode === "br" && state.brOnline ? `P${net.peerId || 1}` : net.role === "host" ? "P1" : "P2";
    appendNetChat(who, txt);
    net.send({ type: "chat", sender: who, text: txt });
    inp.value = "";
  };
  $("#btn-net-chat-send")?.addEventListener("click", sendChat);
  $("#net-chat-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendChat();
  });
}

export function serializeFighter(f) {
  return {
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    z: Math.round((f.z || 0) * 10) / 10,
    vx: Math.round(f.vx),
    vy: Math.round(f.vy),
    vz: Math.round(f.vz || 0),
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

export function applyFighterSnap(f, s) {
  if (!f || !s) return;
  if (s.hp < f.hp) {
    vfx.spawnHitSparks(f.x, f.y - 58, "#fde047", 10, 300);
    audio.hit(f.hp - s.hp >= 100);
  }
  const dx = s.x - f.x;
  const dy = s.y - f.y;
  if (Math.abs(dx) < 90 && Math.abs(dy) < 90 && f.state === s.state) {
    f.x += dx * 0.5;
    f.y += dy * 0.5;
  } else {
    f.x = s.x;
    f.y = s.y;
  }
  f.z = s.z || 0;
  f.vx = s.vx;
  f.vy = s.vy;
  f.vz = s.vz || 0;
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
      if (data.brSubMode !== undefined) state.brSubMode = data.brSubMode;
      if (data.brCount !== undefined) state.brCount = data.brCount;
      if (data.aiDiff !== undefined) state.aiDiff = data.aiDiff;
      if (data.brMembers) state.brMembers = data.brMembers;
      netHooks.onStartMatch();
      break;
    }
    case "br_config": {
      if (net.role === "client") {
        state.brSubMode = data.brSubMode;
        state.brCount = data.brCount;
        state.aiDiff = data.aiDiff;
        state.hpScale = data.hpScale;
        state.hpRegen = data.hpRegen;
        state.maxTime = data.maxTime;
        state.arenaIdx = data.arenaIdx;
        if (data.members) state.brMembers = data.members;
        syncRoomConfigUI();
        renderBrRoomMembers();
      }
      break;
    }
    case "br_pick": {
      if (state.brMembers[data.peerId]) {
        state.brMembers[data.peerId].fighterIdx = data.fighterIdx;
      } else {
        state.brMembers[data.peerId] = { peerId: data.peerId, fighterIdx: data.fighterIdx, ready: false };
      }
      renderBrRoomMembers();
      if (net.role === "host") broadcastBrConfig();
      break;
    }
    case "br_ready": {
      if (state.brMembers[data.peerId]) {
        state.brMembers[data.peerId].ready = Boolean(data.ready);
      }
      renderBrRoomMembers();
      if (net.role === "host") broadcastBrConfig();
      break;
    }
    case "br_input": {
      if (net.role === "host" && data.peerId) {
        const prev = state.brRemoteInputs[data.peerId] || {};
        state.brRemoteInputs[data.peerId] = {
          ...data.input,
          jumpPressed: Boolean(data.input.jumpPressed || prev.jumpPressed),
          dash: Boolean(data.input.dash || prev.dash),
          melee: Boolean(data.input.melee || prev.melee),
          attack: Boolean(data.input.attack || prev.attack),
          skill1: Boolean(data.input.skill1 || prev.skill1),
          skill2: Boolean(data.input.skill2 || prev.skill2),
          secret: Boolean(data.input.secret || prev.secret),
          ult: Boolean(data.input.ult || prev.ult),
        };
      }
      break;
    }
    case "br_state": {
      if (net.role === "client") netHooks.onBrState(data);
      break;
    }
    case "to_select": {
      audio.stopBGM();
      $("#battle-modal").classList.add("hidden");
      enterSelectScreen();
      break;
    }
    case "request_rematch": {
      if (net.role === "host") netHooks.onTriggerStartMatch();
      break;
    }
    case "ready": {
      if (data.slot === 1) state.readyP1 = Boolean(data.ready);
      else state.readyP2 = Boolean(data.ready);
      syncReadyUI();
      break;
    }
    case "chat": {
      if (data.text) appendNetChat(data.sender || "Đối thủ", data.text);
      break;
    }
    case "ping": {
      net.send({ type: "pong", ts: data.ts });
      break;
    }
    case "pong": {
      const rtt = Math.max(1, Math.round(performance.now() - data.ts));
      state.netPingMs = rtt;
      const pText = `📶 Ping: ${rtt}ms`;
      const sEl = $("#net-ping-select");
      const hEl = $("#hud-ping");
      if (sEl) {
        sEl.textContent = pText;
        sEl.classList.toggle("good", rtt < 80);
      }
      if (hEl) {
        hEl.textContent = `📶 ${rtt}ms`;
        hEl.classList.toggle("good", rtt < 80);
      }
      break;
    }
    case "input": {
      if (net.role === "host") {
        const prev = state.remoteInput;
        state.remoteInput = {
          ...data.input,
          jumpPressed: Boolean(data.input.jumpPressed || prev.jumpPressed),
          dash: Boolean(data.input.dash || prev.dash),
          melee: Boolean(data.input.melee || prev.melee),
          attack: Boolean(data.input.attack || prev.attack),
          skill1: Boolean(data.input.skill1 || prev.skill1),
          skill2: Boolean(data.input.skill2 || prev.skill2),
          secret: Boolean(data.input.secret || prev.secret),
          ult: Boolean(data.input.ult || prev.ult),
        };
      }
      break;
    }
    case "state": {
      if (net.role !== "client" || !state.p1 || !state.p2) return;
      applyFighterSnap(state.p1, data.p1);
      applyFighterSnap(state.p2, data.p2);
      state.timer = data.timer;
      state.round = data.round;
      state.p1Wins = data.p1Wins;
      state.p2Wins = data.p2Wins;
      state.roundPhase = data.roundPhase;
      state.projectiles = (data.projectiles || []).map((pr) => ({
        ...pr,
        owner: pr.ownerSlot === 1 ? state.p1 : state.p2,
      }));
      $("#hud-round").textContent = `ROUND ${state.round}`;
      netHooks.onRenderRoundPips();
      if (data.announcer) showAnnouncer(data.announcer);
      else hideAnnouncer();
      if (data.roundPhase === "over" && !state.matchOver) {
        netHooks.onFinishMatch(data.winnerSlot);
      }
      break;
    }
  }
}
