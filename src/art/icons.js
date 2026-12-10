import { ellipse, gradient, path } from './illustration.js';

const ink = '#36574d';

// The same enamel landscape is used in the game header and the installed app icon.
export function drawEmblem(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(16, 16, 14.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = gradient(ctx, 6, 2, 25, 30, [[0, '#315e58'], [.64, '#1e524f'], [1, '#17403c']]);
  ctx.fillRect(0, 0, 32, 32);
  path(ctx, 'M0 24 Q7 18 12 21 Q20 25 33 16 L33 32H0Z', '#497971');
  path(ctx, 'M0 26 Q9 29 17 24T33 22V32H0Z', '#244f4a');
  path(ctx, 'M7 20 Q15 11 26 5 Q19.6 12.2 10.5 20Z', '#dfa456');
  path(ctx, 'M9 19 Q16 13 22 10 Q15.5 16 10.5 20Z', '#ffdda1');
  path(ctx, 'M10.2 15.4 Q10.8 18.6 14.2 19.7 Q11.2 20.2 9.6 24 Q9.2 21.2 6.3 20 Q8.8 19 10.2 15.4Z', '#fff0bb');
  ellipse(ctx, 7.5, 9.7, .6, .6, '#fae7b3');
  ellipse(ctx, 22.7, 18, .55, .55, '#fae7b3');
  ctx.restore();
  ctx.beginPath(); ctx.arc(16, 16, 14.5, 0, Math.PI * 2);
  ctx.lineWidth = 1; ctx.strokeStyle = '#b29b69'; ctx.stroke();
}

const drawings = {
  meteor: drawEmblem,
  pause(ctx) { path(ctx, 'M11 7.5V24.5 M21 7.5V24.5', null, ink, 3.5); },
  expand(ctx) { path(ctx, 'M6 13V6H13 M19 6H26V13 M26 19V26H19 M13 26H6V19', null, ink, 2.3); },
  close(ctx) { path(ctx, 'M8.5 8.5L23.5 23.5 M23.5 8.5L8.5 23.5', null, ink, 2.2); },
  sun(ctx) {
    ellipse(ctx, 16, 16, 6.1, 6.1, '#e5aa56');
    path(ctx, 'M16 2.8V6 M16 26V29.2 M2.8 16H6 M26 16H29.2 M6.6 6.6L9 9 M23 23L25.4 25.4 M6.6 25.4L9 23 M23 9L25.4 6.6', null, '#b4813d', 1.7);
  },
  // Period icons follow the sun across the day, then the moon.
  morning(ctx) {
    ellipse(ctx, 16, 20, 6.3, 6.3, '#efb663');
    path(ctx, 'M16 6.5V9.6 M6.2 10.6L8.4 12.8 M25.8 10.6L23.6 12.8 M3 20H6 M26 20H29', null, '#c18a45', 1.7);
    path(ctx, 'M3 25.6H29', null, '#7d9a82', 2);
  },
  noon(ctx) {
    ellipse(ctx, 16, 16, 6.6, 6.6, '#f0b04f');
    ellipse(ctx, 14.3, 14.2, 2.1, 2.1, '#ffe2a4');
    path(ctx, 'M16 2.5V6 M16 26V29.5 M2.5 16H6 M26 16H29.5 M6.4 6.4L8.9 8.9 M23.1 23.1L25.6 25.6 M6.4 25.6L8.9 23.1 M23.1 8.9L25.6 6.4', null, '#b47d34', 1.8);
  },
  afternoon(ctx) {
    ellipse(ctx, 18, 17, 6.2, 6.2, '#e69a4d');
    path(ctx, 'M18 5V7.8 M27.8 9L25.8 11 M30 17H27.2 M8.2 9L10.2 11', null, '#b0703a', 1.7);
    path(ctx, 'M2.5 26H13 M17 26H29.5', null, '#7d9a82', 2);
  },
  dusk(ctx) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 32, 22); ctx.clip();
    ellipse(ctx, 16, 22, 8, 8, '#e07a4c');
    ctx.restore();
    path(ctx, 'M3 22H29 M7 26.5H25', null, '#9c6a7a', 2);
    path(ctx, 'M22.5 4.5 L26.5 1.8', null, '#f2c674', 1.5);
    ellipse(ctx, 21.8, 5, 1.3, 1.3, '#fff0c0');
  },
  night(ctx) {
    path(ctx, 'M20.5 4.5A11.5 11.5 0 1 0 27.5 21.5A9 9 0 1 1 20.5 4.5Z', '#e9d79c', '#a48e5d', 1);
    ellipse(ctx, 7, 7.5, 1, 1, '#d8cf9f');
    ellipse(ctx, 26, 8, .9, .9, '#d8cf9f');
  },
  shelf(ctx) {
    path(ctx, 'M5 27V5 M27 27V5 M4 13H28 M4 22H28', null, '#fffbe8', 2.2);
    for (const x of [9, 14]) path(ctx, `M${x - 1.8} 13V8.5H${x + 1.8}V13`, null, '#fffbe8', 1.6);
    ellipse(ctx, 21, 19.6, 2.3, 2.1, '#fffbe8');
  },
  check(ctx) { path(ctx, 'M7 16.5L13.2 22.6L25.5 9.5', null, '#2f6b5c', 3.2); },
  next(ctx) { path(ctx, 'M7 8L15 16L7 24 M17 8L25 16L17 24', null, '#fffbe8', 2.6); },
  pin(ctx) {
    path(ctx, 'M16 29C13 24 6.5 18.5 6.5 12.7A9.5 9.5 0 1 1 25.5 12.7C25.5 18.5 19 25 16 29Z', '#387363');
    ellipse(ctx, 16, 12.5, 3.7, 3.7, '#fff4d9');
  },
  chat(ctx) {
    path(ctx, 'M6 6.5Q4 6.5 4 10V20Q4 23 7 23H10L10 28L16 23H25Q28 23 28 20V10Q28 6.5 25 6.5Z', null, '#fffbe8', 2.2);
    for (const x of [10,16,22]) ellipse(ctx, x, 15, 1.35, 1.35, '#fffbe8');
  },
  compass(ctx) {
    path(ctx, 'M16 1L24 24L16 19L8 24Z', '#fbe6a5', '#fff3cf', 1);
    path(ctx, 'M16 2L16 19L23.3 23.1Z', '#a5bfa9');
    ellipse(ctx, 16, 28.5, 1.2, 1.2, '#f3e6be');
  }
};

export function drawIcon(canvas, name = canvas.dataset.icon) {
  canvas.dataset.icon = name;
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.scale(4, 4);
  ctx.lineCap = ctx.lineJoin = 'round';
  drawings[name](ctx);
}

export function drawIcons() {
  for (const canvas of document.querySelectorAll('canvas[data-icon]')) drawIcon(canvas);
}
