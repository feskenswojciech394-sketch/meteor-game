import { C } from './palette.js';
import { Raster } from './raster.js';

// Characters are painted from shapes on a 32×48 grid (two texels per map unit).
// They are drawn chibi style, a little over two heads tall: the big head leaves
// room for large eyes with a glint, blush and a small mouth. Feet rest on row 45.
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

// Walk frames: 0 stands; 1 and 3 are contacts with the feet apart; 2 and 4 pass
// with one foot lifted and the body raised a texel. Chibi legs take short steps.
const SIDE_STEPS = [
  {near: [0, 0], far: [0, 0]},
  {near: [2.6, 0], far: [-2.6, .5]},
  {near: [-.6, 0], far: [.6, 1.6]},
  {near: [-2.6, .5], far: [2.6, 0]},
  {near: [.6, 1.6], far: [-.6, 0]}
];
const FRONT_STEPS = [[0, 0], [1.4, 0], [0, 0], [0, 1.4], [0, 0]];
const HIP = 36;

function leg(pen, hipX, footX, lift, look, ramp, boot, front) {
  const ankleY = 43.2 - lift;
  pen.capsule(hipX, HIP, footX, ankleY, 2.5, 2.1, ramp, look);
  if (front) pen.capsule(footX, ankleY - .2, footX, ankleY + 1.2, 2.3, 2.4, boot, look);
  else pen.capsule(footX - .3, ankleY, footX + 2, ankleY + 1.3, 2.1, 1.7, boot, look);
}

// Sleeves get a darker contour than the body so they read against the torso.
function arm(pen, sx, sy, hx, hy, out, ramp, skin, look = {}) {
  const ex = (sx + hx) / 2 + out, ey = (sy + hy) / 2 - .3;
  const sleeve = {edge: ramp.edge, ...look};
  pen.capsule(sx, sy, ex, ey, 2.1, 1.9, ramp, sleeve);
  pen.capsule(ex, ey, hx, hy - .8, 1.9, 1.8, ramp, sleeve);
  pen.ellipse(hx, hy, 1.6, 1.7, skin, look);
}

const behind = {bias: -.28};

// ---- The clerk: knit cap with a pom, short brown hair, mustard scarf, blue work jacket.
const clerk = {
  skin: [C.k1, C.k2, C.k3], hair: [C.w0, C.w1, C.w2], cap: [C.t0, C.t1, C.t2, C.t3], cuff: [C.t1, C.t2, C.t3],
  jacket: Object.assign([C.b1, C.b2, C.b3, C.b4], {edge: C.b0}), scarf: [C.y0, C.y1, C.y2], pants: [C.s0, C.s1, C.s2],
  boot: [C.w0, C.w1, C.w2],
  face: {b: C.w0, l: C.ink, i: '#3b2630', I: '#8a5238', w: C.white, m: '#a5483f', p: '#f4a28e'}
};

function clerkHead(pen, view, oy) {
  const {skin, hair, cap, cuff, face} = clerk;
  if (view === 'side') {
    pen.ellipse(12.8, 16.6 + oy, 1.4, 1.9, skin);
    pen.ellipse(16.6, 14.6 + oy, 9, 8.8, skin);
    pen.set(12, 17 + oy, C.k1);
    pen.clipped(15.4, 12.6 + oy, 9.8, 7.4, hair, (x, y) => x < 14.6 || y < 12.6 + oy);
    pen.capsule(21, 10.4 + oy, 23.6, 13.2 + oy, 1.4, 1, hair);
    pen.capsule(8.6, 12 + oy, 8.8, 20 + oy, 1.7, 1.3, hair);
    pen.clipped(15.8, 9.4 + oy, 10, 6.4, cap, (x, y) => y < 9.8 + oy);
    pen.capsule(6.4, 10.1 + oy, 25.6, 9.5 + oy, 1.5, 1.5, cuff);
    pen.ellipse(13.4, 2.9 + oy, 1.9, 1.8, cuff);
    pen.pixels(17, 15 + oy, ['....lll.', '....wi..', '....ii..', '....iI..', '......pp', '.....m..'], face);
    return;
  }
  pen.ellipse(6.8, 16.6 + oy, 1.4, 1.9, skin);
  pen.ellipse(25.2, 16.6 + oy, 1.4, 1.9, skin);
  pen.ellipse(16, 14.6 + oy, 9.4, 8.8, skin);
  if (view === 'up') {
    pen.clipped(16, 14.2 + oy, 9.8, 8.9, hair, (x, y) => y < 22.4 + oy);
  } else {
    pen.clipped(16, 12 + oy, 9.9, 7, hair, (x, y) => y < 12.4 + oy);
    for (const [x0, x1, y1] of [[8.6, 7.8, 19.6], [11.4, 10.9, 13.8], [14.6, 14.1, 13.2], [17.6, 18.1, 13], [20.6, 21.2, 14], [23.4, 24.2, 19.6]]) {
      pen.capsule(x0, 10.6 + oy, x1, y1 + oy, 1.6, 1, hair);
    }
  }
  pen.clipped(16, 9.4 + oy, 10, 6.4, cap, (x, y) => y < 9.8 + oy);
  pen.capsule(6.6, 9.8 + oy, 25.4, 9.8 + oy, 1.5, 1.5, cuff);
  for (let x = 8; x <= 24; x += 2) pen.set(x, 10 + oy, C.t1);
  pen.ellipse(16, 2.8 + oy, 2, 1.8, cuff);
  if (view === 'down') {
    pen.pixels(8, 15 + oy, [
      '.llll......llll.',
      '..wii......wii..',
      '..iii......iii..',
      '..iIi......iIi..',
      'pp............pp',
      '.......mm.......'
    ], face);
  }
}

function clerkFrame(raster, direction, step) {
  const {jacket, pants, boot, skin, scarf} = clerk;
  const pen = new Pen(raster, direction === 'left');
  const view = direction === 'down' ? 'down' : direction === 'up' ? 'up' : 'side';
  const oy = step === 2 || step === 4 ? -1 : 0;
  if (view === 'side') {
    const {near, far} = SIDE_STEPS[step];
    const swing = -near[0] * .8;
    arm(pen, 15.2, 25.6 + oy, 15.2 - swing, 33.4 + oy, -.5, jacket, skin, behind);
    leg(pen, 15.2, 15.2 + far[0], far[1], behind, pants, boot, false);
    pen.capsule(12.6, 24 + oy, 10.8, 28.4 + oy, 1.4, 1.1, scarf, behind);
    leg(pen, 16.6, 16.6 + near[0], near[1], undefined, pants, boot, false);
    pen.poly([[12.2, 24 + oy], [19.4, 24.2 + oy], [20.4, 30 + oy], [20.2, 37.6 + oy], [11.8, 37.6 + oy], [11.4, 30 + oy]],
      jacket, {axis: 15.6, half: 4.6, contour: false});
    for (let y = 25; y < 37; y++) pen.set(18, y + oy, C.b1);
    pen.ellipse(16.4, 23.6 + oy, 5, 2, scarf);
    arm(pen, 16, 25.8 + oy, 16 + swing, 33.4 + oy, -.6, jacket, skin);
    clerkHead(pen, 'side', oy);
    return;
  }
  const [liftL, liftR] = FRONT_STEPS[step];
  leg(pen, 13.6, 13.4, liftL, undefined, pants, boot, true);
  leg(pen, 18.4, 18.6, liftR, undefined, pants, boot, true);
  pen.poly([[11.2, 24 + oy], [20.8, 24 + oy], [21.8, 37.6 + oy], [10.2, 37.6 + oy]], jacket, {axis: 16, half: 5.6, contour: false});
  pen.capsule(12, 25.2 + oy, 20, 25.2 + oy, 2, 2, jacket, {contour: false});
  if (view === 'down') {
    for (let y = 26; y < 38; y++) pen.set(15, y + oy, C.b1);
    for (const x of [12, 13, 18, 19]) pen.set(x, 32 + oy, C.b1);
  } else {
    for (let x = 12; x < 20; x++) pen.set(x, 36 + oy, C.b1);
  }
  const swing = liftR - liftL;
  arm(pen, 11.2, 25.8 + oy, 10 + swing * .2, 33.6 + oy + swing * .4, -.5, jacket, skin);
  arm(pen, 20.8, 25.8 + oy, 22 + swing * .2, 33.6 + oy - swing * .4, .5, jacket, skin);
  pen.ellipse(16, 23.6 + oy, 6, 2.2, scarf);
  if (view === 'down') pen.capsule(19.6, 24.2 + oy, 20.2, 29.6 + oy, 1.5, 1.3, scarf);
  else pen.capsule(12.6, 24.2 + oy, 12.2, 28.8 + oy, 1.4, 1.2, scarf);
  clerkHead(pen, view, oy);
}

// ---- The shopkeeper: grey bun, round glasses, lilac cardigan, apron and long skirt.
const keeper = {
  skin: [C.k1, C.k2, C.k3], hair: [C.s1, C.s2, C.s3, C.s4], cardigan: Object.assign([C.v0, C.v1, '#9a86bd'], {edge: '#352b4f'}),
  apron: [C.paper3, C.paper2, C.paper, C.white], skirt: [C.ink, C.ink2, C.ink3], boot: [C.w0, C.w1, C.w2],
  face: {b: C.s1, g: C.ink2, l: C.ink, i: '#5b3a2c', w: C.white, m: '#a5483f', p: '#f4a28e'}
};

function keeperFrame(raster) {
  const {skin, hair, cardigan, apron, skirt, boot, face} = keeper;
  const pen = new Pen(raster, false);
  pen.capsule(13.6, 41.6, 13.4, 43.8, 2.1, 2.3, boot);
  pen.capsule(18.4, 41.6, 18.6, 43.8, 2.1, 2.3, boot);
  pen.poly([[11.4, 33], [20.6, 33], [23, 43.2], [9, 43.2]], skirt, {axis: 16, half: 7, contour: false});
  pen.poly([[11.2, 24], [20.8, 24], [21.6, 35], [10.4, 35]], cardigan, {axis: 16, half: 5.6, contour: false});
  pen.capsule(12, 25.2, 20, 25.2, 2, 2, cardigan, {contour: false});
  pen.poly([[12.8, 26], [19.2, 26], [20.4, 41], [11.6, 41]], apron, {axis: 15, half: 4.6});
  for (let x = 13; x < 20; x++) pen.set(x, 33, C.paper3);
  // Hands folded in front of the apron.
  arm(pen, 10.8, 25.6, 14.8, 32.4, -1.4, cardigan, skin);
  arm(pen, 21.2, 25.6, 17.2, 32.4, 1.4, cardigan, skin);
  pen.ellipse(16, 23.6, 4.8, 1.6, apron);
  pen.ellipse(6.8, 16.8, 1.4, 1.9, skin);
  pen.ellipse(25.2, 16.8, 1.4, 1.9, skin);
  pen.ellipse(16, 14.8, 9.2, 8.7, skin);
  pen.clipped(16, 13, 9.9, 7.8, hair, (x, y) => y < 12.4 || x < 8.4 || x > 23.6);
  pen.ellipse(16, 4.8, 4.4, 3.6, hair);
  pen.capsule(11.4, 10.6, 15, 8.2, 1.1, 1, hair, {contour: false});
  pen.capsule(20.6, 10.6, 17, 8.2, 1.1, 1, hair, {contour: false});
  pen.pixels(8, 13, [
    '..bb........bb..',
    '.ggggg....ggggg.',
    '.glllgggggglllg.',
    '.gwiig....giiwg.',
    '.ggggg....ggggg.',
    'pp............pp',
    '.......mm.......'
  ], face);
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
