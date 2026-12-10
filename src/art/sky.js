import { ART_SCALE, ellipse, gradient, path, surface } from './illustration.js';

// Multiplied over the whole view. The top of the screen is the north sky edge.
const tints = {
  morning: {top: '#fff1dc', bottom: '#fffaf1', edge: '#f4ead6'},
  noon: {top: '#ffffff', bottom: '#fffdf6', edge: '#f7f3e6'},
  afternoon: {top: '#ffdcae', bottom: '#ffe9c6', edge: '#e9c79c'},
  dusk: {top: '#9c7fb4', bottom: '#f2b48c', edge: '#7a5c86'},
  night: {top: '#26315f', bottom: '#3c4d85', edge: '#151b3a'}
};

export function tintTexture(period) {
  const {top, bottom, edge} = tints[period];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 128, [[0, top], [.62, bottom], [1, bottom]]);
  ctx.fillRect(0, 0, 128, 128);
  const vignette = ctx.createRadialGradient(64, 70, 34, 64, 70, 96);
  vignette.addColorStop(0, '#ffffff');
  vignette.addColorStop(1, edge);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

// Added on top of the tint, so lit windows stay warm after dark.
export function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,200,120,.7)');
  light.addColorStop(.35, 'rgba(255,170,90,.3)');
  light.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

export function windowLight(width, height) {
  const ctx = surface(width, height);
  path(ctx, `M0 ${height} V2 Q0 0 2 0 H${width - 2} Q${width} 0 ${width} 2 V${height} Z`,
    gradient(ctx, 0, 0, 0, height, [[0, '#b8823e'], [.55, '#a8662a'], [1, '#6a3c18']]));
  return ctx.canvas;
}

// The bright head of the meteor and the bloom beyond the northern treeline.
export function meteorHead() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const core = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(.18, '#fff4c4');
  core.addColorStop(.42, 'rgba(255,190,96,.62)');
  core.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

export function horizonBloom() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.scale(1, .5);
  const bloom = ctx.createRadialGradient(64, 0, 0, 64, 0, 64);
  bloom.addColorStop(0, 'rgba(255,246,214,1)');
  bloom.addColorStop(.25, 'rgba(255,196,120,.75)');
  bloom.addColorStop(.6, 'rgba(240,120,80,.28)');
  bloom.addColorStop(1, 'rgba(200,90,90,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

// A small exclamation bubble in the same style as the talk bubble.
export function alertBubble() {
  const ctx = surface(11, 13, ART_SCALE);
  const bubble = 'M5.5 .8 Q10.2 .8 10.2 5.2 Q10.2 9 6.9 9.4 L5.5 11.8 L4.1 9.4 Q.8 9 .8 5.2 Q.8 .8 5.5 .8Z';
  ctx.save();
  ctx.translate(.3, .5);
  path(ctx, bubble, 'rgba(49,72,62,.2)');
  ctx.restore();
  path(ctx, bubble, '#fffae5', '#a2643f', .5);
  path(ctx, 'M5.5 2.7 L5.5 5.9', null, '#c0592e', 1.5);
  ellipse(ctx, 5.5, 7.6, .8, .8, '#c0592e');
  return ctx.canvas;
}
