import { ART_SCALE, ellipse, gradient, path, surface } from './illustration.js';

const WIDTH = 20;
const HEIGHT = 26;
const WALK_FRAMES = 8;
const directions = ['down', 'left', 'right', 'up'];

const traveler = {
  outline: '#30484c', coatLight: '#82bdb7', coat: '#438b90', coatDark: '#35666f',
  hairLight: '#946b52', hair: '#664a44', hairDark: '#423c42',
  skinLight: '#ffe2b8', skin: '#e9b08c', blush: '#d79483'
};
const shopkeeper = {
  outline: '#50484e', coatLight: '#dc9b94', coat: '#af797e', coatDark: '#845d6c',
  hairLight: '#eee4cf', hair: '#abaaa2', hairDark: '#737b7a',
  skinLight: '#f8dbba', skin: '#ddb295', blush: '#c49385'
};

function bootAndLeg(ctx, x, toeX, lift, profile, far) {
  const sole = 24.75 - lift;
  const legColor = far ? '#465064' : '#516376';
  const bootColor = far ? '#644d50' : '#855f50';
  path(ctx, `M${x-1.4} 18 Q${x} 17.45 ${x+1.38} 18.3 L${toeX+1.02} ${sole-2.05}
    Q${toeX} ${sole-1.55} ${toeX-1.14} ${sole-2.03} Z`, legColor, '#3a4854', .30);
  ctx.save();
  ctx.translate(toeX, sole);
  path(ctx, profile
    ? 'M-1.12-2.85 Q-.15-3.05 .76-2.66 L.87-1.57 Q2.63-1.1 2.48-.38 Q2.05.23-1.22-.03 Q-1.63-1.2-1.12-2.85Z'
    : 'M-1.04-2.9 Q-.22-3.08 .92-2.69 L1.18-1.39 Q2.04-.02 .62.18 Q-1.39.43-1.48-.53Z',
  bootColor, '#493f43', .32);
  path(ctx, 'M-.93-2.15 Q-.1-1.89 .84-2.03', null, '#d2a080', .32);
  ctx.restore();
}

function arm(ctx, x, y, tilt, colors, far) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  path(ctx, 'M-.85 2.95 Q-.68 2.7 .39 2.89 L.91 4.37 Q.77 5.18-.18 5.1 Q-.96 5.02-1.01 4.34Z',
    colors.skin, colors.outline, .32);
  path(ctx, 'M-.32.02 Q.61-.26 1.01.82 Q1.35 2.2.92 3.64 Q-.1 4.05-1.42 3.53 L-1.17.97Z',
    far ? colors.coatDark : colors.coat, colors.outline, .38);
  path(ctx, 'M-1.18 3.31 Q-.23 3.66 .92 3.38', null, colors.coatLight, .42);
  ctx.restore();
}

function satchel(ctx, x, y) {
  ctx.save();
  ctx.translate(x,y);
  path(ctx, 'M.2.5 Q2.62-.49 4.93.1 L5.07 2.98 Q4.59 3.81 1.01 4.1 Q.31 4.12.21 3.53Z',
    '#a86d49', '#654c43', .37);
  path(ctx, 'M-.02.29 Q2.47-.47 4.89-.03 L4.64 1.67 Q2.9 2.36.48 2.35Z',
    '#c68d55', '#755744', .28);
  ellipse(ctx, 2.97, 1.79, .35, .32, '#f5ce83');
  ctx.restore();
}

function torso(ctx, colors, keeper, facing) {
  const back = facing === 'up', side = facing === 'right';
  const cloth = gradient(ctx,5,12.2,14.4,19.8,
    [[0,colors.coatLight],[.53,colors.coat],[1,colors.coatDark]]);
  path(ctx, 'M7.76 11.8 Q9.68 11.12 12.26 11.87 Q14.2 12.35 14.48 14.39 L14.95 19.48 Q13.85 20.39 10.19 20.47 Q6.69 20.61 5.13 19.56 L5.86 14.07 Q6.06 12.62 7.76 11.8Z',
    cloth, colors.outline, .48);
  if (keeper) {
    path(ctx, 'M7.28 12.53 L8.19 12.35 L8.79 15.1 Q10.17 15.48 11.7 15.03 L12.18 12.38 L13.13 12.65 L13.01 16.29 L14.21 20.12 Q10.03 21.28 6.16 20.16 L7.77 16.23Z',
      '#73596a', '#665668', .31);
    path(ctx, 'M8.53 17.48 Q10.16 17.81 11.93 17.36 L11.64 18.87 Q9.59 19.61 8.55 18.69Z', '#9b7885');
    path(ctx, 'M7.99 13.05 Q9.09 12.87 10.08 14.16 Q11.15 12.98 12.52 12.82 L11.57 12.03 L8.43 11.92Z', '#fbecd0');
  } else {
    path(ctx, 'M5.67 18.76 Q9.93 19.64 14.49 18.67', null, '#bfceaf', .38);
    if (back) {
      path(ctx, 'M7.03 13.22 Q6.22 15.85 7.15 18.19 M12.48 13 Q13.66 15.68 12.9 18.13', null, '#795f4c', .79);
      satchel(ctx,7.5,14.4);
    } else {
      path(ctx, side ? 'M12.08 12.78 Q10.81 15.41 7.08 17.44' : 'M13.17 12.65 Q11.23 15.42 6.82 17.81',
        null, '#694d44', .92);
      satchel(ctx,5.06,16.66);
    }
    path(ctx, back
      ? 'M6.89 12.04 Q9.76 12.76 13.23 11.92 L13.88 12.72 Q11.29 14.26 7.09 13.69 L5.58 15.12 L5.74 13.38Z'
      : 'M6.91 11.62 Q10.04 13.28 13.21 11.53 L13.28 12.92 Q11.9 13.8 9.72 13.86 L9.14 15.67 L8.04 15.02 L8.08 13.54 L6.57 12.99Z',
    '#ecb45e', '#9a7250', .31);
    path(ctx, 'M7.32 12.1 Q10.02 13.07 12.76 12.07', null, '#ffe2a3', .37);
  }
}

// The same head and coat are painted at the same coordinates in every pose.
function head(ctx, c, keeper, facing) {
  const side = facing === 'right', back = facing === 'up';
  const hair = gradient(ctx,6,2,13.3,11.4,[[0,c.hairLight],[.36,c.hair],[1,c.hairDark]]);
  const skin = gradient(ctx,8.2,6.2,13.6,12.2,[[0,c.skinLight],[.68,c.skinLight],[1,c.skin]]);
  path(ctx, 'M4.35 8.01 Q3.83 3.13 8.8 2.27 Q14.5 1.52 15.89 6.91 Q16.09 9.48 14.74 11.07 L15.02 11.85 Q13.89 11.69 13.4 12.33 Q11.77 13.04 8.82 12.87 Q6.35 13.13 5.56 11.68 L4.61 11.95 L4.88 10.53 Q3.95 9.84 4.35 8.01Z',
    hair, c.hairDark, .38);
  if (!back) {
    path(ctx, side
      ? 'M8.2 6.56 Q10.89 4.61 14.59 6.49 Q15.32 7.19 15.29 8.48 L16.08 9.28 Q16.18 9.63 15.43 9.86 Q15.36 11.73 13.28 12.28 Q10.57 12.92 8.7 11.21 Q7.18 10.31 7.89 8.21Z'
      : 'M5.92 7.07 Q6.54 4.64 10.36 4.68 Q14.36 4.8 14.87 7.46 L14.57 9.65 Q14.48 11.82 11.52 12.56 Q8.49 13.11 6.63 10.94 Q5.96 10.01 5.9 8.73Z',
    skin, '#a77c6c', .28);
    ellipse(ctx,side ? 8.52 : 5.87,9.14,.8,1.02,c.skin);
    if (!side) ellipse(ctx,14.57,9.14,.64,.88,c.skin);
    if (keeper) {
      path(ctx,'M5.43 8.74 Q5.45 6.85 6.38 5.74 Q8.06 5.02 11.02 4.91 Q12.67 5.35 14.7 7.54 Q12.16 7.28 11.5 6.55 Q9.57 7.7 7.38 7.67 Q6.9 8.36 6.81 9.38Z',hair);
    } else {
      path(ctx,side
        ? 'M4.81 6.94 Q6.58 4.25 9.81 4.72 Q13.15 4.39 15.1 6.59 Q13.9 6.96 13.09 6.59 Q12.35 7.8 11.22 8.09 L11.31 7.11 Q10.02 8.32 9.14 8.53 L8.71 10.13 Q7.64 9.77 7.56 8.67 Q5.91 8.65 4.81 6.94Z'
        : 'M4.95 7.3 Q5.47 4.53 8.76 4.16 Q13.49 3.63 15.27 7.33 Q14.04 7.27 13.44 6.71 L13.63 7.64 Q11.23 7.29 10.51 6.47 Q9.64 7.76 7.96 8.06 L8.22 7.12 Q7.05 8.45 6.24 8.79 L6.27 9.63 Q5.18 9.13 4.95 7.3Z',hair);
    }
    const eyes = side ? [13.64] : [8.28,12.42];
    for (const x of eyes) {
      path(ctx,`M${x-.56} 8.28 q.63-.35 1.12-.03`,null,c.hairDark,.23);
      ellipse(ctx,x,9.11,.39,.54,'#43444a');
      ellipse(ctx,x-.08,8.95,.11,.15,'#fff9e6');
      if (keeper) {
        ctx.beginPath();
        ctx.ellipse(x,9.05,1.42,1.12,-.07,0,Math.PI*2);
        ctx.strokeStyle = '#857459';
        ctx.lineWidth = .33;
        ctx.stroke();
      }
    }
    if (keeper && !side) path(ctx,'M9.69 9 Q10.22 8.59 11.03 8.93',null,'#857459',.29);
    ellipse(ctx,side ? 12.35 : 7.43,10.15,.73,.32,c.blush);
    if (!side) ellipse(ctx,13.33,10.12,.65,.29,c.blush);
    path(ctx,side ? 'M13.35 10.93 Q14.06 11.27 14.67 10.81' : 'M9.73 11.02 Q10.56 11.65 11.44 10.94',
      null,'#9d6c61',.28);
  } else {
    path(ctx,'M6.62 8.08 Q5.92 9.8 6.73 11.08 M8.44 8.83 Q7.71 10.67 8.61 11.96 M13.94 8.15 Q14.65 9.34 13.82 10.76',
      null,c.hairLight,.3);
  }

  if (keeper) {
    // A linen kerchief, with the knot and old silver curls visible in the portrait.
    path(ctx,'M5.22 5.89 Q4.03 3.22 6.5 1.76 Q9.35.13 12.68 1.95 Q14.77 2.89 15.34 5.44 L14.28 6.74 Q10.35 4.23 6.32 7.34Z',
      gradient(ctx,6,1,14,7,[[0,'#fff2d2'],[.58,'#e8d7b7'],[1,'#c9b798']]), '#938575',.41);
    path(ctx,'M5.86 6.51 Q8.65 3.92 12.94 5.65 L14.51 6.46',null,'#b59478',.38);
    path(ctx,'M5.8 5.47 Q3.8 3.65 3.32 4.51 Q2.64 5.82 4.72 6.52 Q3.52 7.02 3.48 8.43 Q4.91 8.13 5.79 6.8Z',
      '#dfc9a7','#968775',.29);
  } else {
    const cap = gradient(ctx,5.75,1.31,13.15,7.19,[[0,'#b4d7c5'],[.4,'#74aaa5'],[1,'#437884']]);
    path(ctx,'M4.2 5.77 Q3.82 3.55 5.88 2.28 Q7.75.96 10.16 1.55 Q13.17 1.49 14.87 3.44 Q15.9 4.78 15.26 6.08 Q10.46 5.29 5.32 7.3Z',
      cap,c.outline,.46);
    path(ctx,'M5.3 5.94 Q8.82 3.74 14.93 5.14 L15.16 6.17 Q10.8 5.53 5.35 7.24Z',
      '#477682',c.outline,.29);
    if (!back) {
      path(ctx,side
        ? 'M9.32 5.96 Q13.28 4.56 16.68 5.82 Q17.96 6.62 16.53 6.86 Q13.44 6.11 10.24 6.9Z'
        : 'M5.65 6.35 Q9.8 4.58 14.93 5.72 Q16.03 6.1 15.75 6.71 Q11.13 6.06 7.47 7.17Z',
      '#5b858c',c.outline,.33);
    }
    path(ctx,'M6.12 3.21 Q7.61 1.86 9.7 2.06 M11.09 2.43 Q12.74 3.22 13.11 4.18',
      null,'#b0cbb4',.31);
    path(ctx,'M5.41 5.48 L5.98 4.59 L6.92 4.62 L6.36 5.52Z','#f0bd73');
  }
}

function paintActor(ctx, role, facing, angle = null) {
  const keeper = role === 'keeper';
  const colors = keeper ? shopkeeper : traveler;
  const side = facing === 'left' || facing === 'right';
  const swing = angle === null ? 0 : Math.sin(angle);
  const lift = angle === null ? 0 : Math.cos(angle);
  // The contact shadow stays still as each leg alternately swings and bears weight.
  ellipse(ctx,10.15,24.46,6.18,1.09,'rgba(48,69,66,.15)');
  ellipse(ctx,10.13,24.42,4.11,.66,'rgba(47,63,60,.18)');
  ctx.save();
  if (facing === 'left') {
    ctx.translate(WIDTH,0);
    ctx.scale(-1,1);
  }
  const hips = side ? [9.13,10.59] : [7.74,12.05];
  const stride = side ? 1.83 : .3;
  bootAndLeg(ctx,hips[0],hips[0]-stride*swing,Math.max(0,lift)*1.05,side,true);
  bootAndLeg(ctx,hips[1],hips[1]+stride*swing,Math.max(0,-lift)*1.05,side,false);
  if (side) arm(ctx,12.06,13.01,-.06-swing*.25,colors,true);
  else {
    arm(ctx,6.2,13.27,.21+swing*.12,colors,false);
    arm(ctx,13.72,13.27,-.20+swing*.12,colors,true);
  }
  const view = side ? 'right' : facing;
  torso(ctx,colors,keeper,view);
  if (side) arm(ctx,8.86,13.37,.1+swing*.36,colors,false);
  head(ctx,colors,keeper,view);
  ctx.restore();
}

export function actorTexture(role, facing = 'down', step = 0) {
  const ctx = surface(WIDTH,HEIGHT);
  paintActor(ctx, role, facing, step ? (step-1) * 2*Math.PI / WALK_FRAMES : null);
  return ctx.canvas;
}

function illustratedSheet(frameWidth, frameHeight, walkFrames) {
  const columns = walkFrames + 1;
  const ctx = surface(columns*frameWidth,directions.length*frameHeight,1);
  // Paint every pose in the same local raster grid before packing the atlas.
  const frame = surface(frameWidth,frameHeight,1);
  frame.scale(frameWidth/WIDTH,frameHeight/HEIGHT);
  directions.forEach((direction, row) => {
    for (let column = 0; column < columns; column++) {
      frame.clearRect(0,0,WIDTH,HEIGHT);
      const phase = column ? (column-.5) * 2*Math.PI / walkFrames : null;
      paintActor(frame,'hero',direction,phase);
      ctx.drawImage(frame.canvas,column*frameWidth,row*frameHeight);
    }
  });
  return ctx.canvas;
}

export async function loadPlayerArt(config) {
  const {frameWidth,frameHeight,stridePixels,pixelsPerUnit = 1} = config;
  if (![frameWidth,frameHeight].every(n => Number.isInteger(n) && n > 0) ||
      ![stridePixels,pixelsPerUnit].every(n => Number.isFinite(n) && n > 0)) {
    throw new Error('assets/player.json: invalid frame dimensions, stridePixels or pixelsPerUnit');
  }
  let sheet;
  if (config.image) {
    sheet = new Image();
    sheet.src = config.image;
    await sheet.decode();
  } else {
    // Existing 20×26 placeholder configurations use three atlas columns.
    const legacy = config.pixelsPerUnit === undefined && frameWidth === WIDTH && frameHeight === HEIGHT;
    sheet = illustratedSheet(frameWidth,frameHeight,legacy ? 2 : WALK_FRAMES);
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

export function talkBubble() {
  const ctx = surface(15,12,ART_SCALE);
  const bubble = 'M3.65 1.08 Q7.46.35 11.46 1.08 C13.31 1.45 14.17 2.67 14.18 4.77 Q14.45 7.97 11.32 8.66 Q8.95 9.04 7.47 8.87 L4.22 10.98 L4.67 8.74 Q.86 8.28.83 5.27 Q.62 1.98 3.65 1.08Z';
  ctx.save();
  ctx.translate(.33,.52);
  path(ctx,bubble,'rgba(49,72,62,.2)');
  ctx.restore();
  path(ctx,bubble,'#fffae5','#557872',.48);
  for (const x of [4.72,7.5,10.28]) ellipse(ctx,x,4.99,.76,.79,'#527875');
  return ctx.canvas;
}

export function drawPortrait(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(canvas.width/16,0,0,canvas.height/16,0,0);
  ctx.clearRect(0,0,16,16);
  ctx.fillStyle = gradient(ctx,0,0,16,16,[[0,'#e7ead0'],[.6,'#c9d9c3'],[1,'#a8c1b0']]);
  ctx.fillRect(0,0,16,16);
  ctx.translate(-2,-.13);
  paintActor(ctx,'keeper','down');
  ctx.restore();
}
