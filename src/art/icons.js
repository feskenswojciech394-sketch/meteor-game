import { C } from './palette.js';
import { sprite } from './pixel.js';

// Interface icons on a 12-pixel grid, the same grid as the Town Pixel font.
// CSS scales the canvases by whole numbers with image-rendering: pixelated.
const ink = {o: C.ink, W: C.white, w: C.paper2};
const sun = {o: C.r3, Y: C.y2, y: C.y1, W: C.white};

const icons = {
  pause: [[
    '............',
    '............',
    '..ooo..ooo..',
    '..oWo..oWo..',
    '..oWo..oWo..',
    '..oWo..oWo..',
    '..oWo..oWo..',
    '..oWo..oWo..',
    '..oWo..oWo..',
    '..ooo..ooo..',
    '............',
    '............'
  ], ink],
  expand: [[
    '............',
    '.ooooo.ooooo',
    '.oWWWo.oWWWo',
    '.oWooo.oooWo',
    '.oWo.....oWo',
    '.ooo.....ooo',
    '............',
    '.ooo.....ooo',
    '.oWo.....oWo',
    '.oWooo.oooWo',
    '.oWWWo.oWWWo',
    '.ooooo.ooooo'
  ], ink],
  close: [[
    '............',
    '.ooo....ooo.',
    '.oWWo..oWWo.',
    '.ooWWooWWoo.',
    '..ooWWWWoo..',
    '...ooWWoo...',
    '...ooWWoo...',
    '..ooWWWWoo..',
    '.ooWWooWWoo.',
    '.oWWo..oWWo.',
    '.ooo....ooo.',
    '............'
  ], ink],
  next: [[
    '............',
    '...oo.......',
    '...oWo......',
    '...oWWo.....',
    '...oWWWo....',
    '...oWWWWo...',
    '...oWWWWo...',
    '...oWWWo....',
    '...oWWo.....',
    '...oWo......',
    '...oo.......',
    '............'
  ], ink],
  check: [[
    '............',
    '.........ooo',
    '........oWWo',
    '.......oWWoo',
    '.ooo..oWWoo.',
    '.oWWooWWoo..',
    '.ooWWWWoo...',
    '..ooWWoo....',
    '...oooo.....',
    '............',
    '............',
    '............'
  ], ink],
  restart: [[
    '............',
    '....oooo.o..',
    '...oWWWWoWo.',
    '..oWWooWWWo.',
    '.oWWo.oWWWo.',
    '.oWo..ooooo.',
    '.oWo........',
    '.oWWo....oo.',
    '..oWWooooWo.',
    '...oWWWWWo..',
    '....ooooo...',
    '............'
  ], ink],
  pin: [[
    '...oooooo...',
    '..oRRRRRRo..',
    '.oRRrrrrRRo.',
    '.oRrWWWWrRo.',
    '.oRrWooWrRo.',
    '.oRrWWWWrRo.',
    '.oRRrrrrRRo.',
    '..oRRRRRRo..',
    '...oRRRRo...',
    '....oRRo....',
    '.....oo.....',
    '............'
  ], {o: C.ink, R: C.r2, r: C.r3, W: C.white}],
  chat: [[
    '............',
    '..oooooooo..',
    '.oWWWWWWWWo.',
    'oWWWWWWWWWWo',
    'oWWoWWoWWoWo',
    'oWWWWWWWWWWo',
    '.oWWWWWWWWo.',
    '..ooWWoooo..',
    '...oWo......',
    '...oo.......',
    '............',
    '............'
  ], {...ink, o: C.ink}],
  shelf: [[
    '............',
    '.rrRRrrRRrr.',
    '.oooooooooo.',
    '.o.aa.jj..o.',
    '.o.aa.jj..o.',
    '.oooooooooo.',
    '.o.cc.bbb.o.',
    '.o.cc.bbb.o.',
    '.oooooooooo.',
    '.o........o.',
    '.o........o.',
    '............'
  ], {o: C.w1, r: C.paper, R: C.r2, a: C.r2, j: C.y1, c: C.b2, b: C.d3}],
  morning: [[
    '............',
    '............',
    '.....yy.....',
    '..y......y..',
    '....oooo....',
    '...oYYYYo...',
    'yy.oYYWYo.yy',
    '..oYYYYYYo..',
    'gggggggggggg',
    'GGGGGGGGGGGG',
    '............',
    '............'
  ], {...sun, g: C.g3, G: C.g2}],
  noon: [[
    '.....yy.....',
    '.....yy.....',
    '.y..oooo..y.',
    '...oYYYYo...',
    '..oYYYWWYo..',
    'yyoYYYYWYoyy',
    'yyoYYYYYYoyy',
    '..oYYYYYYo..',
    '...oYYYYo...',
    '.y..oooo..y.',
    '.....yy.....',
    '.....yy.....'
  ], sun],
  afternoon: [[
    '............',
    '...y..y.....',
    '.y.oooo..y..',
    '..oYYYYo....',
    '.oYYYWYYo...',
    'yoYYYYYYoyy.',
    '.oYYYYYYo...',
    '..oYYYYo....',
    '.y.oooo..y..',
    '...y..y.....',
    'rrrrrrrrrrrr',
    'RRRRRRRRRRRR'
  ], {...sun, Y: C.y1, y: C.r3, r: C.d3, R: C.d2}],
  dusk: [[
    '............',
    '............',
    'pppp....pppp',
    '............',
    '..y......y..',
    '....oooo....',
    '...oYYYYo...',
    'y.oYYYYYYo.y',
    'vvvvvvvvvvvv',
    'VVVVVVVVVVVV',
    '..vv....vv..',
    '............'
  ], {o: C.r2, Y: C.r3, y: C.r3, p: C.p1, v: C.p0, V: C.v0}],
  night: [[
    '.........y..',
    '....ooo.yYy.',
    '..ooMMo..y..',
    '.oMMMo......',
    '.oMMo.......',
    'oMMMo.......',
    'oMMMo.......',
    'oMMMMo....o.',
    '.oMMMMooooo.',
    '.oMMMMMMMo..',
    '..ooMMMoo...',
    '....ooo.....'
  ], {o: C.b1, M: C.y2, y: C.y1, Y: C.white}],
  meteor: [[
    '............',
    '.r..........',
    '..rr........',
    '...rrr......',
    '....yyy.....',
    '.....yyoo...',
    '......oYYo..',
    '......oYWYo.',
    '.......oYYo.',
    '........oo..',
    '............',
    '............'
  ], {r: C.r3, y: C.y1, o: C.r2, Y: C.y2, W: C.white}]
};

export function iconCanvas(name) {
  const [rows, keys] = icons[name];
  return sprite(rows, keys);
}

export function drawIcon(canvas, name = canvas.dataset.icon) {
  const [rows, keys] = icons[name];
  canvas.dataset.icon = name;
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite(rows, keys), 0, 0);
}

export function drawIcons(root = document) {
  for (const canvas of root.querySelectorAll('canvas[data-icon]')) drawIcon(canvas);
}
