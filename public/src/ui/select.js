import { ARENAS } from "../engine/arenas.js";
import { audio } from "../core/audio.js";
import { $, $$, isNetMode, net, showScreen, state } from "../core/state.js";

export function setPickTarget(slot) {
  state.pickTarget = slot;
  $("#pick-for-p1").classList.toggle("active", slot === 1);
  $("#pick-for-p2").classList.toggle("active", slot === 2);
}

export function enterSelectScreen() {
  const netMode = isNetMode();
  const isBrOnline = state.mode === "br" && state.brOnline;
  const isClient = netMode && net.role === "client";
  $("#btn-start-fight").textContent = isClient
    ? "ĐANG CHỜ TRƯỞNG PHÒNG BẮT ĐẦU..."
    : "BẮT ĐẦU CHIẾN ĐẤU! (ENTER)";
  $("#btn-start-fight").disabled = isClient;
  $("#btn-random").classList.toggle("hidden", netMode);
  $(".pick-toggle").classList.toggle("hidden", netMode);
  $("#net-ready-bar").classList.toggle("hidden", !netMode);
  $("#net-room-badge").classList.toggle("hidden", !netMode || !net.roomCode);
  if (net.roomCode) $("#net-room-badge").textContent = `🏠 Mã: ${net.roomCode}`;

  $("#br-room-members").classList.toggle("hidden", !isBrOnline);
  $("#net-ready-p1").classList.toggle("hidden", isBrOnline);
  $("#net-ready-p2").classList.toggle("hidden", isBrOnline);
  $("#btn-br-2p").classList.toggle("hidden", isBrOnline);
  $("#btn-br-online-room").classList.toggle("hidden", state.mode !== "br" || isBrOnline);

  if (netMode) {
    state.readyP1 = false;
    state.readyP2 = false;
    $("#net-chat-log").innerHTML = "";
    $("#btn-net-ready").classList.remove("active");
    $("#btn-net-ready").textContent = "✓ Sẵn sàng";
    syncReadyUI();
    renderBrRoomMembers();
    setPickTarget(net.role === "host" ? 1 : 2);
    $("#pick-hint").innerHTML = isBrOnline
      ? net.role === "host"
        ? `Bạn là <strong>TRƯỞNG PHÒNG (Mã: ${net.roomCode})</strong> — Cấu hình luật, map & số đấu sĩ rồi bấm Bắt đầu!`
        : `Phòng BR <strong>${net.roomCode}</strong> — Chọn nhân vật, bấm Sẵn sàng và chờ Trưởng phòng bắt đầu!`
      : net.role === "host"
      ? "Bạn là <strong>PLAYER 1 (Host)</strong> — Chọn nhân vật & đấu trường rồi bấm Bắt đầu!"
      : "Bạn là <strong>PLAYER 2 (Client)</strong> — Chọn nhân vật, bấm Sẵn sàng và chờ Host bắt đầu!";
  } else {
    setPickTarget(1);
    $("#pick-hint").innerHTML =
      "Click để chọn cho <strong>P1</strong> • Chuột phải hoặc bấm nút P2 để đổi lượt chọn";
  }

  showScreen("select");
  syncRoomConfigUI();
  updateRosterSelectionUI();
  renderSelectPreviews();
}

export function renderBrRoomMembers() {
  const wrap = $("#br-room-members");
  if (!wrap || !state.brOnline) return;
  wrap.innerHTML = "";
  const ids = Object.keys(state.brMembers)
    .map(Number)
    .sort((a, b) => a - b);
  for (const id of ids) {
    const m = state.brMembers[id];
    const meta = state.roster[m.fighterIdx ?? 0];
    const pill = document.createElement("span");
    pill.className = "br-member-pill" + (id === 1 ? " host" : "") + (m.ready ? " ready" : "");
    const tag = id === 1 ? "👑 P1 (Chủ)" : id === net.peerId ? `P${id} (Bạn)` : `P${id}`;
    pill.textContent = `${tag}: ${meta ? meta.name : "..."} ${m.ready ? "✓" : ""}`;
    wrap.appendChild(pill);
  }
}

export function syncRoomConfigUI() {
  $$(".br-sub-btn[data-brsub]").forEach((b) =>
    b.classList.toggle("active", b.dataset.brsub === state.brSubMode)
  );
  $$(".br-cnt-btn[data-brcnt]").forEach((b) =>
    b.classList.toggle("active", Number(b.dataset.brcnt) === state.brCount)
  );
  $$(".diff-btn").forEach((b) => b.classList.toggle("active", b.dataset.diff === state.aiDiff));
  $$(".hp-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.hpscale) === state.hpScale));
  $("#btn-hp-regen").classList.toggle("active", state.hpRegen);
  $("#btn-hp-regen").textContent = state.hpRegen ? "Hồi máu: Bật (+25/s)" : "Hồi máu: Tắt";
  $$(".time-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.time) === state.maxTime));
  $$(".arena-pill").forEach((b, i) => b.classList.toggle("active", i === state.arenaIdx));
}

export function broadcastBrConfig() {
  if (state.mode === "br" && state.brOnline && net.role === "host") {
    net.send({
      type: "br_config",
      brSubMode: state.brSubMode,
      brCount: state.brCount,
      aiDiff: state.aiDiff,
      hpScale: state.hpScale,
      hpRegen: state.hpRegen,
      maxTime: state.maxTime,
      arenaIdx: state.arenaIdx,
      members: state.brMembers,
    });
  }
}

export function syncReadyUI() {
  const r1 = $("#net-ready-p1");
  const r2 = $("#net-ready-p2");
  if (!r1 || !r2) return;
  r1.textContent = state.readyP1 ? "P1: ✓ Sẵn sàng" : "P1: Chưa sẵn sàng";
  r1.classList.toggle("ok", state.readyP1);
  r2.textContent = state.readyP2 ? "P2: ✓ Sẵn sàng" : "P2: Chưa sẵn sàng";
  r2.classList.toggle("ok", state.readyP2);
}

export function appendNetChat(sender, text) {
  const log = $("#net-chat-log");
  if (!log) return;
  const row = document.createElement("div");
  row.innerHTML = `<strong>${sender}:</strong> ${text.replace(/[<>&]/g, "")}`;
  log.appendChild(row);
  log.scrollTop = log.scrollHeight;
}

const loadingFighters = new Map();

export function ensureFighterLoaded(meta) {
  if (!meta) return Promise.resolve();
  const hasBase = state.images.has(meta.id);
  const hasUlt = !meta.secretAtlas || state.ultImages.has(meta.id);
  if (hasBase && hasUlt) return Promise.resolve();
  if (loadingFighters.has(meta.id)) return loadingFighters.get(meta.id);

  const p = new Promise((resolve) => {
    let pending = (hasBase ? 0 : 1) + (hasUlt ? 0 : 1);
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        loadingFighters.delete(meta.id);
        resolve();
      }
    };
    if (!hasBase) {
      const img = new Image();
      img.onload = () => {
        state.images.set(meta.id, img);
        done();
      };
      img.onerror = done;
      img.src = meta.atlas;
    }
    if (!hasUlt) {
      const uImg = new Image();
      uImg.onload = () => {
        state.ultImages.set(meta.id, uImg);
        done();
      };
      uImg.onerror = done;
      uImg.src = meta.secretAtlas;
    }
  });
  loadingFighters.set(meta.id, p);
  return p;
}

export function ensureFightersLoaded(metas) {
  const unique = [];
  const seen = new Set();
  for (const m of metas || []) {
    if (m && !seen.has(m.id)) {
      seen.add(m.id);
      unique.push(ensureFighterLoaded(m));
    }
  }
  return Promise.all(unique);
}

function applyRosterFilter() {
  const q = ($("#roster-search")?.value || "").trim().toLowerCase();
  $$(".roster-card").forEach((card) => {
    const match =
      !q ||
      card.dataset.searchName.includes(q) ||
      card.dataset.searchArch.includes(q) ||
      card.dataset.searchId.includes(q);
    card.classList.toggle("hidden", !match);
  });
}

function applyRosterVisibility() {
  state.roster = state.taimaninUnlocked
    ? [...state.fullRoster]
    : state.fullRoster.filter((f) => !f.taimanin);

  if (state.p1Idx >= state.roster.length) state.p1Idx = 0;
  if (state.p2Idx >= state.roster.length) state.p2Idx = Math.min(1, state.roster.length - 1);

  const count = state.roster.length;
  const badge = $(".badge-top");
  if (badge) badge.textContent = `${count} NHÂN VẬT • TOP-DOWN ARENA • 60 FPS`;
  const search = $("#roster-search");
  if (search) search.placeholder = `🔍 Tìm nhân vật (${count})...`;
}

let toastTimer = null;
function showSecretToast(msg) {
  const el = $("#secret-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

export function toggleTaimaninRoster() {
  if (!state.fullRoster.length) return false;
  state.taimaninUnlocked = !state.taimaninUnlocked;
  applyRosterVisibility();
  buildRosterGrid();
  applyRosterFilter();
  updateRosterSelectionUI();
  audio.powerup();
  const hiddenCount = state.fullRoster.filter((f) => f.taimanin).length;
  showSecretToast(
    state.taimaninUnlocked
      ? `🔓 Đã mở khóa ${hiddenCount} nhân vật Taimanin! (Tổng: ${state.roster.length})`
      : `🔒 Đã ẩn nhân vật Taimanin (Tổng: ${state.roster.length})`
  );
  return state.taimaninUnlocked;
}

export async function loadRoster() {
  const res = await fetch("assets/fighters/roster.json");
  state.fullRoster = await res.json();

  try {
    const bRes = await fetch("assets/fighters/boss.json");
    if (bRes.ok) state.bossMeta = await bRes.json();
  } catch {}

  applyRosterVisibility();
  buildRosterGrid();
  buildArenaPills();
  updateRosterSelectionUI();

  $("#roster-search")?.addEventListener("input", applyRosterFilter);

  // Preload default P1 & P2 immediately while leaving the remaining lazy-loaded on demand
  await ensureFightersLoaded([state.roster[state.p1Idx], state.roster[state.p2Idx]]);
}

function buildRosterGrid() {
  const grid = $("#roster-grid");
  grid.innerHTML = "";
  state.roster.forEach((f, idx) => {
    const card = document.createElement("div");
    card.className = "roster-card";
    card.dataset.idx = idx;
    card.dataset.searchName = (f.name || "").toLowerCase();
    card.dataset.searchArch = (f.archetype || "").toLowerCase();
    card.dataset.searchId = String(f.id || "");

    const badges = document.createElement("div");
    badges.className = "card-badges";
    card.appendChild(badges);

    if (f.portrait) {
      const thumb = document.createElement("img");
      thumb.className = "roster-thumb";
      thumb.loading = "lazy";
      thumb.decoding = "async";
      thumb.alt = f.name;
      thumb.src = f.portrait;
      card.appendChild(thumb);
    } else {
      const cv = document.createElement("canvas");
      cv.width = 96;
      cv.height = 96;
      card.appendChild(cv);
    }

    const name = document.createElement("div");
    name.className = "roster-card-name";
    name.textContent = f.name;
    card.appendChild(name);

    card.addEventListener("click", () => {
      audio.click();
      if (state.mode === "br" && state.brOnline) {
        const myId = net.peerId || 1;
        state.brMembers[myId] = {
          ...(state.brMembers[myId] || { peerId: myId, ready: false }),
          fighterIdx: idx,
        };
        if (myId === 1) state.p1Idx = idx;
        else state.p2Idx = idx;
        net.send({ type: "br_pick", peerId: myId, fighterIdx: idx });
        renderBrRoomMembers();
      } else if (isNetMode()) {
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
        if (state.mode === "br" && state.brOnline) broadcastBrConfig();
        else net.send({ type: "pick", p1Idx: state.p1Idx, p2Idx: state.p2Idx, arenaIdx: state.arenaIdx });
      }
    });
    wrap.appendChild(btn);
  });
}

export function updateRosterSelectionUI() {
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

  const p1Meta = state.roster[state.p1Idx];
  fillPreviewPanel(1, p1Meta);
  ensureFighterLoaded(p1Meta);
  const p2Meta =
    state.mode === "boss" && !state.bossCoop && state.bossMeta
      ? state.bossMeta
      : state.roster[state.p2Idx];
  fillPreviewPanel(2, p2Meta);
  ensureFighterLoaded(p2Meta);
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
    <div style="color:#fde047;"><b>Skill Tổ Hợp (75⚡ • 32F):</b> ${meta.skills.secret || "Tuyệt Kỹ Bí Truyền"} <small>(K+L / ↓→+Đánh)</small></div>
  `;
}

export function renderSelectPreviews() {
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
