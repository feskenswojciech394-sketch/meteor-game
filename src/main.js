import { loadPlayerArt } from './art/actors.js';
import { loadCast } from './art/cast.js';
import { GameUI } from './controls.js';
import { readJSON, resolveMapFiles, validateMapDialogues } from './core/world-loader.mjs';
import { applyPrologueAction, createPrologue, loadPrologue, savePrologue } from './core/prologue.mjs';

function memoryStorage() {
  const items = new Map();
  return {getItem: key => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }};
}

// Follows docs/backend.md: events are delivered only after the new state is saved.
// Storage failures fall back to an in-memory save so the day can still be played.
function openProgress() {
  let storage;
  let notice = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  storage ??= memoryStorage();
  let state, resumed = false;
  try {
    const saved = loadPrologue(storage);
    resumed = Boolean(saved);
    state = saved ?? createPrologue();
  } catch (error) {
    console.warn('序章存档无法读取', error);
    notice = '存档无法读取，已从上午重新开始';
    state = createPrologue();
  }
  return {
    notice,
    resumed,
    get state() { return state; },
    // Starting over stores a fresh prologue through the same backend call.
    restart() {
      try {
        savePrologue(storage, createPrologue());
      } catch (error) {
        console.warn('序章存档写入失败', error);
      }
      location.reload();
    },
    dispatch(action) {
      const result = applyPrologueAction(state, action);
      if (result.state !== state) {
        try {
          savePrologue(storage, result.state);
        } catch (error) {
          console.warn('序章存档写入失败', error);
          storage = memoryStorage();
          savePrologue(storage, result.state);
          this.onNotice?.('无法存档，本次进度只保留到关闭页面');
        }
      }
      state = result.state;
      return result.events;
    }
  };
}

function bindFullscreen() {
  const button = document.getElementById('fullscreen');
  const root = document.documentElement;
  const update = () => {
    const active = Boolean(document.fullscreenElement || document.body.classList.contains('immersive'));
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? '退出全屏' : '全屏';
    button.setAttribute('aria-label', button.title);
  };
  button.addEventListener('click', async () => {
    try {
      if (document.body.classList.contains('immersive')) document.body.classList.remove('immersive');
      else if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.requestFullscreen && document.fullscreenEnabled) await root.requestFullscreen();
      else document.body.classList.toggle('immersive');
    } catch {
      document.body.classList.toggle('immersive');
    }
    update();
  });
  document.addEventListener('fullscreenchange',update);
}

async function enterTown() {
  bindFullscreen();
  // The shop sign is painted with the pixel font, so it must be ready before the scene.
  const font = document.fonts?.load('12px "Town Pixel"', '杂货店').catch(() => null);
  // The module and classic Phaser script can finish downloading in either order.
  if (document.readyState !== 'complete' && !window.Phaser) {
    await new Promise(resolve => window.addEventListener('load',resolve,{once:true}));
  }
  if (!window.Phaser) throw new Error('Phaser 加载失败');
  const {mapPath, dialoguesPath} = await resolveMapFiles(location.search);
  const [map, dialogues, playerArt, {TownScene}] = await Promise.all([
    readJSON(mapPath), readJSON(dialoguesPath),
    readJSON('./assets/player.json').then(loadPlayerArt), import('./scenes/TownScene.js')
  ]);
  validateMapDialogues(map, dialogues);
  const cast = await loadCast(map.npcs);
  await font;
  const progress = openProgress();
  const ui = new GameUI(map, dialogues, progress, {onRestart: () => progress.restart(), cast});
  const host = document.getElementById('game');
  const canvasSize = () => {
    const {width, height} = host.getBoundingClientRect();
    // Keep retina detail while leaving time to draw the next frame on mobile. A whole-number
    // density lets the browser scale the canvas without blurring the art pixels.
    const density = Math.max(1, Math.floor(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1_500_000 / Math.max(1, width * height)))));
    return {
      width: Math.max(1, Math.round(width * density)),
      height: Math.max(1, Math.round(height * density))
    };
  };
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: host,
    banner: false,
    backgroundColor: '#2b2535',
    antialias: false,
    pixelArt: true,
    roundPixels: false,
    fps: { smoothStep: false },
    audio: { noAudio:true },
    scale: { mode:Phaser.Scale.FIT, ...canvasSize() },
    input: { keyboard:false, mouse:false, touch:false },
    physics: { default:'arcade', arcade:{ gravity:{x:0,y:0}, fixedStep:true, fps:60, customUpdate:true } },
    scene: [new TownScene(map, ui, playerArt)]
  });
  const observer = new ResizeObserver(() => {
    const {width, height} = canvasSize();
    if (game.isBooted && (width !== game.scale.width || height !== game.scale.height)) {
      game.scale.setGameSize(width, height);
    }
  });
  observer.observe(host);
  game.events.once('destroy',() => observer.disconnect());
}

document.getElementById('retry').addEventListener('click',() => location.reload());
enterTown().catch(error => {
  const panel = document.getElementById('loading');
  panel.hidden = false;
  document.getElementById('loading-text').textContent = '小镇加载失败。' + error.message;
  document.getElementById('retry').hidden = false;
});
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load',() => {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('离线缓存暂不可用',error));
  });
}
