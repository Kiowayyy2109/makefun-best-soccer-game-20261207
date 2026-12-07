// input.js — keyboard and mouse state for the human's team.
// Movement is WASD or the arrow keys; J or Space passes, K shoots, Shift
// sprints, L switches the controlled player. The mouse aims: the pointer's
// position on the pitch steers passes and shots, and a click shoots.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    pointer: { x: 0, y: 0, inside: false, clicked: false },
    passPressed: false,
    shootPressed: false,
    switchPressed: false,
    startPressed: false,
  };

  const PASS_KEYS = ['KeyJ', 'Space'];
  const SHOOT_KEYS = ['KeyK'];
  const SWITCH_KEYS = ['KeyL', 'Tab'];

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (PASS_KEYS.includes(event.code)) input.passPressed = true;
    if (SHOOT_KEYS.includes(event.code)) input.shootPressed = true;
    if (SWITCH_KEYS.includes(event.code)) input.switchPressed = true;
    if (event.code === 'Enter' || event.code === 'Space') input.startPressed = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.clicked = true;
    input.startPressed = true;
  });

  /** The movement direction the keys ask for, as a unit vector (or null). */
  input.moveVector = () => {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  input.sprinting = () => keys.has('ShiftLeft') || keys.has('ShiftRight');

  /** Clear the one-frame latches after the match has read them. */
  input.endFrame = () => {
    input.passPressed = false;
    input.shootPressed = false;
    input.switchPressed = false;
    input.startPressed = false;
    input.pointer.clicked = false;
  };

  return input;
}
