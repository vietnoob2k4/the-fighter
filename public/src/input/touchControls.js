import { $, $$ } from "../core/state.js";

const TOUCH_PREF_KEY = "mv_brawl_touch_ui";
const STICK_MAX_RADIUS = 46;
const STICK_DEADZONE = 0.26;

const touchAxes = { up: false, down: false, left: false, right: false };
const touchHold = { block: false };
const touchPressed = new Set();

const activeButtonPointers = new Map();
let stickPointerId = null;
let initialized = false;
let touchEnabled = detectDefaultTouch();
let lastSk1Ready = null;
let lastSk2Ready = null;
let lastSecretReady = null;
let lastUltReady = null;
let lastAwakened = null;

function isTouchCapableDevice() {
  return Boolean(
    window.matchMedia?.("(pointer: coarse)").matches ||
      "ontouchstart" in window ||
      (navigator.maxTouchPoints || 0) > 0
  );
}

function detectDefaultTouch() {
  try {
    const saved = localStorage.getItem(TOUCH_PREF_KEY);
    if (saved === "on") return true;
    if (saved === "off") return false;
  } catch {}
  return isTouchCapableDevice();
}

function saveTouchPref(val) {
  try {
    localStorage.setItem(TOUCH_PREF_KEY, val ? "on" : "off");
  } catch {}
}

export function isTouchControlsEnabled() {
  return touchEnabled;
}

export function syncTouchControlsVisibility() {
  const wrap = $("#touch-controls");
  const battle = $("#screen-battle");
  if (!wrap || !battle) return;
  wrap.classList.toggle("hidden", !touchEnabled);
  battle.classList.toggle("touch-active", touchEnabled);
  $$(".touch-toggle-btn").forEach((btn) => btn.classList.toggle("active", touchEnabled));
  if (!touchEnabled) resetAllTouchInputs();
}

export function toggleTouchControls(forceState) {
  touchEnabled = typeof forceState === "boolean" ? forceState : !touchEnabled;
  saveTouchPref(touchEnabled);
  syncTouchControlsVisibility();
  return touchEnabled;
}

export function resetAllTouchInputs() {
  stickPointerId = null;
  touchAxes.up = false;
  touchAxes.down = false;
  touchAxes.left = false;
  touchAxes.right = false;
  touchHold.block = false;
  touchPressed.clear();
  for (const [, info] of activeButtonPointers) {
    info.el?.classList.remove("pressed");
  }
  activeButtonPointers.clear();
  const knob = $("#tc-stick-knob");
  const base = $("#tc-stick-base");
  if (knob) knob.style.transform = "translate(0px, 0px)";
  if (base) base.classList.remove("active");
}

function updateStickFromClient(clientX, clientY) {
  const base = $("#tc-stick-base");
  const knob = $("#tc-stick-knob");
  if (!base || !knob) return;

  const rect = base.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);

  if (dist > STICK_MAX_RADIUS) {
    const scale = STICK_MAX_RADIUS / dist;
    dx *= scale;
    dy *= scale;
  }

  knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

  const nx = dx / STICK_MAX_RADIUS;
  const ny = dy / STICK_MAX_RADIUS;
  touchAxes.left = nx < -STICK_DEADZONE;
  touchAxes.right = nx > STICK_DEADZONE;
  touchAxes.up = ny < -STICK_DEADZONE;
  touchAxes.down = ny > STICK_DEADZONE;
}

function releaseButtonPointer(pointerId) {
  const info = activeButtonPointers.get(pointerId);
  if (!info) return;
  info.el?.classList.remove("pressed");
  activeButtonPointers.delete(pointerId);
  if (info.action === "block") {
    let stillBlocking = false;
    for (const [, other] of activeButtonPointers) {
      if (other.action === "block") {
        stillBlocking = true;
        break;
      }
    }
    touchHold.block = stillBlocking;
  }
}

export function setupTouchControls() {
  if (initialized) return;
  initialized = true;

  const stickZone = $("#tc-stick-zone");
  const base = $("#tc-stick-base");

  if (stickZone) {
    stickZone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (stickPointerId !== null) return;
      stickPointerId = e.pointerId;
      base?.classList.add("active");
      updateStickFromClient(e.clientX, e.clientY);
    });
  }

  $$(".tc-btn[data-action]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const action = btn.dataset.action;
      if (!action) return;
      activeButtonPointers.set(e.pointerId, { action, el: btn });
      btn.classList.add("pressed");
      if (action === "block") {
        touchHold.block = true;
      } else {
        touchPressed.add(action);
      }
    });
  });

  window.addEventListener("pointermove", (e) => {
    if (e.pointerId === stickPointerId) {
      e.preventDefault();
      updateStickFromClient(e.clientX, e.clientY);
    }
  }, { passive: false });

  const onPointerEnd = (e) => {
    if (e.pointerId === stickPointerId) {
      stickPointerId = null;
      touchAxes.up = false;
      touchAxes.down = false;
      touchAxes.left = false;
      touchAxes.right = false;
      const knob = $("#tc-stick-knob");
      if (knob) knob.style.transform = "translate(0px, 0px)";
      base?.classList.remove("active");
    }
    releaseButtonPointer(e.pointerId);
  };

  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  window.addEventListener("blur", resetAllTouchInputs);

  // Auto-enable once if user actually touches screen on first touch (unless explicitly disabled)
  window.addEventListener("touchstart", () => {
    try {
      if (localStorage.getItem(TOUCH_PREF_KEY) === null && !touchEnabled) {
        touchEnabled = true;
        syncTouchControlsVisibility();
      }
    } catch {}
  }, { passive: true, once: true });

  syncTouchControlsVisibility();
}

export function readTouchInput() {
  if (!touchEnabled) return null;
  return {
    up: touchAxes.up,
    down: touchAxes.down,
    left: touchAxes.left,
    right: touchAxes.right,
    jumpPressed: touchPressed.has("jumpPressed"),
    block: touchHold.block,
    dash: touchPressed.has("dash"),
    melee: touchPressed.has("melee"),
    attack: touchPressed.has("attack"),
    skill1: touchPressed.has("skill1"),
    skill2: touchPressed.has("skill2"),
    secret: touchPressed.has("secret"),
    ult: touchPressed.has("ult"),
  };
}

export function clearTouchPressed() {
  touchPressed.clear();
}

export function updateTouchControlsHUD(fighter) {
  if (!touchEnabled || !fighter) return;
  const en = Math.floor(fighter.energy || 0);
  const sk1Ready = en >= 35;
  const sk2Ready = en >= 65;
  const secretReady = en >= 75;
  const ultReady = en >= 100 && !(fighter.awakenedTimer > 0);
  const awakened = (fighter.awakenedTimer || 0) > 0;

  if (lastSk1Ready !== sk1Ready) {
    lastSk1Ready = sk1Ready;
    $("#tc-btn-sk1")?.classList.toggle("locked", !sk1Ready);
  }
  if (lastSk2Ready !== sk2Ready) {
    lastSk2Ready = sk2Ready;
    $("#tc-btn-sk2")?.classList.toggle("locked", !sk2Ready);
  }
  if (lastSecretReady !== secretReady) {
    lastSecretReady = secretReady;
    $("#tc-btn-secret")?.classList.toggle("locked", !secretReady);
  }
  if (lastUltReady !== ultReady || lastAwakened !== awakened) {
    lastUltReady = ultReady;
    lastAwakened = awakened;
    const ultBtn = $("#tc-btn-ult");
    if (ultBtn) {
      ultBtn.classList.toggle("locked", !ultReady && !awakened);
      ultBtn.classList.toggle("ult-ready", ultReady);
      ultBtn.classList.toggle("ult-active", awakened);
    }
  }
}
