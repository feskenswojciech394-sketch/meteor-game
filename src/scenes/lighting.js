import { glowTexture, horizonBloom, tintTexture, windowLight } from '../art/sky.js';

export const PERIODS = ['morning', 'noon', 'afternoon', 'dusk', 'night'];
export const LIGHT_DEPTH = 100000;
const FADE_MS = 1800;
const WINDOW_LIGHT = {morning: 0, noon: 0, afternoon: 0, dusk: .55, night: 1};
// After the fall a faint glow stays above the northern treeline.
export const HORIZON_GLOW = {morning: 0, noon: 0, afternoon: 0, dusk: .34, night: .16};
export const IMPACT_X = .24;
// Screen fraction just below the cutscene's top letterbox bar (8% in style.css).
export const HORIZON_Y = .08;

// Lit panes relative to the shop's feet [dx, dy, width, height]. The left pane
// stops above the produce stand so its light never covers the goods.
const SHOP_WINDOWS = [[-41, -26, 20, 6], [21, -26, 22, 9], [-6, -25, 12, 7]];
const SHOP_LAMPS = [[12, -22, 18], [0, -70, 10]];

// Period tint, window light and the horizon bloom. Screen-fixed layers are laid
// out in canvas pixels and undo the camera zoom (Phaser zooms them about the centre).
export class Lighting {
  constructor(scene, shop) {
    this.scene = scene;
    for (const period of PERIODS) scene.ensureTexture('tint-' + period, () => tintTexture(period));
    scene.ensureTexture('glow', glowTexture);
    scene.ensureTexture('bloom', horizonBloom);
    const {MULTIPLY, ADD} = Phaser.BlendModes;
    this.tints = [0, 1].map(() => scene.add.image(0, 0, 'tint-morning').setOrigin(0).setScrollFactor(0)
      .setBlendMode(MULTIPLY).setDepth(LIGHT_DEPTH).setAlpha(0));
    this.lights = [];
    if (shop) {
      const [, sx, sy] = shop;
      for (const [dx, dy, width, height] of SHOP_WINDOWS) {
        const key = scene.ensureTexture('pane-' + width + 'x' + height, () => windowLight(width, height));
        this.lights.push(scene.add.image(sx + dx, sy + dy, key).setOrigin(0));
        this.lights.push(scene.add.image(sx + dx + width / 2, sy + dy + height / 2, 'glow').setDisplaySize(width * 2.4, height * 4 + 8));
      }
      for (const [dx, dy, size] of SHOP_LAMPS) this.lights.push(scene.add.image(sx + dx, sy + dy, 'glow').setDisplaySize(size, size));
    }
    for (const light of this.lights) light.setBlendMode(ADD).setDepth(LIGHT_DEPTH + 1).setAlpha(0);
    this.bloom = scene.add.image(0, 0, 'bloom').setOrigin(.5, 0).setScrollFactor(0).setBlendMode(ADD)
      .setDepth(LIGHT_DEPTH + 2).setAlpha(0);
    this.period = null;
    this.holdBloom = false;
  }

  layout() {
    const {width, height, zoom} = this.scene.cameras.main;
    for (const tint of this.tints) tint.setPosition(...this.scene.screenPoint(0, 0)).setDisplaySize(width / zoom, height / zoom);
    this.bloom.setPosition(...this.scene.screenPoint(width * IMPACT_X, height * HORIZON_Y))
      .setDisplaySize(width * 1.05 / zoom, Math.max(height * .34, width * .3) / zoom);
  }

  // `animate` is false when restoring a save, so the period appears at once.
  setPeriod(period, animate) {
    if (period === this.period) return;
    this.period = period;
    const duration = animate ? FADE_MS : 0;
    const [current, next] = this.tints;
    this.tints = [next, current];
    next.setTexture('tint-' + period);
    this.fade(next, 1, duration);
    this.fade(current, 0, duration);
    for (const light of this.lights) this.fade(light, WINDOW_LIGHT[period], duration);
    if (!this.holdBloom) this.fade(this.bloom, HORIZON_GLOW[period], duration);
  }

  fade(target, alpha, duration) {
    this.scene.tweens.killTweensOf(target);
    if (duration) this.scene.tweens.add({targets: target, alpha, duration, ease: 'Sine.inOut'});
    else target.setAlpha(alpha);
  }

  // The impact flares the bloom, then it settles to the period's lingering glow.
  flare() {
    this.scene.tweens.killTweensOf(this.bloom);
    this.scene.tweens.chain({targets: this.bloom, tweens: [
      {alpha: 1, duration: 520, ease: 'Quad.out'},
      {alpha: HORIZON_GLOW.dusk, duration: 2600, ease: 'Sine.inOut'}
    ]});
  }

  releaseBloom() {
    this.holdBloom = false;
    this.fade(this.bloom, HORIZON_GLOW[this.period], 900);
  }
}
