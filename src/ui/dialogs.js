import { drawPortrait } from '../art/actors.js';
import { avatarFor } from '../art/cast.js';
import { goodsIcon } from '../art/scenery.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const CHAR_MS = 34;
const PAUSE_MS = {'，': 120, '、': 120, '。': 220, '！': 220, '？': 220, '…': 160, '—': 90};

// The bottom text box. Lines type out; a tap while typing shows the rest at once.
// The dialog carries [data-typing] until the whole line is shown.
export class ConversationBox {
  constructor() {
    this.dialog = document.getElementById('conversation');
    this.line = document.getElementById('line');
    this.next = document.getElementById('next');
    this.portrait = document.getElementById('portrait');
    this.timer = null;
    this.full = '';
    this.dialog.addEventListener('close', () => this.stopTyping());
  }

  get open() { return this.dialog.open; }
  get typing() { return this.timer !== null; }

  // `actor` is the speaker's loaded cast art; without it the pixel portrait is drawn.
  start(name, actor = null) {
    document.getElementById('speaker').textContent = name;
    this.actor = actor;
    this.face = null;
    this.portrait.classList.toggle('hd', Boolean(actor));
    if (!actor) drawPortrait(this.portrait, 'keeper');
    this.dialog.showModal();
    this.next.focus({preventScroll: true});
  }

  // Painted avatars sit on a warm card; a new expression gives a small hop.
  drawAvatar(face) {
    if (face === this.face) return;
    const changed = this.face !== null;
    this.face = face;
    const target = this.portrait;
    target.width = target.height = face.naturalWidth;
    const ctx = target.getContext('2d');
    const size = target.width;
    const card = ctx.createLinearGradient(0, 0, 0, size);
    card.addColorStop(0, '#efdcb2');
    card.addColorStop(1, '#c9a978');
    ctx.fillStyle = card;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(face, 0, 0, size, size);
    if (!changed || reducedMotion()) return;
    target.classList.remove('hop');
    void target.offsetWidth;
    target.classList.add('hop');
  }

  show(line) {
    const {text, number, total, last} = line;
    if (this.actor) this.drawAvatar(avatarFor(this.actor, line));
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
