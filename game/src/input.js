// Keyboard and pointer input. Held keys give a steering direction and a duck flag;
// one-shot presses (jump, start, restart, pause, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;

  // Space is both a jump and a confirm, so it is checked against every set
  // instead of stopping at the first match: it starts the game from the title
  // screen and jumps while playing.
  window.addEventListener('keydown', (event) => {
    let handled = false;
    if (LEFT.has(event.code)) {
      left = true;
      handled = true;
    }
    if (RIGHT.has(event.code)) {
      right = true;
      handled = true;
    }
    if (DOWN.has(event.code)) {
      down = true;
      handled = true;
    }
    if (JUMP.has(event.code) && !event.repeat) {
      actions |= ACTION_JUMP;
      handled = true;
    }
    if (CONFIRM.has(event.code) && !event.repeat) {
      actions |= ACTION_CONFIRM;
      handled = true;
    }
    if (PAUSE.has(event.code) && !event.repeat) {
      actions |= ACTION_PAUSE;
      handled = true;
    }
    if (MUTE.has(event.code) && !event.repeat) {
      actions |= ACTION_MUTE;
      handled = true;
    }
    if (handled) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
  });
  // Click (or tap) jumps while playing, and confirms on the title and end screens.
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** True while a duck key is held. */
    ducking() {
      return down;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
