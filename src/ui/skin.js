import { C } from '../art/palette.js';
import { canvas } from '../art/pixel.js';

// Round controls are drawn as pixel discs and handed to CSS as custom properties,
// so the stick and the A button share the world's palette and pixel grid.
function disc(size, paint) {
  const ctx = canvas(size, size);
  const r = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + .5 - r, y + .5 - r);
      const color = paint(d, x, y, r);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return ctx.canvas.toDataURL();
}

// A raised button: outline, a lit cap and a darker lip below it. Pressed buttons lose the lip.
function button(face, light, lip, pressed = false) {
  return disc(28, (d, x, y, r) => {
    const cap = pressed ? 0 : 2;
    const top = Math.hypot(x + .5 - r, y + .5 - r + cap);
    if (top <= r - 1.5) {
      if (top > r - 3 && y < r - 2) return light;
      return face;
    }
    if (d <= r - 1.5 && y >= r - 2) return lip;
    if (d <= r - .2 || top <= r - .2) return C.ink;
    return null;
  });
}

export function applySkin(root = document.documentElement) {
  const ring = disc(40, d => {
    if (d > 19.8) return null;
    if (d > 18.6) return C.ink;
    if (d > 16.6) return C.paper;
    if (d > 15.6) return C.ink;
    return 'rgba(43,37,53,.38)';
  });
  const knob = disc(16, (d, x, y, r) => {
    if (d > r - .2) return null;
    if (d > r - 1.4) return C.ink;
    if (y > r + 2) return C.paper3;
    if (y < r - 3 && x < r) return C.white;
    return C.paper;
  });
  const skin = {
    '--ring': ring, '--knob': knob,
    '--disc': button(C.t2, C.t3, C.t0), '--disc-down': button(C.t2, C.t3, C.t0, true),
    '--disc-gold': button(C.y1, C.y2, C.y0), '--disc-gold-down': button(C.y1, C.y2, C.y0, true),
    '--disc-off': button(C.s3, C.s4, C.s2)
  };
  for (const [name, url] of Object.entries(skin)) root.style.setProperty(name, 'url(' + url + ')');
}
