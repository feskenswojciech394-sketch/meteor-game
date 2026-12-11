import { C } from './palette.js';
import { canvas, sprite, stamp } from './pixel.js';

// Built-in characters are 16×24 pixel sprites. Feet rest on row 22; row 23 holds the shadow.
export const FRAME = {width: 16, height: 24};
const directions = ['down', 'left', 'right', 'up'];
const SHADOW = 'rgba(43,37,53,.3)';

// Front and back views are symmetric: write the left half and mirror it.
const mirrored = half => half.map(row => row + [...row].reverse().join(''));

const upper = {
  down: mirrored([
    '........', '......oo', '....ooaq', '...oaqaa', '..oaaaaa', '..oAAAAA',
    '..ohhhss', '..ohssss', '..ohsess', '..ohsrss', '...oSsss', '....oyyy',
    '..oCcyyY', '..oCcclY', '.oCoccll', '.oCocccc', '.oSoCccc', '..ooCCCC', '...opppp'
  ]),
  up: mirrored([
    '........', '......oo', '....ooaa', '...oaaaa', '..oaaaaa', '..oAAAAA',
    '..ohhhhh', '..ohhhhh', '..ohHhhh', '..ohHHhh', '...oHHHH', '....oyyy',
    '..oCcccc', '..oCcccc', '.oCocccc', '.oCocccC', '.oSoCccc', '..ooCCCC', '...opppp'
  ]),
  right: [
    '................',
    '.....oooo.......',
    '....oaqqao......',
    '...oaqaaaao.....',
    '...oaaaaaaao....',
    '...oAAAAAAAAAo..',
    '...ohhhhsssso...',
    '...ohhhssseso...',
    '...ohHhsssrso...',
    '...ohHHsssSo....',
    '....oHHSSSo.....',
    '.....oyyyyo.....',
    '....oCcyyYo.....',
    '....oCcclco.....',
    '....oCcCclo.....',
    '....oCcCcco.....',
    '....oCCSCCo.....',
    '....ooCCCoo.....',
    '.....opppo......'
  ]
};

const legs = {
  front: {
    stand: ['...oppPooPppo...', '...oppPooPppo...', '...obbboobbbo...', '....ooo..ooo....', '....zzzzzzzz....'],
    step: ['...oppPooPppo...', '...obbbooPppo...', '....ooo.obbbo...', '.........ooo....', '....zzzzzzzz....']
  },
  side: {
    stand: ['.....opPpo......', '.....opPpo......', '.....obbbbo.....', '......oooo......', '....zzzzzzz.....'],
    step: ['.....oppPpo.....', '....oPPo.oppo...', '...obbo...obbbo.', '....oo.....ooo..', '...zzzzzzzzzz...'],
    pass: ['.....oppPpo.....', '....oppo.oPPo...', '...obbo...obbbo.', '....oo.....ooo..', '...zzzzzzzzzz...']
  }
};

const flip = rows => rows.map(row => [...row].reverse().join(''));

// Step frames lift the upper body by one pixel and repeat the waistband row.
function pose(direction, legRows, bob) {
  const body = direction === 'left' ? flip(upper.right) : upper[direction];
  return {body, legRows, bob};
}

function paintFrame(target, x, y, keys, {body, legRows, bob}) {
  stamp(target, legRows, keys, x, y + 19);
  if (bob) stamp(target, [body[18]], keys, x, y + 18);
  stamp(target, body, keys, x, y - (bob ? 1 : 0));
}

function walkPoses(direction) {
  const side = direction === 'left' || direction === 'right';
  const f = side ? legs.side : legs.front;
  const orient = rows => direction === 'left' ? flip(rows) : rows;
  const stand = orient(f.stand);
  const steps = side ? [orient(f.step), orient(f.pass)] : [f.step, flip(f.step)];
  return {
    idle: pose(direction, stand, false),
    walk: [pose(direction, steps[0], true), pose(direction, stand, false), pose(direction, steps[1], true), pose(direction, stand, false)]
  };
}

const clerk = {
  o: C.ink, a: C.t1, A: C.t0, q: C.t2, h: C.w1, H: C.w0, s: C.k2, S: C.k1, e: C.ink, r: '#e8977c',
  y: C.y1, Y: C.y0, c: C.b2, C: C.b1, l: C.b3, p: C.s1, P: C.s0, b: C.w2, z: SHADOW
};

// The shopkeeper shares the body but has a grey bun, glasses and an apron.
const keeperRows = mirrored([
  '........', '......oo', '.....ohh', '....oohh', '...ohhhh', '..ohhhhh',
  '..ohhhss', '..ohssss', '..ohgegs', '..ohsrss', '...oSsss', '....occw',
  '..oCcnnn', '..oCcnnn', '.oCocnnn', '.oCocnNn', '.oSoCnnn', '..ooCnnn', '...oCCCC'
]);
const keeper = {
  o: C.ink, h: C.s3, H: C.s2, s: C.k2, S: C.k1, e: C.ink, g: C.r1, r: '#e8977c', w: C.white,
  c: C.v1, C: C.v0, n: C.paper, N: C.paper3, p: C.ink2, P: C.ink, b: C.w1, z: SHADOW
};

// Sheet layout: one row per direction (down, left, right, up), idle then four walk frames.
export function clerkSheet(scale = 1) {
  const sheet = canvas(FRAME.width * 5, FRAME.height * 4);
  directions.forEach((direction, row) => {
    const {idle, walk} = walkPoses(direction);
    [idle, ...walk].forEach((frame, column) => paintFrame(sheet, column * FRAME.width, row * FRAME.height, clerk, frame));
  });
  if (scale === 1) return sheet.canvas;
  const big = canvas(sheet.canvas.width * scale, sheet.canvas.height * scale);
  big.drawImage(sheet.canvas, 0, 0, big.canvas.width, big.canvas.height);
  return big.canvas;
}

export function keeperTexture() {
  const ctx = canvas(FRAME.width, FRAME.height);
  stamp(ctx, legs.front.stand, keeper, 0, 19);
  stamp(ctx, keeperRows, keeper, 0, 0);
  return ctx.canvas;
}

// Dialogue portraits enlarge the sprite's head and shoulders on a framed backdrop.
export function drawPortrait(target, role) {
  const ctx = target.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const source = role === 'keeper' ? keeperTexture() : clerkSheet();
  const {width, height} = target;
  ctx.fillStyle = role === 'keeper' ? C.v1 : C.t2;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = role === 'keeper' ? C.p2 : C.t3;
  ctx.fillRect(0, height * .6, width, height * .4);
  const scale = Math.floor(width / 16);
  ctx.drawImage(source, 0, 0, 16, 18, 0, height - 18 * scale + scale * 3, 16 * scale, 18 * scale);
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
      throw new Error('assets/player.json: the built-in sprite needs frames of 16×24 or a whole multiple');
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

export function talkBubble() {
  return sprite([
    '..ooooooo..',
    '.owwwwwwwo.',
    'owwwwwwwwwo',
    'owiwwiwwiwo',
    'owwwwwwwwwo',
    '.owwwwwwwo.',
    '..oowoooo..',
    '....oo.....'
  ], {o: C.ink, w: C.white, i: C.ink2});
}

export function alertBubble() {
  return sprite([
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
  ], {o: C.ink, w: C.white, r: C.r2});
}
