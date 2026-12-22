import { audio } from "./audio.js";
import { isNetMode, net, state } from "./state.js";

export const keysDown = new Set();
export const keysPressed = new Set();

export function setupInput({ onTogglePause, onStartMatch }) {
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!keysDown.has(e.code)) {
      keysPressed.add(e.code);
    }
    keysDown.add(e.code);

    if (e.code === "Escape" && state.screen === "battle" && !state.matchOver) {
      onTogglePause();
    }
    if (e.code === "Enter" && state.screen === "select") {
      if (!isNetMode() || net.role === "host") {
        audio.click();
        onStartMatch();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keysDown.delete(e.code);
  });
}

export function readNetClientInput() {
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

export function readPlayerInput(slot) {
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
