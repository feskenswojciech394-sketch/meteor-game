import { readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkDialogueLine } from '../src/core/world-loader.mjs';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = value => typeof value === 'string' && value.trim().length > 0;
const isTuple = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite);

function checkDialogues(catalogue, report) {
  for (const [id, lines] of Object.entries(catalogue)) {
    const field = `[${JSON.stringify(id)}]`;
    if (!isId(id)) report(field, '对白 ID 不能为空');
    if (!Array.isArray(lines) || lines.length === 0) {
      report(field, '需要至少一行对白');
      continue;
    }
    lines.forEach((line, i) => {
      checkDialogueLine(line, (suffix, message) => report(`${field}[${i}]${suffix}`, message));
    });
  }
}

function checkMap(map, dialogues, report) {
  function eachEntry(field, check) {
    const entries = map[field];
    if (!Array.isArray(entries)) return report(field, '需要数组');
    entries.forEach((value, i) => check(value, `${field}[${i}]`));
  }

  for (const field of ['name', 'chapter', 'day', 'time', 'defaultArea']) {
    if (typeof map[field] !== 'string') report(field, '需要字符串');
  }
  if (!Number.isFinite(map.tileSize) || map.tileSize <= 0) report('tileSize', '需要大于零的有限数值');
  if (Object.hasOwn(map, 'seed') && !Number.isInteger(map.seed)) report('seed', '需要整数');
  if (!isTuple(map.spawn, 2)) report('spawn', '需要两个有限数值 [x, y]');
  if (!Array.isArray(map.tiles) || map.tiles.length === 0) {
    report('tiles', '需要至少一行地形');
  } else {
    const width = map.tiles[0]?.length;
    map.tiles.forEach((row, i) => {
      if (typeof row !== 'string' || !row.length || row.length !== width) {
        report(`tiles[${i}]`, '每行需要是非空且等宽的字符串');
      }
    });
  }

  const npcIds = new Set();
  eachEntry('npcs', (npc, field) => {
    if (!isRecord(npc)) return report(field, '需要 NPC 对象');
    if (!isId(npc.id)) report(field + '.id', '需要非空 NPC ID');
    else if (npcIds.has(npc.id)) report(field + '.id', '本地图重复的 NPC ID ' + npc.id);
    else npcIds.add(npc.id);
    if (typeof npc.name !== 'string') report(field + '.name', '需要字符串');
    if (!isTuple(npc.at, 2)) report(field + '.at', '需要两个有限数值 [x, y]');
    if (!isId(npc.dialogue)) report(field + '.dialogue', '需要非空对白 ID');
    else if (dialogues && !Object.hasOwn(dialogues, npc.dialogue)) {
      report(field + '.dialogue', '找不到对白 ' + npc.dialogue);
    }
  });
  if (map.objective != null) {
    const goal = map.objective;
    if (!isRecord(goal)) {
      report('objective', '需要目标对象或 null');
    } else {
      if (!npcIds.has(goal.npc)) report('objective.npc', '需要本地图已登记的 NPC ID');
      for (const field of ['text', 'done']) {
        if (typeof goal[field] !== 'string') report('objective.' + field, '需要字符串');
      }
    }
  }
  eachEntry('areas', (area, field) => {
    if (!isRecord(area)) return report(field, '需要区域对象');
    if (typeof area.name !== 'string') report(field + '.name', '需要字符串');
    if (!isTuple(area.rect, 4) || area.rect[2] <= 0 || area.rect[3] <= 0) {
      report(field + '.rect', '需要 [x, y, 宽, 高]，宽高必须大于零');
    }
  });
  eachEntry('props', (prop, field) => {
    if (!Array.isArray(prop) || !isId(prop[0])) return report(field, '需要以物件种类开头的数组');
    if (!Number.isFinite(prop[1]) || !Number.isFinite(prop[2])) report(field, '物件坐标需要是有限数值');
    if (prop[0] === 'fence') {
      if (prop.length !== 4 || !Number.isInteger(prop[3]) || prop[3] <= 0) report(field, '围栏需要正整数段数');
    } else if (prop.length !== 3) {
      report(field, '需要 [种类, x, y]');
    }
  });
}

export function checkWorld(projectRoot = fileURLToPath(new URL('../', import.meta.url))) {
  const root = resolve(projectRoot);
  const entry = pathToFileURL(join(root, 'index.html'));
  const result = {errors: [], maps: 0, npcs: 0, dialogues: 0};
  const {errors} = result;
  function readObject(ref, source) {
    let name = source;
    try {
      if (!isId(ref) || /^([a-z][a-z\d+.-]*:|[/\\])/i.test(ref.trim())) {
        throw new Error('需要相对项目根目录的资源路径');
      }
      const path = fileURLToPath(new URL(ref, entry));
      name = relative(root, path);
      if (isAbsolute(name) || name === '..' || name.startsWith('..' + sep)) {
        name = source;
        throw new Error('资源路径超出项目根目录');
      }
      const value = JSON.parse(readFileSync(path, 'utf8'));
      if (!isRecord(value)) throw new Error('文件顶层需要 JSON 对象');
      return { name, value };
    } catch (error) {
      const location = name === source ? source : `${source} → ${name}`;
      errors.push(`${location} — ${error.message}`);
      return null;
    }
  }

  const registry = readObject('assets/world.json', '世界索引');
  if (!registry) return result;
  const { name, value: world } = registry;
  const script = readObject(world.dialogues, name + ' dialogues');
  if (script) {
    result.dialogues = Object.keys(script.value).length;
    checkDialogues(script.value, (field, msg) => errors.push(`${script.name} ${field} — ${msg}`));
  }
  if (!isRecord(world.maps)) {
    errors.push(name + ' maps — 需要从地图 ID 到文件路径的对象');
    return result;
  }
  if (!isId(world.startMap) || !Object.hasOwn(world.maps, world.startMap)) {
    errors.push(name + ' startMap — 需要 maps 中已登记的地图 ID');
  }
  const maps = Object.entries(world.maps);
  result.maps = maps.length;
  for (const [id, ref] of maps) {
    const source = `${name} maps[${JSON.stringify(id)}]`;
    if (!isId(id)) errors.push(source + ' — 地图 ID 不能为空');
    const map = readObject(ref, source);
    if (!map) continue;
    checkMap(map.value, script?.value, (field, msg) => errors.push(`${map.name} ${field} — ${msg}`));
    if (Array.isArray(map.value.npcs)) result.npcs += map.value.npcs.length;
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.includes('--help')) {
    console.log('node tools/check-world.mjs [项目根目录]');
    if (args.length > 1) process.exitCode = 1;
  } else {
    const result = checkWorld(args[0]);
    if (result.errors.length) {
      console.error(result.errors.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`通过校验，共 ${result.maps} 张地图、${result.npcs} 个 NPC、${result.dialogues} 段对白。`);
    }
  }
}
