# 杂货店主角

<img src="dialogue.png" width="31%" alt="倾听"><img src="smile.png" width="31%" alt="微笑"><img src="worried.png" width="31%" alt="担忧">

[选定的对话原图](dialogue.png) · [全身图](full.png) · [四向造型](turnaround.png) · [行走图集](walk.png) · [Phaser 配置](player.json)

## 立绘与头像

主角住在杂货店楼上。米白宽袖衬衫自然垂在深灰百褶裙外面，配黑领带、深色短袜和棕色乐福鞋。半扎栗色长发，墨青发带。双红发夹、眼下小痣和红绳钥匙都在角色自身左侧。画侧面时须保留左右区别。

| 表情 | 对话立绘 · 1086 × 1448 | 头像 · 112 × 112 | 建议场景 |
| --- | --- | --- | --- |
| 倾听 | [dialogue.png](dialogue.png) | ![倾听头像](avatar-dialogue.png) | 听店主讲早间新闻 |
| 微笑 | [smile.png](smile.png) | ![微笑头像](avatar-smile.png) | 招呼熟客 |
| 担忧 | [worried.png](worried.png) | ![担忧头像](avatar-worried.png) | 察觉镇边的异常 |

所有图像均为透明 PNG。三张对话立绘使用相同画布和底部居中锚点，按整图切换。头像与现有对话框画布尺寸一致，仅供主角发言时使用。现有晨间对白由店主说出，继续使用店主头像。全身图为 1024 × 1536，四向造型为 2172 × 724。

## 地图角色

![从上到下为下、左、右、上四个朝向，每行左起为站立和四帧行走](walk.png)

图集为 400 × 416，按行从零编号。脚底锚点为每格底边中央。四向造型图仅作造型参考，游戏加载的是上面的等格图集。

| 朝向 | 站立帧 | 行走循环 |
| --- | --- | --- |
| 下 | 0 | 1–4 |
| 左 | 5 | 6–9 |
| 右 | 10 | 11–14 |
| 上 | 15 | 16–19 |

本目录的 `player.json` 是独立配置，沿用 [主角动画接口](../../../README.md#更换主角动画)。前端启用时将其内容同步到 [assets/player.json](../../player.json)，保留图集所在目录。启动和离线缓存都会读取该路径。高清立绘与头像可在主角对话功能接入时按需加载。

| 字段 | 类型 | 用途 |
| --- | --- | --- |
| `image` | string | 相对于游戏入口的图集路径 |
| `frameWidth`、`frameHeight` | 正整数 | 每帧宽 80、高 104 像素 |
| `pixelsPerUnit` | number | 每个地图单位对应 4 个图集像素 |
| `stridePixels` | number | 每走 20.8 个地图单位完成一次循环 |
| `directions` | object | 包含 down、left、right、up 四个方向 |
| `directions.<方向>.idle` | 非负整数 | 静止时的帧号 |
| `directions.<方向>.walk` | 非负整数数组 | 按行进距离循环播放的帧号序列 |
