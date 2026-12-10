import { ellipse, gradient, path, randomStream, surface } from './illustration.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const wash = ctx.createRadialGradient(-.09, -.05, .04, 0, 0, 1);
  wash.addColorStop(0, '#294b4791');
  wash.addColorStop(.57, '#375b4c54');
  wash.addColorStop(1, '#3a625000');
  ellipse(ctx, 0, 0, 1, 1, wash);
  ctx.restore();
}

const firColours = [
  {shade:'#2b6059', body:'#44806a', leaf:'#67a07c', sun:'#99bf8b'},
  {shade:'#285a5b', body:'#39786c', leaf:'#5c9780', sun:'#8db6a0'},
  {shade:'#38665b', body:'#52866b', leaf:'#7da47b', sun:'#abc38b'}
];

function firBough(ctx, x, y, halfWidth, height, colours) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(halfWidth / 19, height / 23);
  const brush = gradient(ctx, -11, 5, 10, 22, [[0,colours.sun],[.34,colours.leaf],[.67,colours.body],[1,colours.shade]]);
  const edge = 'M0 0 C-1.4 3.5 -3.4 7.3 -6.7 10 L-5.2 9.8 Q-7.9 14.7 -12.7 16.8 L-11.3 17.1 Q-15.2 20.5 -19 20.3 Q-16.9 22.2 -11.9 21.2 L-13.4 22.7 Q-8.6 22.7 -4.7 20.7 Q-5.8 22.2 -7 23 Q-1.9 22.7 1.2 20.7 Q4 23 7.5 22.9 L6.2 21.3 Q12.4 23.1 16.2 22 L14 20.4 Q17.2 21.2 19.2 20 Q13.1 17.8 9.2 13.9 L11.5 14.4 Q4.8 9.7 2 5.1 L3.8 6.1 Q1.6 3.6 0 0 Z';
  path(ctx, edge, brush);
  path(ctx, 'M.4 4.5 Q1.8 11.2 6.8 15.9 L5.2 15.3 Q8.8 19.4 13.3 20.3 Q9.8 20.7 6.1 18.8 L7 20.3 Q2.7 19.3 .4 16.9 L1 19.6 Q-3.2 18.7 -6.5 20 Q-2.7 16.1 -1.5 12.8 Q.3 9.1 .4 4.5 Z', '#234e4829');
  path(ctx, 'M-1.5 5.1 Q-3 11 -7.5 14.8 M-4.4 13 Q-7.5 17.1 -11.2 18.5 M2 13.1 Q3.5 15.9 5.4 16.6', null, '#d7e5b17a', .6);
  ctx.restore();
}

function pine(ctx, variant) {
  const colours = firColours[variant];
  shadow(ctx, 24.5, 47.2, 18.4, 4.1);
  path(ctx, 'M20 30 Q19.7 40 19.3 46.7 L16 49.1 Q19.2 49.6 21.1 48.4 L24.2 49.6 L26.1 49.1 L24.2 46.6 L24.3 31 Z', '#765f47', '#4d5947', .7);
  path(ctx, 'M21.1 38 Q21.7 43.6 20.4 47.5', null, '#c2a072', .8);
  const lean = [-1.4, 1.8, .2][variant];
  firBough(ctx, 21.7, 20, 20.7, 25.3, colours);
  firBough(ctx, 21.5 + lean*.28, 13.2, 17, 23.8, colours);
  firBough(ctx, 21.6 + lean*.64, 7, 13, 22, colours);
  firBough(ctx, 21.5 + lean, 1.3 + variant*.4, 8.7, 18.2, colours);
}

const orchardColours = [
  ['#406f60','#65916b','#8fb079','#b5ca89','#d5dc99'],
  ['#42716a','#689679','#8eb68c','#b4cd9b','#ebd6b7'],
  ['#487864','#739869','#9cb273','#becc86','#d9d996']
];

function leafCluster(ctx, x, y, rx, ry, turn, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(rx / 10, ry / 8);
  path(ctx, 'M-9.4 1 C-11 -.3 -9.9 -3.3 -7.9 -3.9 Q-8.4 -6.8 -4.8 -6.4 Q-3 -9.2 .2 -7.4 Q3 -9 5.6 -6.7 Q8.1 -6.6 8 -4 Q11.5 -2.3 9.3 .4 Q10 3.8 7.7 4.8 Q6.5 7.9 3.6 6.9 Q.5 9.1 -2 7.2 Q-5.7 8.1 -7 5.8 Q-10.3 5.3 -9.4 1 Z', fill);
  ctx.restore();
}

function blossom(ctx, x, y, size, colour) {
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4 - Math.PI / 2;
    ellipse(ctx, x + Math.cos(angle)*size*.56, y + Math.sin(angle)*size*.49,
      size*.57, size*.32, colour, angle);
  }
  ellipse(ctx, x, y, size*.32, size*.28, '#d7a24e');
}

function oak(ctx, variant) {
  const [deep, shaded, leaf, sun, light] = orchardColours[variant];
  shadow(ctx, 24, 40.7, 19.4, 4);
  path(ctx, 'M18.5 24.5 Q19.3 32.6 19.4 37.9 Q19.3 41.3 15.3 43 Q19.3 43.5 21.3 41.8 Q23.1 43.3 26.8 43.4 Q24.5 41.2 24.5 38.5 L26.6 31.3 L31.8 27.5 L30.8 25.9 L24.6 29.4 L23.4 26.2 L21.5 27.3 L21.5 31.6 L16.4 27.9 L14.4 28.8 L19.3 33.9 Z',
    gradient(ctx, 16, 31, 26, 34, [[0,'#c7a177'],[.48,'#9b7958'],[1,'#755e48']]));
  path(ctx, 'M21.2 34.5 Q22.1 39.4 19.3 41.5 M24 32.6 Q22.8 35.6 23.4 37.7', null, '#685c46', .65);
  leafCluster(ctx, 20, 21.6, 16.2, 14.1, -.15, deep);
  leafCluster(ctx, 31.8, 22.5, 10.7, 10.5, .18, deep);
  leafCluster(ctx, 12, 21, 11.8, 10.9, -.3, shaded);
  leafCluster(ctx, 27.7, 14.5, 13.6, 12, .15, shaded);
  leafCluster(ctx, 16.6, 14, 14.1, 11.7, -.2, leaf);
  leafCluster(ctx, 30.7, 21.3, 8.9, 7.5, .26, leaf);
  leafCluster(ctx, 18.9, 8.6, 9.8, 7.3, -.14, sun);
  leafCluster(ctx, 8.8, 15.3, 6.7, 6.1, -.34, sun);
  const rng = randomStream(738 + variant);
  for (const [cx, cy, radius] of [[16.2,8.7,5],[9.5,16,4.2],[27.4,14.8,4.7],[29.4,23,3.6],[18.5,23.6,4.2]]) {
    for (let i = 0; i < 5; i++) {
      const x = cx + (rng() - .5)*radius*2;
      const y = cy + (rng() - .5)*radius;
      if (variant === 1 && i < 2) blossom(ctx,x,y,1.1,'#f5dccb');
      else ellipse(ctx,x,y,1.12,.46,i % 3 ? '#dee6a862' : light,-.56);
    }
  }
}

function woodWindow(ctx, x, width) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(width / 23, 1);
  path(ctx, 'M0 83.4 L0 66 Q0 62.2 4.1 62 L19 62 Q23 62.1 23 66 L23 83.4 Z', '#805c49', '#6a5348', .7);
  path(ctx, 'M1.8 81 L1.8 66.6 Q1.9 64 4.8 64 L18.6 64 Q21.3 64 21.3 66.9 L21.3 81 Z',
    gradient(ctx, 4, 63, 18, 82, [[0,'#c8dfcd'],[.35,'#91b9b8'],[.72,'#608e91'],[1,'#416d72']]));
  path(ctx, 'M3 72.2 L8.5 64.5 M4.4 74.4 L10.9 65.5', null, '#eff5de91', .85);
  path(ctx, 'M2 79 Q6 75 11.3 77.3 T21 75.8 L21 81.2 L2 81.2 Z', '#527d78');
  for (const [px, py, colour] of [[4,76,'#d99a67'],[7,75.5,'#eac08b'],[15.3,76.3,'#c98364'],[17.8,75.8,'#edcb95']]) {
    ellipse(ctx, px, py + 1.5, 1.45, 2.1, colour);
    ctx.fillStyle = '#907258';
    ctx.fillRect(px-.85, py-.75, 1.7, .65);
  }
  path(ctx, 'M11.5 63.7 V81.7 M1.7 72.8 H21.3', null, '#775b4a', 1.15);
  path(ctx, 'M1.4 79.7 H21.4', null, '#c49c72', .7);
  path(ctx, 'M-.8 81.8 Q10 82.1 23.5 81.7 L24.2 83.1 L-.9 83.5 Z', '#d2a57d', '#936f55', .5);
  ctx.restore();
}

function roof(ctx) {
  const roofFace = 'M3.2 48.3 Q12.6 39.5 22.5 17 Q57.7 16 103.2 16.7 Q102.7 33.9 99.5 49.3 Q49.6 51.7 3.2 48.3 Z';
  path(ctx, 'M3.3 48.2 L99.5 48.6 L125.5 40.9 L125.4 46.2 L101 54.4 Q49 55 3.6 52.9 Z', '#80584a', '#685348', .95);
  path(ctx, roofFace, gradient(ctx, 26, 12, 87, 54,
    [[0,'#efbe8d'],[.33,'#e4a178'],[.72,'#ce876d'],[1,'#b47366']]), '#9f6f58', .8);
  ctx.save();
  ctx.clip(new Path2D(roofFace));
  const rng = randomStream(1326);
  for (let row = 0; row < 7; row++) {
    const y = 16.5 + row * 5;
    for (let x = -6 + (row % 2) * 4.25; x < 109; x += 8.5) {
      ctx.save();
      ctx.translate(x, y);
      const glaze = ['#ffda9f44','#ba746238','#eeb48324','#f6c39638'][Math.floor(rng()*4)];
      path(ctx, 'M2.5 -.5 L10.8 -.4 L8.6 3.9 Q7.1 5.4 4.1 5.2 Q1.7 5.1 .3 4 Z', glaze);
      path(ctx, 'M2.5 .3 L.5 3.8 Q1.9 5.1 4.7 5.1 Q7.4 5.1 8.5 4.1', null, '#975e5165', .65);
      path(ctx, 'M2.4 3.7 Q4.3 4.6 6.5 4', null, '#ffd39b98', .64);
      ctx.restore();
    }
  }
  ctx.restore();
  path(ctx, 'M103 16.6 Q110.4 28.1 125.6 40.8 Q112.2 45.2 100.2 49.6 Q102.6 36 103 16.6 Z', '#967164', '#735f54', .85);
  path(ctx, 'M104.4 22.2 Q111.7 32.5 120.7 40.3 L103.3 46.4 Z', '#e1b990');
  path(ctx, 'M106.1 29.3 L105.8 44.3 M108.2 33.3 L111.8 42.1', null, '#a07963', .85);
  path(ctx, 'M3.4 48.6 Q42.5 51.6 99.5 49.6 L125.5 41.2', null, '#f4c28f', 1.6);
  path(ctx, 'M4 51.4 Q45 53.8 100.5 51.7 L125.3 43.3', null, '#79594b', 1.55);
  path(ctx, 'M21.6 17.3 Q57 15.2 103.5 16.5', null, '#9b6957', 2.7);
  path(ctx, 'M21.5 16.6 Q57.7 14.6 103.5 15.9', null, '#f5c89b', 1.35);

  // A round attic window echoes the star on the hanging shop sign.
  path(ctx, 'M30.5 35.1 L40.6 20.1 L50.8 29.4 L53 38 Q40.5 39.8 30.5 37.3 Z', '#b07961', '#8b6153', .7);
  path(ctx, 'M31.6 34.7 L40.5 22.5 L48.8 33.7 L49 37.6 L31.8 37.7 Z', '#f2d5a6');
  ellipse(ctx, 40.3, 32.9, 3.85, 3.65, '#936c51');
  ellipse(ctx, 40.3, 32.7, 2.95, 2.75, '#90b7b2');
  path(ctx, 'M37.4 32.7 H43.2 M40.3 30 V35.4', null, '#e6c994', .6);
  path(ctx, 'M29.2 34.8 Q35.8 29.4 40.3 20.3 Q47.2 26 51.6 34.2 L49.7 35.1 L40.5 24.3 L31.3 36.1 Z', '#aa715a', '#875e51', .65);
  path(ctx, 'M29.6 34.1 Q35.2 29.7 40.1 21.1 L47.4 28.4', null, '#f3c48b', 1);
}

function awning(ctx) {
  path(ctx, 'M11 64.3 Q51.2 68.3 100.3 65.4 L99.8 69.4 Q51.2 71.7 12.4 68 Z', '#806c5147');
  path(ctx, 'M14.8 57.5 Q55.6 59.6 98.2 57.9 L101.2 64.9 Q58.9 67.5 10.6 64.7 Z', '#579e91', '#4d736a', .65);
  for (let i = 0; i < 10; i++) {
    const topX = 15.2 + i * 8.27;
    const bottomX = 10.8 + i * 9.01;
    const sag = Math.sin((i + .5) * Math.PI / 10);
    const top = 57.6 + 1.02 * sag;
    const bottom = 64.5 + 1.45 * sag;
    const stripe = ctx.createLinearGradient(0, top, 0, bottom + 2.2);
    stripe.addColorStop(0, i % 2 ? '#f4e5bd' : '#6dad9c');
    stripe.addColorStop(.7, i % 2 ? '#f9edcf' : '#7cb9a4');
    stripe.addColorStop(1, i % 2 ? '#d7c49e' : '#5d988a');
    ctx.beginPath();
    ctx.moveTo(topX, top);
    ctx.lineTo(topX + 8.38, top);
    ctx.lineTo(bottomX + 9.14, bottom);
    ctx.quadraticCurveTo(bottomX + 8.8, bottom + 3.3, bottomX + 4.6, bottom + 3);
    ctx.quadraticCurveTo(bottomX + .6, bottom + 2.7, bottomX, bottom);
    ctx.closePath();
    ctx.fillStyle = stripe;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bottomX + .4, bottom);
    ctx.quadraticCurveTo(bottomX + 4.3, bottom + .65, bottomX + 8.8, bottom);
    ctx.strokeStyle = i % 2 ? '#ad9e80' : '#4d8a7e';
    ctx.lineWidth = .48;
    ctx.stroke();
  }
  path(ctx, 'M14.4 57.4 Q56.5 59.3 98.6 57.7', null, '#9d896a', .95);
}

function flowerPot(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale,scale);
  path(ctx, 'M-3.3 -4.1 L3.4 -4.1 L2.5 .2 Q.1 1.7 -2.4 .2 Z', '#c88462', '#9d7158', .55);
  ellipse(ctx, 0, -4.2, 3.65, 1.1, '#a66b52');
  path(ctx, 'M-.4 -3.8 Q-1.1 -7.5 -3.7 -9 M.4 -4.1 Q2.8 -7 3.5 -9.4 M.4 -4 Q.4 -8.4 -.5 -10.5', null, '#618568', .65);
  for (const [px,py,angle] of [[-2.4,-7,-.9],[2.2,-7,-.5],[.2,-8.3,.5],[-3,-9.3,.2],[3.5,-9.5,-.4]]) {
    ellipse(ctx,px,py,1.45,.62,'#82a780',angle);
  }
  blossom(ctx,-2.6,-9.2,1.35,'#f4d9ae');
  blossom(ctx,.1,-10.3,1.1,'#fae9bb');
  blossom(ctx,2.6,-8.5,1.15,'#e9aa91');
  ctx.restore();
}

function shop(ctx) {
  shadow(ctx, 66, 90.7, 61, 6.6);
  path(ctx, 'M83 23.1 L83 6.8 L94.7 6.1 L94.7 24.4 Z', '#d8ad90', '#886c5c', .85);
  path(ctx, 'M90.7 7 L94.7 6.2 V23.9 L90.6 24 Z', '#aa8874');
  path(ctx, 'M82.1 7.2 L81.7 3.6 L91.7 2.6 L96 3.7 L96.2 6.1 L91.6 7.6 Z', '#e6c4a1', '#917362', .65);
  path(ctx, 'M83.5 4.1 L91.8 3.4 L94.5 4 L91.3 4.9 Z', '#836e63');
  path(ctx, 'M83.7 11 L89.7 10.6 M88 10.8 L88 12.8 M84.3 16.1 L89.7 15.7 M91.1 14.6 L94 14', null, '#af8770', .65);

  path(ctx, 'M8.2 47 L100.4 46.7 L120.3 40.6 L120.4 83.6 L103.2 91.2 L8.2 91.2 Z', '#f2dab2', '#795e4c', .95);
  path(ctx, 'M9 51 H103 V88 H9 Z', gradient(ctx, 12, 53, 93, 90, [[0,'#e3c59d'],[.36,'#f7e3bb'],[1,'#eacaa5']]));
  path(ctx, 'M102 48.4 L120.3 41.8 L120 83.7 L102 90.4 Z', gradient(ctx, 102, 55, 121, 86, [[0,'#e1c397'],[1,'#b4937d']]));
  path(ctx, 'M106.8 82.4 L118.7 77.2 M110.2 81.2 L110.2 84.3 M113.5 76 L119.2 73.7', null, '#aa897223', .8);
  path(ctx, 'M10 50.2 L10.3 87.2 M100.5 49.8 L100.6 88.1 M118.8 44.3 L118.9 81.4', null, '#97765d', 2.4);
  path(ctx, 'M11.1 58 L11.2 83.5 M99.9 68 L100.1 84.5', null, '#ca9f79', .6);

  // The three porch steps and the cornice share the same shallow perspective.
  path(ctx, 'M7 85.5 L102.6 85.5 L120.5 79 L120.6 85.8 L103.7 93.6 L5.2 93.6 Z', '#a57e61', '#7c6854', .85);
  path(ctx, 'M6.6 86.1 L102.1 86 L119.7 79.9 L119.7 81.8 L102.2 88.3 L6.3 88.4 Z', '#e6c5a0');
  path(ctx, 'M5.7 90.5 L103.1 90.5 L120.7 83.8', null, '#dbbb94', .9);
  woodWindow(ctx,15.1,26.3);
  woodWindow(ctx,74.2,21.3);
  path(ctx, 'M49.2 86.5 L49.2 67.1 Q49.5 59.4 59.1 58.9 Q68.3 59.1 68.6 66.7 L68.6 86.5 Z', '#835e46', '#735846', .85);
  path(ctx, 'M51.2 85.4 L51.3 67.3 Q51.8 61.7 59 61.2 Q66.2 61.3 66.4 67.7 L66.4 85.5 Z', '#9ba98b');
  path(ctx, 'M53.2 75.2 L53.2 67.6 Q53.5 63.8 58.8 63.2 Q64.1 63.4 64.4 67.7 L64.4 75.2 Z', gradient(ctx, 54, 63, 64, 75, [[0,'#cee1ce'],[1,'#658f8b']]), '#617a68', .65);
  path(ctx, 'M58.9 63.5 V75.1 M53.5 69.6 H64.1', null, '#e1cfaa', .7);
  path(ctx, 'M53.8 78.4 H63.8 V83.3 H53.8 Z', '#86967e', '#c2b994', .6);
  ellipse(ctx, 64.8, 77.5, .85, 1, '#e8c375');
  roof(ctx);

  path(ctx, 'M36.1 51.8 Q37.5 49.9 40.9 49.9 L70.4 49.9 Q73.6 50.1 75 52.1 L75 56.8 Q73.1 58.3 69.5 58.3 L40.7 58.3 Q37.2 58.3 36.1 56.6 Z', '#386e68', '#cba575', 1);
  path(ctx, 'M39.7 51.5 H71.3 M39.8 56.7 H71.3', null, '#aeb99a', .39);
  ctx.fillStyle = '#fff0cc';
  ctx.font = 'bold 4.7px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MARKET',55.5,55.8);
  awning(ctx);
  flowerPot(ctx,12.1,85.8,.86);
  flowerPot(ctx,96.2,86.7,.79);

  // A brass wayfinding star hangs from the side gable.
  path(ctx, 'M105.2 55.1 Q106 51.5 110.2 51.2 Q114 51 114.1 54.1 Q114.3 56.1 112.6 56.1 M105.4 54 H115.5', null, '#655f50', .9);
  path(ctx, 'M112.6 55.1 V57.8 M115.2 54.3 V57.7', null, '#a18460', .56);
  ellipse(ctx,114,62.2,4.7,5.55,'#a67d4d');
  ellipse(ctx,113.7,61.9,3.85,4.6,'#47786e');
  path(ctx, 'M113.6 58.4 Q114 61 116.5 61.8 Q114.4 62.1 113.7 65.1 Q113.1 62.8 110.9 62 Q113 61.2 113.6 58.4 Z', '#f6d899');
  path(ctx, 'M104.7 87.3 Q108 83.7 108.7 78.9 Q109.5 74.3 113.4 72.3', null, '#759078', .6);
  for (const [x,y,turn] of [[107.3,82,-.8],[109.5,79.2,-.5],[109,76.7,.7],[112,74.1,-.4]]) {
    ellipse(ctx,x,y,1.6,.79,'#8fa781',turn);
  }
}

function fence(ctx, count) {
  const width = count * 12 + 4;
  shadow(ctx, width*.52, 12.2, width*.47, 2.1);
  for (const y of [4.5, 9.3]) {
    ctx.beginPath();
    ctx.moveTo(1, y);
    ctx.quadraticCurveTo(width * .49, y + .85, width - 1, y - .22);
    ctx.strokeStyle = '#987759';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, y - .65);
    ctx.quadraticCurveTo(width * .49, y + .2, width - 1, y - .87);
    ctx.strokeStyle = '#ddbd90';
    ctx.lineWidth = .7;
    ctx.stroke();
  }
  for (let x = 2; x < width; x += 12) {
    ctx.save();
    ctx.translate(x,0);
    path(ctx, 'M-1.55 12.7 L-1.55 3.1 L-.16 1.1 L1.5 2.9 L1.7 12.1 Q.3 13.4 -1.55 12.7 Z', '#ceaa7f', '#876d57', .57);
    path(ctx, 'M-.8 3.5 V11', null, '#f0d1a0', .6);
    ellipse(ctx,.55,5.05,.4,.4,'#776a57');
    ctx.restore();
  }
}

function garden(ctx) {
  shadow(ctx,25.6,16,23.7,8.2);
  path(ctx, 'M1.5 5.5 Q1.2 3.7 4.5 3 L46 2.6 Q48.5 2.6 48.8 5 L47.7 21.1 Q47.6 23.2 44.6 23.3 L3.7 23.5 Q1.3 23.2 1.4 20.5 Z', '#b09169', '#859574', .8);
  for (const y of [7.2,13.5,19.8]) {
    ctx.save();
    ctx.translate(0,y);
    path(ctx, 'M3.2 .4 Q20.7 -1 46 .1', null, '#886f55', 1.6);
    for (let x = 6; x <= 44; x += 7.2) {
      ellipse(ctx,x+.3,.1,2.15,1.05,'#57775b');
      ellipse(ctx,x-1,-.75,1.6,.72,'#83a678',.55);
      ellipse(ctx,x+.9,-1.15,1.8,.86,'#a2b783',-.77);
      ellipse(ctx,x-.2,-1.4,.72,.65,'#c4c78b');
    }
    ctx.restore();
  }
}

function crate(ctx) {
  shadow(ctx,8.8,13.6,6.9,2.1);
  path(ctx, 'M1.2 4 L4.7 1.2 L14.5 2 L14.6 10.9 L12.3 14.3 L1.1 13 Z', '#936c4d', '#785e48', .65);
  path(ctx, 'M2.1 4 L4.9 2.1 L13.7 2.7 L11.7 4.6 Z', '#81634b');
  for (const [x,y,fill] of [[4.9,3.1,'#e6ad68'],[7.5,3.35,'#cc8c61'],[10.3,3.46,'#edbc72'],[11.8,2.8,'#d59865']]) ellipse(ctx,x,y,1.22,1.05,fill);
  path(ctx, 'M1.4 4.4 L12 5.3 L12 13.6 L1.3 12.7 Z', '#cba274');
  path(ctx, 'M1.9 7.3 L11.5 8.1 M1.9 10.1 L11.5 11', null, '#99764f', .6);
  path(ctx, 'M2.5 5.4 L10.9 12.7', null, '#e1bb89', 1.5);
  path(ctx, 'M12.9 5.4 L13.1 11.6', null, '#b28b65', .8);
  ellipse(ctx,2.8,5.8,.37,.37,'#716452');
  ellipse(ctx,10.6,12.3,.37,.37,'#716452');
}

function barrel(ctx) {
  shadow(ctx,8.1,13.8,6.5,1.8);
  path(ctx, 'M2.7 3.1 Q.8 8.9 3.1 13.1 Q6.9 16.4 12.1 12.7 Q13.9 8 12.1 3 Z', gradient(ctx,2,4,13,10,[[0,'#e0b67e'],[.38,'#c49c69'],[1,'#957252']]), '#856d52', .74);
  path(ctx, 'M5.3 4.1 Q3.9 9.5 5.4 13.6 M9.6 4.3 Q10.8 8.7 9.5 13.9', null, '#92714e', .6);
  path(ctx, 'M2.4 5.9 Q6.6 8.6 12.6 5.7 M2.5 11 Q7.3 13.9 12.5 10.7', null, '#61766e', 1.2);
  ellipse(ctx,7.4,3.25,5.05,2.2,'#aa8a62');
  ellipse(ctx,7.1,2.95,4.48,1.66,'#ddbd87');
  path(ctx, 'M4.3 2.9 Q6.9 2.5 9.9 3.4', null, '#ab8c64', .5);
}

function notice(ctx) {
  shadow(ctx,12.9,21,10.1,2.2);
  path(ctx, 'M4.5 11.2 V21.4 M18.9 10.9 V20.9', null, '#93775a', 2);
  path(ctx, 'M2.2 5.2 L21.5 5 L21.6 16.8 L2.1 17.4 Z', '#b78e66', '#805e49', .8);
  path(ctx, 'M4.6 7.1 L10.9 6.7 L11.3 14.4 L5.1 15 Z', '#f0deb5');
  path(ctx, 'M12.7 8.5 L18.2 8.8 L17.7 13.6 L12.5 13.3 Z', '#dfc79d');
  path(ctx, 'M6.3 9.5 L9.2 9.2 M6.5 11.4 L9.8 11.1 M13.8 10.3 L16.9 10.5', null, '#ad987b', .5);
  ellipse(ctx,8.2,7.7,.47,.47,'#9e7855');
  path(ctx, 'M.5 5.8 L3.6 2.2 L20.6 1.7 L23.4 5 L21.9 6.1 L1.5 6.6 Z', '#73978a', '#627e71', .75);
  path(ctx, 'M2.7 4.1 L20.9 3.6', null, '#adc4a8', .65);
}

function sign(ctx) {
  shadow(ctx,9.5,14.5,6.9,1.7);
  path(ctx, 'M8.1 4.2 L8.8 14.9', null, '#886b50', 2.45);
  path(ctx, 'M7.85 9.3 L8.16 14.2', null, '#c59f72', .62);
  path(ctx, 'M1.25 2.8 L11.9 1.7 L15.7 4.2 L12.5 7.7 L1.6 8.4 Z', '#d9bb88', '#987c58', .7);
  path(ctx, 'M4.1 5.2 L11.5 4.6 M9.5 3.55 L11.6 4.6 L10 6.23', null, '#628375', .76);
}

function stones(ctx, variant) {
  shadow(ctx,10.2,10.8,8.2,1.75);
  path(ctx, 'M1.3 8.8 Q1.4 6.5 4.7 3.5 L8 2.3 Q9.7 1.8 11.6 4.1 L14.1 7.4 Q15 10.7 12.6 11.1 L4 11.3 Q1 11 1.3 8.8 Z',
    gradient(ctx,4,2,13,11,[[0,'#c7c9b0'],[.46,'#aab7a8'],[1,'#7a9691']]));
  path(ctx, 'M1.9 8 Q5.2 5.7 7.7 3.1 L9.4 3.4 L7.1 6.8 L4.2 8.3 Z', '#cfd0ae');
  path(ctx, 'M13.1 10.4 Q14.9 6.8 16.3 7.5 Q18.2 8.5 18.1 10.6 Q16.5 12 13.2 11.5 Z', '#93a79a');
  ellipse(ctx,5.8+variant,8.7,1.9,.69,'#a7b682',-.3);
}

function bush(ctx, variant) {
  shadow(ctx,11.8,12.6,10.2,1.75);
  leafCluster(ctx,9.5,8.2,8.6,5.2,-.19,'#629079');
  leafCluster(ctx,16.5,9.2,5.6,4.15,.11,'#669579');
  leafCluster(ctx,8.65,6.4,6.7,4.35,-.19,'#91b27d');
  leafCluster(ctx,15.9,7.8,4.75,3.2,.17,'#a0b983');
  for (const [x,y] of [[5.8,7],[11.7,5.2],[16.4,9.1]]) {
    if (variant === 1) blossom(ctx,x,y,1.2,'#f3debd');
    else {
      ellipse(ctx,x,y,.87,.8,variant === 2 ? '#e1a37c' : '#cca576');
      ellipse(ctx,x-.18,y-.25,.27,.21,'#efc599');
    }
  }
}

function reeds(ctx) {
  for (const [x,y,tip] of [[3.4,11.7,3.6],[6.1,12.2,.9],[9.1,12,3],[10.5,12.1,2],[12.5,11.5,4.8]]) {
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+.4,(y+tip)/2,x-1,tip);
    ctx.strokeStyle = '#79936e';
    ctx.lineWidth = .68;
    ctx.stroke();
    ellipse(ctx,x-1.06,tip+1,.57,1.65,'#b49569',-.19);
  }
  path(ctx, 'M5 12 Q1.9 9.3 1.4 6.9 Q4.7 9.1 5.3 11.7 M8.2 12.2 Q10.6 7.5 13.9 6.7 Q11.8 9.8 8.2 12.2', '#91a97b');
}

function flowers(ctx, variant) {
  const blooms = [[3.1,6.1,1.54],[7.3,3.7,1.66],[11.4,7.4,1.65],[15.9,4.6,1.45],[17.8,7.8,.95]];
  for (const [x,y,radius] of blooms) {
    ctx.save();
    ctx.translate(x,y);
    path(ctx, 'M.45 4.5 Q.3 2.6 0 .3', null, '#719473', .55);
    ellipse(ctx,1.3,2.9,1.12,.48,'#87aa77',-.52);
    blossom(ctx,0,0,radius,variant === 1 ? '#edbb9b' : variant === 2 ? '#f7dfb2' : '#fff0cf');
    ctx.restore();
  }
}

// Goods share one painter in the world shelf and the tidying panel.
// Each is drawn with its bottom centre at the origin.
const goods = {
  jar(ctx) {
    path(ctx, 'M-1.5 -3.4 Q-1.75 -1.5 -1.45 -.25 Q0 .3 1.45 -.25 Q1.75 -1.5 1.5 -3.4 Z', '#e3a548', '#93653a', .28);
    path(ctx, 'M-1.45 -2.35 H1.45 V-1.25 H-1.45 Z', '#f8e9c4');
    path(ctx, 'M-1.05 -3 Q-1.2 -1.6 -1 -.8', null, '#ffe2a2', .32);
    path(ctx, 'M-1.65 -4.3 H1.65 V-3.35 H-1.65 Z', '#b4563f', '#7d4a3a', .24);
  },
  apple(ctx) {
    ellipse(ctx, 0, -1.1, 1.18, 1.08, '#d0583f');
    ellipse(ctx, -.38, -1.45, .38, .3, '#f39a76');
    path(ctx, 'M0 -2.1 Q.1 -2.6 .35 -2.85', null, '#6d5038', .28);
    ellipse(ctx, .7, -2.55, .5, .24, '#7ea36c', -.5);
  },
  loaf(ctx) {
    path(ctx, 'M-2.5 0 Q-2.7 -2 0 -2.3 Q2.7 -2 2.5 0 Z', '#d39a5c', '#946139', .28);
    path(ctx, 'M-1.3 -.9 L-.8 -1.8 M0 -.9 L.5 -1.9 M1.3 -.9 L1.7 -1.6', null, '#f4cf93', .34);
  },
  can(ctx) {
    path(ctx, 'M-1.05 0 V-2.8 H1.05 V0 Z', '#4f8f84', '#38605a', .24);
    path(ctx, 'M-1.05 -2.05 H1.05 V-1 H-1.05 Z', '#f2e0b4');
    ellipse(ctx, 0, -2.8, 1.05, .32, '#a9bdb4');
  }
};

function good(ctx, kind, x, y, turn = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(scale, scale);
  goods[kind](ctx);
  ctx.restore();
}

// The produce stand under the shop window. Variant 0 is untidy, 1 is tidied.
function shelf(ctx, tidy) {
  shadow(ctx, 12, 19.1, 11.2, 1.5);
  path(ctx, 'M3 3.6 L21 3.2 L21 15.4 L3 15.7 Z', gradient(ctx, 0, 3, 0, 16, [[0, '#d3ac80'], [1, '#b98e68']]), '#86644b', .45);
  path(ctx, 'M3 6.2 L21 5.9 M3 12.2 L21 11.9', null, '#a98060', .35);
  path(ctx, 'M3 2.4 V19 M21 2 V18.7', null, '#7d5c44', 1.6);
  path(ctx, 'M2.6 3.2 V18.4', null, '#b58d67', .45);
  path(ctx, 'M1.6 2.6 L22.4 2.1', null, '#8a664c', 1.3);
  for (const y of [8.7, 15.1]) {
    path(ctx, `M1.7 ${y} L22.3 ${y - .3} L22.5 ${y + 1.45} L1.5 ${y + 1.7} Z`, '#e3bb8c', '#86644b', .4);
    path(ctx, `M2.2 ${y + .35} L21.8 ${y + .05}`, null, '#f6d8ac', .35);
  }
  ctx.save();
  ctx.translate(12, 2.5);
  ctx.rotate(tidy ? 0 : .32);
  path(ctx, 'M-.8 0 L-.8 1 M.8 0 L.8 1', null, '#6d5a49', .25);
  path(ctx, 'M-2.4 1 H2.4 V3.3 H-2.4 Z', '#386e68', '#cba575', .35);
  path(ctx, 'M-1.4 2.15 H1.4', null, '#f4e2b5', .5);
  ctx.restore();
  if (tidy) {
    good(ctx, 'jar', 5, 8.7);
    good(ctx, 'jar', 8.1, 8.65);
    for (const [x, y] of [[13.4, 8.65], [15.7, 8.6], [18, 8.55], [14.6, 7.1], [16.9, 7.05]]) good(ctx, 'apple', x, y);
    good(ctx, 'loaf', 6.4, 15.05);
    good(ctx, 'loaf', 9.6, 14.95, 0, .82);
    for (const x of [13.9, 16.3, 18.7]) good(ctx, 'can', x, 14.95);
    good(ctx, 'can', 15.1, 12.2, 0, .9);
  } else {
    good(ctx, 'jar', 5, 8.7);
    good(ctx, 'jar', 9.6, 7.5, 1.45);
    good(ctx, 'apple', 14.2, 8.6);
    good(ctx, 'apple', 19.2, 8.5);
    good(ctx, 'loaf', 7.2, 14.7, -.5);
    good(ctx, 'can', 14.8, 15);
    good(ctx, 'can', 18.9, 14, 1.55);
    good(ctx, 'apple', 6.2, 19.6);
    good(ctx, 'apple', 16.4, 19.8);
    good(ctx, 'can', 21.6, 19.6, 1.6);
  }
}

// Large single-item drawings for the tidying panel buttons.
export function goodsIcon(kind) {
  const ctx = surface(8, 8, 24);
  const scales = {jar: 1.45, apple: 2.4, loaf: 1.35, can: 1.9};
  if (kind === 'apples') {
    for (const [x, y] of [[2.5, 6.8], [5.4, 6.8], [4, 4.6]]) good(ctx, 'apple', x, y, 0, 1.25);
  } else good(ctx, kind, 4, 7.2, 0, scales[kind]);
  return ctx.canvas;
}

export const scenery = {
  pine: {size:[44,52], draw:pine},
  oak: {size:[44,45], draw:oak},
  shop: {size:[128,98], draw:shop},
  fence: {size:[0,15], draw:fence},
  garden: {size:[50,25], draw:garden},
  crate: {size:[16,16], draw:crate},
  barrel: {size:[15,16], draw:barrel},
  board: {size:[24,24], draw:notice},
  sign: {size:[17,17], draw:sign},
  stones: {size:[19,13], draw:stones},
  bush: {size:[23,15], draw:bush},
  reeds: {size:[15,13], draw:reeds},
  flowers: {size:[20,13], draw:flowers},
  shelf: {size:[24,20], draw:shelf}
};

export function propTexture(kind, variant = 0) {
  const {size, draw} = scenery[kind];
  const width = kind === 'fence' ? variant * 12 + 4 : size[0];
  const ctx = surface(width,size[1]);
  draw(ctx,variant);
  return ctx.canvas;
}
