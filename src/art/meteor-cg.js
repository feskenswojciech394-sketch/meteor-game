// The meteor event CG: a dusk view north over the rooftops, painted smooth at
// screen resolution like the portraits, a layer apart from the pixel town.
// The plate is two layers so the fall can pass behind the treeline:
//   back  - sky, stars, clouds and the far hills;
//   front - treeline, town, the utility pole and its wires (transparent sky).
// The fall is drawn between them each frame, the flash and birds over both.
// Units are plate units on a 1920 x 1080 canvas; times are ms of CG time.

export const PLATE = {width: 1920, height: 1080};
// Where the meteor comes down, just behind the treeline left of centre.
export const IMPACT = {x: 690, y: 724};
export const TIME = {enter: 250, impact: 2900, rumble: 3450, fadeOut: 5000, end: 5600};

const ENTRY = {x: 2060, y: 40};
const BEND = {x: 1320, y: 250};
const TRAIL = .42;

function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);

function layer(scale) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PLATE.width * scale);
  canvas.height = Math.round(PLATE.height * scale);
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  return [canvas, g];
}

// A soft elliptical puff: full colour in the middle, gone at the rim.
function puff(g, x, y, rx, ry, color, alpha) {
  if (alpha <= 0 || rx <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  fill.addColorStop(0, `rgba(${color},${alpha})`);
  fill.addColorStop(.55, `rgba(${color},${alpha * .55})`);
  fill.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = fill;
  g.beginPath();
  g.arc(0, 0, rx, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function glow(g, x, y, radius, stops) {
  const fill = g.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  g.fillStyle = fill;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// ---- The plate ----

function sky(g) {
  const fill = g.createLinearGradient(0, 0, 0, 760);
  for (const [at, color] of [[0, '#0d1130'], [.24, '#202456'], [.42, '#433873'], [.58, '#80507c'],
    [.72, '#c96b6b'], [.84, '#ef925f'], [.94, '#ffbd78'], [1, '#ffd08c']]) fill.addColorStop(at, color);
  g.fillStyle = fill;
  g.fillRect(0, 0, PLATE.width, PLATE.height);
  // The sun is just down behind the hills on the right.
  glow(g, 1420, 720, 820, [[0, 'rgba(255,214,150,.5)'], [.3, 'rgba(255,160,110,.2)'], [1, 'rgba(255,140,110,0)']]);
  glow(g, 1420, 716, 220, [[0, 'rgba(255,240,200,.55)'], [1, 'rgba(255,220,170,0)']]);
}

function stars(g, rand) {
  for (let i = 0; i < 320; i++) {
    const x = rand() * PLATE.width, y = Math.pow(rand(), 1.4) * 470;
    const alpha = Math.pow(1 - y / 470, 1.6) * (.3 + rand() * .7);
    const size = rand() < .9 ? .9 + rand() * .9 : 1.8 + rand();
    g.fillStyle = `rgba(255,248,232,${alpha})`;
    g.beginPath();
    g.arc(x, y, size, 0, Math.PI * 2);
    g.fill();
    if (size > 2.2) {
      // A few bright ones get a small cross glint.
      g.fillStyle = `rgba(255,248,232,${alpha * .5})`;
      g.fillRect(x - size * 4, y - .5, size * 8, 1);
      g.fillRect(x - .5, y - size * 4, 1, size * 8);
    }
  }
}

// A stratus bank: a shadowed body, a warm underside facing the sunset, a thin lit rim.
function cloud(g, rand, {x, y, width, height, count, body, lit, light}) {
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const k = rand();
    const rx = width * (.06 + rand() * .12) * (1 - Math.abs(k - .5));
    puffs.push({x: x + (k - .5) * width, y: y + (rand() - .5) * height, rx: Math.max(rx, width * .03)});
  }
  for (const p of puffs) puff(g, p.x, p.y, p.rx, p.rx * .32, body, .55);
  for (const p of puffs) puff(g, p.x, p.y + p.rx * .12, p.rx * .82, p.rx * .14, lit, light * (.5 + rand() * .5));
}

function clouds(g, rand) {
  const banks = [
    {x: 380, y: 150, width: 820, height: 60, count: 26, body: '58,46,96', lit: '196,120,150', light: .35},
    {x: 1500, y: 230, width: 980, height: 70, count: 30, body: '66,50,104', lit: '220,130,140', light: .45},
    {x: 900, y: 360, width: 1300, height: 70, count: 38, body: '96,64,116', lit: '246,150,128', light: .55},
    {x: 260, y: 470, width: 760, height: 50, count: 22, body: '128,78,122', lit: '255,170,126', light: .6},
    {x: 1640, y: 520, width: 900, height: 46, count: 24, body: '150,86,118', lit: '255,196,140', light: .75},
    {x: 980, y: 590, width: 1500, height: 30, count: 30, body: '196,110,120', lit: '255,214,160', light: .7}
  ];
  for (const bank of banks) cloud(g, rand, bank);
}

function ridge(g, base, waves, top, bottom) {
  g.beginPath();
  g.moveTo(0, PLATE.height);
  for (let x = 0; x <= PLATE.width; x += 8) {
    let y = base;
    for (const [amp, freq, phase] of waves) y -= amp * Math.sin(x * freq + phase);
    g.lineTo(x, y);
  }
  g.lineTo(PLATE.width, PLATE.height);
  const fill = g.createLinearGradient(0, base - 80, 0, base + 40);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  g.fillStyle = fill;
  g.fill();
}

function hills(g) {
  ridge(g, 668, [[34, .0036, 1.2], [16, .0105, 2.1], [6, .031, .4]], '#8c6288', '#b9757e');
  ridge(g, 700, [[20, .0052, 3.3], [10, .016, .8], [4, .05, 2]], '#5a4374', '#734f78');
}

function treeline(g, rand) {
  g.fillStyle = '#2a2247';
  g.beginPath();
  g.moveTo(0, PLATE.height);
  g.lineTo(0, 740);
  for (let x = 0; x < PLATE.width;) {
    const r = 5 + rand() * 11;
    const top = 732 - rand() * 10 - (rand() < .12 ? 14 : 0);
    g.arc(x + r, top + r * .4, r, Math.PI, 0);
    x += r * (1.3 + rand() * .5);
  }
  g.lineTo(PLATE.width, PLATE.height);
  g.fill();
  // Fields between the trees and the town catch the last of the sky.
  const field = g.createLinearGradient(0, 742, 0, 800);
  field.addColorStop(0, '#3d2f57');
  field.addColorStop(1, '#2c2444');
  g.fillStyle = field;
  g.fillRect(0, 744, PLATE.width, PLATE.height - 744);
  g.fillStyle = 'rgba(255,170,140,.08)';
  for (let y = 750; y < 800; y += 9) g.fillRect(0, y, PLATE.width, 2);
}

// Lit windows sit in rooms: a floor at a time, now and then a pair.
function windows(g, rand, x, y, width, height, size, chance) {
  const lit = [];
  for (let wy = y + size * 1.2; wy < y + height - size * 1.5; wy += size * 3.4) {
    for (let wx = x + size * 1.2; wx < x + width - size * 2; wx += size * 3) {
      if (rand() >= chance) continue;
      const pair = rand() < .4;
      lit.push([wx, wy, size * (pair ? 2.3 : 1.1), size * 1.4]);
      if (pair) wx += size * 3;
    }
  }
  return lit;
}

// A gabled house, or now and then a flat-roofed block a little taller.
function house(g, rand, x, base, width, height, color, edge, lights, size, chance) {
  const flat = rand() < .28;
  if (flat) height *= 1.25;
  const pitch = .18 + rand() * .16;
  const roof = flat ? size * .8 : Math.min(height * .5, width * pitch);
  const top = base - height;
  const ridge = flat ? [[x, top + roof], [x, top], [x + width, top], [x + width, top + roof]]
    : [[x - 4, top + roof], [x + width * (.4 + rand() * .2), top], [x + width + 4, top + roof]];
  g.fillStyle = color;
  g.beginPath();
  for (const point of ridge) g.lineTo(...point);
  g.lineTo(x + width + 4, base);
  g.lineTo(x - 4, base);
  g.fill();
  // The roof line picks up the sky.
  g.strokeStyle = edge;
  g.lineWidth = 1.5;
  g.beginPath();
  for (const point of ridge) g.lineTo(...point);
  g.stroke();
  if (rand() < .5) {
    const cx = x + width * (.2 + rand() * .2);
    g.fillRect(cx, top + roof * .2, width * .06, roof * .7);
  }
  if (rand() < .35) {
    // A television aerial.
    const ax = x + width * (.55 + rand() * .3), ay = top + roof * .5;
    g.fillRect(ax, ay - 46, 2, 46);
    for (let i = 0; i < 3; i++) g.fillRect(ax - 14 + i * 3, ay - 44 + i * 8, 30 - i * 6, 2);
  }
  lights.push(...windows(g, rand, x, top + roof, width, height - roof, size, chance));
}

function town(g, rand) {
  const lights = [];
  for (let x = -30; x < PLATE.width;) {
    const width = 40 + rand() * 80;
    house(g, rand, x, 816, width, 26 + rand() * 46, '#2a2343', '#5f4870', lights, 4, .14);
    x += width + rand() * 40;
  }
  g.fillStyle = '#251f3e';
  g.fillRect(0, 812, PLATE.width, PLATE.height);
  for (let x = -60; x < PLATE.width;) {
    const width = 90 + rand() * 150;
    house(g, rand, x, 906, width, 50 + rand() * 90, '#211b38', '#584266', lights, 7, .1);
    x += width + rand() * 60;
  }
  g.fillStyle = '#1c1731';
  g.fillRect(0, 902, PLATE.width, PLATE.height);
  // The near row; the tall shop on the right is where she lives.
  const near = [[-40, 300, 190], [300, 260, 150], [600, 330, 170], [960, 280, 140], [1290, 220, 180], [1490, 360, 330]];
  for (const [x, width, height] of near) house(g, rand, x, PLATE.height + 40, width, height, '#181429', '#4c3a5c', lights, 11, .12);
  for (const [x, y, width, height] of lights) {
    g.fillStyle = '#ffcf86';
    g.fillRect(x, y, width, height);
  }
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, width, height] of lights) {
    glow(g, x + width / 2, y + height / 2, Math.max(width, height) * 2.2, [[0, 'rgba(255,190,110,.3)'], [1, 'rgba(255,160,90,0)']]);
  }
  g.globalCompositeOperation = 'source-over';
}

function wire(g, from, to, sag) {
  g.beginPath();
  g.moveTo(from.x, from.y);
  g.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag * 2, to.x, to.y);
  g.stroke();
}

function pole(g, x, base, top, size) {
  g.fillStyle = '#120f22';
  g.beginPath();
  g.moveTo(x - size * .55, base);
  g.lineTo(x - size * .38, top);
  g.lineTo(x + size * .38, top);
  g.lineTo(x + size * .55, base);
  g.fill();
  const arms = [[top + size * 4, size * 9], [top + size * 7.5, size * 6.5]];
  for (const [y, width] of arms) {
    g.fillRect(x - width / 2, y, width, size * .5);
    for (const dx of [-.42, -.15, .15, .42]) g.fillRect(x + width * dx - size * .2, y - size * .7, size * .4, size * .7);
  }
  // The transformer.
  g.fillRect(x + size * .4, top + size * 12, size * 1.6, size * 2.8);
  return arms.flatMap(([y, width]) => [-.42, -.15, .15, .42].map(dx => ({x: x + width * dx, y: y - size * .7})));
}

function wires(g) {
  const far = pole(g, 380, 800, 560, 6);
  const near = pole(g, 1640, PLATE.height + 20, 180, 16);
  g.strokeStyle = 'rgba(18,15,34,.9)';
  g.lineWidth = 1.6;
  near.forEach((point, i) => wire(g, far[i], point, 40 + i * 4));
  g.lineWidth = 2.2;
  near.forEach((point, i) => wire(g, point, {x: PLATE.width + 40, y: 120 + i * 30}, 18));
  g.lineWidth = 1.2;
  far.forEach((point, i) => wire(g, {x: -40, y: 640 + i * 6}, point, 10));
}

function grade(g) {
  const shade = g.createLinearGradient(0, 760, 0, PLATE.height);
  shade.addColorStop(0, 'rgba(12,9,26,0)');
  shade.addColorStop(1, 'rgba(12,9,26,.42)');
  g.fillStyle = shade;
  g.fillRect(0, 760, PLATE.width, PLATE.height - 760);
}

// Paints both layers at `scale` canvas pixels per plate unit.
export function paintPlate(scale) {
  const [back, b] = layer(scale);
  const rand = random(20261212);
  sky(b);
  stars(b, rand);
  clouds(b, rand);
  hills(b);
  const [front, f] = layer(scale);
  treeline(f, rand);
  town(f, rand);
  wires(f);
  grade(f);
  return {back, front};
}

// ---- The fall, drawn each frame in plate units ----

function along(k) {
  const u = 1 - k;
  return {
    x: u * u * ENTRY.x + 2 * u * k * BEND.x + k * k * IMPACT.x,
    y: u * u * ENTRY.y + 2 * u * k * BEND.y + k * k * IMPACT.y
  };
}

// How far along the path the head is: it gathers speed as it comes down.
function headAt(t) {
  const k = clamp((t - TIME.enter) / (TIME.impact - TIME.enter));
  return k * (.55 + .45 * k);
}

// A tapered ribbon from the head back along the path.
function ribbon(g, from, to, width, stops) {
  const steps = 28, left = [], right = [];
  for (let i = 0; i <= steps; i++) {
    const k = mix(to, from, i / steps);
    const point = along(k), ahead = along(Math.min(1, k + .002));
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) + Math.PI / 2;
    const half = width * Math.pow(1 - i / steps, 1.3) / 2;
    left.push([point.x + Math.cos(angle) * half, point.y + Math.sin(angle) * half]);
    right.push([point.x - Math.cos(angle) * half, point.y - Math.sin(angle) * half]);
  }
  const head = along(to), tail = along(from);
  const fill = g.createLinearGradient(head.x, head.y, tail.x, tail.y);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(...left[0]);
  for (const point of left) g.lineTo(...point);
  for (const point of right.reverse()) g.lineTo(...point);
  g.fill();
}

// Pieces that break away late in the fall and trail beside the main head.
const SHARDS = [[.56, 22, .6], [.64, -30, .5], [.72, 16, .4]];

function shards(g, head) {
  for (const [start, spread, size] of SHARDS) {
    if (head <= start) continue;
    const k = head - (head - start) * .08;
    const point = along(k), ahead = along(Math.min(1, k + .01));
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) + Math.PI / 2;
    const off = spread * (head - start) * 4;
    const x = point.x + Math.cos(angle) * off, y = point.y + Math.sin(angle) * off;
    const tail = along(Math.max(start, k - .08));
    const line = g.createLinearGradient(x, y, tail.x + Math.cos(angle) * off * .5, tail.y + Math.sin(angle) * off * .5);
    line.addColorStop(0, `rgba(255,236,200,${.8 * size})`);
    line.addColorStop(1, 'rgba(255,150,100,0)');
    g.strokeStyle = line;
    g.lineWidth = 3 * size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(tail.x + Math.cos(angle) * off * .5, tail.y + Math.sin(angle) * off * .5);
    g.stroke();
    glow(g, x, y, 18 * size, [[0, 'rgba(255,250,235,.9)'], [1, 'rgba(255,200,150,0)']]);
  }
}

// Smoke rising from behind the trees, lit orange from below.
function plume(g, since) {
  for (let i = 0; i < 40; i++) {
    const born = i * 55;
    const age = since - born;
    if (age <= 0) continue;
    const life = clamp(age / 2600);
    const rand = random(i + 7);
    // A column that climbs, leans with the wind and spreads at the top.
    const rise = Math.pow(life, .55);
    const x = IMPACT.x + (rand() - .5) * 30 + rise * rise * (90 + rand() * 60);
    const y = IMPACT.y - 4 - rise * (200 + rand() * 140);
    const radius = 16 + rise * rise * (80 + rand() * 50);
    const heat = clamp(1 - life * 1.4);
    const alpha = Math.min(1, age / 400) * (1 - life) * .3;
    puff(g, x, y, radius, radius * .62, '168,124,160', alpha);
    puff(g, x, y + radius * .25, radius * .8, radius * .45, '255,168,110', alpha * (.35 + heat * .9));
  }
}

// Draws the fall into `g` (already in plate units) between the two layers.
export function drawFall(g, t, reduced) {
  const head = headAt(t);
  const since = t - TIME.impact;
  g.save();
  g.globalCompositeOperation = 'lighter';
  if (t > TIME.enter && since < 0) {
    const bright = .55 + head * .6;
    const point = along(head);
    // The head lights the sky around it.
    glow(g, point.x, point.y, 520 + head * 200, [[0, `rgba(255,200,160,${.22 * bright})`], [1, 'rgba(255,170,140,0)']]);
    const from = Math.max(0, head - TRAIL);
    ribbon(g, from, head, 70 * bright, [[0, 'rgba(190,220,255,.32)'], [.4, 'rgba(255,170,140,.12)'], [1, 'rgba(255,140,120,0)']]);
    ribbon(g, from, head, 18 * bright, [[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,238,196,.95)'],
      [.4, 'rgba(255,180,110,.6)'], [.75, 'rgba(232,110,92,.22)'], [1, 'rgba(200,90,90,0)']]);
    shards(g, head);
    glow(g, point.x, point.y, 70 * bright, [[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,246,220,.9)'],
      [.5, 'rgba(255,200,150,.35)'], [1, 'rgba(255,170,120,0)']]);
    // A four-point glint that turns slowly.
    g.translate(point.x, point.y);
    g.rotate(t / 900);
    g.fillStyle = `rgba(255,250,236,${.7 * bright})`;
    const spike = 90 * bright;
    for (let i = 0; i < 2; i++) {
      g.rotate(Math.PI / 2);
      g.beginPath();
      g.moveTo(-spike, 0);
      g.lineTo(0, 2.2);
      g.lineTo(spike, 0);
      g.lineTo(0, -2.2);
      g.fill();
    }
  }
  g.restore();
  if (since < 0) return;
  g.save();
  g.globalCompositeOperation = 'lighter';
  // A dome of light swells behind the trees and settles to a glow.
  const swell = smooth(clamp(since / 500));
  const settle = .62 + .38 * Math.exp(-since / 1100);
  glow(g, IMPACT.x, IMPACT.y, 80 + swell * 640, [[0, `rgba(255,252,236,${settle})`], [.16, `rgba(255,220,150,${.85 * settle})`],
    [.45, `rgba(255,140,90,${.4 * settle})`], [1, 'rgba(240,110,90,0)']]);
  // The horizon burns along the treeline on either side.
  puff(g, IMPACT.x, IMPACT.y - 6, 120 + swell * 760, 30 + swell * 60, '255,176,112', .7 * settle);
  if (!reduced) {
    // A thin shock ring runs out across the clouds.
    const ring = clamp(since / 1300);
    if (ring < 1) {
      g.strokeStyle = `rgba(255,226,190,${.4 * (1 - ring)})`;
      g.lineWidth = 6 * (1 - ring) + 1;
      g.beginPath();
      g.ellipse(IMPACT.x, IMPACT.y, 60 + ring * 1300, 20 + ring * 420, 0, Math.PI, Math.PI * 2);
      g.stroke();
    }
  }
  g.restore();
  plume(g, since);
}

// Birds startled up from the trees, then the flash over everything.
export function drawAfter(g, t, reduced) {
  const since = t - TIME.impact;
  if (since < 0) return;
  g.save();
  g.strokeStyle = 'rgba(20,16,36,.9)';
  g.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const rand = random(i + 101);
    const age = since - 250 - i * 45;
    if (age <= 0) continue;
    const s = age / 1000;
    const x = IMPACT.x + 60 + (rand() - .4) * 200 - s * (110 + rand() * 60);
    const y = IMPACT.y - 30 - s * (120 + rand() * 70) + Math.sin(s * 3 + i) * 6;
    const span = 7 + rand() * 5, flap = Math.sin(age / 70 + i * 2) * span * .7;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - span, y - flap);
    g.quadraticCurveTo(x - span * .4, y - flap * .2, x, y);
    g.quadraticCurveTo(x + span * .4, y - flap * .2, x + span, y - flap);
    g.stroke();
  }
  g.globalCompositeOperation = 'lighter';
  const flash = (reduced ? .25 : .85) * Math.exp(-since / 240);
  g.fillStyle = `rgba(255,236,206,${flash})`;
  g.fillRect(0, 0, PLATE.width, PLATE.height);
  // The town takes on the glow for a while.
  const warm = .16 * Math.exp(-since / 1600);
  glow(g, IMPACT.x, IMPACT.y, 1400, [[0, `rgba(255,170,110,${warm})`], [1, 'rgba(255,140,100,0)']]);
  g.restore();
}

// Where the camera looks. Narrow screens see a slice of the plate, so the camera
// trails the head across the sky, then settles on the impact. Wide screens see
// it all and only push in.
export function aimAt(t) {
  const follow = mix(1300, along(headAt(t)).x, .7);
  const settle = smooth(clamp((t - TIME.impact) / 1400));
  return {x: mix(follow, IMPACT.x + 90, settle), y: 600, zoom: 1 + .07 * smooth(clamp(t / TIME.end))};
}
