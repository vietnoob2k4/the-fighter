import { audio } from "../core/audio.js";
import { feedCheatChar } from "../core/cheats.js";
import { isNetMode, net, state } from "../core/state.js";
import { DEFAULT_KEYBINDS, loadKeybinds, saveKeybinds } from "../core/storage.js";
import { readTouchInput } from "./touchControls.js";

export const keysDown = new Set();
export const keysPressed = new Set();
export let keybinds = loadKeybinds();

let rebindHandler = null;
const prevPadState = { 0: [], 1: [] };
const keyPressTimes = new Map();
const dirHistory = { 1: [], 2: [] };
const CHORD_WINDOW_MS = 140;
const MOTION_WINDOW_MS = 480;

function recordMotionDir(slot, dir, now) {
  const arr = dirHistory[slot];
  if (!arr) return;
  arr.push({ dir, t: now });
  while (arr.length > 8 || (arr.length && now - arr[0].t > MOTION_WINDOW_MS)) {
    arr.shift();
  }
}

function hasMotionQuarterCircle(slot, now) {
  const arr = dirHistory[slot];
  if (!arr || arr.length < 2) return false;
  let seenDown = false;
  for (const step of arr) {
    if (now - step.t > MOTION_WINDOW_MS) continue;
    if (step.dir === "down") seenDown = true;
    else if (seenDown && (step.dir === "left" || step.dir === "right")) {
      arr.length = 0;
      return true;
    }
  }
  return false;
}

function hasChord(codesA, codesB, now) {
  for (const a of codesA) {
    for (const b of codesB) {
      const bothDownWithPress =
        keysDown.has(a) && keysDown.has(b) && (keysPressed.has(a) || keysPressed.has(b));
      if (bothDownWithPress) return true;
      const ta = keyPressTimes.get(a) || 0;
      const tb = keyPressTimes.get(b) || 0;
      if (
        (keysPressed.has(a) && now - tb <= CHORD_WINDOW_MS) ||
        (keysPressed.has(b) && now - ta <= CHORD_WINDOW_MS)
      ) {
        return true;
      }
    }
  }
  return false;
}

export function setRebindListener(fn) {
  rebindHandler = fn;
}

export function updateKeybind(slot, action, code) {
  keybinds[slot][action] = code;
  saveKeybinds(keybinds);
}

export function resetAllKeybinds() {
  keybinds = structuredClone(DEFAULT_KEYBINDS);
  saveKeybinds(keybinds);
  return keybinds;
}

export function formatKeyCode(code) {
  if (!code) return "?";
  return code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace("ArrowLeft", "←")
    .replace("ArrowRight", "→")
    .replace("ArrowUp", "↑")
    .replace("ArrowDown", "↓")
    .replace("ShiftLeft", "L.Shift")
    .replace("ShiftRight", "R.Shift")
    .replace("Slash", "/")
    .replace("Numpad0", "Num0");
}

export function setupInput({ onTogglePause, onStartMatch, onToggleSecretRoster, onOpenCheatModal }) {
  const resolveCode = (e) => {
    if (e.code) return e.code;
    const k = (e.key || "").toLowerCase();
    if (k === "a") return "KeyA";
    if (k === "d") return "KeyD";
    if (k === "w") return "KeyW";
    if (k === "s") return "KeyS";
    if (k === "f") return "KeyF";
    if (k === "g") return "KeyG";
    if (k === "h") return "KeyH";
    if (k === "j") return "KeyJ";
    if (k === "k") return "KeyK";
    if (k === "l") return "KeyL";
    if (k === "u") return "KeyU";
    if (k === "i") return "KeyI";
    return e.key;
  };

  window.addEventListener("keydown", (e) => {
    const code = resolveCode(e);
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (code === "KeyN" || (e.key || "").toLowerCase() === "n")) {
      e.preventDefault();
      e.stopPropagation();
      onToggleSecretRoster?.();
      return;
    }

    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (code === "F9" || code === "Backquote") {
      e.preventDefault();
      onOpenCheatModal?.();
      return;
    }

    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      feedCheatChar(e.key);
    }

    if (rebindHandler) {
      e.preventDefault();
      const cb = rebindHandler;
      rebindHandler = null;
      cb(code);
      return;
    }

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    if (!keysDown.has(code)) {
      keysPressed.add(code);
      const now = performance.now();
      keyPressTimes.set(code, now);

      const b1 = keybinds[1];
      const b2 = keybinds[2];
      if (code === b1.down) recordMotionDir(1, "down", now);
      else if (code === b1.left) recordMotionDir(1, "left", now);
      else if (code === b1.right) recordMotionDir(1, "right", now);
      if (code === b2.down) recordMotionDir(2, "down", now);
      else if (code === b2.left) recordMotionDir(2, "left", now);
      else if (code === b2.right) recordMotionDir(2, "right", now);
    }
    keysDown.add(code);

    if (code === "Escape" && state.screen === "battle" && !state.matchOver) {
      onTogglePause();
    }
    if (code === "Enter" && state.screen === "select") {
      if (!isNetMode() || net.role === "host") {
        audio.click();
        onStartMatch();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keysDown.delete(resolveCode(e));
  });

  window.addEventListener("blur", () => {
    keysDown.clear();
    keysPressed.clear();
    keyPressTimes.clear();
    dirHistory[1].length = 0;
    dirHistory[2].length = 0;
  });
}

function readGamepad(slot) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads[slot - 1];
  if (!pad || !pad.connected) return null;

  const btns = pad.buttons || [];
  const prev = prevPadState[slot - 1] || [];
  const down = (i) => Boolean(btns[i] && btns[i].pressed);
  const pressed = (i) => down(i) && !prev[i];

  const axX = pad.axes?.[0] || 0;
  const axY = pad.axes?.[1] || 0;
  const upNow = down(12) || axY < -0.55;
  const prevUp = prev._up || false;

  const out = {
    up: down(12) || axY < -0.35,
    down: down(13) || axY > 0.35,
    left: down(14) || axX < -0.35,
    right: down(15) || axX > 0.35,
    jumpPressed: pressed(0),
    block: down(6),
    dash: pressed(5) || pressed(1),
    melee: pressed(2),
    attack: pressed(3),
    skill1: pressed(4),
    skill2: pressed(7),
    ult: pressed(8) || pressed(9),
    secret: down(4) && down(7) && (pressed(4) || pressed(7)),
  };

  const snap = btns.map((b) => Boolean(b?.pressed));
  prevPadState[slot - 1] = snap;
  return out;
}

function mergeInput(kb, gp) {
  if (!gp) return kb;
  return {
    up: kb.up || gp.up,
    down: kb.down || gp.down,
    left: kb.left || gp.left,
    right: kb.right || gp.right,
    jumpPressed: kb.jumpPressed || gp.jumpPressed,
    block: kb.block || gp.block,
    dash: kb.dash || gp.dash,
    melee: kb.melee || gp.melee,
    attack: kb.attack || gp.attack,
    skill1: kb.skill1 || gp.skill1,
    skill2: kb.skill2 || gp.skill2,
    ult: kb.ult || gp.ult,
    secret: kb.secret || gp.secret,
  };
}

export function readNetClientInput() {
  const b1 = keybinds[1];
  const b2 = keybinds[2];
  const now = performance.now();
  const melee = keysPressed.has("KeyH") || keysPressed.has("KeyF") || keysPressed.has("Numpad1");
  const attack = keysPressed.has("KeyJ") || keysPressed.has("KeyG") || keysPressed.has("Numpad2");
  const secretChord = hasChord(
    ["KeyK", "KeyU", "Numpad3", b1.skill1],
    ["KeyL", "KeyI", "Numpad4", b1.skill2],
    now
  );
  const secretMotion =
    (melee || attack) && (hasMotionQuarterCircle(1, now) || hasMotionQuarterCircle(2, now));

  const kb = {
    up: keysDown.has(b1.up) || keysDown.has(b2.up),
    down: keysDown.has(b1.down) || keysDown.has(b2.down),
    left: keysDown.has(b1.left) || keysDown.has(b2.left),
    right: keysDown.has(b1.right) || keysDown.has(b2.right),
    jumpPressed: keysPressed.has(b1.jump) || keysPressed.has(b2.jump) || keysPressed.has("Space"),
    block: keysDown.has(b1.block) || keysDown.has(b2.block),
    dash: keysPressed.has(b1.dash) || keysPressed.has(b2.dash) || keysPressed.has("ShiftRight"),
    melee,
    attack,
    skill1: keysPressed.has("KeyK") || keysPressed.has("KeyU") || keysPressed.has("Numpad3"),
    skill2: keysPressed.has("KeyL") || keysPressed.has("KeyI") || keysPressed.has("Numpad4"),
    ult: keysPressed.has(b1.ult) || keysPressed.has(b2.ult) || keysPressed.has("KeyE") || keysPressed.has("KeyO"),
    secret: secretChord || secretMotion,
  };
  return mergeInput(mergeInput(kb, readGamepad(1)), readTouchInput());
}

function isSingleLocalPlayer() {
  if (state.mode === "ai" || state.mode === "training" || state.mode === "lan" || state.mode === "online") {
    return true;
  }
  if (state.mode === "br") return state.brOnline || !state.brTwoPlayers;
  if (state.mode === "boss") return !state.bossCoop;
  return false;
}

export function readPlayerInput(slot) {
  if (slot === 1 && isSingleLocalPlayer()) {
    return readNetClientInput();
  }
  const b = keybinds[slot] || keybinds[1];
  const now = performance.now();
  const kb =
    slot === 1
      ? (() => {
          const melee = keysPressed.has(b.melee);
          const attack = keysPressed.has(b.attack);
          return {
            up: keysDown.has(b.up),
            down: keysDown.has(b.down),
            left: keysDown.has(b.left),
            right: keysDown.has(b.right),
            jumpPressed: keysPressed.has(b.jump),
            block: keysDown.has(b.block),
            dash: keysPressed.has(b.dash),
            melee,
            attack,
            skill1: keysPressed.has(b.skill1),
            skill2: keysPressed.has(b.skill2),
            ult: keysPressed.has(b.ult || "KeyE"),
            secret:
              hasChord([b.skill1], [b.skill2], now) ||
              ((melee || attack) && hasMotionQuarterCircle(1, now)),
          };
        })()
      : (() => {
          const melee = keysPressed.has(b.melee) || keysPressed.has("Numpad1");
          const attack = keysPressed.has(b.attack) || keysPressed.has("Numpad2");
          return {
            up: keysDown.has(b.up),
            down: keysDown.has(b.down),
            left: keysDown.has(b.left),
            right: keysDown.has(b.right),
            jumpPressed: keysPressed.has(b.jump),
            block: keysDown.has(b.block),
            dash: keysPressed.has(b.dash) || keysPressed.has("ShiftRight"),
            melee,
            attack,
            skill1: keysPressed.has(b.skill1) || keysPressed.has("Numpad3"),
            skill2: keysPressed.has(b.skill2) || keysPressed.has("Numpad4"),
            ult: keysPressed.has(b.ult || "KeyO") || keysPressed.has("Numpad5"),
            secret:
              hasChord([b.skill1, "Numpad3"], [b.skill2, "Numpad4"], now) ||
              ((melee || attack) && hasMotionQuarterCircle(2, now)),
          };
        })();
  const merged = mergeInput(kb, readGamepad(slot));
  return slot === 1 ? mergeInput(merged, readTouchInput()) : merged;
}
