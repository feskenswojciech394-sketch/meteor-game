import { ART_SCALE, surface } from '../art/illustration.js';

// Outside the player's row all props can share one draw. In the player's row
// Phaser draws them separately, preserving every individual occlusion.
export function cacheScenery(scene, images, rowHeight) {
  const rows = new Map();
  for (const image of images) {
    const index = Math.floor(image.depth / rowHeight);
    if (!rows.has(index)) rows.set(index, []);
    rows.get(index).push(image);
  }

  const cached = new Map();
  for (const [index, members] of rows) {
    if (members.length < 3) continue;
    const bounds = members.map(image => image.getBounds());
    const left = Math.floor(Math.min(...bounds.map(b => b.left)));
    const top = Math.floor(Math.min(...bounds.map(b => b.top)));
    const width = Math.ceil(Math.max(...bounds.map(b => b.right))) - left;
    const height = Math.ceil(Math.max(...bounds.map(b => b.bottom))) - top;
    // Fall back to separate draws if a custom map would exceed the texture budget.
    if (width * ART_SCALE > 4096 || height * ART_SCALE > 4096) continue;
    const ctx = surface(width, height);
    for (const image of members.sort((a, b) => a.depth - b.depth)) {
      const rect = image.getBounds();
      ctx.drawImage(image.texture.getSourceImage(), rect.x - left, rect.y - top, rect.width, rect.height);
      image.setVisible(false);
    }
    const key = 'scenery-row-' + index;
    scene.textures.addCanvas(key, ctx.canvas);
    const sheet = scene.add.image(left, top, key).setOrigin(0).setScale(1 / ART_SCALE).setDepth(index * rowHeight);
    cached.set(index, {sheet, members});
  }

  let active;
  function showMembers(row, visible) {
    if (!row) return;
    row.sheet.setVisible(!visible);
    for (const image of row.members) image.setVisible(visible);
  }
  return depth => {
    const row = Math.floor(depth / rowHeight);
    if (row === active) return;
    showMembers(cached.get(active), false);
    showMembers(cached.get(row), true);
    active = row;
  };
}
