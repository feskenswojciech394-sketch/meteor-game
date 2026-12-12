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
  assert.deepEqual(first, {speaker, text: '早！', expression: 'smile', number: 1, total: 4, last: false});
  assert.deepEqual(state.advance(), {speaker, text: '等一下。', number: 2, total: 4, last: false});
  assert.equal(state.advance().expression, 'curious');
  assert.deepEqual(state.advance(), {speaker, text: '再见。', number: 4, total: 4, last: true});
  assert.equal(state.objectiveStatus(goal).done, false);
  assert.equal(state.advance(), null);
  assert.equal(state.objectiveStatus(goal).done, true);
  assert.deepEqual(state.start(speaker), first);
});

test('店主晨间对白引导整理货架，并按句给出头像表情', () => {
  const file = new URL('../../assets/dialogues/town.json', import.meta.url);
  const state = new DialogueState(JSON.parse(readFileSync(file, 'utf8')));
  const first = state.start({id: 'shopkeeper', dialogue: 'morning-greeting'});
  assert.match(first.text, /整理.*货架/);
  assert.deepEqual([first.expression, state.advance().expression, state.advance().expression],
    ['neutral', 'worried', 'smile']);
});
