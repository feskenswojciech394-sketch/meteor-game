import { alertBubble } from '../art/actors.js';
import { TIME as CG } from '../art/meteor-cg.js';
import { RES } from '../art/pixel.js';
import { meteorHead } from '../art/sky.js';
import { HORIZON_Y, IMPACT_X, LIGHT_DEPTH } from './lighting.js';

// One timeline in milliseconds, so a skip can jump straight to the end state.
// The town sees the streak begin; then the event CG takes over (its own times are
// in art/meteor-cg.js) and the town returns, lit by the impact, as the CG fades.
const CUE = {caption1: 400, start: 700, travel: 1900, cg: 1300};
CUE.rumble = CUE.cg + CG.rumble;
CUE.after = CUE.cg + CG.fadeOut;
CUE.caption3 = CUE.cg + CG.end + 300;
CUE.end = CUE.caption3 + 2500;
const TRAIL = 22;
// Trail colours from the hot head to the cooling tail, as 0xRRGGBB.
const HEAT = [0xffffff, 0xfff1b8, 0xffd36b, 0xf6a24a, 0xd96a3c, 0x9c4a4a];

// The fall, drawn in art pixels on a screen-fixed layer, with the event CG (ui/cg.js)
// cut in over it. The scene steps both with its frame delta; play() resolves when
// the timeline ends or skip() is called.
export class MeteorCutscene {
  constructor(scene, lighting) {
    this.scene = scene;
    this.lighting = lighting;
    scene.ensureTexture('meteor', meteorHead);
    scene.ensureTexture('alert', alertBubble);
    const {ADD} = Phaser.BlendModes;
    const top = LIGHT_DEPTH + 3;
    this.trail = scene.add.graphics().setScrollFactor(0).setBlendMode(ADD).setDepth(top);
    this.head = scene.add.image(0, 0, 'meteor').setScrollFactor(0).setBlendMode(ADD).setDepth(top + 1).setVisible(false);
    this.flash = scene.add.rectangle(0, 0, 1, 1, 0xffd9a8).setOrigin(0).setScrollFactor(0)
      .setBlendMode(ADD).setDepth(top + 2).setAlpha(0);
    this.state = null;
    this.finish = null;
  }

  get active() { return Boolean(this.state); }

  // The layer's origin is the canvas corner and one unit is one art pixel.
  layout() {
    const {width, height, zoom} = this.scene.cameras.main;
    this.size = {width: width / zoom, height: height / zoom};
    const origin = this.scene.screenPoint(0, 0);
    this.trail.setPosition(...origin);
    this.flash.setPosition(...origin).setSize(this.size.width, this.size.height);
  }

  play(say, people, cg = null) {
    this.finish?.();
    this.lighting.holdBloom = true;
    this.state = {
      elapsed: 0, said: new Set(), points: [], sparks: [], alerts: [], say, people, cg,
      reduced: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    };
    return new Promise(resolve => {
      this.finish = () => {
        this.finish = null;
        this.end();
        resolve();
      };
    });
  }

  skip() {
    this.finish?.();
  }

  end() {
    const state = this.state;
    if (!state) return;
    this.state = null;
    const {tweens} = this.scene;
    this.head.setVisible(false);
    tweens.killTweensOf(this.flash);
    this.flash.setAlpha(0);
    this.trail.clear();
    tweens.killTweensOf(state.alerts);
    for (const alert of state.alerts) alert.destroy();
    state.cg?.hide();
    this.lighting.releaseBloom();
  }

  cue(name, time, action) {
    const state = this.state;
    if (state.elapsed >= time && !state.said.has(name)) {
      state.said.add(name);
      action();
    }
  }

  // The light comes first in the CG; the sound arrives a moment later.
  rumble() {
    this.state.say('远处传来一声闷响。');
    navigator.vibrate?.([30, 40, 60]);
  }

  // Back in town as the CG fades: the horizon glows and everyone has looked up.
  aftermath() {
    const {scene, state} = this;
    if (!state.reduced) {
      this.flash.setAlpha(.32);
      scene.tweens.add({targets: this.flash, alpha: 0, duration: 700, ease: 'Quad.out'});
    }
    this.lighting.flare();
    for (const [x, y] of state.people) {
      const alert = scene.add.image(x, y, 'alert').setOrigin(.5, 1).setDepth(LIGHT_DEPTH - 1).setScale(0);
      scene.tweens.add({targets: alert, scale: 1 / RES, duration: 260, ease: 'Back.out', delay: 160});
      state.alerts.push(alert);
    }
  }

  step(delta) {
    const state = this.state;
    if (!state) return;
    state.elapsed += delta;
    this.cue('caption1', CUE.caption1, () => state.say('天边划过一道亮光——'));
    this.cue('cg', CUE.cg, () => state.cg?.show());
    state.cg?.frame(state.elapsed - CUE.cg);
    this.cue('rumble', CUE.rumble, () => this.rumble());
    this.cue('after', CUE.after, () => this.aftermath());
    this.cue('cg-end', CUE.cg + CG.end, () => state.cg?.hide());
    this.cue('caption3', CUE.caption3, () => {
      state.say('镇上的人抬头望了一眼，又各忙各的。');
      this.scene.tweens.add({targets: state.alerts, alpha: 0, duration: 500});
      this.scene.releaseFocus();
    });
    this.fly(delta);
    if (state.elapsed >= CUE.end) this.finish?.();
  }

  // The head dives from the upper right toward the northern treeline.
  fly(delta) {
    const state = this.state;
    const {width: w, height: h} = this.size;
    const t = Phaser.Math.Clamp((state.elapsed - CUE.start) / CUE.travel, 0, 1);
    if (state.elapsed >= CUE.start && t < 1) {
      const ease = t * t * (3 - 2 * t) * .35 + t * .65;
      const x = Phaser.Math.Linear(1.08, IMPACT_X, ease) * w;
      const y = (Phaser.Math.Linear(HORIZON_Y + .02, HORIZON_Y + .15, ease) - Math.sin(ease * Math.PI) * .03) * h;
      const fade = t > .8 ? 1 - (t - .8) / .2 : 1;
      // Whole art pixels: the head steps down a size as it recedes.
      const [ox, oy] = this.scene.screenPoint(0, 0);
      this.head.setVisible(true).setScale(t < .45 ? 2 : 1).setAlpha(fade)
        .setPosition(ox + Math.round(x), oy + Math.round(y));
      state.points.push({x, y, fade});
      if (state.points.length > TRAIL) state.points.shift();
      if (Math.random() < .7) {
        state.sparks.push({x, y, vx: (Math.random() - .1) * 14, vy: Math.random() * 10 + 4, life: 0, max: 380 + Math.random() * 360});
      }
    } else {
      this.head.setVisible(false);
      state.points.shift();
    }
    this.draw(delta);
  }

  draw(delta) {
    const {points} = this.state;
    const trail = this.trail.clear();
    // A stepped streak: older segments are thinner, redder and dimmer.
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const k = i / points.length;
      const size = k > .7 ? 3 : k > .35 ? 2 : 1;
      const color = HEAT[Math.min(HEAT.length - 1, Math.floor((1 - k) * HEAT.length))];
      trail.fillStyle(color, (.35 + .65 * k) * b.fade);
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
      for (let s = 0; s < steps; s++) {
        const x = Phaser.Math.Linear(a.x, b.x, s / steps), y = Phaser.Math.Linear(a.y, b.y, s / steps);
        trail.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
      }
    }
    this.state.sparks = this.state.sparks.filter(spark => (spark.life += delta) < spark.max);
    for (const spark of this.state.sparks) {
      const k = spark.life / spark.max;
      trail.fillStyle(k < .4 ? 0xfff2c4 : 0xf29a55, 1 - k);
      trail.fillRect(Math.round(spark.x + spark.vx * spark.life / 1000), Math.round(spark.y + spark.vy * spark.life / 1000), 1, 1);
    }
  }
}
