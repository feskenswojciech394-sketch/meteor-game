import assert from 'node:assert/strict';
import test from 'node:test';
import { areaName, nearestPerson, npcBarrier } from '../../src/core/world-rules.mjs';

test('交谈保留距离上限、同距顺序和目标自身的碰撞规则', () => {
  const north = {id: 'north', at: [0, -27]};
  const east = {id: 'east', at: [27, 0]};
  const far = {id: 'far', at: [0, 27.01]};
  const npcs = [north, east, far];
  const barriers = npcs.map(npcBarrier);
  assert.equal(nearestPerson(npcs, barriers, 0, 0), east);
  barriers.push({x: 4, y: -4, width: 1, height: 2, owner: null});
  assert.equal(nearestPerson(npcs, barriers, 0, 0), north);
  assert.equal(nearestPerson([far], [], 0, 0), null);
});

test('视线擦过左上角时沿用 Phaser 的边界判定', () => {
  const barrier = {x: 0, y: 0, width: 4, height: 4, owner: null};
  const left = {id: 'left', at: [-1, 4]};
  const right = {id: 'right', at: [1, 2]};
  assert.equal(nearestPerson([right], [barrier], ...left.at), right);
  assert.equal(nearestPerson([left], [barrier], ...right.at), null);
});

test('重叠区域取首个命中，右边与下边不计入区域', () => {
  const map = {areas: [{name: 'first', rect: [0, 0, 4, 5]}, {name: 'second', rect: [2, 0, 6, 5]}], defaultArea: 'street'};
  assert.equal(areaName(map, 2, 0), 'first');
  assert.equal(areaName(map, 4, 0), 'second');
  assert.equal(areaName(map, 4, 5), 'street');
});
