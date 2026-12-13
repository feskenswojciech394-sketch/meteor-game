import { keeperTexture, talkBubble, alertBubble } from '../art/actors.js';
import { RES } from '../art/pixel.js';
import { propTexture, scenery } from '../art/scenery.js';
import { sparkle } from '../art/sky.js';
import { terrainTexture, waterFrames } from '../art/terrain.js';
import { areaName, nearestPerson, npcBarrier, playerCollider, propBarrier, terrainBarriers } from '../core/world-rules.mjs';
import { cacheScenery } from './scenery-cache.js';
import { Lighting, LIGHT_DEPTH } from './lighting.js';
import { MeteorCutscene } from './meteor.js';

const WALK_SPEED = 67;
const CAMERA_LERP = 0.1; // per 60 Hz physics tick
const CINEMA_CAMERA_LERP = 0.035;
const MAX_CATCHUP_MS = 250;
const FACING_AXIS_RATIO = 1.25;
const WATER_FRAME_MS = 520;
// Flat props are painted into the ground texture and never cover the player.
const DECALS = new Set(['garden', 'flowers', 'reeds']);

// The produce stall stands under the shop's left window, just in front of its wall.
const SHELF_OFFSET = [-24, -3];
const SHELF_REACH = 20;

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

// Textures carry RES texels per map unit. The foot texel is the origin, so art
// lines up with whole map units.
function footOrigin(image) {
  return image.setOrigin(Math.floor(image.width / 2) / image.width, 1).setScale(1 / RES);
}

// Map units from the feet to just above the head, for bubbles and alerts.
function headroom(sprite) {
  return Math.max(25, Math.ceil(sprite.displayHeight) + 1);
}

// The four-way facing from one point toward another.
function facingToward(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export class TownScene extends Phaser.Scene {
  constructor(map, ui, playerArt) {
    super('town');
    this.map = map;
    this.ui = ui;
    this.playerArt = playerArt;
  }

  ensureTexture(key, factory) {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, factory());
    return key;
  }

  create() {
    const {tiles, tileSize, spawn, npcs} = this.map;
    this.worldWidth = tiles[0].length * tileSize;
    this.worldHeight = tiles.length * tileSize;
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight).setRoundPixels(false);

    const {canvas: ground, ground: groundMap} = terrainTexture(this.map);
    const groundPaint = ground.getContext('2d');
    this.solids = this.physics.add.staticGroup();
    this.barriers = [];
    for (const barrier of terrainBarriers(this.map)) this.addSolid(barrier);
    const standing = this.map.props.map(prop => this.addProp(prop, groundPaint)).filter(Boolean);
    this.textures.addCanvas('ground', ground);
    this.add.image(0, 0, 'ground').setOrigin(0).setScale(1 / RES).setDepth(-100);
    this.addWater(groundMap);

    this.addPlayer(spawn);
    this.ensureTexture('keeper', keeperTexture);
    this.ensureTexture('talk-bubble', talkBubble);
    this.npcBubbles = [];
    this.npcSprites = new Map();
    for (const person of npcs) {
      const [x, y] = person.at;
      const sprite = this.addPerson(person);
      // Built-in figures can join the cached scenery rows; sheet sprites change frames.
      if (!this.npcSprites.has(person.id)) standing.push(sprite);
      this.addSolid(npcBarrier(person));
      const bubble = footOrigin(this.add.image(x, y - headroom(sprite), 'talk-bubble')).setDepth(LIGHT_DEPTH - 2);
      bubble.baseY = bubble.y;
      this.npcBubbles.push(bubble);
    }
    this.showSceneryAt = cacheScenery(this, standing, tileSize * 2);

    const shop = this.map.props.find(([kind]) => kind === 'shop');
    if (shop) this.addShelf(shop);
    this.lighting = new Lighting(this, shop);
    this.meteor = new MeteorCutscene(this, this.lighting);
    this.ui.attach(this, {shelf: Boolean(shop)});
    this.resize();
    this.scale.on('resize', this.resize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resize, this);
      this.ui.onStop = null;
      this.ui.view = null;
    });
    this.update(0, 0);
    this.ui.ready();
  }

  addPlayer(spawn) {
    // Rendered sprites use their feet as the origin. A small separate body slides along walls.
    this.walker = this.add.zone(spawn[0], spawn[1] - playerCollider.height / 2, playerCollider.width, playerCollider.height);
    this.physics.add.existing(this.walker);
    this.body = this.walker.body;
    this.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.walker, this.solids);
    this.facing = 'down';
    this.strideDistance = 0;
    this.textures.addSpriteSheet('hero', this.playerArt.sheet, this.playerArt);
    this.player = this.add.image(...spawn, 'hero', this.playerArt.directions.down.idle)
      .setOrigin(.5, 1).setScale(1 / this.playerArt.pixelsPerUnit);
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
  }

  addSolid(barrier) {
    const {x, y, width, height} = barrier;
    this.solids.add(this.add.zone(x + width / 2, y + height / 2, width, height));
    this.barriers.push(barrier);
  }

  addProp([kind, x, y, count], groundPaint) {
    const variant = kind === 'fence' ? count : Math.abs(x * 7 + y * 13) % (scenery[kind]?.variants ?? 1);
    const key = this.ensureTexture(kind + '-' + variant, () => propTexture(kind, variant));
    const source = this.textures.get(key).getSourceImage();
    if (DECALS.has(kind)) {
      groundPaint.drawImage(source, Math.round(x) * RES - Math.floor(source.width / 2), Math.round(y) * RES - source.height);
      return null;
    }
    const barrier = propBarrier(kind, x, y, source.width / RES);
    if (barrier) this.addSolid(barrier);
    return footOrigin(this.add.image(Math.round(x), Math.round(y), key)).setDepth(y);
  }

  // Three ripple layers take turns over the pond.
  addWater(groundMap) {
    const frames = waterFrames(groundMap, this.map.seed ?? 1);
    this.water = frames.map((frame, i) => {
      this.textures.addCanvas('water-' + i, frame);
      return this.add.image(0, 0, 'water-' + i).setOrigin(0).setScale(1 / RES).setDepth(-99).setVisible(i === 0);
    });
  }

  addShelf([, shopX, shopY]) {
    const x = shopX + SHELF_OFFSET[0], y = shopY + SHELF_OFFSET[1];
    for (const variant of [0, 1]) this.ensureTexture('shelf-' + variant, () => propTexture('shelf', variant));
    this.ensureTexture('alert', alertBubble);
    this.ensureTexture('sparkle', sparkle);
    // Drawn just in front of the shop face; the player can never stand this far north.
    const image = footOrigin(this.add.image(x, y, 'shelf-0')).setDepth(shopY + .5);
    const marker = footOrigin(this.add.image(x, y - 19, 'alert')).setDepth(LIGHT_DEPTH - 2);
    marker.baseY = marker.y;
    this.shelf = {x, y, spot: [x, y + 9], image, marker};
    this.shelfTarget = {kind: 'shelf', name: '货架'};
  }

  resize() {
    const camera = this.cameras.main;
    if (this.viewWidth === camera.width && this.viewHeight === camera.height) return;
    this.viewWidth = camera.width;
    this.viewHeight = camera.height;
    // Zoom by multiples of RES, so each texel covers the same whole number of canvas pixels.
    const cover = Math.max(camera.width / this.worldWidth, camera.height / this.worldHeight);
    const zoom = RES * Math.max(1, Math.ceil(cover / RES - .01));
    camera.setZoom(zoom);
    this.lookAhead = Phaser.Math.Clamp(235 - camera.height / zoom, 22, 42);
    this.getFollowTarget(this.scroll);
    this.previousScroll.copy(this.scroll);
    this.lighting.layout();
    this.meteor.layout();
  }

  getFollowTarget(out) {
    if (this.focus) this.cameras.main.getScroll(this.focus.x, this.focus.y, out);
    else this.cameras.main.getScroll(this.body.center.x, this.body.bottom - this.lookAhead, out);
  }

  releaseFocus() {
    this.focus = null;
  }

  // Screen-fixed objects are positioned in canvas pixels. Phaser zooms scroll-free
  // objects about the view centre, so undo that zoom here.
  screenPoint(x, y) {
    const camera = this.cameras.main;
    const z = camera.zoom;
    return [x / z + camera.width / 2 * (1 - 1 / z), y / z + camera.height / 2 * (1 - 1 / z)];
  }

  // Called by the UI with the saved period. `animate` is false on load.
  onPeriod(period, animate) {
    this.lighting.setPeriod(period, animate);
  }

  onShelves(tidy, animate) {
    if (!this.shelf) return;
    const {image, marker, x, y} = this.shelf;
    image.setTexture('shelf-' + Number(tidy));
    marker.setVisible(!tidy);
    if (!animate) return;
    for (let i = 0; i < 6; i++) {
      const spark = this.add.image(x - 10 + i * 4, y - 8 - (i % 3) * 4, 'sparkle').setDepth(LIGHT_DEPTH - 2).setAlpha(0);
      this.tweens.add({targets: spark, alpha: {from: 1, to: 0}, y: spark.y - 8, delay: i * 70, duration: 650,
        ease: 'Quad.out', onComplete: () => spark.destroy()});
    }
  }

  // NPCs with cast art use its sheet; anyone else gets the built-in figure.
  addPerson(person) {
    const [x, y] = person.at;
    const art = this.ui.cast?.[person.id]?.art;
    if (!art) return footOrigin(this.add.image(x, y, 'keeper')).setDepth(y);
    const key = 'npc-' + person.id;
    if (!this.textures.exists(key)) this.textures.addSpriteSheet(key, art.sheet, art);
    const sprite = this.add.image(x, y, key, art.directions.down.idle)
      .setOrigin(.5, 1).setScale(1 / art.pixelsPerUnit).setDepth(y);
    this.npcSprites.set(person.id, {sprite, art});
    return sprite;
  }

  // A speaker turns to face the player while talking, then looks back down the street.
  onTalk(person) {
    for (const [id, {sprite, art}] of this.npcSprites) {
      const talking = person?.id === id;
      const facing = talking ? facingToward(this.player.x - sprite.x, this.player.y - sprite.y) : 'down';
      sprite.setFrame(art.directions[facing].idle);
    }
  }

  // Plays the fall once. The UI calls this only when the backend returned meteor_fell.
  // `cg` is the event CG layer (ui/cg.js) the cutscene cuts to.
  playMeteor(say, cg = null) {
    this.facing = 'up';
    this.stand();
    this.focus = {x: this.body.center.x, y: 0};
    this.npcBubbles.forEach(bubble => bubble.setVisible(false));
    const people = [[this.player.x, this.player.y - headroom(this.player)],
      ...this.npcBubbles.map(bubble => [bubble.x, bubble.baseY])];
    return this.meteor.play(say, people, cg).then(() => {
      this.focus = null;
      this.npcBubbles.forEach(bubble => bubble.setVisible(true));
    });
  }

  skipMeteor() {
    this.meteor.skip();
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
    this.cameras.main.setScroll(lerp(this.previousScroll.x, this.scroll.x, alpha), lerp(this.previousScroll.y, this.scroll.y, alpha));
    const px = lerp(this.previousFeet.x, this.body.center.x, alpha);
    const py = lerp(this.previousFeet.y, this.body.bottom, alpha);
    this.player.setPosition(px, py);
    const depth = Math.round(py) + .1;
    if (this.player.depth !== depth) {
      this.player.setDepth(depth);
      this.showSceneryAt(depth);
    }
  }

  // Idle motion steps in whole art pixels, like a hand-animated sprite.
  animate(time) {
    const water = Math.floor(time / WATER_FRAME_MS) % this.water.length;
    this.water.forEach((layer, i) => layer.setVisible(i === water));
    const bob = Math.floor(time / 420) % 2;
    for (const bubble of this.npcBubbles) bubble.y = bubble.baseY - bob / RES;
    if (this.shelf) this.shelf.marker.y = this.shelf.marker.baseY - (Math.floor(time / 380) % 2) / RES;
  }

  update(time, delta) {
    // Keep the fractional tick for rendering. Limit catch-up after a suspended tab.
    this.remainderMs += Math.min(delta, MAX_CATCHUP_MS);
    while (this.remainderMs + 1e-8 >= this.stepMs) {
      this.stepPlayer();
      this.remainderMs -= this.stepMs;
    }
    this.remainderMs = Math.max(0, this.remainderMs);
    this.renderPlayer(this.remainderMs / this.stepMs);
    this.meteor.step(Math.min(delta, MAX_CATCHUP_MS));
    this.animate(time);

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
