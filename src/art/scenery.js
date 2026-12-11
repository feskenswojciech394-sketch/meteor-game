import { C } from './palette.js';
import { RES, blob, canvas, dot, hline, rect, stamp, upscale, vline } from './pixel.js';
import * as foliage from './foliage.js';

// Props with their feet at the bottom centre.
// Collision boxes live in core/scenery-data.mjs; each sprite is sized to sit on its box.

function shadow(ctx, cx, y, rx, ry = 1.6) {
  blob(ctx, cx, y, rx, ry, 'rgba(31,46,40,.32)');
}

const WOOD = {o: C.ink, a: C.w4, b: C.w3, c: C.w2, d: C.w1, e: C.w0, r: C.r2, R: C.r1, y: C.y1, Y: C.y0, g: C.g3};
function crate(ctx, variant) {
  shadow(ctx, 8, 14.5, 7, 1.4);
  const fruit = variant === 1 ? ['y', 'Y'] : ['r', 'R'];
  stamp(ctx, [
    '...rr.rr..rr....',
    '..rrRrrRrrrR....',
    '.oooooooooooooo.',
    '.obbbbbbbbbbbco.',
    '.oddddddddddddo.',
    '.obccccccccccbo.',
    '.obcdcccccccdbo.',
    '.obccdccccdccbo.',
    '.obcccdccdcccbo.',
    '.obddddddddddbo.',
    '.obcccdccdcccbo.',
    '.obccdccccdccbo.',
    '.obcdccccccdcbo.',
    '.oddddddddddddo.',
    '..oooooooooooo..'
  ].map(row => row.replace(/r/g, fruit[0]).replace(/R/g, fruit[1])), WOOD, 0, 1);
}

function barrel(ctx) {
  shadow(ctx, 7, 14.5, 6, 1.4);
  stamp(ctx, [
    '...oooooooo...',
    '..oaabbbbbbo..',
    '.obeeeeeeeebo.',
    '.ocaabbbbbbco.',
    'oddsssssssssdo',
    'obcbcbbcbbcbco',
    'obcbcbbcbbcbco',
    'oddsssssssssdo',
    'obcbcbbcbbcbco',
    'obcbcbbcbbcbco',
    'oddsssssssssdo',
    '.obcbbcbbcbco.',
    '.odddddddddo..',
    '..oooooooooo..'
  ], {...WOOD, s: C.s1}, 0, 2);
}

function notice(ctx) {
  shadow(ctx, 12, 22.5, 10, 1.5);
  rect(ctx, 4, 12, 2, 11, C.w1);
  rect(ctx, 18, 12, 2, 11, C.w1);
  stamp(ctx, [
    '..oooooooooooooooooooo..',
    '.ottttttttttttttttttttto',
    'oTTTTTTTTTTTTTTTTTTTTTTo',
    '.oooooooooooooooooooooo.',
    '.ocbbbbbbbbbbbbbbbbbbco.',
    '.obwwwwwbbbbbbbbpppbbbo.',
    '.obwiiiwbbyyyybbpiipbbo.',
    '.obwwwwwbbyiiybbpppbbbo.',
    '.obwiiwwbbyyyybbbbbbbbo.',
    '.obwwwwwbbbbbbbbbwwwwbo.',
    '.obbbbbbbbbbbbbbbwiiwbo.',
    '.ocdddddddddddddddddcdo.',
    '..oooooooooooooooooooo..'
  ], {o: C.ink, t: C.t2, T: C.t1, b: C.w3, c: C.w2, d: C.w1, w: C.white, i: C.ink3, y: C.y2, p: C.p2}, 0, 2);
}

function signpost(ctx) {
  shadow(ctx, 8, 15, 4, 1.2);
  rect(ctx, 7, 6, 2, 9, C.w1);
  dot(ctx, 7, 6, C.w2);
  stamp(ctx, [
    '.oooooooooooo...',
    'oaaaaaaaaaaabo..',
    'obbbbbbibbbbbbo.',
    'obbbiiiiibbbbbbo',
    'obbbbbbibbbbbbo.',
    'occcccccccccco..',
    '.oooooooooooo...'
  ], {o: C.ink, a: C.w4, b: C.w3, c: C.w2, i: C.t0}, 0, 1);
}

function fence(ctx, count) {
  const width = count * 12 + 4;
  shadow(ctx, width / 2, 13.5, width / 2 - 1, 1.2);
  for (const y of [4, 9]) {
    rect(ctx, 1, y, width - 2, 3, C.ink);
    rect(ctx, 1, y + 1, width - 2, 1, C.w3);
    rect(ctx, 1, y + 2, width - 2, 1, C.w2);
  }
  for (let i = 0; i <= count; i++) {
    const x = i * 12;
    rect(ctx, x, 1, 4, 13, C.ink);
    rect(ctx, x + 1, 2, 2, 11, C.w2);
    rect(ctx, x + 1, 2, 1, 11, C.w3);
    dot(ctx, x + 1, 1, C.ink);
    dot(ctx, x + 2, 1, C.ink);
    rect(ctx, x + 1, 1, 2, 1, C.w4);
  }
}

function garden(ctx) {
  rect(ctx, 0, 2, 50, 22, C.ink);
  rect(ctx, 1, 3, 48, 20, C.w2);
  rect(ctx, 2, 4, 46, 18, C.d0);
  for (let row = 0; row < 3; row++) {
    const y = 6 + row * 6;
    rect(ctx, 3, y, 44, 3, C.d1);
    hline(ctx, 3, 46, y, C.d2);
    for (let x = 5 + (row % 2) * 3; x < 46; x += 6) {
      dot(ctx, x, y - 1, C.g2); dot(ctx, x + 1, y - 2, C.g4); dot(ctx, x - 1, y - 2, C.g3);
      dot(ctx, x, y - 3, C.g4);
    }
  }
  hline(ctx, 1, 48, 3, C.w3);
}

// The general store. Feet at (64, 104); the collision box spans x 10..122, rows 55..100.
function shop(ctx, label) {
  const roofTop = 18, eave = 66, wallBottom = 99;
  ctx.fillStyle = 'rgba(31,46,40,.32)';
  ctx.fillRect(11, wallBottom + 1, 111, 3);

  // Chimney behind the ridge.
  rect(ctx, 93, 4, 14, 26, C.ink);
  rect(ctx, 94, 6, 12, 24, C.r1);
  for (let y = 9; y < 30; y += 4) hline(ctx, 94, 105, y, C.r0);
  rect(ctx, 92, 3, 16, 4, C.ink);
  rect(ctx, 93, 4, 14, 2, C.s3);

  // Roof face: shingle courses widen toward the eave for a slight perspective.
  for (let y = roofTop; y <= eave; y++) {
    const t = (y - roofTop) / (eave - roofTop);
    const left = Math.round(15 - 10 * t), right = Math.round(113 + 10 * t);
    hline(ctx, left, right, y, C.ink);
    const course = Math.floor((y - roofTop) / 5), inCourse = (y - roofTop) % 5;
    for (let x = left + 1; x < right; x++) {
      const joint = (x + course * 4) % 8 === 0;
      let color = inCourse === 4 ? C.r1 : inCourse === 0 ? C.r3 : C.r2;
      if (joint && inCourse < 4) color = C.r1;
      if (inCourse === 1 && (x + course * 4) % 8 === 1) color = C.r4;
      dot(ctx, x, y, color);
    }
  }
  rect(ctx, 13, roofTop - 3, 102, 4, C.ink);
  rect(ctx, 14, roofTop - 2, 100, 2, C.r1);
  hline(ctx, 14, 113, roofTop - 2, C.r3);
  hline(ctx, 4, 124, eave + 1, C.ink);
  hline(ctx, 5, 123, eave, C.r0);

  // A round attic window with the town's star.
  blob(ctx, 64, 34, 7, 7, C.ink);
  blob(ctx, 64, 34, 6, 6, C.w3);
  blob(ctx, 64, 34, 4.5, 4.5, C.b2);
  stamp(ctx, ['..y..', '.yyy.', 'yyyyy', '.y.y.'], {y: C.y2}, 62, 32);

  // Front wall with timber posts.
  rect(ctx, 11, eave + 2, 110, wallBottom - eave - 1, C.ink);
  rect(ctx, 12, eave + 2, 108, wallBottom - eave - 2, C.paper);
  for (let y = eave + 4; y < wallBottom - 3; y += 3) {
    for (let x = 14 + (y % 6 === 0 ? 0 : 5); x < 118; x += 11) hline(ctx, x, x + 2, y, C.paper2);
  }
  for (const x of [12, 50, 78, 117]) { rect(ctx, x, eave + 2, 3, wallBottom - eave - 2, C.w1); vline(ctx, x, eave + 2, wallBottom - 1, C.w2); }
  rect(ctx, 12, wallBottom - 4, 108, 4, C.s2);
  hline(ctx, 12, 119, wallBottom - 4, C.s3);
  for (let x = 16; x < 118; x += 8) vline(ctx, x, wallBottom - 3, wallBottom - 1, C.s1);

  // Striped awning under the eave.
  for (let x = 8; x < 122; x++) {
    const stripe = Math.floor((x - 8) / 6) % 2;
    for (let y = eave + 2; y < eave + 9; y++) dot(ctx, x, y, stripe ? C.paper : C.t1);
    const scallop = (x - 8) % 6;
    if (scallop > 0 && scallop < 5) dot(ctx, x, eave + 9, stripe ? C.paper2 : C.t0);
  }
  hline(ctx, 8, 121, eave + 2, C.t0);
  hline(ctx, 8, 121, eave + 3, C.t2);

  // Windows with jars on the sill.
  for (const [x, w] of [[22, 22], [84, 24]]) {
    const y = eave + 11, h = 15;
    rect(ctx, x - 1, y - 1, w + 2, h + 2, C.ink);
    rect(ctx, x, y, w, h, C.w2);
    rect(ctx, x + 1, y + 1, w - 2, h - 3, C.b3);
    for (let i = 0; i < 4; i++) dot(ctx, x + 3 + i, y + 5 - i, C.b4);
    rect(ctx, x + 1, y + h - 7, w - 2, 5, C.b2);
    for (let jx = x + 3; jx < x + w - 3; jx += 5) { rect(ctx, jx, y + h - 6, 3, 4, C.y1); hline(ctx, jx, jx + 2, y + h - 7, C.r2); }
    vline(ctx, x + w / 2, y + 1, y + h - 3, C.w3);
    hline(ctx, x + 1, x + w - 2, y + 6, C.w3);
    rect(ctx, x - 2, y + h - 1, w + 4, 2, C.w3);
    hline(ctx, x - 2, x + w + 1, y + h + 1, C.ink);
  }
  // Flower box under the right window.
  rect(ctx, 85, eave + 28, 22, 4, C.w1);
  for (let x = 86; x < 106; x += 3) { dot(ctx, x, eave + 27, C.g3); dot(ctx, x + 1, eave + 26, C.p1); }

  // Door, lantern and porch step.
  rect(ctx, 55, eave + 10, 18, wallBottom - eave - 10, C.ink);
  rect(ctx, 56, eave + 11, 16, wallBottom - eave - 11, C.w2);
  rect(ctx, 58, eave + 13, 12, 7, C.b3);
  dot(ctx, 59, eave + 14, C.b4); dot(ctx, 60, eave + 14, C.b4);
  rect(ctx, 58, eave + 22, 5, 9, C.w1); rect(ctx, 65, eave + 22, 5, 9, C.w1);
  dot(ctx, 69, eave + 21, C.y1);
  rect(ctx, 76, eave + 12, 1, 3, C.ink);
  stamp(ctx, ['.ooo.', 'oyyyo', 'oYyYo', '.ooo.'], {o: C.ink, y: C.y2, Y: C.y1}, 74, eave + 15);
  rect(ctx, 50, wallBottom, 28, 4, C.ink);
  rect(ctx, 51, wallBottom, 26, 3, C.w3);
  hline(ctx, 51, 76, wallBottom, C.w4);

  // Hanging star sign at the corner.
  vline(ctx, 120, eave + 10, eave + 12, C.ink);
  stamp(ctx, ['.ooooo.', 'obbybbo', 'obyyybo', 'oyyyyyo', 'obybybo', '.ooooo.'], {o: C.ink, b: C.t1, y: C.y2}, 117, eave + 13);

  // Shop name board on the roof.
  rect(ctx, 39, 46, 50, 17, C.ink);
  rect(ctx, 40, 47, 48, 15, C.w2);
  rect(ctx, 41, 48, 46, 13, C.t0);
  hline(ctx, 41, 86, 48, C.t1);
  if (label) ctx.drawImage(label, 64 - Math.floor(label.width / 2), 49);
}

// The shop name is rendered with the pixel font and snapped to whole pixels.
function shopLabel() {
  const text = '杂货店';
  const probe = canvas(64, 16);
  probe.font = '12px "Town Pixel"';
  const width = Math.min(44, Math.ceil(probe.measureText(text).width));
  const ctx = canvas(width, 12);
  ctx.font = '12px "Town Pixel"';
  ctx.textBaseline = 'top';
  ctx.fillStyle = C.y2;
  ctx.fillText(text, 0, 0);
  const image = ctx.getImageData(0, 0, width, 12);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0;
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

// Goods share their pixel sprites between the world shelf and the tidying panel.
const GOODS = {
  jar: ['.ooo.', 'orrro', 'oyyyo', 'owwwo', 'oyyyo', '.ooo.'],
  apple: ['..g.', '.oo.', 'orro', 'oRro', '.oo.'],
  loaf: ['.oooo.', 'owbwbo', 'obbbbo', 'oddddo', '.oooo.'],
  can: ['oooo', 'otto', 'owwo', 'otto', 'oooo']
};
const GOOD_KEYS = {o: C.ink, r: C.r2, R: C.r1, y: C.y1, w: C.white, g: C.g3, b: C.w3, d: C.w2, s: C.s3, t: C.t1};

function good(ctx, kind, x, y, tipped = false) {
  const rows = GOODS[kind];
  if (!tipped) return stamp(ctx, rows, GOOD_KEYS, x, y - rows.length);
  // Lying on its side: transpose rows into columns.
  const width = Math.max(...rows.map(r => r.length));
  const turned = Array.from({length: width}, (_, i) => rows.map(r => r[i] ?? '.').reverse().join(''));
  stamp(ctx, turned, GOOD_KEYS, x, y - turned.length);
}

// The low produce stall under the shop window. Variant 0 is untidy, 1 is tidied.
function shelf(ctx, tidy) {
  shadow(ctx, 12, 16, 11, 1.2);
  rect(ctx, 1, 0, 2, 17, C.ink);
  rect(ctx, 21, 0, 2, 17, C.ink);
  vline(ctx, 2, 1, 15, C.w2);
  vline(ctx, 21, 1, 15, C.w2);
  for (const y of [7, 14]) { rect(ctx, 0, y, 24, 3, C.ink); hline(ctx, 1, 22, y + 1, C.w4); }
  rect(ctx, 3, 10, 18, 4, C.w1);
  if (tidy) {
    good(ctx, 'jar', 4, 7); good(ctx, 'jar', 9, 7);
    good(ctx, 'apple', 14, 7); good(ctx, 'apple', 17, 7);
    good(ctx, 'loaf', 3, 14); good(ctx, 'can', 10, 14); good(ctx, 'can', 14, 14); good(ctx, 'can', 18, 14);
  } else {
    good(ctx, 'jar', 4, 7); good(ctx, 'jar', 10, 7, true);
    good(ctx, 'apple', 17, 7);
    good(ctx, 'loaf', 4, 14, true); good(ctx, 'can', 15, 14);
    good(ctx, 'apple', 8, 17); good(ctx, 'can', 18, 17, true);
  }
}

// Large goods for the tidy panel, resting on the canvas bottom. Tipped goods lie on their side.
export function goodsIcon(kind, tipped = false) {
  const ctx = canvas(12, 10);
  if (kind === 'apples') {
    if (tipped) { good(ctx, 'apple', 1, 10); good(ctx, 'apple', 4, 10); good(ctx, 'apple', 8, 10); }
    else { good(ctx, 'apple', 2, 10); good(ctx, 'apple', 7, 10); good(ctx, 'apple', 4, 6); }
    return ctx.canvas;
  }
  const rows = GOODS[kind];
  const width = tipped ? rows.length : Math.max(...rows.map(r => r.length));
  good(ctx, kind, Math.floor((12 - width) / 2), 10, tipped);
  return ctx.canvas;
}

// Plants are painted natively at RES texels per unit; the rest are drawn at one
// texel per unit and doubled with Scale2x. `size` is in map units.
export const scenery = {
  pine: {size: [26, 42], paint: foliage.pine, variants: 3},
  oak: {size: [32, 38], paint: foliage.oak, variants: 3},
  bush: {size: [24, 14], paint: foliage.bush, variants: 3},
  stones: {size: [18, 12], paint: foliage.stones, variants: 3},
  flowers: {size: [20, 13], paint: foliage.flowers, variants: 3},
  reeds: {size: [15, 13], paint: foliage.reeds},
  shop: {size: [128, 104], draw: ctx => shop(ctx, null), after: shopSign},
  fence: {size: [0, 15], draw: fence},
  garden: {size: [50, 24], draw: garden},
  crate: {size: [16, 16], draw: crate, variants: 2},
  barrel: {size: [14, 16], draw: barrel},
  board: {size: [24, 24], draw: notice},
  sign: {size: [16, 16], draw: signpost},
  shelf: {size: [24, 18], draw: shelf}
};

// Returns a canvas at RES texels per map unit.
export function propTexture(kind, variant = 0) {
  const {size, draw, paint, after, variants = 1} = scenery[kind];
  const pick = kind === 'fence' || kind === 'shelf' ? variant : variant % variants;
  if (paint) return paint(pick);
  const ctx = canvas(kind === 'fence' ? variant * 12 + 4 : size[0], size[1]);
  draw(ctx, pick);
  const texture = RES === 2 ? upscale(ctx.canvas) : ctx.canvas;
  after?.(texture.getContext('2d'));
  return texture;
}

// Lettering is doubled without Scale2x, which would bend the glyph strokes.
function shopSign(ctx) {
  const label = shopLabel();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(label, (64 - Math.floor(label.width / 2)) * RES, 49 * RES, label.width * RES, label.height * RES);
}
