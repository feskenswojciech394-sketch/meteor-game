import { C } from './palette.js';
import { canvas, rect, sprite } from './pixel.js';

// Multiplied over the whole view. The top of the screen is the northern sky edge.
const tints = {
  morning: {top: '#fff0d8', bottom: '#fffaf0', edge: '#f2e6cf'},
  noon: {top: '#ffffff', bottom: '#fffdf4', edge: '#f6f1e2'},
  afternoon: {top: '#ffd9a6', bottom: '#ffe8c2', edge: '#e6c193'},
  dusk: {top: '#9479b2', bottom: '#f0ad86', edge: '#6f527e'},
  night: {top: '#232d5c', bottom: '#384a82', edge: '#141938'}
};

export function tintTexture(period) {
  const {top, bottom, edge} = tints[period];
  const ctx = canvas(128, 128);
  const fall = ctx.createLinearGradient(0, 0, 0, 128);
  fall.addColorStop(0, top);
  fall.addColorStop(.62, bottom);
  fall.addColorStop(1, bottom);
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, 128, 128);
  const vignette = ctx.createRadialGradient(64, 70, 36, 64, 70, 96);
  vignette.addColorStop(0, '#ffffff');
  vignette.addColorStop(1, edge);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 128, 128);
  return ctx.canvas;
}

// Soft light pools are added above the tint so lamps stay warm after dark.
export function glowTexture() {
  const ctx = canvas(64, 64);
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,196,110,.75)');
  light.addColorStop(.4, 'rgba(255,160,80,.3)');
  light.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  return ctx.canvas;
}

// Lit panes: a flat warm block with a brighter upper row, in whole pixels.
export function windowLight(width, height) {
  const ctx = canvas(width, height);
  rect(ctx, 0, 0, width, height, '#9a5a22');
  rect(ctx, 0, 0, width, Math.max(1, Math.floor(height / 3)), '#b9783a');
  return ctx.canvas;
}

export function meteorHead() {
  return sprite([
    '...ooo...',
    '..oyyyo..',
    '.oyYwYyo.',
    'oyYwwwYyo',
    'oywwwwwyo',
    'oyYwwwYyo',
    '.oyYwYyo.',
    '..oyyyo..',
    '...ooo...'
  ], {o: C.r3, y: C.y1, Y: C.y2, w: C.white});
}

export function horizonBloom() {
  const ctx = canvas(128, 64);
  ctx.scale(1, .5);
  const bloom = ctx.createRadialGradient(64, 0, 0, 64, 0, 64);
  bloom.addColorStop(0, 'rgba(255,246,214,1)');
  bloom.addColorStop(.25, 'rgba(255,196,120,.75)');
  bloom.addColorStop(.6, 'rgba(240,120,80,.28)');
  bloom.addColorStop(1, 'rgba(200,90,90,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 128, 128);
  return ctx.canvas;
}

// Four-point sparkle used when the shelf is tidied.
export function sparkle() {
  return sprite(['..w..', '..y..', 'wyWyw', '..y..', '..w..'], {w: C.y2, y: C.y1, W: C.white});
}
