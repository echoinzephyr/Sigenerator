# STYLE_GUIDE.md — 代码与设计标准手册

## §1 代码原则

| ❌ 禁止 | ✅ 必须 |
|---------|--------|
| 混用多种状态管理方案 | 统一使用 Riverpod |
| 渲染逻辑写在 Widget build 中 | 使用 CustomPainter 分离渲染 |
| 一个文件包含多个顶级类 | 每个顶级类独立文件 |
| 硬编码业务字符串 | 使用常量或 l10n |
| 深层嵌套 Widget（>5 层） | 拆分为命名 Widget |
| 魔法数字 | 定义具名常量 |
| Controller 泄漏 | Widget 销毁时 dispose |

## §2 命名规范

### 模型类命名

| 类别 | 命名 | 示例 |
|------|------|------|
| 画板 | `XxxBoard` | `SignBoard` |
| 数据条目 | `XxxData` | `TextLineData` |
| 配置 | `XxxSettings` | `ExportSettings` |
| 定义 | `XxxDefinition` | `PatternDefinition` |
| 预设 | `XxxPreset` | `SignPreset` |

### Widget 命名

| 类型 | 后缀 | 示例 |
|------|------|------|
| 页面 | `XxxPage` / `XxxView` | `EditorPage`, `CanvasView` |
| 面板 | `XxxPanel` | `LayerPanel`, `PropertyPanel` |
| 卡片 | `XxxCard` | `TextLineCard` |
| 工具栏 | `XxxToolbar` | `FormatToolbar` |
| 选择器 | `XxxSelector` / `XxxPicker` | `PatternSelector`, `ColorPicker` |
| 对话框 | `XxxDialog` | `ExportDialog`, `CustomColorDialog` |
| 按钮 | `XxxButton` | `ColorButton` |
| 旋钮 | `XxxSpinner` | `NumericSpinner` |
| 覆盖层 | `XxxOverlay` | `CanvasOverlay` |

### Provider 命名

| 类型 | 命名 | 示例 |
|------|------|------|
| 编辑状态 | `editorStateProvider` | `editorStateProvider` |
| 项目状态 | `projectStateProvider` | `projectStateProvider` |
| 主题 | `themeProvider` | `themeProvider` |
| 导出服务 | `exportServiceProvider` | `exportServiceProvider` |
| 派生状态 | `xxxProvider` | `selectedLineProvider` |

### 文件命名

- 使用 `snake_case`（Dart 惯例）
- 一个文件一个顶级类
- 测试文件对应 `xxx_test.dart`

### 禁止命名

```
test1    test2    test3
temp     tmp      temp123
aaa      bbb      ccc
manager  helper  (作为类名)
utils    (使用具体名称如 color_utils)
```

## §3 Widget 层次规范

### 编辑器页面结构

```
EditorPage
├── MenuBar (桌面菜单栏)
├── EditorLayout
│   ├── CanvasPanel (左侧/中央)
│   │   ├── SignCanvas
│   │   │   └── CustomPaint(painter: SignPainter)
│   │   └── CanvasOverlay (标尺/辅助线)
│   └── EditorSidePanel (右侧)
│       ├── LayerPanel (图层列表)
│       ├── PropertyInspector (当前选中属性)
│       └── TemplateBrowser (预设/模板)
└── ToolBar (底部/顶部)
```

### 文本行编辑器结构

```
TextLineCard
├── LineHeader
│   ├── DragHandle (拖拽排序)
│   ├── LineNumber
│   └── VisibilityToggle
├── TextInputArea (支持特殊内容语法高亮)
├── FormatToolbar
│   ├── ToggleButtonRow (B/I/U/S/O)
│   ├── NumericRow (Size/Offset/Scale/Rotation)
│   ├── ColorButton × 2 (前景色 + 描边色)
│   └── AlignPicker (H + V)
└── LineFooter
    ├── AbsoluteModeToggle
    ├── ShadowToggle
    ├── FlipButton
    └── DeleteButton
```

### Widget 层级规则

- 每个 Widget 文件不超过 300 行
- 超过 300 行考虑拆分为子 Widget
- 回调使用 `VoidCallback` / `ValueChanged<T>` 等类型别名
- 禁止在 build 方法中执行耗时操作

## §4 状态管理规范 (Riverpod)

### Provider 层级

```
// 基础数据
final signBoardProvider = StateNotifierProvider<SignBoardNotifier, SignBoard>(...);
final selectedLineIndexProvider = StateProvider<int?>((ref) => null);

// 派生状态
final selectedLineProvider = Provider<TextLineData?>((ref) {
  final board = ref.watch(signBoardProvider);
  final index = ref.watch(selectedLineIndexProvider);
  if (index == null || index >= board.lines.length) return null;
  return board.lines[index];
});

// 主题
final themeModeProvider = StateProvider<SignThemeMode>((ref) => SignThemeMode.minecraft);

// 渲染器
final rendererProvider = Provider<SignRenderer>((ref) {
  final mode = ref.watch(themeModeProvider);
  return mode == SignThemeMode.minecraft
      ? MinecraftRenderer()
      : ModernRenderer();
});

// 导出
final exportServiceProvider = Provider<ExportService>((ref) => ExportService());
```

### 规则

- `StateNotifierProvider` 用于可变状态（画板、项目）
- `StateProvider` 用于简单状态（选中的行索引、主题模式）
- `Provider` 用于派生状态和依赖注入
- `FutureProvider` / `StreamProvider` 用于异步操作（导出、文件 I/O）
- 禁止使用 `ChangeNotifierProvider`（已废弃）
- Provider 文件集中放在 `providers/` 目录

## §5 渲染器规范

### Painter 分层

```
SignPainter (调度器，根据主题选择渲染器)
├── SignRenderer (抽象接口)
│   ├── MinecraftRenderer (像素风)
│   │   ├── drawBackground()
│   │   ├── drawTextLine()
│   │   ├── drawPattern()
│   │   └── drawBorder()
│   └── ModernRenderer (现代风)
│       ├── drawBackground()
│       ├── drawTextLine()
│       ├── drawPattern()
│       └── drawBorder()
```

### SignRenderer 接口

```dart
abstract class SignRenderer {
  void drawBackground(Canvas canvas, Size size);
  void drawGrid(Canvas canvas, Rect bounds, double pixelsPerBlock);
  void drawTextLine(Canvas canvas, TextLineData line, Rect bounds);
  void drawPattern(Canvas canvas, PatternDefinition pattern, Rect bounds);
  void drawBorder(Canvas canvas, Rect bounds);
}
```

### 规则

- 渲染器只负责绘制，不包含业务逻辑
- 文本渲染使用 `ParagraphBuilder` + `TextPainter`
- 图案使用 `Path` 对象 + `canvas.drawPath()`
- 所有颜色使用 `Color` 类，内部存储为 ARGB int
- 像素风下关闭抗锯齿(`Paint.isAntiAlias = false`)
- 现代风下开启抗锯齿(`Paint.isAntiAlias = true`)
- `shouldRepaint` 必须正确实现以避免性能问题

## §6 导出规范

### 参数默认值

| 格式 | 默认分辨率 | 额外参数 |
|------|-----------|---------|
| PNG | 画布像素尺寸（Minecraft 模式默认 128×128@1block，普通模式默认 512×512） | 背景透明/白底 |
| SVG | — | 无栅格化，完全矢量 |
| PDF | A4 | 20mm 边距 |
| 剪贴板 | 512×512 | PNG 格式 |

### 规则

- PNG 导出使用 `RenderRepaintBoundary.toImage()`
- SVG 导出使用 `XmlBuilder` 自建 XML
- PDF 导出使用 `pdf` 包的 `Document` + `Page`
- 导出时使用当前选中的主题风格
- 导出分辨率独立于画布显示分辨率
- 禁止导出时修改画布数据

## §7 模型序列化规范

### SignBoard JSON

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

### TextLineData JSON

```json
{
  "type": "text",
  "content": "Hello",
  "size": 6.0,
  "offsetX": 0.0,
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
  "alignV": "center"
}
```

### 特殊内容 JSON

```json
// 图案
{ "type": "pattern", "content": "arrow-left", "patternName": "arrow-left" }

// JSON 文本
{ "type": "json", "content": "-json {text: 'Hello', color: red}" }

// 矩形
{ "type": "rect", "content": "-rect 32 16" }

// 纹理
{ "type": "texture", "content": "-texture block/stone" }
```

## §8 测试规范

| 测试层级 | 工具 | 覆盖目标 |
|---------|------|---------|
| 单元测试 | `flutter_test` | 模型、序列化、颜色工具、JSON 解析器 |
| Widget 测试 | `flutter_test` | 各 Widget 渲染、交互 |
| 集成测试 | `integration_test` | 完整编辑流程、导出流程 |

### 必须测试

- 所有 hex 颜色格式解析 (`#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`)
- 图案别名映射（如 `arrow-left` → `al`）
- JSON 文本 lenient 解析
- SignBoard 序列化/反序列化
- 数值旋钮加减/变速逻辑
- 每种渲染器的基础绘制

## §9 项目文件 (.sign) 格式

```
.sign 文件 = 压缩的 JSON
  格式: 无缩进单行 JSON
  编码: UTF-8 without BOM
  扩展名: .sign
  关联 MIME: application/json
```

## §10 纹理/资源规范

| 资源 | 格式 | 位置 |
|------|------|------|
| Minecraft 字体 | TTF | `assets/fonts/minecraft_font.ttf` |
| 应用图标 | PNG/ICO | `assets/icon/` |
| 像素风纹理 | PNG (16×16) | `assets/textures/` |

### 字体要求

- Minecraft 像素字体在像素风主题下强制使用
- 现代风主题下使用系统默认字体
- 字体文件不嵌入导出 SVG/PDF（使用通用字体族声明）
