import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPrologueAction, createPrologue, loadPrologue, savePrologue } from '../../src/core/prologue.mjs';

function memoryStorage() {
  const entries = new Map();
  return {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, value); }
  };
}

const tidy = {type: 'tidy_shelves'};
const advance = to => ({type: 'advance_time', to});
const saveKey = 'meteor-game:prologue';

test('整理货架只完成一次，调用者的原状态可继续使用', () => {
  const morning = Object.freeze(createPrologue());
  assert.deepEqual(morning, {version: 1, period: 'morning', shelvesTidied: false});
  const first = applyPrologueAction(morning, tidy);
  assert.deepEqual(first, {state: {...morning, shelvesTidied: true}, events: ['shelves_tidied']});
  assert.deepEqual(applyPrologueAction(first.state, tidy), {state: first.state, events: []});
  assert.deepEqual(createPrologue(), morning);
});

test('按时段推进，抵达傍晚发出坠落事件，读档与重试都不会重播', () => {
  const storage = memoryStorage();
  assert.equal(loadPrologue(storage), null);
  let {state} = applyPrologueAction(createPrologue(), tidy);
  const events = [];
  for (const period of ['noon', 'afternoon', 'dusk', 'night']) {
    const change = applyPrologueAction(Object.freeze(state), advance(period));
    assert.equal(change.state.period, period);
    assert.equal(change.state.shelvesTidied, true);
    assert.deepEqual(change.events, period === 'dusk' ? ['meteor_fell'] : []);
    events.push(...change.events);
    savePrologue(storage, change.state);
    state = loadPrologue(storage);
    assert.deepEqual(state, change.state);
    for (const repeated of [advance(period), advance('morning'), tidy]) {
      assert.deepEqual(applyPrologueAction(state, repeated), {state, events: []});
    }
  }
  assert.deepEqual(events, ['meteor_fell']);
  assert.deepEqual(applyPrologueAction(state, advance('dusk')), {state, events: []});
});

test('识别非法动作、越级推进与损坏的输入状态', () => {
  const morning = Object.freeze(createPrologue());
  assert.throws(() => applyPrologueAction(morning, advance('dusk')), RangeError);
  assert.throws(() => applyPrologueAction(morning, advance('tomorrow')), RangeError);
  assert.throws(() => applyPrologueAction(morning, {}), TypeError);
  assert.throws(() => applyPrologueAction(null, tidy), TypeError);
  assert.throws(() => applyPrologueAction({...morning, shelvesTidied: 'false'}, tidy), TypeError);
});

test('存档只写约定字段，无效写入保留上次进度', () => {
  const storage = memoryStorage();
  storage.setItem('other-game', 'existing');
  const morning = createPrologue();
  savePrologue(storage, {...morning, temporary: 'ephemeral'});
  assert.deepEqual(JSON.parse(storage.getItem(saveKey)), morning);
  assert.throws(() => savePrologue(storage, {...morning, period: null}), RangeError);
  assert.deepEqual(loadPrologue(storage), morning);
  assert.equal(storage.getItem('other-game'), 'existing');
});

test('损坏的存档、未知版本和存储故障可由调用方处理', () => {
  const storage = memoryStorage();
  const morning = createPrologue();
  for (const [text, error] of [
    ['{', SyntaxError], ['null', TypeError], ['[]', TypeError],
    [JSON.stringify({...morning, version: 2}), RangeError],
    [JSON.stringify({...morning, period: 'unknown'}), RangeError],
    [JSON.stringify({...morning, shelvesTidied: 1}), TypeError]
  ]) {
    storage.setItem(saveKey, text);
    assert.throws(() => loadPrologue(storage), error);
    assert.equal(storage.getItem(saveKey), text);
  }
  const denied = new Error('Storage unavailable');
  const unavailable = {getItem() { throw denied; }, setItem() { throw denied; }};
  assert.throws(() => loadPrologue(unavailable), err => err === denied);
  assert.throws(() => savePrologue(unavailable, morning), err => err === denied);
});
