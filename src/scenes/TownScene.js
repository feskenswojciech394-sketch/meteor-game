import { actorTexture, talkBubble } from '../art/actors.js';
import { propTexture } from '../art/scenery.js';
import { terrainTexture } from '../art/terrain.js';
import { ART_SCALE } from '../art/illustration.js';
import { alertBubble, glowTexture, horizonBloom, meteorHead, tintTexture, windowLight } from '../art/sky.js';
import { cacheScenery } from './scenery-cache.js';
import { areaName, nearestPerson, npcBarrier, playerCollider, propBarrier, terrainBarriers } from '../core/world-rules.mjs';

const WALK_SPEED = 67;
const CAMERA_LERP = 0.1; // per 60 Hz physics tick
const MAX_CATCHUP_MS = 250;
const FACING_AXIS_RATIO = 1.25;
const CINEMA_CAMERA_LERP = 0.035;

// Period lighting. The tint multiplies the whole view; lights are added above it.
const PERIODS = ['morning', 'noon', 'afternoon', 'dusk', 'night'];
const PERIOD_FADE_MS = 1800;
const LIGHT_DEPTH = 100000;
const WINDOW_LIGHT = {morning: 0, noon: 0, afternoon: 0, dusk: .5, night: .95};
// After the fall a faint glow stays above the northern treeline.
const HORIZON_GLOW = {morning: 0, noon: 0, afternoon: 0, dusk: .34, night: .16};
const IMPACT_X = .24;
// Screen fraction just below the cutscene's top letterbox bar (8% in style.css).
const HORIZON_Y = .08;

// The produce stand sits under the shop's left window, inside the shop's collision box.
const SHELF_OFFSET = [-29, -3];
const SHELF_REACH = 20;

// Pane rectangles relative to the shop's bottom centre: [dx, dy, width, height].
const SHOP_WINDOWS = [[-46.8, -34, 22.3, 11], [11.9, -34, 18, 14]];

// One timeline in milliseconds, so a skip can jump straight to the end state.
const METEOR = {caption1: 500, start: 900, travel: 1900, impact: 3400, caption3: 5700, end: 8200};
function facingDirection({x, y, analog}, previous) {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (!ax && !ay) return previous;
  let horizontal = ax > ay;
  // A finger can cross 45 degrees repeatedly during one steady diagonal.
  if (analog && Math.max(ax, ay) <= Math.min(ax, ay) * FACING_AXIS_RATIO) {
    horizontal = previous === 'left' || previous === 'right';
  }
  return horizontal ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
}

export class TownScene extends Phaser.Scene {
  constructor(map, ui, playerArt) {
    super('town');
    this.map = map;
    this.ui = ui;
    this.playerArt = playerArt;
  }

  create() {
    const { tiles, tileSize, spawn, npcs } = this.map;
    this.worldWidth = tiles[0].length * tileSize;
    this.worldHeight = tiles.length * tileSize;
    this.physics.world.setBounds(0,0,this.worldWidth,this.worldHeight);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight).setRoundPixels(false);
    const ground = terrainTexture(this.map);
    const groundPaint = ground.getContext('2d');
    groundPaint.setTransform(ground.width / this.worldWidth, 0, 0, ground.height / this.worldHeight, 0, 0);
    this.solids = this.physics.add.staticGroup();
    this.barriers = [];
    for (const barrier of terrainBarriers(this.map)) this.addSolid(barrier);
    const sceneryImages = this.map.props.map(prop => this.addProp(prop, groundPaint)).filter(Boolean);
    this.textures.addCanvas('ground', ground);
    this.add.image(0,0,'ground').setOrigin(0).setDisplaySize(this.worldWidth, this.worldHeight).setDepth(-100);
    this.textures.addSpriteSheet('hero', this.playerArt.sheet, this.playerArt);
    this.textures.addCanvas('keeper', actorTexture('keeper'));
    this.textures.addCanvas('talk-bubble', talkBubble());

    // Rendered sprites use their feet as the origin. A small separate body slides along walls.
    this.walker = this.add.zone(spawn[0], spawn[1] - playerCollider.height / 2, playerCollider.width, playerCollider.height);
    this.physics.add.existing(this.walker);
    this.body = this.walker.body;
    this.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.walker,this.solids);
    this.facing = 'down';
    this.strideDistance = 0;
    this.player = this.add.image(...spawn, 'hero', this.playerArt.directions.down.idle)
      .setOrigin(.5,1).setScale(1 / this.playerArt.pixelsPerUnit);
    this.stepMs = 1000 / this.physics.world.fps;
    this.remainderMs = 0;
    this.previousFeet = new Phaser.Math.Vector2(...spawn);
    this.scroll = new Phaser.Math.Vector2();
    this.previousScroll = new Phaser.Math.Vector2();
    this.scrollTarget = new Phaser.Math.Vector2();
    this.ui.onStop = () => {
      // The fixed simulation can be one tick ahead; stop on the last displayed foot.
      this.body.reset(this.player.x, this.player.y - this.body.halfHeight);
      this.previousFeet.set(this.player.x, this.player.y);
      this.stand();
    };

    for (const person of npcs) {
      const [x,y] = person.at;
      sceneryImages.push(this.add.image(x,y,'keeper').setOrigin(.5,1).setScale(1 / ART_SCALE).setDepth(y));
      this.addSolid(npcBarrier(person));
      sceneryImages.push(this.add.image(x,y-27,'talk-bubble').setOrigin(.5,1).setScale(1 / ART_SCALE).setDepth(y+.2));
    }
    this.npcBubbles = sceneryImages.filter(image => image.texture.key === 'talk-bubble');
    this.showSceneryAt = cacheScenery(this, sceneryImages, tileSize * 2);
    const shop = this.map.props.find(([kind]) => kind === 'shop');
    if (shop) this.addShelf(shop);
    this.addLighting(shop);
    this.ui.attach(this, {shelf: Boolean(shop)});
    this.resize();
    this.scale.on('resize',this.resize,this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resize, this);
      this.ui.onStop = null;
      this.ui.view = null;
    });
    this.update(0, 0);
    document.getElementById('pause').disabled = false;
    document.getElementById('loading').hidden = true;
  }

  addSolid(barrier) {
    const {x, y, width, height} = barrier;
    this.solids.add(this.add.zone(x+width/2,y+height/2,width,height));
    this.barriers.push(barrier);
  }

  addProp([kind,x,y,count], groundPaint) {
    const variant = kind === 'fence' ? count : Math.abs(x*7+y*13)%3;
    const key = kind+'-'+variant;
    if (!this.textures.exists(key)) this.textures.addCanvas(key,propTexture(kind,variant));
    const source = this.textures.get(key).getSourceImage();
    const w = source.width / ART_SCALE, h = source.height / ART_SCALE;
    if (['garden','flowers','reeds'].includes(kind)) {
      groundPaint.drawImage(source, x - w / 2, y - h, w, h);
      return;
    }
    const barrier = propBarrier(kind, x, y, w);
    if (barrier) this.addSolid(barrier);
    return this.add.image(x,y,key).setOrigin(.5,1).setScale(1 / ART_SCALE).setDepth(y);
  }

  resize() {
    const camera = this.cameras.main;
    if (this.viewWidth === camera.width && this.viewHeight === camera.height) return;
    this.viewWidth = camera.width;
    this.viewHeight = camera.height;
    const scale = Math.max(camera.width / this.worldWidth, camera.height / this.worldHeight);
    camera.setZoom(scale);
    this.lookAhead = Phaser.Math.Clamp(235 - camera.height / scale, 22, 42);
    this.getFollowTarget(this.scroll);
    this.previousScroll.copy(this.scroll);
    this.layoutScreen();
  }

  getFollowTarget(out) {
    if (this.focus) this.cameras.main.getScroll(this.focus.x, this.focus.y, out);
    else this.cameras.main.getScroll(this.body.center.x, this.body.bottom - this.lookAhead, out);
  }

  // Screen-fixed objects are positioned in canvas pixels. Phaser zooms scroll-free
  // objects about the view centre, so undo that zoom here.
  screenPoint(x, y) {
    const camera = this.cameras.main;
    const z = camera.zoom;
    return [x / z + camera.width / 2 * (1 - 1 / z), y / z + camera.height / 2 * (1 - 1 / z)];
  }

  layoutScreen() {
    if (!this.tints) return;
    const {width, height, zoom} = this.cameras.main;
    for (const tint of this.tints) tint.setPosition(...this.screenPoint(0, 0)).setDisplaySize(width / zoom, height / zoom);
    this.bloom.setPosition(...this.screenPoint(width * IMPACT_X, height * HORIZON_Y))
      .setDisplaySize(width * 1.05 / zoom, Math.max(height * .34, width * .3) / zoom);
    for (const layer of [this.trail, this.sparks]) layer.setPosition(...this.screenPoint(0, 0)).setScale(1 / zoom);
    this.flash.setPosition(...this.screenPoint(0, 0)).setSize(width / zoom, height / zoom);
  }

  addShelf([, shopX, shopY]) {
    const x = shopX + SHELF_OFFSET[0], y = shopY + SHELF_OFFSET[1];
    for (const variant of [0, 1]) {
      if (!this.textures.exists('shelf-' + variant)) this.textures.addCanvas('shelf-' + variant, propTexture('shelf', variant));
    }
    if (!this.textures.exists('alert')) this.textures.addCanvas('alert', alertBubble());
    // Drawn just in front of the shop face; the player can never stand this far north.
    const image = this.add.image(x, y, 'shelf-0').setOrigin(.5, 1).setScale(1 / ART_SCALE).setDepth(shopY + .5);
    const marker = this.add.image(x, y - 20, 'alert').setOrigin(.5, 1).setScale(1 / ART_SCALE).setDepth(shopY + .6);
    this.tweens.add({targets: marker, y: y - 22.5, duration: 620, ease: 'Sine.inOut', yoyo: true, repeat: -1});
    this.shelf = {x, y, spot: [x, y + 9], image, marker};
    this.shelfTarget = {kind: 'shelf', name: '货架'};
  }

  addLighting(shop) {
    for (const period of PERIODS) {
      if (!this.textures.exists('tint-' + period)) this.textures.addCanvas('tint-' + period, tintTexture(period));
    }
    for (const [key, art] of [['glow', glowTexture], ['meteor', meteorHead], ['bloom', horizonBloom]]) {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, art());
    }
    const multiply = Phaser.BlendModes.MULTIPLY, add = Phaser.BlendModes.ADD;
    this.tints = [0, 1].map(() => this.add.image(0, 0, 'tint-morning').setOrigin(0).setScrollFactor(0)
      .setBlendMode(multiply).setDepth(LIGHT_DEPTH).setAlpha(0));
    this.lights = [];
    if (shop) {
      const [, sx, sy] = shop;
      for (const [dx, dy, width, height] of SHOP_WINDOWS) {
        const key = 'window-' + width + 'x' + height;
        if (!this.textures.exists(key)) this.textures.addCanvas(key, windowLight(width, height));
        this.lights.push(this.add.image(sx + dx, sy + dy, key).setOrigin(0).setScale(1 / ART_SCALE));
        this.lights.push(this.add.image(sx + dx + width / 2, sy + dy + height / 2, 'glow').setDisplaySize(width * 2.6, height * 3.2));
      }
      this.lights.push(this.add.image(sx - 23.7, sy - 65.2, 'glow').setDisplaySize(12, 12));
    }
    for (const light of this.lights) light.setBlendMode(add).setDepth(LIGHT_DEPTH + 1).setAlpha(0);
    const top = LIGHT_DEPTH + 2;
    this.bloom = this.add.image(0, 0, 'bloom').setOrigin(.5, 0).setScrollFactor(0).setBlendMode(add).setDepth(top).setAlpha(0);
    this.trail = this.add.graphics().setScrollFactor(0).setBlendMode(add).setDepth(top + 1);
    this.sparks = this.add.graphics().setScrollFactor(0).setDepth(top + 1);
    this.flash = this.add.rectangle(0, 0, 1, 1, 0xffd9a8).setOrigin(0).setScrollFactor(0)
      .setBlendMode(add).setDepth(top + 3).setAlpha(0);
    this.head = this.add.image(0, 0, 'meteor').setScrollFactor(0).setBlendMode(add).setDepth(top + 2).setVisible(false);
    this.period = null;
  }

  // Called by the UI with the saved period. `animate` is false on load.
  onPeriod(period, animate) {
    if (period === this.period) return;
    this.period = period;
    const duration = animate ? PERIOD_FADE_MS : 0;
    const [current, next] = this.tints;
    this.tints = [next, current];
    next.setTexture('tint-' + period);
    this.fade(next, 1, duration);
    this.fade(current, 0, duration);
    for (const light of this.lights) this.fade(light, WINDOW_LIGHT[period], duration);
    if (!this.cinema) this.fade(this.bloom, HORIZON_GLOW[period], duration);
  }

  fade(target, alpha, duration) {
    this.tweens.killTweensOf(target);
    if (duration) this.tweens.add({targets: target, alpha, duration, ease: 'Sine.inOut'});
    else target.setAlpha(alpha);
  }

  onShelves(tidy, animate) {
    if (!this.shelf) return;
    const {image, marker, x, y} = this.shelf;
    image.setTexture('shelf-' + Number(tidy));
    marker.setVisible(!tidy);
    if (!animate) return;
    const scale = 1 / ART_SCALE;
    this.tweens.add({targets: image, scaleY: {from: scale * .86, to: scale}, scaleX: {from: scale * 1.08, to: scale},
      duration: 420, ease: 'Back.out'});
    for (let i = 0; i < 7; i++) {
      const spark = this.add.image(x - 10 + i * 3.3, y - 6 - (i % 3) * 4, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(7, 7).setDepth(image.depth + .2).setAlpha(0);
      this.tweens.add({targets: spark, alpha: {from: .95, to: 0}, y: spark.y - 9, delay: i * 55, duration: 700,
        ease: 'Quad.out', onComplete: () => spark.destroy()});
    }
  }

  // Plays the fall once. The UI calls this only when the backend returned meteor_fell.
  playMeteor(say) {
    this.finishMeteor?.();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.facing = 'up';
    this.stand();
    this.focus = {x: this.body.center.x, y: 0};
    this.npcBubbles.forEach(bubble => bubble.setVisible(false));
    this.cinema = {elapsed: 0, said: new Set(), points: [], sparks: [], reduced, say, alerts: []};
    return new Promise(resolve => {
      this.finishMeteor = () => {
        this.endMeteor();
        this.finishMeteor = null;
        resolve();
      };
    });
  }

  skipMeteor() {
    this.finishMeteor?.();
  }

  endMeteor() {
    const cinema = this.cinema;
    if (!cinema) return;
    this.cinema = null;
    this.focus = null;
    this.head.setVisible(false);
    this.tweens.killTweensOf(this.flash);
    this.flash.setAlpha(0);
    this.trail.clear();
    this.sparks.clear();
    this.tweens.killTweensOf(cinema.alerts);
    for (const alert of cinema.alerts) alert.destroy();
    this.npcBubbles.forEach(bubble => bubble.setVisible(true));
    this.fade(this.bloom, HORIZON_GLOW[this.period], 900);
  }

  stepMeteor(delta) {
    const cinema = this.cinema;
    const {width: w, height: h} = this.cameras.main;
    const at = cinema.elapsed += delta;
    const cue = (name, time, action) => {
      if (at >= time && !cinema.said.has(name)) {
        cinema.said.add(name);
        action();
      }
    };
    cue('caption1', METEOR.caption1, () => cinema.say('天边划过一道亮光——'));
    cue('impact', METEOR.impact, () => {
      cinema.say('远处传来一声闷响。');
      if (!cinema.reduced) {
        this.flash.setAlpha(.32);
        this.tweens.add({targets: this.flash, alpha: 0, duration: 700, ease: 'Quad.out'});
        this.cameras.main.shake(520, .0012);
      }
      navigator.vibrate?.([30, 40, 60]);
      this.tweens.killTweensOf(this.bloom);
      this.tweens.chain({targets: this.bloom, tweens: [
        {alpha: 1, duration: 520, ease: 'Quad.out'},
        {alpha: HORIZON_GLOW.dusk, duration: 2600, ease: 'Sine.inOut'}
      ]});
      const people = [[this.player.x, this.player.y - 30], ...this.map.npcs.map(({at: [x, y]}) => [x, y - 28])];
      for (const [x, y] of people) {
        const alert = this.add.image(x, y, 'alert').setOrigin(.5, 1).setDepth(LIGHT_DEPTH - 1).setScale(0);
        this.tweens.add({targets: alert, scale: 1 / ART_SCALE, duration: 260, ease: 'Back.out', delay: 160});
        cinema.alerts.push(alert);
      }
    });
    cue('caption3', METEOR.caption3, () => {
      cinema.say('镇上的人抬头望了一眼，又各忙各的。');
      this.tweens.add({targets: cinema.alerts, alpha: 0, duration: 500});
      this.focus = null;
    });

    // The streak dives from the upper right toward the treeline and shrinks as it recedes.
    const t = Phaser.Math.Clamp((at - METEOR.start) / METEOR.travel, 0, 1);
    const flying = at >= METEOR.start && t < 1;
    const size = Math.min(w, h);
    if (flying) {
      const ease = t * t * (3 - 2 * t) * .35 + t * .65;
      const x = Phaser.Math.Linear(1.08, IMPACT_X, ease) * w;
      const y = Phaser.Math.Linear(HORIZON_Y + .02, HORIZON_Y + .15, ease) * h - Math.sin(ease * Math.PI) * .03 * h;
      const fade = t > .78 ? 1 - (t - .78) / .22 : 1;
      const radius = size * (.085 - .05 * t);
      this.head.setVisible(true).setPosition(...this.screenPoint(x, y))
        .setDisplaySize(radius / this.cameras.main.zoom * 2, radius / this.cameras.main.zoom * 2).setAlpha(fade);
      cinema.points.push({x, y, fade});
      if (cinema.points.length > 26) cinema.points.shift();
      if (Math.random() < .8) {
        cinema.sparks.push({x, y, vx: (Math.random() - .2) * size * .12, vy: (Math.random() * .6 + .2) * size * .1,
          life: 0, max: 380 + Math.random() * 320, size: Math.max(2, Math.round(size * (.006 + Math.random() * .006)))});
      }
    } else {
      this.head.setVisible(false);
      cinema.points.shift();
    }

    this.trail.clear();
    const points = cinema.points;
    for (let i = 1; i < points.length; i++) {
      const k = i / points.length;
      const a = points[i - 1], b = points[i];
      this.trail.lineStyle(size * (.004 + .03 * k), 0xffd39a, k * .75 * b.fade);
      this.trail.lineBetween(a.x, a.y, b.x, b.y);
      this.trail.lineStyle(size * (.002 + .011 * k), 0xfffbe6, k * b.fade);
      this.trail.lineBetween(a.x, a.y, b.x, b.y);
    }
    // Square sparks keep the pixel feel of the sprites.
    this.sparks.clear();
    cinema.sparks = cinema.sparks.filter(spark => (spark.life += delta) < spark.max);
    for (const spark of cinema.sparks) {
      const k = spark.life / spark.max;
      const sx = spark.x + spark.vx * spark.life / 1000, sy = spark.y + spark.vy * spark.life / 1000;
      this.sparks.fillStyle(k < .4 ? 0xfff2c4 : 0xf29a55, 1 - k);
      this.sparks.fillRect(Math.round(sx), Math.round(sy), spark.size, spark.size);
    }
    if (at >= METEOR.end) this.finishMeteor?.();
  }

  stand() {
    this.strideDistance = 0;
    this.showFrame(this.playerArt.directions[this.facing].idle);
  }

  showFrame(frame) {
    if (this.player.frame.name !== frame) this.player.setFrame(frame);
  }

  advancePose(distance) {
    if (distance < 1e-6) {
      this.stand();
      return;
    }
    const frames = this.playerArt.directions[this.facing].walk;
    const stride = this.playerArt.stridePixels;
    this.strideDistance = (this.strideDistance + distance) % stride;
    this.showFrame(frames[Math.floor(this.strideDistance / stride * frames.length)]);
  }

  stepPlayer() {
    const input = this.ui.direction(this.stepMs);
    this.facing = facingDirection(input, this.facing);
    this.previousFeet.set(this.body.center.x, this.body.bottom);
    this.body.setVelocity(input.x * WALK_SPEED, input.y * WALK_SPEED);
    // Arcade integrates velocity and resolves collisions before we measure the step.
    this.physics.world.singleStep();
    const x = this.body.center.x, y = this.body.bottom;
    this.advancePose(Math.hypot(x - this.previousFeet.x, y - this.previousFeet.y));

    this.previousScroll.copy(this.scroll);
    this.getFollowTarget(this.scrollTarget);
    this.scroll.lerp(this.scrollTarget, this.focus ? CINEMA_CAMERA_LERP : CAMERA_LERP);
  }

  renderPlayer(alpha) {
    const lerp = Phaser.Math.Linear;
    const sx = lerp(this.previousScroll.x, this.scroll.x, alpha);
    const sy = lerp(this.previousScroll.y, this.scroll.y, alpha);
    this.cameras.main.setScroll(sx, sy);
    const px = lerp(this.previousFeet.x, this.body.center.x, alpha);
    const py = lerp(this.previousFeet.y, this.body.bottom, alpha);
    this.player.setPosition(px, py);
    const depth = Math.round(py) + .1;
    if (this.player.depth !== depth) {
      this.player.setDepth(depth);
      this.showSceneryAt(depth);
    }
  }

  update(_time, delta) {
    // Keep the fractional tick for rendering. Limit catch-up after a suspended tab.
    this.remainderMs += Math.min(delta, MAX_CATCHUP_MS);
    while (this.remainderMs + 1e-8 >= this.stepMs) {
      this.stepPlayer();
      this.remainderMs -= this.stepMs;
    }
    this.remainderMs = Math.max(0, this.remainderMs);
    this.renderPlayer(this.remainderMs / this.stepMs);

    if (this.cinema) this.stepMeteor(Math.min(delta, MAX_CATCHUP_MS));

    const px = Math.round(this.body.center.x), py = Math.round(this.body.bottom);
    let nearby = nearestPerson(this.map.npcs, this.barriers, px, py);
    if (this.shelf && this.ui.shelfPending()) {
      const reach = Math.hypot(px - this.shelf.spot[0], py - this.shelf.spot[1]);
      const person = nearby ? Math.hypot(px - nearby.at[0], py - nearby.at[1]) : Infinity;
      if (reach <= SHELF_REACH && reach < person) nearby = this.shelfTarget;
    }
    if (nearby !== this.ui.nearby) this.ui.setNearby(nearby);
    this.ui.setArea(areaName(this.map, px, py));
  }
}
