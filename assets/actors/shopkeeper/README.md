# 主街杂货店店主

<img src="dialogue.png" width="32%" alt="抱账本的店主"><img src="smile.png" width="32%" alt="闭眼微笑"><img src="worried.png" width="32%" alt="担忧">

[主街地图](../../maps/main-street.json)中的店主（`shopkeeper`）采用[抱账本定稿](originals/ledger.png)。店主右臂抱着深色账本，左胸挂金色表链。绘制侧面时注意账本和表链的位置，左右朝向分别取图。

## 对话立绘与头像

| 表情 | 透明立绘 · 1086 × 1448 | 透明头像 · 112 × 112 | 晨间对白 |
| --- | --- | --- | --- |
| 常态 `neutral` | [dialogue.png](dialogue.png) | ![常态](avatar-dialogue.png) | 请主角整理店门口左边的货架 |
| 担忧 `worried` | [worried.png](worried.png) | ![担忧](avatar-worried.png) | 提起收音机里的陨石消息 |
| 微笑 `smile` | [smile.png](smile.png) | ![微笑](avatar-smile.png) | 聊起今天的好天气 |

三张立绘共用画布尺寸，按底边中央对齐切换。头像以 `avatar-` 加立绘文件名命名。[晨间对白](../../dialogues/town.json)中每句的 `expression` 决定对话时显示哪张半身立绘。

[全身图 · 1024 × 1536](full.png)　[四向造型参考 · 2172 × 724](turnaround.png)

## 地图角色

![正面站姿](idle.png)　![四向站立与行走图集](walk.png)

固定站位用 [idle.png](idle.png)，与 [walk.png](walk.png) 的第 0 帧相同。每格 80 × 104 像素，按 1/4 比例显示为 20 × 26 个地图单位，锚点为底边中央。图集共 400 × 416 像素，从左到右逐行编号。

| 朝向 | 站立 | 行走循环 |
| --- | --- | --- |
| 下 | 0 | 1–4 |
| 左 | 5 | 6–9 |
| 右 | 10 | 11–14 |
| 上 | 15 | 16–19 |

[actor.json](actor.json) 沿用 [loadPlayerArt](../../../src/art/actors.js) 的图集格式，供店主移动时独立加载。保留主角自己的配置。

| 字段 | 类型 | 用途 |
| --- | --- | --- |
| `image` | string | 相对游戏入口的图集路径 |
| `frameWidth`、`frameHeight` | 正整数 | 单帧宽度和高度，单位为像素 |
| `pixelsPerUnit` | 正数 | 每个地图单位对应的图集像素数，取 4 |
| `stridePixels` | 正数 | 一次步行循环的地图距离，沿用主角的 20.8 |
| `directions` | object | 四个朝向 down、left、right、up |
| `directions.<方向>.idle` | 非负整数 | 站立帧号 |
| `directions.<方向>.walk` | 非负整数数组 | 按移动距离循环的帧序列 |

游戏已通过[角色配置](../../../src/art/cast.js)加载店主的四向图集和三张半身立绘，离线缓存也包含这些文件。头像目前没有使用。备用立绘无需预加载。

## 备用姿势

[轻触表链](reserve/chain.png)　[扶眼镜](reserve/glasses.png)

> 看能不能留给后面使用

抱账本、轻触表链、扶眼镜三张透明立绘均由 ImageGen 根据选稿制作，细节可能与白底原图略有差异。

## 白底原图

以下三张 PNG 均为 1086 × 1448，解压后只改了文件名。角色造型以抱账本的白底原图为准。如需打包下载，可从[首次上传的提交中获取 Pictures.zip](https://github.com/feskenswojciech394-sketch/meteor-game/raw/77e4acc123b386e3e18aa8c966cc5f089b488ad1/Pictures.zip)。

| 正式选稿 · 抱账本 | 备用 · 轻触表链 | 备用 · 扶眼镜 |
| --- | --- | --- |
| [![抱账本原图](originals/ledger.png)](originals/ledger.png) | [![轻触表链原图](originals/chain.png)](originals/chain.png) | [![扶眼镜原图](originals/glasses.png)](originals/glasses.png) |
