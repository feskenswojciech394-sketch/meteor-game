import { RES, canvas } from '../art/pixel.js';

// Props outside the player's row share one draw per row. In the player's row
// Phaser draws them separately, so every occlusion with the player stays correct.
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
    if (width * RES > 4096 || height * RES > 4096) continue;
    // Members are drawn at RES texels per unit, like their own textures.
    const ctx = canvas(width * RES, height * RES);
    for (const image of members.sort((a, b) => a.depth - b.depth)) {
      const rect = image.getBounds();
      ctx.drawImage(image.texture.getSourceImage(), Math.round((rect.x - left) * RES), Math.round((rect.y - top) * RES));
      image.setVisible(false);
    }
    const key = 'scenery-row-' + index;
    scene.textures.addCanvas(key, ctx.canvas);
    const sheet = scene.add.image(left, top, key).setOrigin(0).setScale(1 / RES).setDepth(index * rowHeight);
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
