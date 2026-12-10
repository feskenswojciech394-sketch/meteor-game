import { fenceFootprint, sceneryFootprints } from './scenery-data.mjs';

const TALK_RADIUS = 27;
const SIGHT_HEIGHT = 3;

export const playerCollider = Object.freeze({width: 10, height: 6});

export function terrainBarriers({tiles, tileSize}) {
  const barriers = [];
  tiles.forEach((row, y) => [...row].forEach((tile, x) => {
    if (tile === '#' || tile === '~') {
      barriers.push({x: x * tileSize, y: y * tileSize, width: tileSize, height: tileSize, owner: null});
    }
  }));
  return barriers;
}

export function npcBarrier(person) {
  const [x, y] = person.at;
  return {x: x - 5, y: y - 5, width: 10, height: 5, owner: person.id};
}

export function propBarrier(kind, x, y, textureWidth) {
  const bounds = kind === 'fence'
    ? [-textureWidth / 2, fenceFootprint.dy, textureWidth, fenceFootprint.height]
    : sceneryFootprints[kind];
  if (!Array.isArray(bounds)) return null;
  const [dx, dy, width, height] = bounds;
  return {x: x + dx, y: y + dy, width, height, owner: null};
}

// Match Phaser 3.90's LineToRectangle edge tests, including corner contacts.
// See assets/vendor/PHASER-LICENSE.md.
function intersectsBarrier(x1, y1, x2, y2, {x: left, y: top, width, height}) {
  const right = left + width;
  const bottom = top + height;
  const contains = (x, y) => x >= left && x <= right && y >= top && y <= bottom;
  if (contains(x1, y1) || contains(x2, y2)) return true;

  if (x1 < left && x2 >= left) {
    const y = y1 + (y2 - y1) * (left - x1) / (x2 - x1);
    if (y > top && y <= bottom) return true;
  } else if (x1 > right && x2 <= right) {
    const y = y1 + (y2 - y1) * (right - x1) / (x2 - x1);
    if (y >= top && y <= bottom) return true;
  }
  if (y1 < top && y2 >= top) {
    const x = x1 + (x2 - x1) * (top - y1) / (y2 - y1);
    return x >= left && x <= right;
  }
  if (y1 > bottom && y2 <= bottom) {
    const x = x1 + (x2 - x1) * (bottom - y1) / (y2 - y1);
    return x >= left && x <= right;
  }
  return false;
}

export function nearestPerson(npcs, barriers, x, y) {
  let closest = null;
  let distance = TALK_RADIUS;
  for (const person of npcs) {
    const [px, py] = person.at;
    const candidateDistance = Math.hypot(px - x, py - y);
    if (candidateDistance > distance) continue;
    const blocked = barriers.some(barrier => barrier.owner !== person.id &&
      intersectsBarrier(x, y - SIGHT_HEIGHT, px, py - SIGHT_HEIGHT, barrier));
    if (blocked) continue;
    closest = person;
    distance = candidateDistance;
  }
  return closest;
}

export function areaName(map, px, py) {
  const area = map.areas.find(({rect: [x, y, width, height]}) =>
    px >= x && py >= y && px < x + width && py < y + height);
  return area?.name ?? map.defaultArea;
}
