import { C } from './palette.js';
import { Raster } from './raster.js';

// Characters are painted from shapes on a 32×48 grid (two texels per map unit).
// Feet rest on row 45; the head is about a third of the height, so faces have room
// for brows, lashes, a glint in the eye and a mouth.
export const FIGURE = {width: 32, height: 48};
const W = FIGURE.width;

// Mirrors geometry for left-facing frames. Shading still comes from the upper
// left because normals are measured on the mirrored shapes.
class Pen {
  constructor(raster, mirror) {
    this.r = raster;
    this.m = mirror;
  }
  x(x) { return this.m ? W - x : x; }
  ellipse(cx, cy, rx, ry, ramp, options) { this.r.ellipse(this.x(cx), cy, rx, ry, ramp, options); }
  capsule(x0, y0, x1, y1, r0, r1, ramp, options) { this.r.capsule(this.x(x0), y0, this.x(x1), y1, r0, r1, ramp, options); }
  poly(points, ramp, {axis, ...options} = {}) {
    this.r.poly(points.map(([x, y]) => [this.x(x), y]), ramp, {...options, axis: axis === undefined ? undefined : this.x(axis)});
  }
  // An ellipse limited by clip(x, y) in unmirrored coordinates.
  clipped(cx, cy, rx, ry, ramp, clip, options) {
    const mx = this.x(cx);
    this.r.fill(mx - rx, cy - ry, mx + rx, cy + ry, (px, py) => {
      const nx = (px - mx) / rx, ny = (py - cy) / ry;
      if (nx * nx + ny * ny > 1 || !clip(this.m ? W - px : px, py)) return null;
      return [nx * .92, ny * .92];
    }, ramp, options);
  }
  set(x, y, color) { this.r.set(this.m ? W - 1 - Math.floor(x) : x, y, color); }
  pixels(x, y, rows, keys) {
    rows.forEach((row, j) => [...row].forEach((key, i) => {
      if (key !== '.') this.set(x + i, y + j, keys[key]);
    }));
  }
}

// Walk frames: 0 stands; 1 and 3 are contacts with the legs apart; 2 and 4 pass
// with one foot lifted and the body raised a texel.
const SIDE_STEPS = [
  {near: [0, 0], far: [0, 0]},
  {near: [4, 0], far: [-4, .6]},
  {near: [-1, 0], far: [1, 2]},
  {near: [-4, .6], far: [4, 0]},
  {near: [1, 2], far: [-1, 0]}
];
const FRONT_STEPS = [[0, 0], [1.6, 0], [0, 0], [0, 1.6], [0, 0]];

function leg(pen, hipX, hipY, footX, lift, bend, look, ramp, boot, front) {
  const ankleY = 43.1 - lift;
  const kneeX = (hipX + footX) / 2 + bend + lift * .5, kneeY = (hipY + ankleY) / 2 - lift * .3;
  pen.capsule(hipX, hipY, kneeX, kneeY, 2.5, 2.2, ramp, look);
  pen.capsule(kneeX, kneeY, footX, ankleY, 2.2, 1.9, ramp, look);
  if (front) {
    pen.capsule(footX, ankleY - .4, footX, ankleY + 1.4, 2.2, 2.3, boot, look);
  } else {
    pen.capsule(footX - .4, ankleY - .3, footX + 2.2, ankleY + 1.5, 2, 1.6, boot, look);
  }
}

// Sleeves get a darker contour than the body so they read against the torso.
function arm(pen, sx, sy, hx, hy, out, ramp, skin, look = {}) {
  const ex = (sx + hx) / 2 + out, ey = (sy + hy) / 2 - .4;
  const sleeve = {edge: ramp.edge, ...look};
  pen.capsule(sx, sy, ex, ey, 2.1, 1.9, ramp, sleeve);
  pen.capsule(ex, ey, hx, hy - 1, 1.9, 1.7, ramp, sleeve);
  pen.ellipse(hx, hy, 1.5, 1.7, skin, look);
}

const behind = {bias: -.28};

// ---- The clerk: knit cap, short brown hair, mustard scarf, blue work jacket.
const clerk = {
  skin: [C.k1, C.k2, C.k3], hair: [C.w0, C.w1, C.w2], cap: [C.t0, C.t1, C.t2, C.t3], cuff: [C.t1, C.t2, C.t3],
  jacket: Object.assign([C.b1, C.b2, C.b3, C.b4], {edge: C.b0}), scarf: [C.y0, C.y1, C.y2], pants: [C.s0, C.s1, C.s2], boot: [C.w0, C.w1, C.w2],
  face: {b: C.w0, l: C.ink, i: '#3a2a35', w: C.white, n: C.k1, m: '#b65a4b', p: '#f0a08a', e: C.k0}
};

function clerkHead(pen, view, oy) {
  const {skin, hair, cap, cuff, face, scarf} = clerk;
  if (view === 'side') {
    pen.capsule(16, 15 + oy, 16.2, 18 + oy, 1.9, 1.9, skin);
    pen.ellipse(16.5, 10.6 + oy, 6.1, 6.3, skin);
    pen.set(22, 12 + oy, C.k2);
    pen.set(22, 13 + oy, C.k1);
    pen.ellipse(14.6, 11.8 + oy, 1.3, 1.6, skin);
    pen.set(14, 12 + oy, C.k1);
    pen.clipped(15.4, 9.4 + oy, 6.7, 5.8, hair, (x, y) => x < 15.2 || y < 8.6 + oy);
    pen.capsule(19.5, 7.6 + oy, 21, 9.4 + oy, 1.3, 1, hair);
    pen.capsule(12.2, 10 + oy, 11.8, 14.6 + oy, 1.3, 1.1, hair);
    pen.clipped(15.8, 6.6 + oy, 6.9, 4.8, cap, (x, y) => y < 7.6 + oy);
    pen.capsule(9.6, 7.8 + oy, 22.2, 7.1 + oy, 1.3, 1.3, cuff);
    pen.ellipse(14.4, 2.6 + oy, 1.4, 1.4, cuff);
    pen.pixels(16, 10 + oy, [
      '...bb...',
      '........',
      '...ll...',
      '...wi...',
      '........',
      '....m...'
    ], face);
    return;
  }
  pen.capsule(16, 15 + oy, 16, 18 + oy, 2, 2, skin);
  pen.ellipse(9.9, 11.8 + oy, 1.2, 1.7, skin);
  pen.ellipse(22.1, 11.8 + oy, 1.2, 1.7, skin);
  pen.ellipse(16, 10.6 + oy, 6.3, 6.4, skin);
  if (view === 'up') {
    pen.clipped(16, 10.2 + oy, 6.6, 6.2, hair, (x, y) => y < 15.6 + oy);
  } else {
    pen.clipped(16, 8.6 + oy, 6.7, 4.8, hair, (x, y) => y < 9.2 + oy);
    for (const [x0, x1, y1] of [[11.4, 10.8, 10.6], [14.3, 13.8, 9.8], [17.6, 18.3, 9.6], [20.6, 21.3, 11]]) {
      pen.capsule(x0, 7.8 + oy, x1, y1 + oy, 1.3, .9, hair);
    }
  }
  pen.clipped(16, 6.7 + oy, 7, 4.8, cap, (x, y) => y < 7.6 + oy);
  pen.capsule(9.8, 7.6 + oy, 22.2, 7.6 + oy, 1.3, 1.3, cuff);
  for (let x = 11; x <= 21; x += 2) pen.set(x, 8 + oy, C.t1);
  pen.ellipse(16, 2.5 + oy, 1.5, 1.4, cuff);
  if (view === 'down') {
    pen.pixels(10, 10 + oy, [
      '.bb......bb.',
      '............',
      '.lll....lll.',
      '.wii....iiw.',
      'p.....n....p',
      '.....mm.....'
    ], face);
  }
}

function clerkFrame(raster, direction, step) {
  const {jacket, pants, boot, skin, scarf} = clerk;
  const mirror = direction === 'left';
  const pen = new Pen(raster, mirror);
  const view = direction === 'down' ? 'down' : direction === 'up' ? 'up' : 'side';
  const oy = step === 2 || step === 4 ? -1 : 0;
  if (view === 'side') {
    const {near, far} = SIDE_STEPS[step];
    const swing = -near[0] * .7;
    arm(pen, 15.4, 20.5 + oy, 15.4 - swing, 29.8 + oy, -.6, jacket, skin, behind);
    leg(pen, 15.4, 31, 15.4 + far[0], far[1], .8, behind, pants, boot, false);
    pen.capsule(13.6, 18.8 + oy, 11.8, 23 + oy, 1.3, 1.1, scarf, behind);
    leg(pen, 16.4, 31, 16.4 + near[0], near[1], .8, undefined, pants, boot, false);
    pen.poly([[12.6, 19 + oy], [19, 19.2 + oy], [20.1, 25 + oy], [19.9, 32.6 + oy], [12.2, 32.6 + oy], [11.9, 25 + oy]],
      jacket, {axis: 15.4, half: 4.6, contour: false});
    pen.set(19, 31 + oy, C.b1);
    for (let y = 20; y < 32; y++) pen.set(18, y + oy, C.b1);
    pen.ellipse(16.4, 18.6 + oy, 4.4, 1.9, scarf);
    arm(pen, 16, 20.6 + oy, 16 + swing, 29.8 + oy, -.8, jacket, skin);
    clerkHead(pen, 'side', oy);
    return;
  }
  const [liftL, liftR] = FRONT_STEPS[step];
  leg(pen, 13.5, 31, 13.3, liftL, 0, undefined, pants, boot, true);
  leg(pen, 18.5, 31, 18.7, liftR, 0, undefined, pants, boot, true);
  pen.poly([[10.5, 19 + oy], [21.5, 19 + oy], [22.2, 32.6 + oy], [9.8, 32.6 + oy]], jacket, {axis: 16, half: 6.2, contour: false});
  pen.capsule(11.2, 20.2 + oy, 20.8, 20.2 + oy, 1.9, 1.9, jacket, {contour: false});
  if (view === 'down') {
    for (let y = 21; y < 33; y++) pen.set(15, y + oy, C.b1);
    pen.set(12, 27 + oy, C.b1); pen.set(13, 27 + oy, C.b1);
    pen.set(18, 27 + oy, C.b1); pen.set(19, 27 + oy, C.b1);
  } else {
    for (let x = 12; x < 20; x++) pen.set(x, 31 + oy, C.b1);
  }
  const swingL = liftR - liftL, swingR = -swingL;
  arm(pen, 10.3, 20.8 + oy, 9.6 + swingL * .25, 30 + oy + swingL * .45, -.5, jacket, skin);
  arm(pen, 21.7, 20.8 + oy, 22.4 - swingR * .25, 30 + oy + swingR * .45, .5, jacket, skin);
  pen.ellipse(16, 18.4 + oy, 5.4, 2.1, scarf);
  if (view === 'down') pen.capsule(19.2, 19 + oy, 19.8, 24.5 + oy, 1.4, 1.2, scarf);
  else pen.capsule(13, 19 + oy, 12.6, 23.5 + oy, 1.3, 1.1, scarf);
  clerkHead(pen, view, oy);
}

// ---- The shopkeeper: grey bun, round glasses, lilac cardigan, apron and long skirt.
const keeper = {
  skin: [C.k1, C.k2, C.k3], hair: [C.s1, C.s2, C.s3, C.s4], cardigan: Object.assign([C.v0, C.v1, '#9a86bd'], {edge: '#352b4f'}),
  apron: [C.paper3, C.paper2, C.paper, C.white], skirt: [C.ink, C.ink2, C.ink3], boot: [C.w0, C.w1, C.w2],
  face: {b: C.s1, g: C.ink2, G: '#efe3cf', i: '#3a2a35', n: C.k1, m: '#a9584a', p: '#efa08c', e: C.k1}
};

function keeperFrame(raster) {
  const {skin, hair, cardigan, apron, skirt, boot, face} = keeper;
  const pen = new Pen(raster, false);
  pen.capsule(13.6, 41, 13.4, 43.6, 2, 2.2, boot);
  pen.capsule(18.4, 41, 18.6, 43.6, 2, 2.2, boot);
  pen.poly([[11.2, 29], [20.8, 29], [23, 43], [9, 43]], skirt, {axis: 16, half: 7, contour: false});
  pen.poly([[10.6, 19], [21.4, 19], [22, 30], [10, 30]], cardigan, {axis: 16, half: 6, contour: false});
  pen.capsule(11.2, 20.2, 20.8, 20.2, 1.9, 1.9, cardigan, {contour: false});
  pen.poly([[12.6, 21.5], [19.4, 21.5], [20.6, 39.5], [11.4, 39.5]], apron, {axis: 15, half: 5});
  for (let x = 13; x < 20; x++) pen.set(x, 28, C.paper3);
  pen.pixels(14, 31, ['....', '.ww.', '.ww.'], {w: C.paper3});
  // Hands folded in front of the apron.
  arm(pen, 10.4, 20.8, 14.6, 29.2, -1.6, cardigan, skin);
  arm(pen, 21.6, 20.8, 17.4, 29.2, 1.6, cardigan, skin);
  pen.ellipse(16, 18.6, 4.4, 1.6, apron);
  pen.capsule(16, 15, 16, 18, 2, 2, skin);
  pen.ellipse(9.9, 11.8, 1.2, 1.7, skin);
  pen.ellipse(22.1, 11.8, 1.2, 1.7, skin);
  pen.ellipse(16, 10.8, 6.2, 6.3, skin);
  pen.clipped(16, 9.4, 6.8, 5.6, hair, (x, y) => y < 8.2 || x < 10.6 || x > 21.4);
  pen.ellipse(16, 3.6, 3.4, 2.8, hair);
  pen.capsule(12.5, 7.6, 15.2, 5.6, 1, 1, hair, {contour: false});
  pen.pixels(10, 9, [
    '.bb......bb.',
    '............',
    'gggg....gggg',
    'gGig....giGg',
    '.gg..n...gg.',
    'p....mm....p',
    '............'
  ], face);
  pen.set(16, 15, '#c47a68');
}

function sheetFrame(painter) {
  const raster = new Raster(FIGURE.width, FIGURE.height);
  painter(raster);
  return raster.outline(.48);
}

export function paintClerk(direction, step) {
  return sheetFrame(raster => clerkFrame(raster, direction, step));
}

export function paintKeeper() {
  return sheetFrame(keeperFrame);
}
