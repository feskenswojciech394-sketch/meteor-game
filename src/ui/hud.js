import { drawIcon } from '../art/icons.js';

const $ = id => document.getElementById(id);

// The always-on overlay: period, place, objective, the A button and passing notices.
export class Hud {
  constructor() {
    this.interact = $('interact');
    this.area = null;
  }

  setPeriod(period, label) {
    document.body.dataset.period = period;
    $('time-label').textContent = label;
    $('time').setAttribute('aria-label', '当前时段：' + label);
    const icon = $('time-icon');
    if (icon.dataset.icon !== period) drawIcon(icon, period);
  }

  setArea(name) {
    if (this.area === name) return;
    this.area = name;
    $('location').textContent = name;
  }

  setObjective(label, text) {
    $('objective').hidden = !text;
    $('objective-label').textContent = label;
    $('objective-text').textContent = text ?? '';
  }

  // `label` is null when the period cannot be advanced right now.
  setAdvance(label) {
    $('advance').hidden = !label;
    if (label) $('advance-label').textContent = label;
  }

  // kind is 'talk', 'shelf' or null when nothing is in reach.
  setAction(kind, hint) {
    this.interact.disabled = !kind;
    this.interact.classList.toggle('tidy-action', kind === 'shelf');
    const icon = kind === 'shelf' ? 'shelf' : 'chat';
    const canvas = $('interact-icon');
    if (canvas.dataset.icon !== icon) drawIcon(canvas, icon);
    $('interact-label').textContent = kind === 'shelf' ? '整理' : '交谈';
    $('talk-hint').textContent = hint;
  }

  toast(text, duration = 2600) {
    const toast = $('toast');
    $('toast-text').textContent = text;
    toast.hidden = false;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { toast.hidden = true; }, duration);
  }

  periodCard(period, label) {
    const card = $('period-card');
    drawIcon($('period-icon'), period);
    $('period-name').textContent = label;
    card.classList.remove('show');
    void card.offsetWidth;
    card.classList.add('show');
  }
}
