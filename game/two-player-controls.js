// Ember Clash — two-player controls: one keyboard, two fighters.
// Player 1: WASD to move, F punch, G kick, H special (S blocks).
// Player 2: arrow keys, K punch, L kick, ; special (Down blocks).
// Attack keys are edge-triggered: poll() reports them true only on the frame
// the key went down, so holding a key does not auto-repeat a strike.

const PLAYER1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const PLAYER2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

export function createTwoPlayerControls() {
  const held = new Set();
  const pressed = new Set(); // keys that went down since the last poll

  function onKeyDown(event) {
    if (event.repeat) return;
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
    // Keep the page from scrolling on arrows / space.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function readPlayer(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      up: held.has(map.up),
      down: held.has(map.down),
      jump: pressed.has(map.up),
      punch: pressed.has(map.punch),
      kick: pressed.has(map.kick),
      special: pressed.has(map.special),
    };
  }

  return {
    /** One frame of input for both players; clears the edge-triggered set. */
    poll() {
      const input1 = readPlayer(PLAYER1_KEYS);
      const input2 = readPlayer(PLAYER2_KEYS);
      pressed.clear();
      return { input1, input2 };
    },
    /** True if a key went down since the last poll (menu keys: Enter, R). */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** Clear the edge-triggered set without reading it. */
    clearPressed() {
      pressed.clear();
    },
    /** True while the key is held down. */
    isHeld(code) {
      return held.has(code);
    },
  };
}
