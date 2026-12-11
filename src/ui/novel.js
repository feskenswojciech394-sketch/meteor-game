// Visual-novel portraits. Each character's standing art is an ordinary image
// in its own DOM layer inside the conversation dialog, drawn smooth at screen
// resolution above the pixel canvas. assets/portraits/portraits.json maps an
// NPC id to its expressions; see assets/portraits/README.md.
const MANIFEST = './assets/portraits/portraits.json';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class PortraitStage {
  constructor(layer) {
    this.layer = layer;
    this.cast = {};
    this.actor = null;
    this.figure = null;
    this.expression = null;
    this.ready = fetch(MANIFEST)
      .then(response => (response.ok ? response.json() : {}))
      .then(cast => { this.cast = cast; })
      .catch(error => console.warn('立绘清单无法读取', error));
  }

  // The manifest names files relative to itself.
  file(path) {
    return new URL(path, new URL(MANIFEST, document.baseURI)).href;
  }

  entry(speaker) {
    const entry = speaker && this.cast[speaker.id];
    return entry?.expressions ? entry : null;
  }

  // Shows the speaker's figure, or clears the layer when they have no art.
  // Returns the manifest entry so the text box can take its name colour.
  enter(speaker) {
    const entry = this.entry(speaker);
    this.clear();
    if (!entry) return null;
    for (const path of Object.values(entry.expressions)) {
      const image = new Image();
      image.src = this.file(path);
    }
    const figure = document.createElement('div');
    figure.className = 'figure';
    figure.dataset.side = entry.side === 'right' ? 'right' : 'left';
    figure.dataset.id = speaker.id;
    const pose = document.createElement('div');
    pose.className = 'pose';
    figure.append(pose);
    this.layer.append(figure);
    this.actor = {speaker, entry};
    this.figure = figure;
    this.pose = pose;
    if (!reducedMotion()) figure.classList.add('entering');
    return entry;
  }

  // A line's own expression wins; then the manifest's stand-in cue for that
  // dialogue and line number; then the character's default.
  expressionFor(line) {
    const {speaker, entry} = this.actor;
    const cue = entry.cues?.[speaker.dialogue]?.[line.number - 1];
    for (const name of [line.expression, cue, entry.default]) {
      if (name && entry.expressions[name]) return name;
    }
    return Object.keys(entry.expressions)[0];
  }

  show(line) {
    if (!this.actor || line.speaker !== this.actor.speaker) return;
    const name = this.expressionFor(line);
    if (name === this.expression) return;
    const first = this.expression === null;
    this.expression = name;
    const face = new Image();
    face.className = 'face';
    face.alt = '';
    face.decoding = 'async';
    face.draggable = false;
    face.src = this.file(this.actor.entry.expressions[name]);
    face.dataset.expression = name;
    const {figure, pose} = this;
    const swap = () => {
      if (this.figure !== figure || this.expression !== name) return;
      const previous = [...pose.querySelectorAll('.face')];
      pose.append(face);
      figure.dataset.expression = name;
      if (first || reducedMotion()) {
        previous.forEach(old => old.remove());
        return;
      }
      face.classList.add('fading');
      face.addEventListener('animationend', () => previous.forEach(old => old.remove()), {once: true});
      pose.classList.remove('hop');
      void pose.offsetWidth;
      pose.classList.add('hop');
    };
    // Swap once the new face has decoded so the figure never flashes empty.
    face.decode().then(swap, swap);
  }

  clear() {
    this.layer.replaceChildren();
    this.actor = null;
    this.figure = null;
    this.pose = null;
    this.expression = null;
  }
}
