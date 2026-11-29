// Keyboard + mouse input. Player 1 uses A/D/W/S + F/G/H, player 2 the arrow
// keys + comma/period/slash, so two people share one keyboard. The mouse drives
// the menus: the renderer reports clickable buttons, main hit-tests the click.
// Actions are edge-triggered (pressed this frame), movement is held state.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUSIC = 8;

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;
  let clickConsumed = true;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(codeOf(event));
    held.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => {
    held.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
    clickConsumed = false;
  });

  function readPad(keys) {
    return {
      left: held.has(keys.left),
      right: held.has(keys.right),
      jump: pressed.has(keys.jump),
      block: held.has(keys.block),
      jab: pressed.has(keys.jab),
      kick: pressed.has(keys.kick),
      special: pressed.has(keys.special),
    };
  }

  return {
    /** Pads for both players; call once per frame, then takeActions. */
    pads() {
      return [readPad(P1_KEYS), readPad(P2_KEYS)];
    },
    takeActions() {
      let actions = 0;
      if (pressed.has('Enter') || pressed.has('Space')) actions |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
      if (pressed.has('KeyR')) actions |= ACTION_RESTART;
      if (pressed.has('KeyM')) actions |= ACTION_MUSIC;
      pressed.clear();
      return actions;
    },
    /** The latest click in canvas coordinates, or null. */
    takeClick() {
      if (click && !clickConsumed) {
        clickConsumed = true;
        return click;
      }
      return null;
    },
    /** True while any of these keys is held (for "press any key" prompts). */
    anyKey() {
      return pressed.size > 0;
    },
    /** Human-readable control lines for the title / help screens. */
    controlsText() {
      return [
        { player: 'PLAYER 1 — KIRA', keys: 'A/D move · W jump · S block · F jab · G sweep · H foxfire' },
        { player: 'PLAYER 2 — BRAM', keys: '←/→ move · ↑ jump · ↓ block · , jab · . heavy · / charge' },
        { player: 'SHARED', keys: 'P pause · R rematch · M music · mouse clicks the menus' },
      ];
    },
  };
}
