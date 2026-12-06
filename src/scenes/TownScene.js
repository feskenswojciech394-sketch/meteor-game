import { actorTexture, talkBubble } from '../art/actors.js';
import { scenery, propTexture } from '../art/scenery.js';
import { terrainTexture } from '../art/terrain.js';
import { ART_SCALE } from '../art/illustration.js';
import { cacheScenery } from './scenery-cache.js';

const WALK_SPEED = 67;
const TALK_RADIUS = 27;
const CAMERA_LERP = 0.1; // per 60 Hz physics tick
const MAX_CATCHUP_MS = 250;
const FACING_AXIS_RATIO = 1.25;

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
    tiles.forEach((row,y) => [...row].forEach((tile,x) => {
      if (tile === '#' || tile === '~') this.addSolid(x*tileSize,y*tileSize,tileSize,tileSize);
    }));
    const sceneryImages = this.map.props.map(prop => this.addProp(prop, groundPaint)).filter(Boolean);
    this.textures.addCanvas('ground', ground);
    this.add.image(0,0,'ground').setOrigin(0).setDisplaySize(this.worldWidth, this.worldHeight).setDepth(-100);
    this.textures.addSpriteSheet('hero', this.playerArt.sheet, this.playerArt);
    this.textures.addCanvas('keeper', actorTexture('keeper'));
    this.textures.addCanvas('talk-bubble', talkBubble());

    // Rendered sprites use their feet as the origin. A small separate body slides along walls.
    this.walker = this.add.zone(spawn[0],spawn[1]-3,10,6);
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
      this.addSolid(x-5,y-5,10,5,person.id);
      sceneryImages.push(this.add.image(x,y-27,'talk-bubble').setOrigin(.5,1).setScale(1 / ART_SCALE).setDepth(y+.2));
    }
    this.showSceneryAt = cacheScenery(this, sceneryImages, tileSize * 2);
    this.resize();
    this.scale.on('resize',this.resize,this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resize, this);
      this.ui.onStop = null;
    });
    this.update(0, 0);
    document.getElementById('pause').disabled = false;
    document.getElementById('loading').hidden = true;
  }

  addSolid(x,y,width,height,owner = null) {
    this.solids.add(this.add.zone(x+width/2,y+height/2,width,height));
    this.barriers.push({rect:new Phaser.Geom.Rectangle(x,y,width,height), owner});
  }

  addProp([kind,x,y,count], groundPaint) {
    const definition = scenery[kind];
    const variant = kind === 'fence' ? count : Math.abs(x*7+y*13)%3;
    const key = kind+'-'+variant;
    if (!this.textures.exists(key)) this.textures.addCanvas(key,propTexture(kind,variant));
    const source = this.textures.get(key).getSourceImage();
    const w = source.width / ART_SCALE, h = source.height / ART_SCALE;
    if (['garden','flowers','reeds'].includes(kind)) {
      groundPaint.drawImage(source, x - w / 2, y - h, w, h);
      return;
    }
    const footprint = kind === 'fence' ? [-w/2,-11,w,9] : definition.body;
    if (footprint) {
      const [dx,dy,w,h] = footprint;
      this.addSolid(x+dx,y+dy,w,h);
    }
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
  }

  getFollowTarget(out) {
    this.cameras.main.getScroll(this.body.center.x, this.body.bottom - this.lookAhead, out);
  }

  nearestPerson(x,y) {
    let closest = null, distance = TALK_RADIUS;
    for (const person of this.map.npcs) {
      const [px,py] = person.at;
      const d = Math.hypot(px-x,py-y);
      if (d > distance) continue;
      const sight = new Phaser.Geom.Line(x,y-3,px,py-3);
      if (this.barriers.some(({rect,owner}) => owner !== person.id && Phaser.Geom.Intersects.LineToRectangle(sight,rect))) continue;
      closest = person;
      distance = d;
    }
    return closest;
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
    this.scroll.lerp(this.scrollTarget, CAMERA_LERP);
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

    const px = Math.round(this.body.center.x), py = Math.round(this.body.bottom);
    const nearby = this.nearestPerson(px,py);
    if (nearby !== this.ui.nearby) this.ui.setNearby(nearby);
    const area = this.map.areas.find(({rect:[x,y,w,h]}) => px >= x && py >= y && px < x+w && py < y+h);
    this.ui.setArea(area?.name ?? this.map.defaultArea);
  }
}
