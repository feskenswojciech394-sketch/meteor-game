import { loadPlayerArt } from './actors.js';

// Art for each NPC id. Sheets use the loadPlayerArt format; avatars are the
// 112×112 dialogue heads. `cues` pick an avatar per line until dialogue lines
// carry their own expression; see assets/actors/<id>/README.md.
const CAST = {
  shopkeeper: {
    sheet: './assets/actors/shopkeeper/actor.json',
    avatars: {
      neutral: './assets/actors/shopkeeper/avatar-dialogue.png',
      smile: './assets/actors/shopkeeper/avatar-smile.png',
      worried: './assets/actors/shopkeeper/avatar-worried.png'
    },
    cues: {'morning-greeting': ['neutral', 'worried', 'smile']}
  }
};

async function image(src) {
  const element = new Image();
  element.src = src;
  await element.decode();
  return element;
}

async function loadActor(id, {sheet, avatars, cues}) {
  const config = await (await fetch(sheet)).json();
  const art = await loadPlayerArt({...config, finish: true}, sheet);
  const faces = Object.fromEntries(await Promise.all(
    Object.entries(avatars).map(async ([name, src]) => [name, await image(src)])
  ));
  return [id, {art, faces, cues}];
}

// Missing art is not fatal: that NPC falls back to the built-in sprite and no avatar.
export async function loadCast(npcs) {
  const ids = new Set(npcs.map(person => person.id).filter(id => CAST[id]));
  const loaded = await Promise.all([...ids].map(id => loadActor(id, CAST[id]).catch(error => {
    console.warn('角色素材无法读取：' + id, error);
    return null;
  })));
  return Object.fromEntries(loaded.filter(Boolean));
}

// The avatar for a dialogue line: the line's own expression, then the cue, then neutral.
export function avatarFor(actor, line) {
  const cue = actor.cues?.[line.speaker.dialogue]?.[line.number - 1];
  for (const name of [line.expression, cue, 'neutral']) {
    if (name && actor.faces[name]) return actor.faces[name];
  }
  return Object.values(actor.faces)[0];
}
