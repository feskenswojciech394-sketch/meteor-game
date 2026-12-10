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

export function validateMapDialogues(map, dialogues) {
  for (const person of map.npcs) {
    if (!Array.isArray(dialogues[person.dialogue]) || !dialogues[person.dialogue].length) {
      throw new Error('缺少' + person.name + '的对白');
    }
  }
}
