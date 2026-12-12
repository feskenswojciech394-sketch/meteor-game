import { hex } from './palette.js';
import { canvas } from './pixel.js';

// A small shape painter for the detailed sprites. Shapes are filled on the pixel
// grid without anti-aliasing and shaded with a light from the upper left, so forms
// read as rounded volumes. Where a shape overlaps an earlier one its edge takes the
// shape's darkest tone, and the outside gets a coloured outline instead of black.
const L = (() => {
  const v = [-.5, -.68, .54];
  const n = Math.hypot(...v);
  return v.map(c => c / n);
})();

const rgbCache = new Map();
function rgb(color) {
  let value = rgbCache.get(color);
  if (!value) rgbCache.set(color, value = hex(color));
  return value;
}

// Shade index into a ramp [dark, mid, light, highlight?] from a surface normal.
export function tone(nx, ny, ramp, bias = 0) {
  const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const light = nx * L[0] + ny * L[1] + z * L[2] + bias;
  if (ramp.length > 3 && light > .93) return ramp[3];
  if (light > .74) return ramp[2];
  if (light < .2) return ramp[0];
  return ramp[1];
}

export class Raster {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  opaque(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && this.data[(y * this.width + x) * 4 + 3] > 0;
  }

  set(x, y, color) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const [r, g, b] = rgb(color);
    const i = (y * this.width + x) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = 255;
  }

  // Plots explicit pixels: rows of keys from (x, y), '.' skipped.
  pixels(x, y, rows, keys) {
    rows.forEach((row, j) => [...row].forEach((key, i) => {
      if (key !== '.') this.set(x + i, y + j, keys[key]);
    }));
  }

  // `normal(px, py)` returns [nx, ny] for pixel centres inside the shape, or null.
  fill(x0, y0, x1, y1, normal, ramp, {contour = true, bias = 0, flat = null, edge = null} = {}) {
    const left = Math.max(0, Math.floor(x0)), top = Math.max(0, Math.floor(y0));
    const right = Math.min(this.width - 1, Math.ceil(x1)), bottom = Math.min(this.height - 1, Math.ceil(y1));
    const w = right - left + 1, h = bottom - top + 1;
    if (w <= 0 || h <= 0) return;
    const mask = new Array(w * h);
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) mask[(y - top) * w + x - left] = normal(x + .5, y + .5);
    }
    const inside = (x, y) => x >= left && y >= top && x <= right && y <= bottom && mask[(y - top) * w + x - left];
    const edges = [];
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const n = inside(x, y);
        if (!n) continue;
        const rim = contour && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inside(x + dx, y + dy) && this.opaque(x + dx, y + dy));
        if (rim) edges.push([x, y]);
        else this.set(x, y, flat ?? tone(n[0], n[1], ramp, bias));
      }
    }
    for (const [x, y] of edges) this.set(x, y, edge ?? ramp[0]);
  }

  ellipse(cx, cy, rx, ry, ramp, options) {
    this.fill(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      return nx * nx + ny * ny <= 1 ? [nx * .92, ny * .92] : null;
    }, ramp, options);
  }

  // A limb: a segment with round ends, radius tapering from r0 to r1.
  capsule(x0, y0, x1, y1, r0, r1, ramp, options) {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    const r = Math.max(r0, r1);
    this.fill(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const radius = r0 + (r1 - r0) * t;
      const ox = x - (x0 + dx * t), oy = y - (y0 + dy * t);
      const d = Math.hypot(ox, oy);
      return d <= radius ? [ox / radius * .9, oy / radius * .9] : null;
    }, ramp, options);
  }

  // A polygon shaded like a cylinder standing upright around `axis`.
  poly(points, ramp, {axis, half, tilt = 0, ...options} = {}) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    axis ??= (minX + maxX) / 2;
    half ??= (maxX - minX) / 2;
    this.fill(minX, minY, maxX, maxY, (x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i], [xj, yj] = points[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) return null;
      const nx = Math.max(-.95, Math.min(.95, (x - axis) / (half + .5)));
      return [nx, tilt + (y - minY) / (maxY - minY + 1) * .3 - .15];
    }, ramp, options);
  }

  // Selective outline: transparent pixels beside the sprite take a darkened copy
  // of their neighbour's colour, so edges stay defined without a black line.
  outline(strength = .5) {
    const {width, height, data} = this;
    const out = new Uint8ClampedArray(data);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (this.opaque(x, y)) continue;
        const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([dx, dy]) => this.opaque(x + dx, y + dy));
        if (!near) continue;
        const j = ((y + near[1]) * width + x + near[0]) * 4, i = (y * width + x) * 4;
        // Shift the outline toward a cool purple shadow instead of grey.
        out[i] = data[j] * strength + 24 * (1 - strength);
        out[i + 1] = data[j + 1] * strength + 16 * (1 - strength);
        out[i + 2] = data[j + 2] * strength + 36 * (1 - strength);
        out[i + 3] = 255;
      }
    }
    this.data = out;
    return this;
  }

  toCanvas(under) {
    const ctx = canvas(this.width, this.height);
    under?.(ctx);
    const layer = canvas(this.width, this.height);
    layer.putImageData(new ImageData(this.data, this.width, this.height), 0, 0);
    ctx.drawImage(layer.canvas, 0, 0);
    return ctx.canvas;
  }

  drawTo(ctx, x = 0, y = 0) {
    const layer = canvas(this.width, this.height);
    layer.putImageData(new ImageData(this.data, this.width, this.height), 0, 0);
    ctx.drawImage(layer.canvas, x, y);
  }
}
