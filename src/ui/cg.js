import { PLATE, TIME, aimAt, drawAfter, drawFall, paintPlate } from '../art/meteor-cg.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const FADE_IN_MS = 450;
// The plate is soft painting: past this many canvas pixels per unit it only costs memory.
const MAX_PLATE_SCALE = 1.25;

// The event CG on its own canvas inside the cutscene overlay, under the letterbox
// and captions. The cutscene drives it with frame(t), t in ms of CG time (see
// TIME in art/meteor-cg.js), so a skip or a slow device keeps the same timeline.
export class MeteorCG {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.plate = null;
    this.shown = false;
    window.addEventListener('resize', () => this.layout());
  }

  // Paints the plate for the current screen. Call before the first frame.
  show() {
    this.reduced = reducedMotion();
    this.shown = true;
    this.canvas.style.opacity = '0';
    this.canvas.hidden = false;
    this.layout();
  }

  layout() {
    if (!this.shown) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const {clientWidth: width, clientHeight: height} = this.canvas;
    this.canvas.width = Math.max(1, Math.round(width * density));
    this.canvas.height = Math.max(1, Math.round(height * density));
    const view = this.view(0);
    const scale = Math.min(MAX_PLATE_SCALE, Math.max(.5, this.canvas.width / view.width * 1.07));
    if (!this.plate || Math.abs(this.plate.scale - scale) > .2) this.plate = {scale, ...paintPlate(scale)};
  }

  // The part of the plate on screen: it covers the canvas, then zooms and pans.
  view(t) {
    const aspect = this.canvas.width / this.canvas.height;
    let height = PLATE.height, width = height * aspect;
    if (width > PLATE.width) {
      width = PLATE.width;
      height = width / aspect;
    }
    const aim = aimAt(t);
    width /= aim.zoom;
    height /= aim.zoom;
    const clamp = (value, size, total) => Math.min(total - size / 2, Math.max(size / 2, value));
    return {width, height, x: clamp(aim.x, width, PLATE.width), y: clamp(aim.y, height, PLATE.height)};
  }

  frame(t) {
    if (!this.shown) return;
    const {canvas, g, plate} = this;
    const fadeIn = Math.min(1, t / FADE_IN_MS);
    const fadeOut = 1 - Math.min(1, Math.max(0, (t - TIME.fadeOut) / (TIME.end - TIME.fadeOut)));
    canvas.style.opacity = String(Math.min(fadeIn, fadeOut));
    const view = this.view(t);
    let shakeX = 0, shakeY = 0;
    const rumble = t - TIME.rumble;
    if (!this.reduced && rumble > 0 && rumble < 900) {
      const amount = 9 * Math.exp(-rumble / 260);
      shakeX = Math.sin(rumble / 23) * amount;
      shakeY = Math.cos(rumble / 31) * amount * .6;
    }
    const scale = canvas.width / view.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0d1130';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale,
      (view.width / 2 - view.x + shakeX) * scale, (view.height / 2 - view.y + shakeY) * scale);
    g.imageSmoothingQuality = 'high';
    g.drawImage(plate.back, 0, 0, PLATE.width, PLATE.height);
    drawFall(g, t, this.reduced);
    g.drawImage(plate.front, 0, 0, PLATE.width, PLATE.height);
    drawAfter(g, t, this.reduced);
  }

  // Frees the plate; the fall plays once per save.
  hide() {
    this.shown = false;
    this.plate = null;
    this.canvas.hidden = true;
    this.canvas.width = this.canvas.height = 1;
  }
}
