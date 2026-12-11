import { hex } from './palette.js';

// Scene textures carry RES texels per map unit; the camera zooms by multiples of RES
// so every texel covers the same whole number of screen pixels.
export const RES = 2;

export function canvas(width, height) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const ctx = element.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

export function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

export function dot(ctx, x, y, color) {
  rect(ctx, x, y, 1, 1, color);
}

export function hline(ctx, x0, x1, y, color) {
  rect(ctx, Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, color);
}

export function vline(ctx, x, y0, y1, color) {
  rect(ctx, x, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1, color);
}

// Filled ellipse on the pixel grid, without anti-aliasing.
export function blob(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const t = (y + .5 - cy) / ry;
    if (Math.abs(t) > 1) continue;
    const half = rx * Math.sqrt(1 - t * t);
    const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
    if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
  }
}

// Sprites are written as rows of palette keys; '.' is transparent.
export function stamp(ctx, rows, keys, x = 0, y = 0, mirror = false) {
  const width = Math.max(...rows.map(row => row.length));
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const key = row[i];
      if (key === '.' || key === ' ') continue;
      const color = keys[key];
      if (!color) throw new Error('No colour for sprite key ' + key);
      dot(ctx, x + (mirror ? width - 1 - i : i), y + j, color);
    }
  });
}

export function sprite(rows, keys, mirror = false) {
  const width = Math.max(...rows.map(row => row.length));
  const ctx = canvas(width, rows.length);
  stamp(ctx, rows, keys, 0, 0, mirror);
  return ctx.canvas;
}

// Deterministic noise for scattering details from the map seed.
export function random(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function hash(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth value noise in [0, 1], used to bend tile borders into organic shapes.
export function noise(x, y, scale, seed = 0) {
  const fx = x / scale, fy = y / scale;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = fx - ix, ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Writes a whole palette-indexed buffer at once; much faster than per-pixel fillRect.
export class PixelBuffer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.ctx = canvas(width, height);
    this.image = this.ctx.createImageData(width, height);
    this.cache = new Map();
  }

  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    let rgb = this.cache.get(color);
    if (!rgb) this.cache.set(color, rgb = hex(color));
    const i = (y * this.width + x) * 4;
    this.image.data[i] = rgb[0];
    this.image.data[i + 1] = rgb[1];
    this.image.data[i + 2] = rgb[2];
    this.image.data[i + 3] = 255;
  }

  commit() {
    this.ctx.putImageData(this.image, 0, 0);
    return this.ctx;
  }
}

// Drop a 1px outline around every opaque pixel, used for sprites built from shapes.
export function outline(source, color) {
  const {width, height} = source;
  const ctx = canvas(width, height);
  const src = source.getContext('2d').getImageData(0, 0, width, height).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && src[(y * width + x) * 4 + 3] > 0;
  ctx.fillStyle = color;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.drawImage(source, 0, 0);
  return ctx.canvas;
}

// Scale2x: doubles a one-unit sprite and rounds its diagonal steps, so simple
// props sit at the scene's texel density without looking twice as coarse.
export function upscale(source) {
  const {width: w, height: h} = source;
  const src = new Uint32Array(source.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  const out = new Uint32Array(w * h * 4);
  const at = (x, y) => src[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
      const i = y * 2 * w * 2 + x * 2, row = w * 2;
      out[i] = c === a && c !== d && a !== b ? a : p;
      out[i + 1] = a === b && a !== c && b !== d ? b : p;
      out[i + row] = d === c && d !== b && c !== a ? c : p;
      out[i + row + 1] = b === d && b !== a && d !== c ? d : p;
    }
  }
  const ctx = canvas(w * 2, h * 2);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), w * 2, h * 2), 0, 0);
  return ctx.canvas;
}
