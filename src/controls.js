import { DialogueState } from './core/dialogue-state.mjs';
import { drawIcon } from './art/icons.js';
import { goodsIcon } from './art/scenery.js';

const arrows = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const STICK_DEAD_ZONE = 0.12;
const STICK_RESPONSE_MS = 40;

// Display copy for each period the prologue reports. The order mirrors the
// backend; `next` is only used to name the advance_time target.
const PERIODS = {
  morning: {label: '上午', next: 'noon'},
  noon: {label: '中午', next: 'afternoon', goal: '店里午休，去主街逛逛'},
  afternoon: {label: '下午', next: 'dusk', goal: '日头偏西，傍晚前四处走走'},
  dusk: {label: '傍晚', next: 'night', goal: '那道亮光落在了镇外'},
  night: {label: '夜晚', next: null, goal: '夜深了，回楼上的小房间休息'}
};

export class GameUI {
  constructor(map, dialogues, progress) {
    this.map = map;
    this.progress = progress;
    this.view = null;
    this.hasShelf = false;
    this.cutscene = false;
    this.dialogue = new DialogueState(dialogues);
    this.keys = new Set();
    this.stick = { x: 0, y: 0, analog: true };
    this.stickTarget = { x: 0, y: 0 };
    this.talk = document.getElementById('conversation');
    this.pause = document.getElementById('paused');
    this.interact = document.getElementById('interact');
    this.hint = document.getElementById('talk-hint');
    this.objective = document.getElementById('objective');
    this.activePointer = null;
    this.nearby = null;

    for (const [id, value] of Object.entries({
      'map-name': map.name, chapter: map.chapter, day: map.day, 'period-day': map.day
    })) document.getElementById(id).textContent = value;
    this.setArea(map.defaultArea);
    this.bindJoystick();
    this.bindKeys();
    this.bindTidy();
    this.renderPeriod();
    this.setNearby(null);
    if (progress.notice) this.toast(progress.notice, 4200);
    progress.onNotice = text => this.toast(text, 4200);

    this.interact.addEventListener('click', () => this.startInteract());
    document.getElementById('advance').addEventListener('click', () => this.advanceTime());
    document.getElementById('skip').addEventListener('click', () => this.view?.skipMeteor());
    document.getElementById('next').addEventListener('click', () => this.advance());
    document.getElementById('close-talk').addEventListener('click', () => this.talk.close());
    document.getElementById('pause').addEventListener('click', () => this.openPause());
    document.getElementById('resume').addEventListener('click', () => this.pause.close());
    window.addEventListener('blur', () => this.resetInput());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetInput();
    });
  }

  bindKeys() {
    window.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (arrows.has(event.code) && !this.blocked) {
        event.preventDefault();
        this.keys.add(event.code);
      }
      if (!['KeyE', 'Escape'].includes(event.code)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === 'KeyE') {
        if (this.talk.open) this.advance();
        else if (this.tidy.open) this.placeNextGood();
        else if (!this.pause.open) this.startInteract();
      } else if (this.cutscene) this.view?.skipMeteor();
      else if (this.talk.open) this.talk.close();
      else if (this.tidy.open) this.tidy.close();
      else if (this.pause.open) this.pause.close();
      else this.openPause();
    });
    window.addEventListener('keyup', event => {
      if (this.keys.delete(event.code) && this.activePointer === null && !this.keyboardDirection()) this.onStop?.();
    });
  }

  bindJoystick() {
    this.pad = document.getElementById('joystick');
    this.knob = document.getElementById('stick');
    const move = event => {
      if (event.pointerId !== this.activePointer) return;
      const bounds = this.pad.getBoundingClientRect();
      const radius = bounds.width * .33;
      const x = (event.clientX - bounds.left - bounds.width/2) / radius;
      const y = (event.clientY - bounds.top - bounds.height/2) / radius;
      const distance = Math.hypot(x, y);
      const magnitude = Math.min(distance, 1);
      const strength = Math.max(0, (magnitude - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE));
      const ux = distance ? x / distance : 0;
      const uy = distance ? y / distance : 0;
      this.stickTarget.x = ux * strength;
      this.stickTarget.y = uy * strength;
      // The knob follows the finger directly. Only movement input is filtered.
      this.knob.style.transform = 'translate(' + ux*magnitude*radius + 'px,' + uy*magnitude*radius + 'px)';
    };
    this.pad.addEventListener('pointerdown', event => {
      if (this.blocked || this.activePointer !== null || event.button !== 0) return;
      event.preventDefault();
      this.activePointer = event.pointerId;
      this.pad.setPointerCapture(event.pointerId);
      move(event);
    });
    this.pad.addEventListener('pointermove', move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) {
      this.pad.addEventListener(name, event => {
        if (event.pointerId === this.activePointer) this.releaseStick();
      });
    }
  }

  releaseStick() {
    const id = this.activePointer;
    this.activePointer = null;
    if (id !== null && this.pad.hasPointerCapture(id)) this.pad.releasePointerCapture(id);
    this.stick.x = this.stick.y = 0;
    this.stickTarget.x = this.stickTarget.y = 0;
    this.knob.style.transform = '';
    if (!this.keyboardDirection()) this.onStop?.();
  }

  resetInput() {
    this.keys.clear();
    this.releaseStick();
  }

  get blocked() { return this.talk.open || this.pause.open || this.tidy.open || this.cutscene; }

  keyboardDirection() {
    const x = Number(this.keys.has('ArrowRight')) - Number(this.keys.has('ArrowLeft'));
    const y = Number(this.keys.has('ArrowDown')) - Number(this.keys.has('ArrowUp'));
    if (!x && !y) return null;
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  direction(deltaMs) {
    if (this.blocked) return { x: 0, y: 0 };
    if (this.activePointer !== null) {
      const mix = -Math.expm1(-deltaMs / STICK_RESPONSE_MS);
      this.stick.x += (this.stickTarget.x - this.stick.x) * mix;
      this.stick.y += (this.stickTarget.y - this.stick.y) * mix;
      // Filter movements across the centre while held. Release is synchronous.
      if (!this.stickTarget.x && !this.stickTarget.y && Math.hypot(this.stick.x, this.stick.y) < .002) {
        this.stick.x = this.stick.y = 0;
      }
    }
    return this.keyboardDirection() ?? this.stick;
  }

  setArea(name) {
    if (this.area === name) return;
    this.area = name;
    document.getElementById('location').textContent = name;
  }

  // The scene reports what is drawn and plays effects through these callbacks.
  attach(view, {shelf}) {
    this.view = view;
    this.hasShelf = shelf;
    view.onPeriod(this.progress.state.period, false);
    view.onShelves(this.progress.state.shelvesTidied, false);
    this.renderPeriod();
    this.setNearby(this.nearby);
  }

  // A target is an NPC from the map or the scene's shelf marker {kind: 'shelf'}.
  setNearby(target) {
    this.nearby = target;
    const shelf = target?.kind === 'shelf';
    this.interact.disabled = !target;
    this.interact.classList.toggle('tidy-action', shelf);
    const icon = shelf ? 'shelf' : 'chat';
    const canvas = document.getElementById('interact-icon');
    if (canvas.dataset.icon !== icon) drawIcon(canvas, icon);
    document.getElementById('interact-label').textContent = shelf ? '整理' : '交谈';
    this.hint.textContent = this.hintText(target);
  }

  hintText(target) {
    if (target?.kind === 'shelf') return '门口的货架乱了';
    if (target) return '可以和' + target.name + '交谈';
    const talked = this.dialogue.objectiveStatus(this.map.objective)?.done !== false;
    if (this.shelfPending() && talked) return '去门口的货架整理一下';
    const goal = !talked && this.map.npcs.find(person => person.id === this.map.objective?.npc);
    return goal ? '走近' + goal.name + '即可交谈' : '走近镇民即可交谈';
  }

  shelfPending() {
    return this.hasShelf && !this.progress.state.shelvesTidied;
  }

  // Morning work is the talk objective and then the shelf. Later periods only have flavour text.
  refreshObjective() {
    const {period, shelvesTidied} = this.progress.state;
    const talk = this.dialogue.objectiveStatus(this.map.objective);
    let label = '当前目标';
    let text = PERIODS[period].goal;
    if (period === 'morning') {
      if (talk && !talk.done && !shelvesTidied) text = talk.text;
      else if (this.shelfPending()) text = '整理杂货店门口的货架';
      else if (this.hasShelf) [label, text] = ['已完成', '上午的活忙完了'];
      else text = talk?.text;
    }
    if (period === 'night') label = '序章';
    this.objective.hidden = !text;
    document.getElementById('objective-label').textContent = label;
    document.getElementById('objective-text').textContent = text ?? '';
    const next = PERIODS[period].next;
    const advance = document.getElementById('advance');
    advance.hidden = this.cutscene || !next || (period === 'morning' && this.shelfPending());
    if (next) document.getElementById('advance-label').textContent = '进入' + PERIODS[next].label;
  }

  renderPeriod() {
    const {period} = this.progress.state;
    const {label} = PERIODS[period];
    document.body.dataset.period = period;
    document.getElementById('time-label').textContent = label;
    document.getElementById('time').setAttribute('aria-label', '当前时段：' + label);
    const icon = document.getElementById('time-icon');
    if (icon.dataset.icon !== period) drawIcon(icon, period);
    this.refreshObjective();
  }

  advanceTime() {
    const next = PERIODS[this.progress.state.period].next;
    if (this.blocked || !next) return;
    this.resetInput();
    let events;
    try {
      events = this.progress.dispatch({type: 'advance_time', to: next});
    } catch (error) {
      console.error(error);
      this.toast('时间没能推进，请再试一次');
      return;
    }
    const meteor = events.includes('meteor_fell');
    // Start the cutscene first so the scene holds the impact glow until the fall.
    if (meteor) this.playMeteor();
    this.renderPeriod();
    this.view?.onPeriod(this.progress.state.period, true);
    if (!meteor) this.showPeriodCard(this.progress.state.period);
    this.setNearby(this.nearby);
  }

  showPeriodCard(period) {
    const card = document.getElementById('period-card');
    drawIcon(document.getElementById('period-icon'), period);
    document.getElementById('period-name').textContent = PERIODS[period].label;
    card.classList.remove('show');
    void card.offsetWidth;
    card.classList.add('show');
  }

  toast(text, duration = 2600) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-text').textContent = text;
    toast.hidden = false;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { toast.hidden = true; }, duration);
  }

  // The cutscene plays only when this call received meteor_fell from the backend.
  async playMeteor() {
    this.cutscene = true;
    this.resetInput();
    this.refreshObjective();
    const cinema = document.getElementById('cinema');
    const caption = document.getElementById('caption');
    const pause = document.getElementById('pause');
    pause.disabled = true;
    cinema.hidden = false;
    document.body.classList.add('cinematic');
    void cinema.offsetWidth;
    cinema.classList.add('on');
    document.getElementById('skip').focus({preventScroll: true});
    const say = text => {
      caption.classList.remove('show');
      void caption.offsetWidth;
      caption.textContent = text;
      caption.classList.toggle('show', Boolean(text));
    };
    try {
      await this.view?.playMeteor(say);
    } finally {
      say('');
      cinema.classList.remove('on');
      document.body.classList.remove('cinematic');
      setTimeout(() => { if (!this.cutscene) cinema.hidden = true; }, 450);
      pause.disabled = false;
      this.cutscene = false;
      this.refreshObjective();
      this.setNearby(this.nearby);
    }
  }

  bindTidy() {
    this.tidy = document.getElementById('tidy');
    this.goods = [...this.tidy.querySelectorAll('.good')];
    for (const good of this.goods) {
      const art = goodsIcon(good.dataset.good);
      art.setAttribute('aria-hidden', 'true');
      good.querySelector('canvas').replaceWith(art);
      good.setAttribute('aria-label', '扶正' + good.dataset.name);
      good.addEventListener('click', () => this.placeGood(good));
    }
    document.getElementById('close-tidy').addEventListener('click', () => this.tidy.close());
    document.getElementById('tidy-done').addEventListener('click', () => this.tidy.close());
    this.tidy.addEventListener('close', () => {
      if (!this.tidyFinished) return;
      this.tidyFinished = false;
      this.view?.onShelves(true, true);
      this.toast('货架整理好了');
      this.setNearby(null);
    });
  }

  openTidy() {
    if (this.blocked || !this.shelfPending()) return;
    this.resetInput();
    this.updateTidyCount();
    this.tidy.showModal();
    (this.goods.find(good => !good.classList.contains('placed')) ?? document.getElementById('tidy-done'))
      .focus({preventScroll: true});
  }

  placeNextGood() {
    const good = this.goods.find(item => !item.classList.contains('placed'));
    if (good) this.placeGood(good);
    else this.tidy.close();
  }

  placeGood(good) {
    if (good.classList.contains('placed') || this.progress.state.shelvesTidied) return;
    good.classList.add('placed');
    good.setAttribute('aria-disabled', 'true');
    good.setAttribute('aria-label', good.dataset.name + '已摆好');
    navigator.vibrate?.(12);
    const left = this.updateTidyCount();
    if (left) {
      this.goods.find(item => !item.classList.contains('placed')).focus({preventScroll: true});
      return;
    }
    try {
      this.progress.dispatch({type: 'tidy_shelves'});
    } catch (error) {
      console.error(error);
      good.classList.remove('placed');
      good.removeAttribute('aria-disabled');
      this.updateTidyCount();
      this.toast('没能记下进度，请再摆一次');
      return;
    }
    this.tidyFinished = true;
    this.tidy.classList.add('complete');
    document.getElementById('tidy-hint').textContent = '货架整整齐齐，店主会满意的。';
    this.refreshObjective();
    document.getElementById('tidy-done').focus({preventScroll: true});
  }

  updateTidyCount() {
    const placed = this.goods.filter(good => good.classList.contains('placed')).length;
    const left = this.goods.length - placed;
    document.getElementById('tidy-count').textContent = placed + ' / ' + this.goods.length;
    const done = document.getElementById('tidy-done');
    done.disabled = left > 0;
    done.textContent = left ? '还差 ' + left + ' 件' : '完成';
    return left;
  }

  startInteract() {
    if (this.nearby?.kind === 'shelf') this.openTidy();
    else this.startTalk();
  }

  openPause() {
    if (this.blocked) return;
    this.resetInput();
    this.pause.showModal();
    document.getElementById('resume').focus({preventScroll:true});
  }

  startTalk() {
    if (this.blocked || !this.nearby) return;
    this.resetInput();
    const line = this.dialogue.start(this.nearby);
    document.getElementById('speaker').textContent = line.speaker.name;
    this.showLine(line);
    this.talk.showModal();
    document.getElementById('next').focus({preventScroll:true});
  }

  showLine({text, number, total, last}) {
    document.getElementById('line').textContent = text;
    document.getElementById('line-count').textContent = number + ' / ' + total;
    document.getElementById('next').textContent = last ? '结束交谈' : '继续';
  }

  advance() {
    if (!this.talk.open) return;
    const line = this.dialogue.advance();
    if (line) this.showLine(line);
    else {
      this.refreshObjective();
      this.setNearby(this.nearby);
      this.talk.close();
    }
  }
}
