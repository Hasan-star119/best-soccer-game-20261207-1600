// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (kick/confirm, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// A mouse click kicks the ball toward the click point; the pointer position
// is always tracked so a kick can be aimed with the mouse too.

export const ACTION_KICK = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const KICK = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let mouseX = 640;
  let mouseY = 360;
  let mouseKick = null; // {x, y} in logical coordinates, consumed once
  let mouseSeen = false;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (KICK.has(event.code)) {
      if (!event.repeat) actions |= ACTION_KICK;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = right = up = down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    mouseX = p.x;
    mouseY = p.y;
    mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    mouseX = p.x;
    mouseY = p.y;
    mouseSeen = true;
    mouseKick = p;
    actions |= ACTION_KICK;
  });

  return {
    /** Steering direction as {x, y}, each -1, 0 or 1. */
    direction() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The pointer position in logical coordinates. */
    mouse() {
      return { x: mouseX, y: mouseY, seen: mouseSeen };
    },
    /** The click point of a kick, if the last kick came from the mouse. */
    takeMouseKick() {
      const p = mouseKick;
      mouseKick = null;
      return p;
    },
  };
}
