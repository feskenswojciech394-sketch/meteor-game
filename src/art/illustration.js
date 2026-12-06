// Art uses map coordinates and is rasterized once at a higher resolution.
export const ART_SCALE = 4;

export function surface(width, height, density = ART_SCALE) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * density));
  canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return ctx;
}

export function path(ctx, d, fill, stroke = null, width = 1) {
  const outline = typeof d === 'string' ? new Path2D(d) : d;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(outline);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(outline);
  }
}

export function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function gradient(ctx, x0, y0, x1, y1, stops) {
  const paint = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) paint.addColorStop(offset, color);
  return paint;
}

export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
