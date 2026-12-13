import { DialogueState } from './core/dialogue-state.mjs';
import { drawIcons } from './art/icons.js';
import { CinemaOverlay, ConversationBox, TidyPanel } from './ui/dialogs.js';
import { Hud } from './ui/hud.js';
import { MovementInput } from './ui/input.js';
import { applySkin } from './ui/skin.js';

const $ = id => document.getElementById(id);

// Display copy for each period the prologue reports. The order mirrors the
// backend; `next` is only used to name the advance_time target.
const PERIODS = {
  morning: {label: '上午', next: 'noon'},
  noon: {label: '中午', next: 'afternoon', goal: '店里午休，去主街逛逛'},
  afternoon: {label: '下午', next: 'dusk', goal: '日头偏西，傍晚前四处走走'},
  dusk: {label: '傍晚', next: 'night', goal: '那道亮光落在了镇外'},
  night: {label: '夜晚', next: null, goal: '夜深了，回楼上的小房间休息'}
};

// GameUI joins the page, the scene and the prologue progress. The scene calls
// attach(), direction(), setNearby(), setArea(), shelfPending() and ready();
// the UI calls the scene's onPeriod(), onShelves(), onTalk(), playMeteor() and skipMeteor().
export class GameUI {
  constructor(map, dialogues, progress, {onRestart, cast = {}} = {}) {
    this.map = map;
    this.cast = cast;
    this.progress = progress;
    this.onRestart = onRestart;
    this.view = null;
    this.hasShelf = false;
    this.nearby = null;
    this.titled = true;
    this.dialogue = new DialogueState(dialogues);
    applySkin();
    drawIcons();
    this.hud = new Hud();
    this.input = new MovementInput(() => this.blocked);
    this.talk = new ConversationBox(() => this.advanceTalk());
    this.tidy = new TidyPanel(() => this.recordTidy(), () => this.afterTidy());
    this.cinema = new CinemaOverlay();
    this.pause = $('paused');

    for (const [id, value] of Object.entries({
      'map-name': map.name, chapter: map.chapter, day: map.day, 'period-day': map.day, 'pause-place': map.name
    })) $(id).textContent = value;
    this.setArea(map.defaultArea);
    this.renderPeriod();
    this.setNearby(null);
    progress.onNotice = text => this.hud.toast(text, 4200);

    this.hud.interact.addEventListener('click', () => this.startInteract());
    $('advance').addEventListener('click', () => this.advanceTime());
    $('skip').addEventListener('click', () => this.view?.skipMeteor());
    $('next').addEventListener('click', () => this.advanceTalk());
    $('close-talk').addEventListener('click', () => this.talk.close());
    $('pause').addEventListener('click', () => this.openPause());
    $('resume').addEventListener('click', () => this.pause.close());
    $('start').addEventListener('click', () => this.start());
    this.bindRestart($('restart'), $('restart-label'));
    this.bindRestart($('title-restart'), $('title-restart'));
    this.pause.addEventListener('close', () => this.disarmRestart());
    $('conversation').addEventListener('close', () => this.view?.onTalk(null));
    window.addEventListener('keydown', event => this.onKey(event));
  }

  set onStop(callback) { this.input.onStop = callback; }
  get onStop() { return this.input.onStop; }

  get blocked() {
    return this.titled || this.talk.open || this.pause.open || this.tidy.open || this.cinema.active;
  }

  direction(deltaMs) {
    return this.input.direction(deltaMs);
  }

  onKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || !['KeyE', 'Escape'].includes(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'KeyE') {
      if (this.titled) this.start();
      else if (this.talk.open) this.advanceTalk();
      else if (this.tidy.open) this.tidy.placeNext();
      else if (!this.pause.open) this.startInteract();
    } else if (this.cinema.active) this.view?.skipMeteor();
    else if (this.talk.open) this.talk.close();
    else if (this.tidy.open) this.tidy.close();
    else if (this.pause.open) this.pause.close();
    else if (!this.titled) this.openPause();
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

  // The scene is drawn: replace the loading screen with the title.
  ready() {
    $('loading').hidden = true;
    const {state, resumed} = this.progress;
    const started = resumed && (state.period !== 'morning' || state.shelvesTidied);
    $('start').textContent = started ? '继续' : '开始';
    $('title-restart').hidden = !started;
    $('title-note').textContent = started ? '存档：' + this.map.day + ' · ' + PERIODS[state.period].label : '';
    $('title').hidden = false;
    $('start').focus({preventScroll: true});
    if (this.progress.notice) this.hud.toast(this.progress.notice, 4200);
  }

  start() {
    if (!this.titled) return;
    this.titled = false;
    $('title').hidden = true;
    document.body.classList.remove('titled');
    $('pause').disabled = false;
    this.input.reset();
  }

  setArea(name) {
    this.hud.setArea(name);
  }

  // A target is an NPC from the map or the scene's shelf marker {kind: 'shelf'}.
  setNearby(target) {
    this.nearby = target;
    this.hud.setAction(target ? (target.kind === 'shelf' ? 'shelf' : 'talk') : null, this.hintText(target));
  }

  hintText(target) {
    if (target?.kind === 'shelf') return '门口的货架乱了';
    if (target) return '和' + target.name + '说说话';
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
    this.hud.setObjective(label, text);
    const next = PERIODS[period].next;
    const locked = this.cinema.active || !next || (period === 'morning' && this.shelfPending());
    this.hud.setAdvance(locked ? null : '进入' + PERIODS[next].label);
  }

  renderPeriod() {
    const {period} = this.progress.state;
    this.hud.setPeriod(period, PERIODS[period].label);
    this.refreshObjective();
  }

  advanceTime() {
    const next = PERIODS[this.progress.state.period].next;
    if (this.blocked || !next) return;
    this.input.reset();
    let events;
    try {
      events = this.progress.dispatch({type: 'advance_time', to: next});
    } catch (error) {
      console.error(error);
      this.hud.toast('时间没能推进，请再试一次');
      return;
    }
    const meteor = events.includes('meteor_fell');
    // Start the cutscene first so the scene holds the impact glow until the fall.
    if (meteor) this.playMeteor();
    this.renderPeriod();
    this.view?.onPeriod(this.progress.state.period, true);
    if (!meteor) this.hud.periodCard(this.progress.state.period, PERIODS[this.progress.state.period].label);
    this.setNearby(this.nearby);
  }

  // The cutscene plays only when this call received meteor_fell from the backend.
  async playMeteor() {
    this.input.reset();
    this.cinema.open();
    this.refreshObjective();
    $('pause').disabled = true;
    try {
      await this.view?.playMeteor(text => this.cinema.say(text), this.cinema.cg);
    } finally {
      this.cinema.close();
      $('pause').disabled = false;
      this.refreshObjective();
      this.setNearby(this.nearby);
    }
  }

  startInteract() {
    if (this.nearby?.kind === 'shelf') this.openTidy();
    else this.startTalk();
  }

  openTidy() {
    if (this.blocked || !this.shelfPending()) return;
    this.input.reset();
    this.tidy.show();
  }

  // Called when the last good is placed. Returns false if the progress was not recorded.
  recordTidy() {
    try {
      this.progress.dispatch({type: 'tidy_shelves'});
    } catch (error) {
      console.error(error);
      this.hud.toast('没能记下进度，请再摆一次');
      return false;
    }
    this.refreshObjective();
    return true;
  }

  afterTidy() {
    this.view?.onShelves(true, true);
    this.hud.toast('货架整理好了');
    this.setNearby(null);
  }

  startTalk() {
    if (this.blocked || !this.nearby || this.nearby.kind) return;
    this.input.reset();
    const line = this.dialogue.start(this.nearby);
    this.talk.start(line.speaker.name, this.cast[line.speaker.id]);
    this.view?.onTalk(line.speaker);
    this.talk.show(line);
  }

  advanceTalk() {
    if (!this.talk.open || this.talk.skipTyping()) return;
    const line = this.dialogue.advance();
    if (line) this.talk.show(line);
    else {
      this.refreshObjective();
      this.setNearby(this.nearby);
      this.talk.close();
    }
  }

  openPause() {
    if (this.blocked) return;
    this.input.reset();
    this.pause.showModal();
    $('resume').focus({preventScroll: true});
  }

  // Restarting wipes the prologue save, so it asks for a second tap.
  bindRestart(button, label) {
    const text = label.textContent;
    button.addEventListener('click', () => {
      if (button.hasAttribute('data-armed')) {
        this.onRestart?.();
        return;
      }
      button.setAttribute('data-armed', '');
      label.textContent = '再点一次确认';
    });
    button.restore = () => {
      button.removeAttribute('data-armed');
      label.textContent = text;
    };
  }

  disarmRestart() {
    $('restart').restore();
  }
}
