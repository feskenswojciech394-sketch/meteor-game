export async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('无法读取 ' + path + ' (' + response.status + ')');
  return response.json();
}

export async function resolveMapFiles(search) {
  const world = await readJSON('./assets/world.json');
  const selected = new URLSearchParams(search).get('map') ?? world.startMap;
  if (!Object.hasOwn(world.maps, selected)) throw new Error('找不到地图 ' + selected);
  return {mapPath: world.maps[selected], dialoguesPath: world.dialogues};
}

export function checkDialogueLine(line, report) {
  if (typeof line === 'string') return;
  if (!line || typeof line !== 'object' || Array.isArray(line)) {
    return report('', '台词需要是字符串或对白行对象');
  }
  if (typeof line.text !== 'string') report('.text', '台词需要是字符串');
  if (Object.hasOwn(line, 'isProtagonist') && typeof line.isProtagonist !== 'boolean') {
    report('.isProtagonist', '主角发言标记需要是布尔值 true 或 false');
  }
  if (Object.hasOwn(line, 'expression')) {
    const id = line.expression;
    if (typeof id !== 'string' || !id.trim() || id !== id.trim() || id in Object.prototype) {
      report('.expression', '需要有效的非空表情 ID，首尾不能有空白');
    }
  }
}

export function validateMapDialogues(map, dialogues) {
  for (const person of map.npcs) {
    const lines = dialogues[person.dialogue];
    if (!Array.isArray(lines) || !lines.length) {
      throw new Error('缺少' + person.name + '的对白');
    }
    lines.forEach((line, i) => checkDialogueLine(line, (field, message) => {
      throw new Error(`${person.name}的对白 ${person.dialogue}[${i}]${field} — ${message}`);
    }));
  }
}
