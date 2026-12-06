import { ART_SCALE, ellipse, gradient, path, randomStream, surface } from './illustration.js';

// Trace the exposed tile edges, then round adjoining edges with quadratic brushes.
// The outermost cells extend past the canvas so a road continues off the page.
function contour(tiles, size, kind) {
  const cols = tiles[0].length, rows = tiles.length, stride = cols + 1;
  const edges = new Map(), offsets = [1, stride, -1, -stride];
  let left = cols, top = rows, right = 0, bottom = 0, count = 0;
  function edge(x, y, direction) {
    const vertex = y * stride + x;
    edges.set(vertex, (edges.get(vertex) || 0) | (1 << direction));
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (tiles[row][col] !== kind) continue;
      count++;
      left = Math.min(left,col); top = Math.min(top,row);
      right = Math.max(right,col+1); bottom = Math.max(bottom,row+1);
      if (tiles[row-1]?.[col] !== kind) edge(col,row,0);
      if (tiles[row][col+1] !== kind) edge(col+1,row,1);
      if (tiles[row+1]?.[col] !== kind) edge(col+1,row+1,2);
      if (tiles[row][col-1] !== kind) edge(col,row+1,3);
    }
  }

  const shape = new Path2D();
  function corner(index) {
    const x = index % stride, y = Math.floor(index / stride);
    const dx = .055 * Math.sin(y*1.26 + x*.51);
    const dy = .06 * Math.sin(x*1.14 - y*.57);
    return [(x + (x === 0 ? -1 : x === cols ? 1 : dx)) * size,
      (y + (y === 0 ? -1 : y === rows ? 1 : dy)) * size];
  }
  for (const start of edges.keys()) {
    while (edges.get(start)) {
      let vertex = start;
      let direction = [0,1,2,3].find(d => edges.get(start) & (1 << d));
      const points = [];
      do {
        points.push(corner(vertex));
        edges.set(vertex, edges.get(vertex) ^ (1 << direction));
        vertex += offsets[direction];
        if (vertex !== start) {
          // At diagonal contacts, keep the filled cell on the right of the contour.
          const next = edges.get(vertex);
          const turn = (direction + 1) % 4;
          if (next & (1 << turn)) direction = turn;
          else if (!(next & (1 << direction))) direction = (direction + 3) % 4;
        }
      } while (vertex !== start);

      const first = points[0], last = points.at(-1);
      shape.moveTo((first[0] + last[0])/2, (first[1] + last[1])/2);
      for (let i = 0; i < points.length; i++) {
        const [x,y] = points[i], [nx,ny] = points[(i+1) % points.length];
        shape.quadraticCurveTo(x, y, (x+nx)/2, (y+ny)/2);
      }
      shape.closePath();
    }
  }
  return {shape, x:left*size, y:top*size, w:(right-left)*size, h:(bottom-top)*size, count};
}

function wash(ctx, x, y, width, height, angle, color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(width,height);
  const tint = ctx.createRadialGradient(-.17,-.08,.07,0,0,1);
  tint.addColorStop(0,color);
  tint.addColorStop(1,color.slice(0,7) + '00');
  ctx.fillStyle = tint;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function meadow(ctx, width, height, rng) {
  ctx.fillStyle = gradient(ctx,0,0,width*.8,height,[
    [0,'#c1d79d'], [.32,'#b9d9a5'], [.7,'#a9cfa3'], [1,'#9ec6a6']
  ]);
  ctx.fillRect(0,0,width,height);
  const area = width*height;
  const tints = ['#e0e9a9ac','#7eb997aa','#9ac591a8','#e0dea38c'];
  const patches = Math.min(120, Math.ceil(area/1900));
  for (let i = 0; i < patches; i++) {
    wash(ctx,rng()*width,rng()*height,12+rng()*35,6+rng()*18,-.38+rng()*.28,tints[i%tints.length]);
  }
  // Use small groups of individual leaf shapes. The gaps are part of the meadow.
  const clumps = Math.min(4500, Math.ceil(area/260));
  for (let i = 0; i < clumps; i++) {
    ctx.save();
    ctx.translate(rng()*width,rng()*height);
    const scale = .53+rng()*.66;
    ctx.scale(scale,scale);
    ctx.rotate(-.22+rng()*.5);
    path(ctx,'M0 0 Q-2 -.25 -2.6 -2.4 Q-.65 -2.05 0 0Z', '#70a98182');
    path(ctx,'M.2 0 Q.05 -1.7 1.65 -3 Q1.7 -1.25 .2 0Z', '#7aab7c91');
    if (rng() < .57) path(ctx,'M1.6 .28 Q2.6 -1 4.1 -1 Q3.35 .2 1.6 .28Z','#e0e6b3bb');
    if (rng() < .085) {
      ellipse(ctx,-1.65,-2.5,.78,.46,'#fff2cd',-.4);
      ellipse(ctx,-2.4,-2.65,.43,.35,'#ffebad');
    }
    ctx.restore();
  }
}

function outlineStroke(ctx, shape, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(shape);
}

function street(ctx, region, size, rng) {
  if (!region.count) return;
  const {shape,x,y,w,h} = region;
  outlineStroke(ctx,shape,'#94ab7d',4.2);
  outlineStroke(ctx,shape,'#cece9e',2.8);
  ctx.fillStyle = gradient(ctx,x,y,x+w*.82,y+h,[[0,'#f4e2b3'],[.47,'#efdaaf'],[1,'#e6c99f']]);
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  outlineStroke(ctx,shape,'#bbac8670',3.2);
  const area = region.count * size*size;
  const washes = Math.min(100, Math.ceil(area/900));
  for (let i = 0; i < washes; i++) {
    wash(ctx,x+rng()*w,y+rng()*h,9+rng()*22,2.7+rng()*7,-.12-rng()*.35,
      i%3 ? '#fff2c986':'#bf997055');
  }
  // A few worn, ungrouted stones in level little clusters along the old lane.
  const clusters = Math.min(1400, Math.ceil(w*h/325));
  for (let i = 0; i < clusters; i++) {
    const cx = x+rng()*w, cy = y+rng()*h;
    const group = 1+Math.floor(rng()*3);
    for (let j = 0; j < group; j++) {
      ctx.save();
      ctx.translate(cx+j*3.8+rng()*1.6,cy+rng()*2.8);
      ctx.rotate(-.32+rng()*.25);
      ctx.scale(.8+rng()*.85,.67+rng()*.42);
      path(ctx,'M-2.1 0 Q-1.5 -1.3 .25 -1.25 Q2.1 -1.35 2.55 -.15 Q2.3 .85 .4 1 Q-1.7 1.05 -2.1 0Z',
        j%2 ? '#d9bf98' : '#dfcba6');
      path(ctx,'M-1.6 -.25 Q.15 -1.25 1.9 -.35',null,'#fff1cf',.38);
      ctx.restore();
    }
  }
  ctx.restore();
}

function pool(ctx, region, size, rng) {
  if (!region.count) return;
  const {shape,x,y,w,h} = region;
  outlineStroke(ctx,shape,'#8daa82',6.8);
  outlineStroke(ctx,shape,'#d4c99c',4.1);
  outlineStroke(ctx,shape,'#92ab8e',1.9);
  ctx.fillStyle = gradient(ctx,x,y,x+w*.58,y+h,[
    [0,'#97d4bd'],[.22,'#78c8be'],[.52,'#69bcb9'],[1,'#559fae']
  ]);
  ctx.fill(shape);
  ctx.save(); ctx.clip(shape);
  outlineStroke(ctx,shape,'#c6deb36b',7.8);
  outlineStroke(ctx,shape,'#dfedd2ac',1.55);

  const reflections = Math.min(350, Math.ceil(w*h/128));
  for (let i = 0; i < reflections; i++) {
    ctx.save();
    ctx.translate(x+rng()*w,y+rng()*h);
    ctx.scale(.6+rng()*1.35,.6+rng()*.42);
    path(ctx,'M-5 .4 Q-2.3 -.5 .2 -.6 Q3.8 -.9 6 -1.7 Q4.6 -.2 1.15 .03 Q-1.8 .25 -5 .4Z',
      i%4 ? '#bce9d37b' : '#e2f4d9');
    if (i%4 === 0) path(ctx,'M-4 2 Q-1.3 1.1 1.1 1.5',null,'#b0e4cfb0',.57);
    ctx.restore();
  }

  const pads = Math.min(40, Math.floor(region.count * size*size / 1700));
  for (let i = 0; i < pads; i++) {
    const px = x+(.15+rng()*.68)*w, py = y+(.23+rng()*.62)*h;
    for (let j = 0; j < 3; j++) {
      ctx.save();
      ctx.translate(px+rng()*6,py+rng()*3.5);
      const scale = .55+rng()*.45;
      ctx.scale(scale,scale);
      ellipse(ctx,.35,.66,2.55,1.28,'#3d8f986b');
      path(ctx,'M.05 0 L2.45 -.05 C2.25 -1.65 -1.3 -1.85 -2.48 -.6 C-3.3 .8 -.6 1.7 1.72 .87Z','#8cbf93');
      path(ctx,'M-1.65 -.83 Q-.5 -1.3 .67 -.94',null,'#cbe0a6',.28);
      ctx.restore();
    }
  }
  ctx.restore();
}

function wallRun(ctx, x, y, cells, size, rng) {
  const width = cells*16;
  ctx.save(); ctx.translate(x,y); ctx.scale(size/16,size/16);
  path(ctx,`M.8 3.5 Q2.6 1.3 5 1.25 L${width-3} 1.25 Q${width} 1.35 ${width+.15} 4.2 L${width+1.5} 13.4 Q${width+.7} 16.25 ${width-2.8} 16.1 L3.4 16 Q.65 15.9 .4 13.8Z`, '#618c7a50');
  path(ctx,`M.2 4.5 Q.75 2 3.1 1.65 L${width-3} 1.5 Q${width-.2} 1.45 ${width} 4.35 L${width-.2} 12.6 Q${width-.4} 14.15 ${width-2.2} 14.3 L2.35 14.4 Q.15 14.1 .1 12.7Z`, '#8e9d8c');
  const tones = ['#b4bda9','#bfc4ad','#aebaa9','#c5c5aa'];
  for (const [top,base] of [[7.9,13.65],[3.8,8.7],[.55,5.15]]) {
    for (let sx = .5; sx < width-1; ) {
      const sw = Math.min(5.3+rng()*6, width-.45-sx);
      const sy = top+rng()*.52, by = base+rng()*.38;
      const end = sx+sw, bevel = Math.min(1.55,sw*.23);
      const tone = top < 1 ? '#d7d6b9' : tones[Math.floor(rng()*tones.length)];
      path(ctx,`M${sx} ${sy+1} Q${sx+.3} ${sy} ${sx+bevel} ${sy-.15} L${end-bevel} ${sy} Q${end-.15} ${sy} ${end} ${sy+.95} L${end-.25} ${by-1.05} Q${end-.6} ${by} ${end-bevel} ${by} L${sx+bevel} ${by-.08} Q${sx+.1} ${by-.08} ${sx} ${by-.9}Z`,tone);
      path(ctx,`M${sx+.65} ${sy+1.03} Q${sx+bevel} ${sy+.08} ${end-bevel} ${sy+.39}`,null,
        top < 1 ? '#f3e9cc':'#dde1c9',.52);
      sx = end+.37;
    }
  }
  for (let i = 0; i < cells; i++) {
    const mx = 2+i*16+rng()*8, my = 2+rng()*1.45;
    ellipse(ctx,mx,my,1.6,.74,'#a7b78c',-.25);
    ellipse(ctx,mx+1.35,my-.3,1.12,.52,'#bac795',-.3);
    if (rng() < .42) path(ctx,`M${mx+1} ${my+.1} q1.8 2.1 1.1 4.4 q-.9 -1.1 -.95 -2.3 q-.95 1.15 -1.35 .65Z`,'#a5b98c');
  }
  ctx.restore();
}

export function terrainTexture({tiles, tileSize:size, seed}) {
  const width = tiles[0].length*size, height = tiles.length*size;
  const density = Math.min(ART_SCALE, 4096/width, 4096/height, Math.sqrt(8000000/(width*height)));
  const ctx = surface(width,height,density);
  const rng = randomStream(seed);
  meadow(ctx,width,height,rng);
  street(ctx,contour(tiles,size,'='),size,rng);
  pool(ctx,contour(tiles,size,'~'),size,rng);
  tiles.forEach((row,ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      if (row[tx] !== '#') continue;
      const start = tx;
      while (row[tx+1] === '#') tx++;
      wallRun(ctx,start*size,ty*size,tx-start+1,size,rng);
    }
  });
  return ctx.canvas;
}
