import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DialogueState } from '../../src/core/dialogue-state.mjs';

test('混排对白逐句返回表情，纯文本和省略表情的对象不沿用上一句', () => {
  const speaker = {id: 'neighbor', dialogue: 'hello'};
  const state = new DialogueState({hello: [
    {text: '早！', expression: 'smile'}, '等一下。', {text: '听见了吗？', expression: 'curious'},
    {text: '再见。'}
  ]});
  const goal = {npc: speaker.id, text: '交谈', done: '探索'};
  assert.equal(state.currentLine(), null);
  const first = state.start(speaker);
  assert.deepEqual(first, {speaker, isProtagonist: false, text: '早！', expression: 'smile', number: 1, total: 4, last: false});
  assert.deepEqual(state.advance(), {speaker, isProtagonist: false, text: '等一下。', number: 2, total: 4, last: false});
  assert.equal(state.advance().expression, 'curious');
  assert.deepEqual(state.advance(), {speaker, isProtagonist: false, text: '再见。', number: 4, total: 4, last: true});
  assert.equal(state.objectiveStatus(goal).done, false);
  assert.equal(state.advance(), null);
  assert.equal(state.objectiveStatus(goal).done, true);
  assert.deepEqual(state.start(speaker), first);
});

test('主角可用三种表情，切回 NPC 时不继承发言标记或表情', () => {
  const speaker = {id: 'shopkeeper', dialogue: 'news'};
  for (const expression of ['neutral', 'smile', 'worried']) {
    const state = new DialogueState({news: [
      '听说了吗？', {text: '收音机里说的？', isProtagonist: true, expression}, '嗯。'
    ]});
    assert.equal(state.start(speaker).isProtagonist, false);
    const reply = state.advance();
    assert.deepEqual(reply, {
      speaker, isProtagonist: true, text: '收音机里说的？', expression, number: 2, total: 3, last: false
    });
    assert.deepEqual(state.currentLine(), reply);
    const next = state.advance();
    assert.equal(next.isProtagonist, false);
    assert.equal(next.expression, undefined);
  }
});

test('主角可开场或收尾，完成交谈仍记在原 NPC 名下', () => {
  const speaker = {id: 'shopkeeper', dialogue: 'shelf'};
  const goal = {npc: speaker.id, text: '交谈', done: '探索'};
  const state = new DialogueState({shelf: [
    {text: '早。', isProtagonist: true}, {text: '帮我整理一下货架吧。', isProtagonist: false},
    {text: '好！', isProtagonist: true, expression: 'smile'}
  ]});
  const first = state.start(speaker);
  assert.equal(first.isProtagonist, true);
  assert.equal(first.expression, undefined);
  assert.equal(state.advance().isProtagonist, false);
  const last = state.advance();
  assert.equal(last.speaker, speaker);
  assert.equal(last.isProtagonist, true);
  assert.equal(state.objectiveStatus(goal).done, false);
  assert.equal(state.advance(), null);
  assert.equal(state.objectiveStatus(goal).done, true);
  assert.deepEqual(state.start(speaker), first);
});

test('店主晨间对白引导整理货架，并按句给出立绘表情', () => {
  const file = new URL('../../assets/dialogues/town.json', import.meta.url);
  const state = new DialogueState(JSON.parse(readFileSync(file, 'utf8')));
  const first = state.start({id: 'shopkeeper', dialogue: 'morning-greeting'});
  assert.match(first.text, /整理.*货架/);
  assert.deepEqual([first.expression, state.advance().expression, state.advance().expression],
    ['neutral', 'worried', 'smile']);
});
