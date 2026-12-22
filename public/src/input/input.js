import { audio } from "../core/audio.js";
import { isNetMode, net, state } from "../core/state.js";
import { DEFAULT_KEYBINDS, loadKeybinds, saveKeybinds } from "../core/storage.js";
import { readTouchInput } from "./touchControls.js";

export const keysDown = new Set();
export const keysPressed = new Set();
export let keybinds = loadKeybinds();

let rebindHandler = null;
const prevPadState = { 0: [], 1: [] };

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

export function setupInput({ onTogglePause, onStartMatch }) {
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
    const tag = document.activeElement?.tagName;
    if (state.screen !== "battle" && (tag === "INPUT" || tag === "TEXTAREA")) return;

    const code = resolveCode(e);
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
  };
}

export function readNetClientInput() {
  const b1 = keybinds[1];
  const b2 = keybinds[2];
  const kb = {
    up: keysDown.has(b1.up) || keysDown.has(b2.up),
    down: keysDown.has(b1.down) || keysDown.has(b2.down),
    left: keysDown.has(b1.left) || keysDown.has(b2.left),
    right: keysDown.has(b1.right) || keysDown.has(b2.right),
    jumpPressed: keysPressed.has(b1.jump) || keysPressed.has(b2.jump) || keysPressed.has("Space"),
    block: keysDown.has(b1.block) || keysDown.has(b2.block),
    dash: keysPressed.has(b1.dash) || keysPressed.has(b2.dash) || keysPressed.has("ShiftRight"),
    melee: keysPressed.has("KeyH") || keysPressed.has("KeyF") || keysPressed.has("Numpad1"),
    attack: keysPressed.has("KeyJ") || keysPressed.has("KeyG") || keysPressed.has("Numpad2"),
    skill1: keysPressed.has("KeyK") || keysPressed.has("KeyU") || keysPressed.has("Numpad3"),
    skill2: keysPressed.has("KeyL") || keysPressed.has("KeyI") || keysPressed.has("Numpad4"),
    ult: keysPressed.has(b1.ult) || keysPressed.has(b2.ult) || keysPressed.has("KeyE") || keysPressed.has("KeyO"),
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
  const kb =
    slot === 1
      ? {
          up: keysDown.has(b.up),
          down: keysDown.has(b.down),
          left: keysDown.has(b.left),
          right: keysDown.has(b.right),
          jumpPressed: keysPressed.has(b.jump),
          block: keysDown.has(b.block),
          dash: keysPressed.has(b.dash),
          melee: keysPressed.has(b.melee),
          attack: keysPressed.has(b.attack),
          skill1: keysPressed.has(b.skill1),
          skill2: keysPressed.has(b.skill2),
          ult: keysPressed.has(b.ult || "KeyE"),
        }
      : {
          up: keysDown.has(b.up),
          down: keysDown.has(b.down),
          left: keysDown.has(b.left),
          right: keysDown.has(b.right),
          jumpPressed: keysPressed.has(b.jump),
          block: keysDown.has(b.block),
          dash: keysPressed.has(b.dash) || keysPressed.has("ShiftRight"),
          melee: keysPressed.has(b.melee) || keysPressed.has("Numpad1"),
          attack: keysPressed.has(b.attack) || keysPressed.has("Numpad2"),
          skill1: keysPressed.has(b.skill1) || keysPressed.has("Numpad3"),
          skill2: keysPressed.has(b.skill2) || keysPressed.has("Numpad4"),
          ult: keysPressed.has(b.ult || "KeyO") || keysPressed.has("Numpad5"),
        };
  const merged = mergeInput(kb, readGamepad(slot));
  return slot === 1 ? mergeInput(merged, readTouchInput()) : merged;
}
