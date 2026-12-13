# 游戏数据与序章接口

## 序章进度

游戏从坠落当天的上午开始。核心模块接受剧情动作，返回新的进度和这一步发生的事件。它可以直接在浏览器的 ES 模块和 Node.js 中运行。坠落时段采用原型定稿第 10 节的傍晚。[核心模块](../src/core/prologue.mjs) · [序章定稿](../序章与第一章设计说明_定稿.md)

| 状态字段 | 类型 | 用途 |
| --- | --- | --- |
| `version` | 整数字面量 `1` | 存档格式版本 |
| `period` | 字符串枚举 | 当前时段。顺序为 `morning`（上午）、`noon`（中午）、`afternoon`（下午）、`dusk`（傍晚）、`night`（夜晚） |
| `shelvesTidied` | 布尔值 | 本次序章是否已完成整理货架，初始为 `false` |

| 函数 | 输入与返回 | 用途 |
| --- | --- | --- |
| `createPrologue()` | 返回新的序章状态 | 从上午开始新进度 |
| `applyPrologueAction(state, action)` | 接受序章状态和下表的动作，返回 `{state, events}` | `state` 为动作后的序章状态，`events` 为本次产生的事件名数组。输入状态可继续使用 |
| `savePrologue(storage, state)` | 接受同步存储和序章状态，返回 `undefined` | 校验进度后，将上表三个字段写入存档 |
| `loadPrologue(storage)` | 接受同步存储，返回序章状态或 `null` | 读取并校验进度，空存档返回 `null` |

| 动作字段 | 发送时机 | 事件 |
| --- | --- | --- |
| `type: "tidy_shelves"` | 玩家完成整理货架时 | 第一次完成返回 `["shelves_tidied"]`，重复操作返回 `[]` |
| `type: "advance_time"` 和 `to: Period` | 剧情进入下一时段时，传入目标时段的枚举值 | 从下午进入傍晚返回 `["meteor_fell"]`。进入其他时段、重复当前时段或重试过去的时段均返回 `[]` |

时段按剧情节点逐段推进。跳过中间时段、传入未知时段或不支持的存档版本都会抛出 `RangeError`。未知动作、非对象状态或非布尔的 `shelvesTidied` 会抛出 `TypeError`。重试已完成的动作时返回原状态。读档只恢复状态，过场由收到本次事件的调用方播放。

### 存档与前端接入

`storage` 提供 `getItem(key: string): string | null` 和 `setItem(key: string, value: string): void`。浏览器可传入 `localStorage`，测试可传入内存存储。每个来源使用一个键 `meteor-game:prologue`。例如，已整理货架并到达傍晚的存档为

```json
{"version":1,"period":"dusk","shelvesTidied":true}
```

下面的导入路径适用于 `src/` 下的模块。Claude Code 可在交互完成时调用 `dispatch({type: 'tidy_shelves'})`，在剧情推进时调用 `dispatch({type: 'advance_time', to: 'noon'})` 等。显示时段与任务状态时读取 `progress`，播放坠落过场时消费 `meteor_fell`。接入离线试玩时，将 `./src/core/prologue.mjs` 加入 service worker 的 `CORE` 清单。

```js
import {
  applyPrologueAction, createPrologue, loadPrologue, savePrologue
} from './core/prologue.mjs';

let progress = loadPrologue(localStorage) ?? createPrologue();

function dispatch(action) {
  const {state, events} = applyPrologueAction(progress, action);
  if (state !== progress) savePrologue(localStorage, state);
  progress = state;
  return events;
}
```

损坏的 JSON 会抛出 `SyntaxError`。格式、版本或存储读写错误均交给调用方处理，读档出错时会保留原始记录。示例在写入成功后才交付事件，写入失败时可以重试同一动作。

## 地图、NPC 与对白

资源路径相对项目的 `index.html` 解析，包括部署在仓库子路径下的情形。地图 ID 和对白 ID 是非空字符串，引用按原值匹配。[世界索引](../assets/world.json) · [主街地图](../assets/maps/main-street.json) · [小镇对白](../assets/dialogues/town.json)

| 索引或对白字段 | 类型 | 用途 |
| --- | --- | --- |
| `world.startMap` | 字符串 | 默认地图，在 `maps` 中查找此 ID |
| `world.maps` | 对象，键为地图 ID，值为字符串 | 每个值是项目内地图 JSON 的相对路径 |
| `world.dialogues` | 字符串 | 项目内对白 JSON 的相对路径 |
| 对白文件中的每个键值对 | 对白 ID → 非空数组 | 每项为字符串或[对白行对象](#对白进度与交谈目标)，按顺序读取。多位 NPC 可使用同一段 |

地图坐标以原始地图像素计量，左上角为原点，向右、向下递增。角色位置以脚底为锚点。

| 地图字段 | 类型 | 用途 |
| --- | --- | --- |
| `name`、`chapter`、`day`、`time` | 各为字符串 | 地图名称和初始章节、日期、时段文案。`period` 是序章存档使用的时段字段 |
| `tileSize`、`seed` | 正数、可选整数 | 每格边长和生成场景纹理所用的种子 |
| `tiles` | 非空字符串数组，每行非空且等宽 | 字符位置对应格子。现有地图使用 `.` 草地、`=` 道路、`#` 石墙、`~` 水面，石墙和水面阻挡移动 |
| `spawn` | `[x, y]`，两个有限数值 | 主角出生点 |
| `npcs` | NPC 对象数组 | 每项的 `id` 是本图唯一的非空字符串，`name` 是显示名字符串，`at` 是位置 `[x, y]`，`dialogue` 是对白文件中的 ID |
| `objective` | 可省略、`null` 或对象 | 交谈目标。`npc` 是本图 NPC 的 ID，`text`、`done` 是完成交谈前后的文案字符串 |
| `defaultArea`、`areas` | 字符串、区域对象数组 | 区域的 `name` 是名字，`rect` 是 `[x, y, 宽, 高]`，宽高为正。按数组顺序取首个命中，左和上边界包含在内，右和下边界除外。其余位置使用 `defaultArea` |
| `props` | 物件数组 | 普通项为 `[kind, x, y]`，围栏为 `["fence", x, y, 段数]`。种类为非空字符串，坐标为有限数值，段数为正整数。装饰可延伸到地图边缘以外，种类与素材的对应由表现层维护 |

### 校验命令

在仓库根目录用 Node.js 运行以下命令。第一条遍历索引里的全部地图，检查结构、NPC 唯一性、目标和对白引用。成功时退出码为 `0`，失败时为 `1`，诊断会指明文件和字段，例如 `assets/maps/main-street.json npcs[0].dialogue`。第二条运行剧情、存档和地图校验的回归测试。

```sh
node tools/check-world.mjs
node --test tests/backend/*.test.mjs
```

检查其他数据目录可用 `node tools/check-world.mjs <项目根目录>`。其他 Node 工具可导入 `checkWorld(projectRoot?)`，参数为项目根目录字符串，默认使用工具所在的仓库。返回的 `errors` 是诊断字符串数组，`maps`、`npcs`、`dialogues` 是分别统计的地图登记数、已读 NPC 条目数和对白条目数。[校验工具](../tools/check-world.mjs)

## 对白进度与交谈目标

`new DialogueState(dialogues)` 接受按对白 ID 索引的对象。每段对白可以混用纯字符串和带字段的对象。每次进入地图创建一个实例，已完成交谈按本图 NPC ID 记录。[核心模块](../src/core/dialogue-state.mjs)

```json
{
  "shelf-example": [
    {"text": "帮我整理一下货架吧。", "expression": "neutral"},
    {"text": "好，我来整理。", "isProtagonist": true, "expression": "smile"},
    "辛苦了。"
  ]
}
```

| 对白行对象字段 | 类型 | 用途 |
| --- | --- | --- |
| `text` | 必填字符串 | 当前句的台词。纯字符串行等价于只提供 `text` |
| `isProtagonist` | 可选布尔值 | `true` 表示主角发言。`false`、省略或纯文本表示 NPC 发言。逐句判断，连续的主角台词需要逐句标记 |
| `expression` | 可选字符串 | 当前句的表情 ID。省略时不继承上一句。填写时不能为空、带首尾空白或与 `Object.prototype` 的属性同名 |

表情 ID 对应当前发言的角色。主角和店主都使用 `neutral`（常态）、`smile`（微笑）、`worried`（担忧）。核心逻辑只传递 ID。[立绘选择](../src/art/cast.js)优先匹配当前句的 ID，未指定或无对应立绘时依次尝试可选的 `cues`、`neutral` 和首张可用立绘。

| 方法 | 输入与返回 | 用途 |
| --- | --- | --- |
| `start(speaker)` | NPC 对象，返回对白行 | 从第一句开始或重开该 NPC 的对白 |
| `currentLine()` | 返回对白行或 `null` | 读取当前句。尚未开始或已结束时返回 `null` |
| `advance()` | 返回下一句或 `null` | 继续对白。确认最后一句时登记该 NPC 已完成交谈并返回 `null` |
| `objectiveStatus(goal)` | 接受地图的 `objective`，返回 `{done: boolean, text: string}` 或 `null` | 读取完成状态和对应文案。地图无目标时返回 `null` |

返回的对白行为 `{speaker, isProtagonist: boolean, text: string, expression?: string, number: number, total: number, last: boolean}`。

- `isProtagonist` 始终返回布尔值。`speaker` 始终保留传给 `start()` 的 NPC 对象，用于查找对白和记录交谈目标。主角可以说第一句或最后一句。
- `text` 始终为字符串。只有当前句指定了表情时才返回 `expression`。双方共用从 1 开始的句序 `number`、总句数 `total` 和末句标记 `last`。提前关闭对话框后再次调用 `start()` 会从第一句开始。

**前端接入**　在 [ConversationBox.show(line)](../src/ui/dialogs.js) 中逐句更新姓名和发言立绘，包括第一句。主角发言时使用主角显示名、右侧立绘和 `portraitFor(HERO, line)`。NPC 发言时恢复 `line.speaker.name`、左侧立绘和 `portraitFor(this.actor, line)`。[交谈入口](../src/controls.js)仍用 `line.speaker.id` 查找 NPC 素材。

## 世界规则

碰撞矩形使用 `{x, y, width, height, owner}`。前四个字段为地图坐标中的有限数值，`x`、`y` 是矩形左上角。NPC 的碰撞矩形用该 NPC 的 ID 字符串作为 `owner`，其余为 `null`。场景用这些矩形创建 Phaser 碰撞体，核心模块用同一组数据判定视线。[核心模块](../src/core/world-rules.mjs) · [场景调用](../src/scenes/TownScene.js)

| 导出 | 输入与返回 | 用途 |
| --- | --- | --- |
| `playerCollider` | `{width: number, height: number}` | 主角碰撞体宽高，以脚底为下边缘中心 |
| `terrainBarriers(map)` | 接受地图的 `tiles`、`tileSize`，返回碰撞矩形数组 | 按行收集墙和水面的碰撞矩形 |
| `npcBarrier(person)` | 接受 NPC 对象，返回碰撞矩形 | 产生带 NPC ID 的碰撞矩形 |
| `propBarrier(kind, x, y, textureWidth)` | 接受物件种类字符串、地图坐标中的脚底中心和纹理宽度，返回碰撞矩形或 `null` | 从物件数据查找碰撞范围并转换为世界坐标。围栏宽度取纹理宽度 |
| `nearestPerson(npcs, barriers, x, y)` | 接受 NPC 数组、碰撞矩形数组和主角脚底坐标，返回原 NPC 对象或 `null` | 查找距离不超过 27 且视线可达的最近 NPC。同距时取后登记者。视线位于双方脚底上方 3 个地图单位，并忽略目标自身的碰撞矩形 |
| `areaName(map, x, y)` | 接受地图的 `areas`、`defaultArea` 和主角脚底坐标，返回区域名字符串 | 按地图定义顺序确定区域。场景在查找 NPC 和区域前沿用整数脚底坐标 |

## 地图启动

`main.js` 将页面查询字符串传给世界加载模块，并在地图、对白和角色资源读取完成后校验对白。画布、加载失败提示和重试按钮由入口管理。[核心模块](../src/core/world-loader.mjs) · [启动调用](../src/main.js)

| 函数 | 输入与返回 | 用途 |
| --- | --- | --- |
| `readJSON(path)` | 接受项目相对路径字符串，返回解析后的 JSON Promise | HTTP 失败时抛出包含路径和状态码的错误，解析失败时传回原始错误 |
| `resolveMapFiles(search)` | 接受查询字符串，返回 `Promise<{mapPath: string, dialoguesPath: string}>` | 读取世界索引，按 `?map=地图ID` 选择地图。没有 `map` 参数时使用 `startMap`，地图未登记时报告原地图 ID |
| `checkDialogueLine(line, report)` | 接受一项 JSON 数据和回调 `report(suffix: string, message: string)` | 启动和命令行共用的逐句校验。错误后缀为空串、`.text`、`.isProtagonist` 或 `.expression`，由调用方补全位置 |
| `validateMapDialogues(map, dialogues)` | 接受地图对象与对白对象，返回 `undefined` | 检查本图 NPC 引用的对白数组非空并逐句校验。行格式错误时报告 NPC 名字、对白 ID、从 0 开始的下标及错误字段 |

## 物件碰撞数据

`scenery-data.mjs` 导出两份纯数据。`TownScene.js` 调用 `propBarrier()` 得到碰撞矩形，并调用 `propTexture()` 创建纹理。[碰撞数据](../src/core/scenery-data.mjs) · [纹理绘制](../src/art/scenery.js)

| 导出 | 类型 | 用途 |
| --- | --- | --- |
| `sceneryFootprints` | 对象，物件种类字符串 → `[dx, dy, width, height]` | 固定碰撞范围。四个字段为地图单位数值，`dx`、`dy` 是从物件脚底中心到碰撞矩形左上角的偏移。未登记的装饰没有固定碰撞范围 |
| `fenceFootprint` | `{dy: number, height: number}` | 围栏的纵向偏移和碰撞高度。场景传入实际纹理宽度，矩形在围栏脚底水平居中 |
