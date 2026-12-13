import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { checkWorld } from '../../tools/check-world.mjs';
import { validateMapDialogues } from '../../src/core/world-loader.mjs';

const indexFile = 'assets/world.json';
const secondMap = 'assets/maps/side street.json';
const linesFile = 'assets/dialogues/town.json';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'meteor-world-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  function write(file, data) {
    const path = join(root, file);
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, typeof data === 'string' ? data : JSON.stringify(data));
  }
  const world = {
    startMap: 'main',
    maps: {main: './assets/maps/main.json', side: './assets/maps/side%20street.json'},
    dialogues: './' + linesFile
  };
  const map = {
    name: '街道', chapter: '序章', day: '', time: '上午', defaultArea: '街道',
    tileSize: 16, tiles: ['..', '.#'], spawn: [8, 8],
    npcs: [{id: 'keeper', name: '店主', at: [4.5, 8], dialogue: 'hello'}],
    objective: {npc: 'keeper', text: '打个招呼', done: '交谈完成'},
    areas: [], props: [['oak', -4, 10], ['fence', 90, 130, 2]]
  };
  write(indexFile, world);
  write('assets/maps/main.json', map);
  write(secondMap, {...map, objective: null});
  write(linesFile, {hello: ['早。']});
  return {root, map, world, write};
}

test('校验随游戏发布的世界索引和数据', () => {
  const result = checkWorld();
  assert.deepEqual(result.errors, []);
  assert.ok(result.maps > 0);
});

test('逐张读取相对项目根目录的地图，允许跨地图复用 NPC 和对白 ID', t => {
  const {root} = fixture(t);
  assert.deepEqual(checkWorld(root), {errors: [], maps: 2, npcs: 2, dialogues: 1});
});

test('启动和全量校验接受混排对白，并定位错误的台词、发言标记或表情字段', t => {
  const {root, map, write} = fixture(t);
  const valid = {hello: ['早。', {text: '好久不见。', isProtagonist: true, expression: 'smile'},
    {text: '再见！', isProtagonist: false}]};
  write(linesFile, valid);
  validateMapDialogues(map, valid);
  assert.deepEqual(checkWorld(root).errors, []);
  for (const [line, field] of [
    [null, ''], [[], ''], [{}, '.text'], [{text: 5}, '.text'],
    ...[null, 0, 1, 'true', 'false', {}, []].map(isProtagonist =>
      [{text: '早。', isProtagonist}, '.isProtagonist']),
    ...[false, null, 1, '', '  ', ' smile', 'constructor'].map(expression =>
      [{text: '早。', expression}, '.expression'])
  ]) {
    const data = {hello: ['早。', line]};
    write(linesFile, data);
    assert.throws(() => validateMapDialogues(map, data),
      error => error.message.includes('店主的对白 hello[1]' + field));
    const [message] = checkWorld(root).errors;
    assert.ok(message.includes(linesFile + ' ["hello"][1]' + field), message);
  }
});

test('非起始地图的重复 NPC、失效目标与对白引用均能定位到字段', t => {
  const {root, map, write} = fixture(t);
  const person = {...map.npcs[0], id: 'neighbor', dialogue: 'constructor'};
  write(secondMap, {...map, npcs: [person, person]});
  const {errors} = checkWorld(root);
  for (const field of ['npcs[0].dialogue', 'npcs[1].id', 'objective.npc']) {
    assert.ok(errors.some(error => error.includes(secondMap + ' ' + field)), errors.join('\n'));
  }
});

test('报告对白逐句类型、地图行宽、出生点、区域和围栏数据错误', t => {
  const {root, map, write} = fixture(t);
  write(linesFile, {hello: ['早。', false], empty: []});
  write(secondMap, {
    ...map, tiles: ['..', '.'], spawn: [0, null],
    areas: [{name: '水塘', rect: [0, 0, 1, 0]}], props: [['fence', 2, 3, 0]]
  });
  const message = checkWorld(root).errors.join('\n');
  for (const field of ['tiles[1]', 'spawn', 'areas[0].rect', 'props[0]']) {
    assert.ok(message.includes(secondMap + ' ' + field), message);
  }
  assert.ok(message.includes(linesFile + ' ["hello"][1]'), message);
  assert.ok(message.includes(linesFile + ' ["empty"]'), message);
});

test('损坏的 JSON、失效的索引与资源路径显示来源', t => {
  const {root, world, write} = fixture(t);
  write(secondMap, '{');
  write(indexFile, {...world, startMap: 'constructor', dialogues: './missing.json',
    maps: {...world.maps, outside: '../outside.json', remote: 'https://example.invalid/map.json'}});
  const message = checkWorld(root).errors.join('\n');
  for (const location of [secondMap, 'startMap', 'missing.json', 'maps["outside"]', 'maps["remote"]']) {
    assert.ok(message.includes(location), message);
  }
  assert.doesNotMatch(message, /找不到对白/);
});
