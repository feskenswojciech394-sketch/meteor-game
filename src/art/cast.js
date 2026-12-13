import { loadPlayerArt } from './actors.js';

// Art for each NPC id. Sheets use the loadPlayerArt format; portraits are the
// half-length dialogue art, one image per expression on a shared canvas.
// A dialogue line's `expression` picks the portrait; an optional `cues` table
// (dialogue id → expression per line) covers lines without one.
// See assets/actors/<id>/README.md.
const CAST = {
  shopkeeper: {
    sheet: './assets/actors/shopkeeper/actor.json',
    portraits: {
      neutral: './assets/actors/shopkeeper/dialogue.png',
      smile: './assets/actors/shopkeeper/smile.png',
      worried: './assets/actors/shopkeeper/worried.png'
    }
  }
};

// The protagonist answers from the right of the stage. `neutral` is her listening pose.
// She has no name in the story yet, so her nameplate reads 我.
export const HERO = {
  name: '我',
  portraits: {
    neutral: './assets/actors/protagonist/dialogue.png',
    smile: './assets/actors/protagonist/smile.png',
    worried: './assets/actors/protagonist/worried.png'
  }
};

// Portraits are large, so they load in the background instead of delaying the town.
function preload(src) {
  const image = new Image();
  image.src = src;
  image.decode().catch(error => console.warn('立绘无法读取：' + src, error));
}

async function loadActor(id, {sheet, portraits, cues}) {
  const config = await (await fetch(sheet)).json();
  const art = await loadPlayerArt({...config, finish: true}, sheet);
  Object.values(portraits).forEach(preload);
  return [id, {art, portraits, cues}];
}

// Missing art is not fatal: that NPC falls back to the built-in sprite and pixel portrait.
export async function loadCast(npcs) {
  const ids = new Set(npcs.map(person => person.id).filter(id => CAST[id]));
  const loaded = await Promise.all([...ids].map(id => loadActor(id, CAST[id]).catch(error => {
    console.warn('角色素材无法读取：' + id, error);
    return null;
  })));
  const cast = Object.fromEntries(loaded.filter(Boolean));
  if (Object.keys(cast).length) Object.values(HERO.portraits).forEach(preload);
  return cast;
}

// The portrait for a dialogue line: the line's own expression, then the cue, then neutral.
// Pass no line for the resting pose.
export function portraitFor(actor, line = null) {
  const cue = line && actor.cues?.[line.speaker.dialogue]?.[line.number - 1];
  for (const name of [line?.expression, cue, 'neutral']) {
    if (name && actor.portraits[name]) return actor.portraits[name];
  }
  return Object.values(actor.portraits)[0];
}
