// The portrait stage behind the conversation box: the NPC stands on the left,
// the protagonist on the right. Whoever speaks steps forward, slightly larger
// and fully lit; the listener shrinks back into shadow. The art is ordinary
// images drawn smooth at screen resolution, a layer apart from the pixel scene.
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function restart(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

// One slot. Expressions share a canvas: the new one fades in over the old with a small hop.
class Figure {
  constructor(element) {
    this.element = element;
    this.src = null;
  }

  clear() {
    this.element.replaceChildren();
    this.element.classList.remove('entering', 'hop', 'speaking');
    this.src = null;
  }

  enter() {
    if (!reducedMotion()) restart(this.element, 'entering');
  }

  set(src, isLive) {
    if (src === this.src) return;
    const first = this.src === null;
    this.src = src;
    const image = new Image();
    image.className = 'pose';
    image.alt = '';
    image.draggable = false;
    image.src = src;
    const place = () => {
      if (this.src !== src || !isLive()) return;
      const previous = [...this.element.children];
      this.element.append(image);
      if (first || reducedMotion()) {
        previous.forEach(old => old.remove());
        return;
      }
      image.classList.add('fading');
      image.addEventListener('animationend', () => previous.forEach(old => old.remove()), {once: true});
      restart(this.element, 'hop');
    };
    // Swap once decoded so the figure never flashes empty.
    image.decode().then(place, place);
  }
}

export class PortraitStage {
  constructor(dialog) {
    this.dialog = dialog;
    this.figures = {
      left: new Figure(dialog.querySelector('.figure.left')),
      right: new Figure(dialog.querySelector('.figure.right'))
    };
    this.speaking = null;
  }

  get live() {
    return () => this.dialog.open;
  }

  // Both figures arrive in shadow; the first speaker then steps into the light.
  open(left, right) {
    this.clear();
    this.figures.left.set(left, this.live);
    this.figures.right.set(right, this.live);
    this.figures.left.enter();
    this.figures.right.enter();
  }

  // `side` is 'left' or 'right'; `src` is that speaker's portrait for the line.
  speak(side, src) {
    const figure = this.figures[side];
    figure.set(src, this.live);
    if (side === this.speaking) return;
    this.speaking = side;
    // Wait a frame on the first line so the step forward is seen.
    const light = () => {
      for (const [name, each] of Object.entries(this.figures)) each.element.classList.toggle('speaking', name === side);
    };
    if (reducedMotion()) light();
    else requestAnimationFrame(() => requestAnimationFrame(light));
  }

  clear() {
    this.speaking = null;
    Object.values(this.figures).forEach(figure => figure.clear());
  }
}
