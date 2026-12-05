// Keyboard and mouse in one place: the state of the keys, the mouse and the clicks
// that happened since the last frame.

/** What the player pressed and where the pointer is. */
export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 640,
    mouseY: 360,
    clicks: [],
    /** True once a key or a click has happened, so the audio context can start. */
    woke: false,
  };
}

/**
 * Attach the listeners. `canvas` is the element the mouse is read against and
 * `scale` turns stage pixels into canvas pixels.
 */
export function bindInput(input, canvas, stage) {
  const keyOf = (event) => {
    const key = event.key;
    if (key === ' ') return 'space';
    if (key === 'Tab') return 'tab';
    if (key === 'Enter') return 'enter';
    if (key === 'Escape') return 'escape';
    if (key.length === 1) return key.toLowerCase();
    return key.toLowerCase();
  };

  window.addEventListener('keydown', (event) => {
    const key = keyOf(event);
    if (key === 'tab' || key === 'space') event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
    input.woke = true;
  });

  window.addEventListener('keyup', (event) => {
    input.keys.delete(keyOf(event));
  });

  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  const locate = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = stage.width / rect.width;
    const scaleY = stage.height / rect.height;
    input.mouseX = (event.clientX - rect.left) * scaleX;
    input.mouseY = (event.clientY - rect.top) * scaleY;
  };

  canvas.addEventListener('mousemove', locate);
  canvas.addEventListener('mousedown', (event) => {
    locate(event);
    input.clicks.push({ x: input.mouseX, y: input.mouseY });
    input.woke = true;
  });
}

/** Whether a key is held down right now. */
export function isHeld(input, key) {
  return input.keys.has(key);
}

/** Whether a key was pressed since the last call; the flag is cleared by `readInput`. */
export function wasPressed(input, key) {
  return input.pressed.has(key);
}

/**
 * Read the input once per frame: turn the held keys into a flight intent, collect the
 * clicks, and clear the pressed flags.
 */
export function readInput(input) {
  const intent = {
    thrust: (isHeld(input, 'w') || isHeld(input, 'arrowup') ? 1 : 0) + (isHeld(input, 's') || isHeld(input, 'arrowdown') ? -1 : 0),
    turn: (isHeld(input, 'd') || isHeld(input, 'arrowright') ? 1 : 0) + (isHeld(input, 'a') || isHeld(input, 'arrowleft') ? -1 : 0),
    clicks: input.clicks.slice(),
  };
  const actions = {
    scan: wasPressed(input, 'space'),
    land: wasPressed(input, 'e'),
    chart: wasPressed(input, 'tab'),
    restart: wasPressed(input, 'r'),
    start: wasPressed(input, 'enter'),
    dismiss: wasPressed(input, 'enter') || wasPressed(input, 'escape'),
    /** The trade desk: sell ore, buy fuel, mend the hull. */
    tradeSell: wasPressed(input, 't'),
    tradeFuel: wasPressed(input, 'f'),
    tradeRepair: wasPressed(input, 'h'),
    targetNumber: null,
  };
  for (let n = 1; n <= 9; n += 1) {
    if (wasPressed(input, String(n))) {
      actions.targetNumber = n;
      break;
    }
  }
  input.pressed.clear();
  input.clicks.length = 0;
  return { intent, actions };
}
