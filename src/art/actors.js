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

export async function loadPlayerArt(config) {
  const {frameWidth, frameHeight, stridePixels, pixelsPerUnit = 1} = config;
  if (![frameWidth, frameHeight].every(n => Number.isInteger(n) && n > 0) ||
      ![stridePixels, pixelsPerUnit].every(n => Number.isFinite(n) && n > 0)) {
    throw new Error('assets/player.json: invalid frame dimensions, stridePixels or pixelsPerUnit');
  }
  let sheet;
  if (config.image) {
    sheet = new Image();
    sheet.src = config.image;
    await sheet.decode();
  } else {
    const scale = frameWidth / FRAME.width;
    if (!Number.isInteger(scale) || frameHeight !== FRAME.height * scale) {
      throw new Error('assets/player.json: the built-in sprite needs frames of 32×48 or a whole multiple');
    }
    sheet = clerkSheet(scale);
  }
  const frameCount = Math.floor(sheet.width / frameWidth) * Math.floor(sheet.height / frameHeight);
  const validFrame = n => Number.isInteger(n) && n >= 0 && n < frameCount;
  for (const direction of directions) {
    const pose = config.directions?.[direction];
    if (!validFrame(pose?.idle) || !Array.isArray(pose.walk) || !pose.walk.length || !pose.walk.every(validFrame)) {
      throw new Error('assets/player.json: invalid frames for ' + direction);
    }
  }
  return {...config, sheet, pixelsPerUnit};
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
