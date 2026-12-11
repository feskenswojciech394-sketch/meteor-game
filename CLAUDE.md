# 协作分工

本项目由两个代理分工开发：

- **Claude Code**：前端与审美。负责界面、美术呈现、动画、过场和操作手感。
- **Codex**：后端。负责游戏数据和核心逻辑。

## 规则

1. 只改表现层文件：`src/controls.js`、`src/main.js`、`src/ui/`、`src/scenes/`（含 `TownScene.js`）、`src/art/`（含 `scenery.js`）、`src/style.css`、`index.html`、浏览器测试（`tests/*.cjs`）和美术资源（`assets/icons/`、`assets/fonts/`、`assets/portraits/`、`assets/player.json`）。
2. 不修改后端模块：`src/core/` 下的 `dialogue-state.mjs`、`world-rules.mjs`、`world-loader.mjs`、`scenery-data.mjs`、`prologue.mjs`，以及存档、时段、事件逻辑。地图、对白等游戏数据（`assets/world.json`、`assets/maps/`、`assets/dialogues/`）也归后端。需要新接口或者改字段时，写清楚需求，交给用户转给 Codex。
3. 先读仓库里的接口文档 [docs/backend.md](docs/backend.md)，按文档里的函数和返回值来调用，不要自己重写逻辑。
4. 提交信息注明 `[frontend]`。

## 要求

- 手机竖屏、横屏和桌面都要好用，触屏操作优先考虑。
- 画面风格与现有美术统一。
- 完成后运行以下检查，确认没有破坏逻辑：

```sh
node tools/check-world.mjs
node --test tests/backend/*.test.mjs
```

浏览器检查（布局、操作、序章界面）由 `tests/smoke.cjs` 运行，需先在仓库根目录启动 `python3 -m http.server 8765`：

```sh
node tests/smoke.cjs http://127.0.0.1:8765/
```

新增 JS、CSS 或其他固定资源时，把路径加入 `sw.js` 的 `CORE`。
