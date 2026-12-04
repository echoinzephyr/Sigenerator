# PRD.md — 产品需求规范

## §1 画板系统

### 1.1 工作模式

Sign Generation 提供两种画布工作模式，通过工具栏的模式切换器一键切换：

| 模式 | 适用场景 | 画布单位 | 尺寸表达 |
|------|---------|---------|---------|
| **Minecraft 模式** | 设计 Minecraft 告示牌/导视牌，精确模拟游戏内方块效果 | 方块 (Block) | N 格 × M 格 |
| **普通模式** | 通用导视标识设计，不限风格 | 像素 (Pixel) | W px × H px |

切换模式时的转换规则：
- **Minecraft → 普通**：像素尺寸 = 方块数 × 每格像素数（如 2 blocks × 128 = 256 px）
- **普通 → Minecraft**：像素宽高需能被当前每格像素数整除，不可整除时四舍五入取整格，不足 1 格按 1 格算

模式切换**不丢失文本数据**，仅改变画布尺寸表达方式和标尺刻度单位。

### 1.2 画板规格

#### Minecraft 模式

| 属性 | 默认值 | 范围 | 说明 |
|------|--------|------|------|
| 宽度（方块） | 1 block | 1~16 blocks | 一格相当于一个 Minecraft 方块 |
| 高度（方块） | 1 block | 1~16 blocks | |
| 每格像素 | 128 px | 64 / 128 / 256 / 512 | 控制单个方块的渲染细腻度 |
| 实际画布尺寸 | 128×128 px | 自动计算 | blocks × px_per_block |
| 背景纹理 | 告示牌木板纹理 | — | Minecraft 主题下默认加载 |
| 网格线 | 显示 | 可开关 | 辅助对齐到方块边界 |

常见告示牌尺寸：

| 用途 | 尺寸 |
|------|------|
| 单格告示牌 | 1×1 block |
| 宽幅导视牌 | 2×1 blocks |
| 方形指示牌 | 2×2 blocks |
| 高导视牌 | 1×2 blocks |
| 大型路牌 | 3×1 / 4×1 blocks |

#### 普通模式

| 属性 | 默认值 | 范围 | 说明 |
|------|--------|------|------|
| 宽度 | 512 px | 64~4096 px | 自由像素尺寸 |
| 高度 | 512 px | 64~4096 px | |
| 背景色 | 透明 | 支持自定义颜色 | |
| 背景纹理 | 无 | — | 可自定义 |

### 1.3 坐标系统

| 项目 | Minecraft 模式 | 普通模式 |
|------|---------------|---------|
| 原点 | 左上角 (0, 0 block) | 左上角 (0, 0 px) |
| X 轴 | 向右，单位 block | 向右，单位 px |
| Y 轴 | 向下，单位 block | 向下，单位 px |
| 偏移/位置单位 | block（1 block = px_per_block px） | pixel |
| 文本大小 | 像素值（与普通模式含义一致） | 像素值 |
| 对齐参考 | 整个画布区域 | 整个画布区域 |

> 文本大小在各模式下含义一致，均以像素为单位。例如 size=6 无论在 Minecraft 模式（1 block=128px）还是普通模式（512px 画布）下，都是 6 像素高。

### 1.4 画布交互

| 操作 | 功能 |
|------|------|
| 滚轮 | 缩放画布 (25% ~ 800%) |
| 右键拖拽 | 平移画布 |
| 中键点击 | 重置视图 (100% + 居中) |
| 标尺 | 顶部+左侧；Minecraft 模式以 block 为刻度，普通模式以 px 为刻度 |
| 网格线 | Minecraft 模式下显示方块网格线，可开关 |
| 辅助线 | 可从标尺拖出，可吸附 |

---

## §2 文本行系统

### 2.1 基础属性

| 属性 | 类型 | 默认值 | 范围 |
|------|------|--------|------|
| 内容 | String | `""` | — |
| 类型 | Enum | `text` | `text` / `json` / `nbt` / `rect` / `pattern` / `texture` |

### 2.2 格式属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| 加粗 (bold) | bool | false | |
| 倾斜 (italic) | bool | false | |
| 下划线 (underline) | bool | false | |
| 删除线 (strikethrough) | bool | false | |
| 随机混淆 (obfuscated) | bool | false | |

### 2.3 尺寸与变换属性

| 属性 | 类型 | 默认值 | 范围 | 说明 |
|------|------|--------|------|------|
| 文本大小 | double | 6.0 | 0.1~512 | 通用告示牌默认 6，完整告示牌默认 8 |
| X 偏移 | double | 0.0 | -画布宽度 ~ +画布宽度 | 单位取决于模式：Minecraft 模式为 block，普通模式为 px |
| Y 偏移 | double | 0.0 | -画布高度 ~ +画布高度 | |
| Z 偏移 | double | 0.0 | 无限制 | 在 2D 模式下无效，保留用于未来 3D |
| X 缩放 | double | 1.0 | 0.0~10.0 | =0 时该行不显示 |
| Y 缩放 | double | 1.0 | 0.0~10.0 | =0 时该行不显示 |
| X 旋转 | double | 0.0 | -180~180 | 度 |
| Y 旋转 | double | 0.0 | -180~180 | 度 |
| Z 旋转 | double | 0.0 | -180~180 | 度 |

### 2.4 颜色属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| 文本颜色 | Color | `#FFFFFFFF` (白) | 支持 16 标准色 + 自定义 hex |
| 描边颜色 | String | `"auto"` | `"none"`=无 / `"auto"`=自动 / 标准色名 / hex |

**标准色列表：**

| 名称 | Hex | 名称 | Hex |
|------|-----|------|-----|
| `black` | `#000000` | `dark_blue` | `#0000AA` |
| `dark_green` | `#00AA00` | `dark_aqua` | `#00AAAA` |
| `dark_red` | `#AA0000` | `dark_purple` | `#AA00AA` |
| `gold` | `#FFAA00` | `gray` | `#AAAAAA` |
| `dark_gray` | `#555555` | `blue` | `#5555FF` |
| `green` | `#55FF55` | `aqua` | `#55FFFF` |
| `red` | `#FF5555` | `light_purple` | `#FF55FF` |
| `yellow` | `#FFFF55` | `white` | `#FFFFFF` |

**自定义 hex 格式支持：** `#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`

**描边特殊值：**
- `none` — 不显示描边
- `auto` — 根据文本颜色自动决定（文本颜色的反色）

### 2.5 对齐属性

| 属性 | 类型 | 默认值 | 可选值 |
|------|------|--------|--------|
| 水平对齐 | Enum | `center` | `left` / `center` / `right` |
| 垂直对齐 | Enum | `center` | `top` / `center` / `bottom` |

### 2.6 其他属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| 阴影 (shadow) | bool | false | 不建议开启，多行阴影时可能产生 z-fighting |
| 绝对模式 (absoluteMode) | bool | false | 开启后在"重新排列"时被忽略 |
| 可见性 (visible) | bool | true | 隐藏时不渲染 |

### 2.7 特殊内容类型

#### `-json <JSON>`

自定义 JSON 文本内容，使用 lenient 模式解析（键和值可省略引号）。

示例：
```
-json {text: 一段文本, color: red, bold: true}
```

#### `-nbt <文本组件 NBT>`

使用 NBT 格式指定文本组件（Dart 端兼容解析为 Map）。

示例：
```
-nbt {sprite: 'block/lava_still'}
```

#### `-rect <width> <height>`

创建一个固定尺寸的矩形。矩形大小受文本大小和 X/Y 缩放影响。

示例：
```
-rect 32 16
```

#### `-pattern <pattern_name>`

显示内置图案。图案名称和别名均支持。

示例：
```
-pattern arrow-left
-pattern al  (别名等价)
```

#### `-texture <texture_path>`

显示纹理。纹理渲染依赖当前资源包。

示例：
```
-texture block/stone
```

---

## §3 图案系统

### 3.1 方向箭头

| 名称 | 别名 | 说明 |
|------|------|------|
| `arrow-left` | `al` | 向左箭头 |
| `arrow-right` | `ar` | 向右箭头 |
| `arrow-up` | `arrow-top`, `au`, `at` | 向上箭头 |
| `arrow-down` | `arrow-bottom`, `ad`, `ab` | 向下箭头 |
| `arrow-left-thin` | — | 向左细箭头 |
| `arrow-right-thin` | — | 向右细箭头 |
| `arrow-up-thin` | — | 向上细箭头 |
| `arrow-down-thin` | — | 向下细箭头 |

### 3.2 斜角方向箭头

| 名称 | 别名 | 说明 |
|------|------|------|
| `arrow-left-up` | `arrow-left-top`, `alu`, `alt` | 左上箭头 |
| `arrow-right-up` | `arrow-right-top`, `aru`, `art` | 右上箭头 |
| `arrow-left-down` | `arrow-left-bottom`, `ald`, `alb` | 左下箭头 |
| `arrow-right-down` | `arrow-right-bottom`, `ard`, `arb` | 右下箭头 |

### 3.3 转向箭头

| 名称 | 别名 | 说明 |
|------|------|------|
| `arrow-left-turn-up` | `altu` | 左转上 |
| `arrow-right-turn-up` | `artu` | 右转上 |
| `arrow-left-turn-down` | `altd` | 左转下 |
| `arrow-right-turn-down` | `artd` | 右转下 |

### 3.4 双向箭头

| 名称 | 别名 | 说明 |
|------|------|------|
| `arrow-left-right` | `alr` | 左右双向 |
| `arrow-up-down` | `aud` | 上下双向 |

### 3.5 U-Turn

| 名称 | 别名 | 说明 |
|------|------|------|
| `u-turn-left-down` | `u-turn-left-bottom`, `uld`, `ulb` | 左下 U 型 |
| `u-turn-right-down` | `u-turn-right-bottom`, `urd`, `urb` | 右下 U 型 |
| `u-turn-left-up` | `u-turn-left-top`, `ulu`, `ult` | 左上 U 型 |
| `u-turn-right-up` | `u-turn-right-top`, `uru`, `urt` | 右上 U 型 |

### 3.6 几何图形

| 名称 | 别名 | 说明 |
|------|------|------|
| `circle-small` | `small-circle` | 小圆 |
| `circle-medium` | `medium-circle`, `circle`, `O` | 中圆 |
| `ban` | — | 禁止符号 |
| `cross-small` | `small-cross` | 小十字 |
| `cross-medium` | `medium-cross`, `cross`, `X` | 中十字 |
| `cross-large` | `large-cross` | 大十字 |
| `square-small` | `small-square` | 小方形 |
| `square-medium` | `medium-square`, `square` | 中方形 |
| `square-large` | `large-square` | 大方形 |
| `square-slant-small` | `small-slant-square` | 小倾斜方形 |
| `square-slant-medium` | `medium-slant-square` | 中倾斜方形 |
| `square-slant-large` | `large-slant-square` | 大倾斜方形 |

### 3.7 图案总数

**合计：40 个图案**（不含别名的独立图案名称）

---

## §4 预设模板

| 预设 ID | 名称 | 说明 |
|---------|------|------|
| `left_arrow_one_line` | 左箭头 + 1 行文本 | 箭头居左，1 行默认大小文本居右 |
| `one_line` | 1 行文本 | 单行居中文本，默认大小 |
| `right_arrow_one_line` | 右箭头 + 1 行文本 | 箭头居右，1 行默认大小文本居左 |
| `left_arrow_two_lines` | 左箭头 + 2 行文本 | 箭头居左，2 行文本 (大小 6 + 大小 3) |
| `two_lines` | 2 行文本 | 2 行居中文本 (大小 6 + 大小 3) |
| `right_arrow_two_lines` | 右箭头 + 2 行文本 | 箭头居右，2 行文本 (大小 6 + 大小 3) |

---

## §5 双主题系统

### 5.1 Minecraft 像素风

| 特性 | 说明 |
|------|------|
| 渲染风格 | 像素块状，关闭抗锯齿 |
| 背景纹理 | 模拟 Minecraft 告示牌木板纹理 |
| 字体 | Minecraft 像素字体 |
| 图案 | 锯齿边缘，与游戏内一致 |
| 颜色 | 精确匹配 Minecraft 颜色空间 |
| 边框 | 像素风格边框 |

### 5.2 现代矢量风

| 特性 | 说明 |
|------|------|
| 渲染风格 | 平滑抗锯齿 |
| 背景纹理 | 纯色或渐变 |
| 字体 | 系统默认字体 |
| 图案 | 平滑路径，精确矢量 |
| 颜色 | sRGB 色彩空间 |
| 边框 | 细线边框或无边框 |

### 5.3 与工作模式的关系

主题与工作模式是两个独立的维度，可在 UI 中分别切换：

| | Minecraft 模式 | 普通模式 |
|--|---------------|---------|
| **Minecraft 主题** | ✅ 标准搭配 — 模拟游戏内效果 | ✅ 以像素风渲染任意画布 |
| **现代主题** | ✅ 以矢量风格渲染方块布局 | ✅ 标准搭配 — 通用标识设计 |

四个组合均有效，推荐搭配：
- 设计 Minecraft 资源包内容 → Minecraft 模式 + Minecraft 主题
- 设计现实导视牌 → 普通模式 + 现代主题
- 设计概念图 → Minecraft 模式 + 现代主题（保留方块比例但平滑渲染）

### 5.4 切换规则

- 通过 `themeModeProvider` 切换主题，通过 `canvasModeProvider` 切换模式
- 切换即时生效，画布立即重新渲染
- 导出的格式跟随当前主题和模式
- 切换不改变文本数据

---

## §6 数值旋钮交互规范

原模组中的按钮增强交互在 Flutter 中完整复刻：

| 操作 | 效果 |
|------|------|
| 左键点击 | 增加数值 |
| 右键点击 / Shift+左键 | 减少数值 |
| 滚轮中键点击 / Alt+Shift+左键 | 恢复默认值 |
| 滚轮滚动 | 调节数值 |
| Ctrl + 调节 | 8 倍速 |
| Alt + 调节 | 1/8 倍速 |

自定义值输入：
- 点击"设置自定义值"→ 点击目标按钮 → 输入数值
- Tab 聚焦后按 Ctrl+E 编辑
- 颜色自定义值：支持颜色名或 hex 格式
- 描边自定义值：额外支持 `none` / `auto`

---

## §7 导出系统

### 7.1 PNG

| 参数 | 说明 |
|------|------|
| 分辨率 | 用户指定，默认跟随画布尺寸；Minecraft 模式下默认 = blocks × px_per_block |
| 背景 | 透明 / 白色 / 自定义 |
| 抗锯齿 | 像素风=关 / 现代风=开 |
| 色彩 | sRGB, 8-bit per channel |

### 7.2 SVG

| 参数 | 说明 |
|------|------|
| 版本 | 1.1 |
| 结构 | 纯矢量元素，无栅格化 |
| 字体 | 通用字体族声明，不嵌入字体文件 |
| 图案 | `<path>` 元素 |
| 文本 | `<text>` + `transform` |

### 7.3 PDF

| 参数 | 说明 |
|------|------|
| 页面尺寸 | A4 / 自定义 |
| 边距 | 默认 20mm |
| 嵌入 | 矢量保留，不栅格化 |
| 预览缩略图 | 第一页缩略图 |

### 7.4 剪贴板

| 参数 | 说明 |
|------|------|
| 格式 | PNG |
| 分辨率 | 默认 512×512（同 PNG 设置） |

---

## §8 快捷键映射

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+N` | 新建项目 |
| `Ctrl+O` | 打开项目 |
| `Ctrl+S` | 保存项目 |
| `Ctrl+Shift+S` | 另存为 |
| `Ctrl+Z` | 撤销 |
| `Ctrl+Shift+Z` | 重做 |
| `Ctrl+E` | 导出 |
| `Ctrl+I` | 切换倾斜 (italic) |
| `Ctrl+S` (编辑中) | 切换删除线 (strikethrough) |
| `Ctrl+U` | 切换下划线 (underline) |
| `Ctrl+O` (编辑中) | 切换混淆 (obfuscated) |
| `Ctrl+Shift+=` | 添加行 |
| `Ctrl+-` | 删除当前行 |
| `Ctrl+Shift+↑/↓` | 移动当前行 |
| `Tab` | 切换焦点（文本区 ↔ 按钮区） |
| `方向键` | 在行间/按钮间切换 |
| `Ctrl+C` / `Ctrl+V` | 复制/粘贴文本行 |
| `Ctrl+A` | 全选文本行 |
| `Ctrl+滚轮` | 缩放画布 |
| `Ctrl+M` | 切换 Minecraft / 普通模式 |
| `Ctrl+G` | 切换网格线显示（Minecraft 模式下） |

---

## §9 文件格式 (.sign)

### 顶层结构

```json
{
  "version": 1,
  "name": "My Sign",
  "width": 128,
  "height": 128,
  "canvasMode": "minecraft",
  "blocksWidth": 1,
  "blocksHeight": 1,
  "pixelsPerBlock": 128,
  "theme": "minecraft",
  "background": "#00000000",
  "lines": [ ... ]
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `version` | int | ✅ | 文件格式版本，当前为 1 |
| `name` | string | ✅ | 项目名称 |
| `width` | int | ✅ | 实际画布像素宽度（= blocksWidth × pixelsPerBlock 或手动输入） |
| `height` | int | ✅ | 实际画布像素高度 |
| `canvasMode` | string | ✅ | `"minecraft"` / `"normal"` |
| `blocksWidth` | int | 仅 Minecraft | 方块网格宽度（Minecraft 模式下必填） |
| `blocksHeight` | int | 仅 Minecraft | 方块网格高度（Minecraft 模式下必填） |
| `pixelsPerBlock` | int | 仅 Minecraft | 每格像素数，默认 128（Minecraft 模式下必填） |
| `theme` | string | ✅ | `"minecraft"` / `"modern"` |
| `background` | string | ✅ | 十六进制颜色（含 alpha） |

### 文本行数据结构

```json
{
  "lines": [
    {
      "type": "pattern",
      "content": "arrow-left",
      "patternName": "arrow-left",
      "size": 6.0,
      "offsetX": -0.125,
      "offsetY": 0.0,
      "offsetZ": 0.0,
      "scaleX": 1.0,
      "scaleY": 1.0,
      "rotationX": 0.0,
      "rotationY": 0.0,
      "rotationZ": 0.0,
      "color": "#FFFFFFFF",
      "outlineColor": "auto",
      "bold": false,
      "italic": false,
      "underline": false,
      "strikethrough": false,
      "obfuscated": false,
      "shadow": false,
      "absoluteMode": false,
      "alignH": "center",
      "alignV": "center",
      "visible": true
    },
    {
      "type": "text",
      "content": "下一站 天安门",
      "size": 8.0,
      "offsetX": 0.0,
      "offsetY": 0.0,
      "offsetZ": 0.0,
      "scaleX": 1.0,
      "scaleY": 1.0,
      "rotationX": 0.0,
      "rotationY": 0.0,
      "rotationZ": 0.0,
      "color": "#FFFFFFFF",
      "outlineColor": "#000000FF",
      "bold": false,
      "italic": false,
      "underline": false,
      "strikethrough": false,
      "obfuscated": false,
      "shadow": false,
      "absoluteMode": false,
      "alignH": "center",
      "alignV": "center",
      "visible": true
    }
  ]
}
```

> 偏移量在文件中以**像素**为单位存储。Minecraft 模式加载后会根据 pixelsPerBlock 在 UI 中转换为 block 单位显示。
> 示例：offsetX = -0.125（像素值），在 128 px/block 下 UI 显示为 -0.001 block。

### 兼容性

- `canvasMode` 缺省时默认为 `"normal"`（向后兼容）
- `blocksWidth` / `blocksHeight` / `pixelsPerBlock` 在普通模式下可选，导入时忽略

---

## §10 桌面集成

### 10.1 窗口

| 属性 | 值 |
|------|----|
| 默认尺寸 | 1280×800 |
| 最小尺寸 | 900×600 |
| 标题 | "Sign Generation" |
| 可缩放 | 是 |

### 10.2 菜单栏

```
File    Edit    View          Help
├── New          ├── Undo     ├── Zoom In        ├── About
├── Open         ├── Redo     ├── Zoom Out       ├── Documentation
├── Save         ├───         ├── Reset Zoom     └──
├── Save As      ├── Add Line ├───
├───             ├── Delete   ├── Minecraft Theme
├── Export PNG   ├── Duplicate├── Modern Theme
├── Export SVG   ├── Move Up  ├───
├── Export PDF   ├── Move Down├── Minecraft Mode
└── Exit         └── Select All├── Normal Mode
                                └───
                                ├── Show Grid
                                └── Show Rulers
```

### 10.3 文件关联

- `.sign` 文件关联到 Sign Generation 应用
- 最近文件列表（最近 10 个）

---

## §11 撤销/重做

| 功能 | 说明 |
|------|------|
| 历史栈 | 基于 SignBoard 快照 |
| 最大历史 | 50 步 |
| 触发操作 | 所有修改画板的操作（添加/删除/修改行、修改属性、移动排序等） |
| 不触发的操作 | 选中行变更、视图变换（缩放/平移）、主题切换 |
| 快捷键 | `Ctrl+Z` 撤销 / `Ctrl+Shift+Z` 重做 |
