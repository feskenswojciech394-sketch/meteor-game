# 角色立绘

对话时，说话角色的立绘显示在像素场景上方的独立图层里（`src/ui/novel.js`），按屏幕分辨率平滑缩放，不做像素化处理。`portraits.json` 按 NPC 的 `id` 登记立绘：

```json
{
  "shopkeeper": {
    "name": "店主",
    "color": "#7d5a8c",
    "side": "left",
    "default": "neutral",
    "expressions": {"neutral": "shopkeeper/neutral.svg", "smile": "shopkeeper/smile.svg"},
    "cues": {"morning-greeting": ["smile", "surprised", "smile"]}
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `name` | 角色名，方便核对，界面上的名字仍取 NPC 数据的 `name` |
| `color` | 名牌底色，可省略 |
| `side` | 立绘站在画面左侧 `left` 或右侧 `right` |
| `default` | 默认表情 |
| `expressions` | 表情名到图片路径，路径相对本清单 |
| `cues` | 临时表情提示：对白 ID 到逐句表情名数组。对白行自带 `expression` 字段后以对白为准 |

没有登记的 NPC 只显示文本框。选表情的顺序是：对白行的 `expression`，`cues` 里对应句，`default`。

## 正式立绘规格

现有 `shopkeeper/*.svg` 是占位图，正式立绘请按下面的规格替换，改 `expressions` 里的路径即可。

- 画布 1024×1536（2:3）透明背景，PNG 或 WebP，单张最好在 300 KB 以内。
- 半身到膝上构图，角色居中，底边直接出画。头顶留 6%–10% 空白，眼睛在画布高度 35%–40%，下巴不低于 55%：手机竖屏时文本框会盖住画面下方约三分之一。
- 同一角色的全部表情使用同一画布、同一姿势和位置，只换五官（必要时换手势），切换时才不会跳动。
- 每个角色至少 `neutral`、`smile`、`surprised`、`worried` 四种表情，命名用小写英文，文件放在 `assets/portraits/<npc-id>/` 下。
- 画风：清爽的日系二次元赛璐璐上色，深色描线（约 `#4a3540`），配色参考像素小人：店主为灰白发髻、圆框眼镜、紫色开衫、米色围裙。
- 不要在图里加阴影底座或背景，投影由界面添加。

新增图片后无需改 `sw.js`：离线缓存在安装时读取本清单，自动收录其中的图片。
