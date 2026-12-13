# METEOR · 坠星小镇

Phaser 3 + 原生 JavaScript 写成的俯视角像素风游戏原型。场景取自仓库的序章设定。陨石坠落当天的上午，杂货店店员沿主街去和店主打招呼。

[手机试玩](https://feskenswojciech394-sketch.github.io/meteor-game/) · [查看部署记录](https://github.com/feskenswojciech394-sketch/meteor-game/actions/workflows/pages.yml)

## 运行与操作

在项目根目录运行以下命令，打开 <http://localhost:8000/>。游戏从 `index.html` 启动，Phaser 和所有资源随仓库提供。

```sh
python3 -m http.server 8000
```

打开后先在标题画面点「开始」（有存档时为「继续」）。电脑用方向键或 WASD 移动；手机在屏幕左下方任意位置按住拖动，摇杆会出现在手指下。走近店主后点右下角的圆形按钮或按 **E** 开始交谈，台词逐字出现，点屏幕任意位置先显示整句，再点继续下一句。**Esc** 收起对话或打开暂停菜单，菜单里可以从头开始序章（需要点两次确认）。旋转手机时角色会留在原地，镜头随屏幕宽高调整。

和店主打过招呼后，走到店门口左侧的货架前点击「整理」按钮或按 **E**，把歪倒的货品逐个点回原位。完成整理后，左上角会出现「进入中午」，此后可以逐段推进到傍晚和夜晚。从下午进入傍晚时播放陨石坠落过场：镇上先看到亮光划过，再切到高清事件 CG（傍晚的屋顶、电线杆和远山，陨石坠入林线后的闪光、冲击波、烟柱和惊飞的鸟），最后回到小镇。点「跳过」或按 **Esc** 可跳过。进度存在浏览器里，重新打开会回到上次的时段，坠落过场不会重播。

首次联网打开并缓存完成后可以离线重开。Android Chrome 在浏览器菜单中选择「安装应用」或「添加到主屏幕」。iOS Safari 使用「分享 → 添加到主屏幕」。安装与离线缓存需要 HTTPS 或本机 localhost。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `index.html`、`src/style.css` | 游戏页面、对话框与横竖屏布局 |
| `src/main.js` | 读入数据、加载像素字体、打开存档并启动 Phaser |
| `src/controls.js`、`src/ui/` | `GameUI` 连接界面、场景和序章进度；`ui/` 下是移动输入（`input.js`）、状态栏与提示（`hud.js`）、对话框、货架面板和过场字幕（`dialogs.js`）、对话立绘舞台（`stage.js`）、坠落事件 CG 的画布与镜头（`cg.js`）、像素圆形控件（`skin.js`） |
| `src/scenes/` | `TownScene.js` 负责场景、碰撞、镜头和交互距离；`lighting.js` 负责时段光照，`meteor.js` 负责坠落过场 |
| `src/core/prologue.mjs` | 序章任务、时段、剧情事件与存档 |
| `src/art/` | 按共享调色板（`palette.js`）绘制地面、建筑、树木、货架、角色、图标，以及时段光照和陨石效果（`sky.js`）。坠落事件 CG（`meteor-cg.js`）不走像素管线，按屏幕分辨率平滑绘制，分前后两层，陨石在两层之间飞过并落到林线后面。场景贴图每个地图单位 2 个像素（`pixel.js` 的 `RES`），镜头按 2 的整数倍放大。角色（`figure.js`）和植物（`foliage.js`）用带光照的形状绘制（`raster.js`），其余物件先按 1 倍绘制再用 Scale2x 放大 |
| `assets/player.json`、`assets/actors/` | 主角图集、四向站立和行走帧、每个步态循环的距离；`actors/protagonist/`、`actors/shopkeeper/` 是主角和店主的行走图集、对话立绘和头像 |
| `assets/world.json`、`assets/maps/` | 地图索引与地图数据 |
| `assets/dialogues/town.json` | 对话 ID 对应的逐句台词 |
| `assets/vendor/`、`assets/icons/` | Phaser 3.90.0 Arcade Physics 发行版及其 MIT 许可、PWA 图标 |
| `assets/fonts/` | 像素中文字体 Town Pixel（Fusion Pixel 12px 的子集，含 GB2312 一级字）与 OFL 许可 |
| `manifest.json`、`sw.js` | 安装信息与离线缓存 |
| `.github/workflows/pages.yml`、`tests/smoke.cjs`、`tests/prologue-ui.cjs` | Pages 发布与浏览器试玩检查，含货架、时段和坠落过场 |
| `CLAUDE.md` | Claude Code 与 Codex 的前后端分工规则 |

## 扩展游戏

修改地图、NPC 或对白后，运行 `node tools/check-world.mjs` 校验整个世界索引。序章动作、存档字段和前端接入示例见[游戏数据与序章接口](docs/backend.md)。

- **新增地图**　复制 `assets/maps/main-street.json`，在 `assets/world.json` 的 `maps` 里加一项，例如 `"garden": "./assets/maps/garden.json"`。访问 `./?map=garden` 可直接试玩，将 `startMap` 改为 `garden` 可设为默认地图。离线缓存会读取这个索引。
- **画地形**　`tiles` 每行等宽，一格 16×16 像素。`.` 是草，`=` 是路，`#` 是可碰撞的石墙，`~` 是水。坐标从左上角向右、向下递增。`spawn`、NPC 的 `at` 和 `props` 都使用原始地图像素，以脚底为锚点。`props` 条目形如 `["oak", 80, 120]`。围栏多一个长度参数，例如 `["fence", 96, 80, 4]`。物件种类见 `src/art/scenery.js`，碰撞范围见 `src/core/scenery-data.mjs`。
- **新增 NPC**　在地图的 `npcs` 数组中加入唯一 ID、显示名、可到达的坐标及对话 ID。例如 `{"id":"neighbor","name":"邻居","at":[285,150],"dialogue":"neighbor-hello"}`。当附近有多人时，「交谈」会选择视线可达且距离最近的一位。地图的 `objective.npc` 可指向其中一人，完整读完对白会切换为 `objective.done` 的文字。
- **新增或修改对话**　在 [town.json](assets/dialogues/town.json) 里按顺序写台词。纯文本默认由 NPC 说。主角的句子写成 `{"text":"好，我来整理。","isProtagonist":true,"expression":"smile"}`。主角和店主都支持 `neutral`、`smile`、`worried`。详见[对白接口与前端接入说明](docs/backend.md#对白进度与交谈目标)。
- **给 NPC 配素材**　在 `src/art/cast.js` 的 `CAST` 里按 NPC ID 登记图集配置（格式同 `assets/player.json`）和各表情的半身立绘。`expression` 对应该角色的立绘键，店主支持 `neutral`、`worried` 和 `smile`。登记过的 NPC 在场景里使用该图集，交谈时转身面向主角；对话时 NPC 的半身立绘站在左边、主角站在右边，与像素场景分层显示：说话的一方微微放大、从阴影里亮起来，听的一方缩小并压暗，换表情时淡入并轻轻一跳。没有登记的 NPC 使用内置像素小人和像素头像。

### 更换主角动画

现在的主角是 `assets/actors/protagonist/walk.png`（每格 80×104，每个地图单位 4 个像素，说明见该目录的 README）。`assets/player.json` 的 `image` 为 `null` 时改用内置像素角色（每格 32×48）。换素材时，将等格 PNG 图集放进 `assets/`，把 `image` 设为项目相对路径（例如 `./assets/actors/hero.png`），并填写每格的 `frameWidth` 和 `frameHeight`。`pixelsPerUnit` 指每个地图单位对应的图集像素数。内置图集为 2，与地图单位一比一的素材设为 1。角色脚底对齐每格下边缘中央。游戏和离线缓存都会读取这个路径。`"finish": true` 会在载入时为手绘或 AI 生成的图集做像素化收尾：半透明边缘改成硬边，外轮廓加一圈随邻色变化的深色描边，脚下加阴影，与场景里的其他角色一致。

`directions` 为 `down`、`left`、`right`、`up` 分别指定站立帧 `idle` 和行走序列 `walk`。帧号从 0 开始，按从左到右、从上到下排列。比如 `"walk": [1, 0, 2, 0]` 会按四帧循环。各方向的帧数可以不同。`stridePixels` 表示播完一个循环要走过的地图像素数，轻推摇杆时步伐也会放慢。

## GitHub Pages

在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。私有仓库需要支持私有仓库 Pages 的 GitHub 套餐。推送到 `main` 或在 Actions 中手动运行 **Deploy game to GitHub Pages** 即可发布。

工作流先用 Chromium 检查移动碰撞、手机横竖屏、交谈和离线启动，再发布 `index.html`、`manifest.json`、`sw.js`、`src/` 和 `assets/`。如果首次运行时 Pages 尚未启用，选好部署来源后可在当次运行页面点击 **Re-run failed jobs**。每次发布用提交 SHA 区分缓存版本。关掉旧游戏窗口后重新进入即可使用新版本。新增 JS、CSS 或其他固定资源时，将路径加入 `sw.js` 的 `CORE`。
