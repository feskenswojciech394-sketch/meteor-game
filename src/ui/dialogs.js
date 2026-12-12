import { drawPortrait } from '../art/actors.js';
import { portraitFor } from '../art/cast.js';
import { goodsIcon } from '../art/scenery.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const CHAR_MS = 34;
const PAUSE_MS = {'，': 120, '、': 120, '。': 220, '！': 220, '？': 220, '…': 160, '—': 90};

// The bottom text box. Lines type out; a tap while typing shows the rest at once,
// and a tap anywhere outside the buttons moves on through onAdvance.
// The dialog carries [data-typing] until the whole line is shown.
// Speakers with cast art stand behind the box as smooth half-length portraits,
// a layer apart from the pixel scene; others get the small pixel portrait.
export class ConversationBox {
  constructor(onAdvance) {
    this.dialog = document.getElementById('conversation');
    this.line = document.getElementById('line');
    this.next = document.getElementById('next');
    this.portrait = document.getElementById('portrait');
    this.figure = this.dialog.querySelector('.figure');
    this.timer = null;
    this.full = '';
    this.dialog.addEventListener('close', () => {
      this.stopTyping();
      this.figure.replaceChildren();
    });
    this.dialog.addEventListener('click', event => {
      if (!event.target.closest('button')) onAdvance();
    });
  }

  get open() { return this.dialog.open; }
  get typing() { return this.timer !== null; }

  // `actor` is the speaker's loaded cast art; without it the pixel portrait is drawn.
  start(name, actor = null) {
    document.getElementById('speaker').textContent = name;
    this.actor = actor;
    this.pose = null;
    this.figure.replaceChildren();
    this.dialog.classList.toggle('staged', Boolean(actor));
    if (!actor) drawPortrait(this.portrait, 'keeper');
    else if (!reducedMotion()) {
      this.figure.classList.remove('entering', 'hop');
      void this.figure.offsetWidth;
      this.figure.classList.add('entering');
    }
    this.dialog.showModal();
    this.next.focus({preventScroll: true});
  }

  // Expressions share one canvas: the new one fades in over the old with a small hop.
  setPose(src) {
    if (src === this.pose) return;
    const first = this.pose === null;
    this.pose = src;
    const image = new Image();
    image.className = 'pose';
    image.alt = '';
    image.draggable = false;
    image.src = src;
    const place = () => {
      if (this.pose !== src || !this.dialog.open) return;
      const previous = [...this.figure.children];
      this.figure.append(image);
      if (first || reducedMotion()) {
        previous.forEach(old => old.remove());
        return;
      }
      image.classList.add('fading');
      image.addEventListener('animationend', () => previous.forEach(old => old.remove()), {once: true});
      this.figure.classList.remove('hop');
      void this.figure.offsetWidth;
      this.figure.classList.add('hop');
    };
    image.decode().then(place, place);
  }

  show(line) {
    const {text, number, total, last} = line;
    if (this.actor) this.setPose(portraitFor(this.actor, line));
    document.getElementById('line-count').textContent = number + ' / ' + total;
    this.next.textContent = last ? '结束' : '继续';
    this.full = text;
    this.stopTyping();
    this.line.setAttribute('aria-label', text);
    if (reducedMotion()) {
      this.line.textContent = text;
      return;
    }
    let shown = 0;
    this.dialog.dataset.typing = '';
    const tick = () => {
      shown++;
      this.line.textContent = text.slice(0, shown);
      if (shown >= text.length) {
        this.stopTyping();
        return;
      }
      this.timer = setTimeout(tick, CHAR_MS + (PAUSE_MS[text[shown - 1]] ?? 0));
    };
    this.line.textContent = '';
    this.timer = setTimeout(tick, CHAR_MS);
  }

  // Returns true when the tap only completed the typing.
  skipTyping() {
    if (!this.typing) return false;
    this.stopTyping();
    this.line.textContent = this.full;
    return true;
  }

  stopTyping() {
    clearTimeout(this.timer);
    this.timer = null;
    delete this.dialog.dataset.typing;
  }

  close() {
    this.dialog.close();
  }
}

// The shelf panel. Each tipped good is a button; the caller records the result.
export class TidyPanel {
  constructor(onFinished, onClosed) {
    this.dialog = document.getElementById('tidy');
    this.done = document.getElementById('tidy-done');
    this.goods = [...this.dialog.querySelectorAll('.good')];
    this.onFinished = onFinished;
    this.finished = false;
    for (const good of this.goods) {
      good.querySelector('canvas').replaceWith(this.art(good, true));
      good.setAttribute('aria-label', '扶正' + good.dataset.name);
      good.addEventListener('click', () => this.place(good));
    }
    document.getElementById('close-tidy').addEventListener('click', () => this.dialog.close());
    this.done.addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('close', () => {
      if (!this.finished) return;
      this.finished = false;
      onClosed();
    });
  }

  get open() { return this.dialog.open; }

  art(good, tipped) {
    const art = goodsIcon(good.dataset.good, tipped);
    art.setAttribute('aria-hidden', 'true');
    return art;
  }

  show() {
    this.updateCount();
    this.dialog.showModal();
    (this.goods.find(good => !good.classList.contains('placed')) ?? this.done).focus({preventScroll: true});
  }

  close() {
    this.dialog.close();
  }

  placeNext() {
    const good = this.goods.find(item => !item.classList.contains('placed'));
    if (good) this.place(good);
    else this.dialog.close();
  }

  place(good) {
    if (good.classList.contains('placed') || this.dialog.classList.contains('complete')) return;
    good.classList.add('placed');
    good.querySelector('canvas').replaceWith(this.art(good, false));
    good.setAttribute('aria-disabled', 'true');
    good.setAttribute('aria-label', good.dataset.name + '已摆好');
    navigator.vibrate?.(12);
    if (this.updateCount()) {
      this.goods.find(item => !item.classList.contains('placed')).focus({preventScroll: true});
      return;
    }
    if (!this.onFinished()) {
      // The progress was not recorded: put the last good back so it can be retried.
      good.classList.remove('placed');
      good.querySelector('canvas').replaceWith(this.art(good, true));
      good.removeAttribute('aria-disabled');
      good.setAttribute('aria-label', '扶正' + good.dataset.name);
      this.updateCount();
      return;
    }
    this.finished = true;
    this.dialog.classList.add('complete');
    document.getElementById('tidy-hint').textContent = '货架整整齐齐，店主会满意的。';
    this.done.focus({preventScroll: true});
  }

  updateCount() {
    const placed = this.goods.filter(good => good.classList.contains('placed')).length;
    const left = this.goods.length - placed;
    document.getElementById('tidy-count').textContent = placed + ' / ' + this.goods.length;
    this.done.disabled = left > 0;
    this.done.textContent = left ? '还差 ' + left + ' 件' : '完成';
    return left;
  }
}

// Letterbox bars and captions for the fall.
export class CinemaOverlay {
  constructor() {
    this.root = document.getElementById('cinema');
    this.caption = document.getElementById('caption');
    this.skip = document.getElementById('skip');
    this.active = false;
  }

  open() {
    this.active = true;
    this.root.hidden = false;
    document.body.classList.add('cinematic');
    void this.root.offsetWidth;
    this.root.classList.add('on');
    this.skip.focus({preventScroll: true});
  }

  say(text) {
    this.caption.classList.remove('show');
    void this.caption.offsetWidth;
    this.caption.textContent = text;
    this.caption.classList.toggle('show', Boolean(text));
  }

  close() {
    this.say('');
    this.active = false;
    this.root.classList.remove('on');
    document.body.classList.remove('cinematic');
    setTimeout(() => { if (!this.active) this.root.hidden = true; }, 450);
  }
}
