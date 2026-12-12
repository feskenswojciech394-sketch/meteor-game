import { C } from './palette.js';
import { blob, random } from './pixel.js';
import { Raster } from './raster.js';

// Plants at two texels per map unit. Canopies are built from many small leaf
// clumps: each clump has its own lit top, and the whole crown is shaded as one
// mass, so trees read as foliage rather than a flat cartoon shape.
const SHADE = 'rgba(31,46,40,.34)';
const LEAVES = [C.g1, C.g2, C.gm, C.g3, C.g4, C.g5];

// A clump's tone blends its own roundness with the crown's (gx, gy in -1..1).
function clump(r, cx, cy, rad, crown, ramp, edge) {
  r.fill(cx - rad, cy - rad, cx + rad, cy + rad, (x, y) => {
    const nx = (x - cx) / rad, ny = (y - cy) / rad;
    if (nx * nx + ny * ny > 1) return null;
    const [gx, gy] = crown(x, y);
    return [Math.max(-.95, Math.min(.95, nx * .45 + gx * .75)), Math.max(-.95, Math.min(.95, ny * .45 + gy * .75))];
  }, ramp, {edge});
}

function scatter(rand, count, inside, bounds) {
  const points = [];
  for (let i = 0; i < count * 8 && points.length < count; i++) {
    const x = bounds[0] + rand() * (bounds[2] - bounds[0]), y = bounds[1] + rand() * (bounds[3] - bounds[1]);
    if (inside(x, y)) points.push([x, y]);
  }
  return points.sort((a, b) => a[1] - b[1]);
}

function bark(r, x, top, bottom, width) {
  r.capsule(x, top, x, bottom - 2, width / 2, width / 2 + .6, [C.w0, C.w1, C.w2]);
  r.capsule(x - width / 2 - 1.5, bottom - 1, x - 1, bottom - 4, 1.2, 1.6, [C.w0, C.w1, C.w2]);
  r.capsule(x + width / 2 + 1.5, bottom - 1, x + 1, bottom - 4, 1.2, 1.6, [C.w0, C.w1, C.w2]);
  for (let y = top + 3; y < bottom - 2; y += 3) r.set(x - 1 + (y % 2), y, C.w0);
}

export function oak(variant) {
  const width = 64, height = 76, cx = 32;
  const r = new Raster(width, height);
  const rand = random(17 + variant * 31);
  bark(r, cx, 44, 73, 8);
  r.capsule(cx - 1, 48, cx - 10, 40, 1.6, 1.2, [C.w0, C.w1, C.w2]);
  r.capsule(cx + 1, 46, cx + 9, 38, 1.6, 1.2, [C.w0, C.w1, C.w2]);
  const lobes = [[32, 26, 24, 20], [18, 34, 14, 13], [46, 34, 14, 13], [32, 40, 19, 11], [24, 16, 12, 10], [40, 16, 12, 10]];
  const inside = (x, y) => lobes.some(([bx, by, rx, ry]) => ((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2 < .78);
  const crown = (x, y) => [(x - 32) / 26, (y - 28) / 24];
  // A dark under-layer fills gaps between clumps, then layers from back to front.
  for (const [bx, by, rx, ry] of lobes) r.ellipse(bx, by + 1, rx * .86, ry * .86, [C.g0, C.g1, C.g2], {contour: false});
  for (const [x, y] of scatter(rand, 90, inside, [6, 4, 58, 52])) {
    clump(r, x, y, 3.2 + rand() * 2.4, crown, [C.g1, C.g2, C.g3, C.g4], C.g1);
  }
  // Sunlit leaf tips on the upper left.
  for (const [x, y] of scatter(rand, 26, (x, y) => inside(x, y) && crown(x, y)[0] + crown(x, y)[1] < -.35, [6, 4, 58, 40])) {
    r.set(x, y, C.g5);
    r.set(x + 1, y, C.g4);
  }
  if (variant !== 2) {
    const fruit = variant === 0 ? [C.p1, C.p2, C.white] : [C.r1, C.r2, C.r4];
    for (const [x, y] of scatter(rand, 14, (x, y) => inside(x, y) && y < 44, [8, 6, 56, 44])) {
      r.set(x, y, fruit[1]);
      r.set(x + 1, y, fruit[variant === 0 ? 1 : 0]);
      r.set(x, y - 1, fruit[2]);
      if (variant === 1) r.set(x + 1, y + 1, fruit[0]);
    }
  }
  r.outline(.5);
  return r.toCanvas(ctx => blob(ctx, cx, height - 4, 21, 4, SHADE));
}

export function pine(variant) {
  const width = 52, height = 84, cx = 26;
  const r = new Raster(width, height);
  const rand = random(5 + variant * 13);
  const ramp = [[C.g1, C.g2, C.gm, C.g3], [C.g0, C.g1, C.g2, C.gm], [C.g1, C.g2, C.g3, C.gl]][variant];
  bark(r, cx, 62, 80, 7);
  const tiers = [[4, 30, 11], [16, 46, 17], [28, 62, 22], [40, 72, 24]];
  for (const [top, bottom, half] of tiers) {
    const inside = (x, y) => y > top && y < bottom && Math.abs(x - cx) < half * (y - top + 3) / (bottom - top + 3);
    const crown = (x, y) => [(x - cx) / (half + 6), (y - (top + bottom) / 2) / (bottom - top) * 1.4 - .1];
    r.poly([[cx, top], [cx + half * .92, bottom - 3], [cx - half * .92, bottom - 3]], [C.g0, C.g0, C.g1], {contour: false});
    // Drooping needle sprays: short, wide clumps that hang from the tier.
    for (const [x, y] of scatter(rand, 26 + half * 2, inside, [cx - half, top, cx + half, bottom])) {
      const w = 3 + rand() * 2;
      r.fill(x - w, y - 2, x + w, y + 2, (px, py) => {
        const nx = (px - x) / w, ny = (py - y) / 2;
        if (nx * nx + ny * ny > 1 || py < y - 1.4 + Math.abs(nx) * 1.6) return null;
        const [gx, gy] = crown(px, py);
        return [Math.max(-.95, Math.min(.95, gx * .8 + nx * .3)), Math.max(-.95, Math.min(.95, gy * .8 + ny * .3))];
      }, ramp, {edge: C.g0, bias: .12});
    }
  }
  r.outline(.45);
  return r.toCanvas(ctx => blob(ctx, cx, height - 4, 17, 4, SHADE));
}

export function bush(variant) {
  const width = 48, height = 28;
  const r = new Raster(width, height);
  const rand = random(41 + variant * 7);
  const lobes = [[16, 16, 14, 10], [32, 16, 14, 10], [24, 12, 12, 9]];
  const inside = (x, y) => lobes.some(([bx, by, rx, ry]) => ((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2 < .8);
  for (const [bx, by, rx, ry] of lobes) r.ellipse(bx, by + 1, rx * .9, ry * .85, [C.g1, C.g1, C.g2], {contour: false});
  for (const [x, y] of scatter(rand, 34, inside, [2, 2, 46, 26])) {
    clump(r, x, y, 2.6 + rand() * 2, (px, py) => [(px - 24) / 22, (py - 14) / 12], [C.g1, C.g2, C.g3, C.g4], C.g1);
  }
  const berry = [[C.r1, C.r2, C.r4], [C.s3, C.white, C.white], [C.y0, C.y1, C.y2]][variant];
  for (const [x, y] of scatter(rand, 7, (x, y) => inside(x, y) && y < 22, [6, 4, 42, 22])) {
    r.set(x, y, berry[1]);
    r.set(x + 1, y, berry[0]);
    r.set(x, y - 1, berry[2]);
  }
  r.outline(.5);
  return r.toCanvas(ctx => blob(ctx, 24, 25, 20, 3, SHADE));
}

export function stones(variant) {
  const r = new Raster(36, 24);
  const rand = random(3 + variant);
  const rock = [C.s1, C.s2, C.s3, C.s4];
  r.ellipse(12, 13, 9, 7.5, rock);
  r.ellipse(25, 16, 7, 5, rock);
  r.ellipse(19, 19, 4.5, 3, rock);
  for (let i = 0; i < 6; i++) r.set(8 + rand() * 20, 10 + rand() * 8, C.s2);
  if (variant > 0) {
    for (let i = 0; i < 7; i++) {
      const x = 6 + rand() * 12, y = 7 + rand() * 4;
      r.set(x, y, variant === 1 ? C.g3 : C.g4);
      r.set(x + 1, y, C.g2);
    }
  }
  r.outline(.5);
  return r.toCanvas(ctx => blob(ctx, 18, 21, 16, 2.6, SHADE));
}

// Ground decals: no outline, they lie flat in the grass.
export function flowers(variant) {
  const r = new Raster(40, 26);
  const rand = random(61 + variant * 5);
  const petals = [[C.white, C.s4, C.y1], [C.p1, C.p2, C.y2], [C.y1, C.y2, C.r3]][variant];
  for (let i = 0; i < 14; i++) {
    const x = 3 + Math.floor(rand() * 34), y = 6 + Math.floor(rand() * 16);
    for (let s = 1; s < 4; s++) r.set(x, y + s, s === 3 ? C.g1 : C.g2);
    r.set(x + 1, y + 2, C.g3);
    r.set(x - 1, y, petals[1]); r.set(x + 1, y, petals[0]);
    r.set(x, y - 1, petals[0]); r.set(x, y + 1, petals[1]);
    r.set(x, y, petals[2]);
  }
  return r.toCanvas();
}

export function reeds() {
  const r = new Raster(30, 26);
  const rand = random(77);
  for (let i = 0; i < 9; i++) {
    const x = 2 + Math.floor(rand() * 26), top = 2 + Math.floor(rand() * 8), lean = rand() < .5 ? -1 : 1;
    for (let y = top + 5; y < 25; y++) r.set(x, y, y > 20 ? C.g1 : C.g2);
    r.capsule(x + .5, top + 1.5, x + .5, top + 4.5, 1, 1, [C.w0, C.w1, C.w2], {contour: false});
    const leafY = 14 + Math.floor(rand() * 6);
    r.capsule(x + .5, leafY, x + .5 + lean * 4, leafY - 5, .6, .4, [C.g2, C.g3, C.g4], {contour: false});
  }
  return r.toCanvas();
}

