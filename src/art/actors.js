import { C } from './palette.js';
import { blob, canvas, sprite, upscale } from './pixel.js';
import { FIGURE, paintClerk, paintKeeper } from './figure.js';

// Built-in characters are 32×48 sprites: two texels per map unit, feet on row 45.
export const FRAME = FIGURE;
const directions = ['down', 'left', 'right', 'up'];
const SHADOW = 'rgba(43,37,53,.3)';

function withShadow(raster) {
  return raster.toCanvas(ctx => blob(ctx, 16, 45.6, 8, 1.9, SHADOW));
}

// Sheet layout: one row per direction (down, left, right, up), idle then four walk frames.
export function clerkSheet(scale = 1) {
  const sheet = canvas(FRAME.width * 5, FRAME.height * 4);
  directions.forEach((direction, row) => {
    for (let step = 0; step < 5; step++) {
      sheet.drawImage(withShadow(paintClerk(direction, step)), step * FRAME.width, row * FRAME.height);
    }
  });
  if (scale === 1) return sheet.canvas;
  const big = canvas(sheet.canvas.width * scale, sheet.canvas.height * scale);
  big.drawImage(sheet.canvas, 0, 0, big.canvas.width, big.canvas.height);
  return big.canvas;
}

export function keeperTexture() {
  return withShadow(paintKeeper());
}

// Dialogue portraits crop the head and shoulders of the front-facing sprite.
export function drawPortrait(target, role) {
  target.width = target.height = 24;
  const ctx = target.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const source = role === 'keeper' ? paintKeeper().toCanvas() : paintClerk('down', 0).toCanvas();
  ctx.fillStyle = role === 'keeper' ? C.v1 : C.t2;
  ctx.fillRect(0, 0, 24, 24);
  ctx.fillStyle = role === 'keeper' ? '#8c78b0' : C.t3;
  ctx.fillRect(0, 15, 24, 9);
  ctx.drawImage(source, 4, 1, 24, 24, 0, 1, 24, 24);
}

export async function loadPlayerArt(config, source = 'assets/player.json') {
  const {frameWidth, frameHeight, stridePixels, pixelsPerUnit = 1} = config;
  if (![frameWidth, frameHeight].every(n => Number.isInteger(n) && n > 0) ||
      ![stridePixels, pixelsPerUnit].every(n => Number.isFinite(n) && n > 0)) {
    throw new Error(source + ': invalid frame dimensions, stridePixels or pixelsPerUnit');
  }
  let sheet;
  if (config.image) {
    sheet = new Image();
    sheet.src = config.image;
    await sheet.decode();
    if (config.finish) sheet = finishSheet(sheet, frameWidth, frameHeight, pixelsPerUnit);
  } else {
    const scale = frameWidth / FRAME.width;
    if (!Number.isInteger(scale) || frameHeight !== FRAME.height * scale) {
      throw new Error(source + ': the built-in sprite needs frames of 32×48 or a whole multiple');
    }
    sheet = clerkSheet(scale);
  }
  const frameCount = Math.floor(sheet.width / frameWidth) * Math.floor(sheet.height / frameHeight);
  const validFrame = n => Number.isInteger(n) && n >= 0 && n < frameCount;
  for (const direction of directions) {
    const pose = config.directions?.[direction];
    if (!validFrame(pose?.idle) || !Array.isArray(pose.walk) || !pose.walk.length || !pose.walk.every(validFrame)) {
      throw new Error(source + ': invalid frames for ' + direction);
    }
  }
  return {...config, sheet, pixelsPerUnit};
}

// Painted sheets get the same finish as the drawn sprites: hard alpha edges,
// a dark outline tinted by the colour it borders, and a ground shadow.
const INK = [43, 37, 53];
function finishSheet(image, frameWidth, frameHeight, pixelsPerUnit) {
  const {width, height} = image;
  const ctx = canvas(width, height);
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height);
  const px = data.data;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3] >= 112 ? 1 : 0;
  const out = new Uint8ClampedArray(px.length);
  const sameFrame = (x, y, nx, ny) => Math.floor(x / frameWidth) === Math.floor(nx / frameWidth) &&
    Math.floor(y / frameHeight) === Math.floor(ny / frameHeight);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, o = i * 4;
      if (solid[i]) {
        out.set(px.subarray(o, o + 3), o);
        out[o + 3] = 255;
        continue;
      }
      let r = 0, g = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || !sameFrame(x, y, nx, ny)) continue;
        const j = ny * width + nx;
        if (!solid[j]) continue;
        r += px[j * 4]; g += px[j * 4 + 1]; b += px[j * 4 + 2]; n++;
      }
      if (!n) continue;
      out[o] = INK[0] * .72 + r / n * .28;
      out[o + 1] = INK[1] * .72 + g / n * .28;
      out[o + 2] = INK[2] * .72 + b / n * .28;
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(new ImageData(out, width, height), 0, 0);
  ctx.globalCompositeOperation = 'destination-over';
  const unit = pixelsPerUnit;
  for (let y = 0; y < height; y += frameHeight) {
    for (let x = 0; x < width; x += frameWidth) {
      blob(ctx, x + frameWidth / 2, y + frameHeight - unit * .8, unit * 4.2, unit * .95, SHADOW);
    }
  }
  return ctx.canvas;
}

// Speech and alert bubbles are drawn at one unit per pixel and doubled with Scale2x.
export function talkBubble() {
  return upscale(sprite([
    '..ooooooo..',
    '.owwwwwwwo.',
    'owwwwwwwwwo',
    'owiwwiwwiwo',
    'owwwwwwwwwo',
    '.owwwwwwwo.',
    '..oowoooo..',
    '....oo.....'
  ], {o: C.ink, w: C.white, i: C.ink2}));
}

export function alertBubble() {
  return upscale(sprite([
    '..ooooo..',
    '.owwwwwo.',
    'owwwrwwwo',
    'owwwrwwwo',
    'owwwrwwwo',
    'owwwwwwwo',
    'owwwrwwwo',
    '.owwwwwo.',
    '..oowoo..',
    '....o....'
  ], {o: C.ink, w: C.white, r: C.r2}));
}
