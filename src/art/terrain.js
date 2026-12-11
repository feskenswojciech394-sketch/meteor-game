import { C } from './palette.js';
import { PixelBuffer, canvas, hash, noise, rect } from './pixel.js';

// Ground types per pixel. Paths and water are blurred from the tile grid and
// thresholded with noise, so corners round off while straight edges stay put.
const GRASS = 0, PATH = 1, WATER = 2, WALL = 3;
const BLUR = 6;

function field(width, height, inside) {
  // Summed-area table over a per-pixel mask, then a box average around each pixel.
  const sum = new Float32Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += inside(x, y) ? 1 : 0;
      sum[(y + 1) * (width + 1) + x + 1] = sum[y * (width + 1) + x + 1] + row;
    }
  }
  return (x, y) => {
    const x0 = Math.max(0, x - BLUR), y0 = Math.max(0, y - BLUR);
    const x1 = Math.min(width, x + BLUR + 1), y1 = Math.min(height, y + BLUR + 1);
    const w = width + 1;
    const total = sum[y1 * w + x1] - sum[y0 * w + x1] - sum[y1 * w + x0] + sum[y0 * w + x0];
    return total / ((x1 - x0) * (y1 - y0));
  };
}

export function classify(map) {
  const {tiles, tileSize, seed = 1} = map;
  const width = tiles[0].length * tileSize, height = tiles.length * tileSize;
  const tile = (x, y) => tiles[Math.min(tiles.length - 1, Math.floor(y / tileSize))][Math.min(tiles[0].length - 1, Math.floor(x / tileSize))];
  const path = field(width, height, (x, y) => tile(x, y) === '=');
  const water = field(width, height, (x, y) => tile(x, y) === '~');
  const types = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = tile(x, y);
      let type = GRASS;
      if (t === '#') type = WALL;
      else {
        const wobble = (noise(x, y, 9, seed) - .5) * .34;
        if (water(x, y) > .5 + wobble) type = WATER;
        else if (path(x, y) > .5 + wobble) type = PATH;
      }
      types[y * width + x] = type;
    }
  }
  return {width, height, types, at: (x, y) => x < 0 || y < 0 || x >= width || y >= height ? -1 : types[y * width + x]};
}

function shadeGrass(px, x, y, at, seed) {
  const below = at(x, y + 1), above = at(x, y - 1);
  if (below === PATH || below === WATER) return px.set(x, y, C.g2);
  if (above === PATH) return px.set(x, y, C.g4);
  const patch = noise(x, y, 22, seed + 3);
  const light = noise(x, y, 15, seed + 9);
  // Two-tone patches with a checkered seam, a classic way to blend without new colours.
  let color = C.g3;
  if (patch > .68 || (patch > .65 && (x + y) % 2 === 0)) color = C.gm;
  else if (light > .72 || (light > .69 && (x + y) % 2 === 0)) color = C.gl;
  px.set(x, y, color);
}

function shadePath(px, x, y, at, seed) {
  const up1 = at(x, y - 1), up2 = at(x, y - 2);
  if (up1 === GRASS || up1 === WALL) return px.set(x, y, C.d1);
  if (up2 === GRASS || up2 === WALL || at(x - 1, y) === GRASS || at(x + 1, y) === GRASS) return px.set(x, y, C.d2);
  const ruts = noise(x, y, 18, seed + 5);
  let color = ruts > .68 || (ruts > .65 && (x + y) % 2 === 0) ? C.dm : C.d3;
  const grain = hash(x, y, seed + 11);
  if (grain > .965) color = C.d4;
  else if (grain < .02) color = C.d2;
  px.set(x, y, color);
}

function shadeWater(px, x, y, at, seed) {
  const land = t => t !== WATER && t !== -1;
  if (land(at(x, y - 1))) return px.set(x, y, C.d1);
  if (land(at(x, y - 2))) return px.set(x, y, C.d0);
  if (land(at(x, y - 3))) return px.set(x, y, C.b0);
  const near = [[-1, 0], [1, 0], [0, 1], [-2, 0], [2, 0], [0, 2]].some(([dx, dy]) => land(at(x + dx, y + dy)));
  if (near) return px.set(x, y, hash(x, y, seed) > .7 ? C.b3 : C.b2);
  const depth = noise(x, y, 14, seed + 7);
  px.set(x, y, depth > .58 ? C.b1 : C.b2);
}

// Walls: a pale cap on top and a coursed stone face on the tile's southern side.
function drawWalls(ctx, map) {
  const {tiles, tileSize: s} = map;
  const wall = (cx, cy) => tiles[cy]?.[cx] === '#';
  tiles.forEach((row, cy) => [...row].forEach((t, cx) => {
    if (t !== '#') return;
    const x = cx * s, y = cy * s;
    const front = !wall(cx, cy + 1);
    const capHeight = front ? 6 : s;
    rect(ctx, x, y, s, capHeight, C.s3);
    for (let i = 0; i < s; i += 4) {
      rect(ctx, x + i + (cy % 2) * 2, y + 1, 3, 1, C.s4);
      if (!front) rect(ctx, x + i + ((cy + 1) % 2) * 2, y + 8, 3, 1, C.s4);
    }
    if (!front) rect(ctx, x, y + 7, s, 1, C.s2);
    if (front) {
      rect(ctx, x, y + capHeight, s, s - capHeight, C.s2);
      rect(ctx, x, y + capHeight, s, 1, C.s1);
      for (const [row, offset] of [[capHeight + 4, 0], [capHeight + 8, 4]]) {
        rect(ctx, x, y + row, s, 1, C.s1);
        for (let i = offset; i < s; i += 8) rect(ctx, x + i, y + row - 3, 1, 3, C.s1);
      }
      rect(ctx, x, y + s - 1, s, 1, C.s0);
      // A soft shadow falls onto the ground beneath the wall.
      ctx.fillStyle = 'rgba(31,58,51,.45)';
      ctx.fillRect(x, y + s, s, 2);
    }
    if (!wall(cx - 1, cy)) rect(ctx, x, y, 1, s, C.s0);
    if (!wall(cx + 1, cy)) rect(ctx, x + s - 1, y, 1, s, C.s0);
    if (!wall(cx, cy - 1)) rect(ctx, x, y, s, 1, C.s0);
  }));
}

// Small grass tufts and flowers make the lawn read at 1× without noise.
function scatter(ctx, ground, seed) {
  const {width, height, at} = ground;
  for (let cy = 0; cy < height; cy += 8) {
    for (let cx = 0; cx < width; cx += 8) {
      const r = hash(cx, cy, seed + 21);
      const x = cx + Math.floor(hash(cx, cy, seed + 22) * 6), y = cy + Math.floor(hash(cx, cy, seed + 23) * 6);
      const clear = [[0, 0], [2, 0], [0, -2], [2, -2], [1, 2]].every(([dx, dy]) => at(x + dx, y + dy) === GRASS);
      if (!clear) continue;
      if (r < .2) {
        rect(ctx, x, y, 1, 2, C.g2); rect(ctx, x + 2, y, 1, 2, C.g2); rect(ctx, x + 1, y - 1, 1, 3, C.g1);
        rect(ctx, x, y - 1, 1, 1, C.g4); rect(ctx, x + 2, y - 1, 1, 1, C.g4);
      } else if (r < .24) {
        const petal = [C.white, C.y2, C.p2][Math.floor(hash(cx, cy, seed + 24) * 3)];
        rect(ctx, x + 1, y + 1, 1, 1, C.g1);
        rect(ctx, x + 1, y, 1, 1, petal);
      }
    }
  }
}

export function terrainTexture(map) {
  const seed = map.seed ?? 1;
  const ground = classify(map);
  const px = new PixelBuffer(ground.width, ground.height);
  const shaders = [shadeGrass, shadePath, shadeWater];
  for (let y = 0; y < ground.height; y++) {
    for (let x = 0; x < ground.width; x++) {
      const type = ground.at(x, y);
      if (type === WALL) px.set(x, y, C.s2);
      else shaders[type](px, x, y, ground.at, seed);
    }
  }
  const ctx = px.commit();
  scatter(ctx, ground, seed);
  drawWalls(ctx, map);
  return {canvas: ctx.canvas, ground};
}

// Ripple highlights on open water, cycled by the scene to make the pond move.
export function waterFrames(ground, seed = 1, count = 3) {
  const {width, height, at} = ground;
  const frames = Array.from({length: count}, () => canvas(width, height));
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x++) {
      if (at(x, y) !== WATER || at(x, y - 4) !== WATER || at(x - 2, y) !== WATER || at(x + 3, y) !== WATER) continue;
      const h = hash(x, y, seed + 31);
      if (h > .035) continue;
      const frame = Math.floor(hash(x, y, seed + 32) * count);
      const ctx = frames[frame];
      rect(ctx, x, y, 3, 1, C.b3);
      rect(ctx, x + 1, y, 1, 1, C.b4);
      rect(frames[(frame + 1) % count], x - 1, y, 2, 1, C.b3);
    }
  }
  return frames.map(ctx => ctx.canvas);
}
