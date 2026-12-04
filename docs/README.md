# Sign Generation — Flutter Desktop App

将 Minecraft 迷上城建模组的**告示牌 / 道路标记 / 导视标识**系统提取为独立的 Flutter 桌面设计工具，支持 Minecraft 像素风与现代矢量风双主题。

## Project Goal

- 完整复刻原模组的告示牌编辑功能（文本格式、图案预设、颜色控制、对齐系统）
- 双主题渲染：**Minecraft 像素风** + **现代矢量风**，一键切换
- 多格式导出：PNG / SVG / PDF / 剪贴板
- 作为完全独立的桌面设计工具运行，不依赖 Minecraft

## Core Features

| 模块 | 说明 |
|------|------|
| **画板编辑** | WYSIWYG 实时预览画布，支持缩放/平移/标尺/辅助线/网格线 |
| **工作模式** | **Minecraft 模式**（以方块为单位，1 block = 128px）+ **普通模式**（自由像素尺寸），一键切换 |
| **文本行系统** | 每行独立控制 14 项属性（大小/偏移/缩放/旋转/颜色/描边/对齐等） |
| **内置图案库** | 40+ 导视图案（方向箭头/U-turn/圆形/方形/十字交叉等） |
| **预设模板** | 6 种快速启动模板（单行/双行/带箭头等） |
| **特殊内容** | `-json` / `-rect` / `-pattern` / `-texture` / `-nbt` 解析 |
| **双主题** | Minecraft 像素块状渲染 ↔ 现代矢量平滑渲染 |
| **导出** | PNG / SVG / PDF / 剪贴板复制 |
| **桌面集成** | 文件保存/打开 (.sign)、撤销/重做、快捷键、菜单栏 |

## Technology Stack

| 层 | 方案 |
|---|------|
| 框架 | Flutter 3.x (Dart) |
| 目标平台 | Windows / macOS / Linux |
| 状态管理 | Riverpod |
| 渲染引擎 | CustomPainter + Canvas API |
| SVG 处理 | 自建 XML + `flutter_svg` |
| PDF | `pdf` (Dart) |
| 文件选择 | `file_selector` |
| 窗口管理 | `window_manager` |
| 项目存储 | JSON 序列化 (.sign) |

## Architecture

```
┌─────────────────────────────────────────┐
│                UI Layer                  │
│  ┌──────────┐  ┌──────────┐  ┌───────┐  │
│  │  Canvas  │  │  Editor  │  │Export │  │
│  │  View    │  │  Panels  │  │Dialog │  │
│  └────┬─────┘  └────┬─────┘  └───┬───┘  │
├───────┴──────────────┴────────────┴──────┤
│            Provider Layer                │
│  ┌──────────┐  ┌──────────┐  ┌───────┐  │
│  │EditorState│  │ProjectState│ │Export │  │
│  └────┬─────┘  └────┬─────┘  └───┬───┘  │
├───────┴──────────────┴────────────┴──────┤
│             Model Layer                  │
│  ┌──────────┐  ┌──────────┐  ┌───────┐  │
│  │SignBoard │  │TextLine  │  │Pattern│  │
│  └──────────┘  └──────────┘  └───────┘  │
├──────────────────────────────────────────┤
│            Renderer Layer                │
│  ┌──────────┐  ┌──────────┐  ┌───────┐  │
│  │Minecraft │  │  Modern  │  │Export │  │
│  │Renderer  │  │ Renderer │  │Engine │  │
│  └──────────┘  └──────────┘  └───────┘  │
└──────────────────────────────────────────┘
```

## File Structure

```
SignGeneration/
├── lib/
│   ├── main.dart
│   ├── app.dart
│   ├── models/
│   │   ├── sign_board.dart
│   │   ├── text_line_data.dart
│   │   ├── pattern_definitions.dart
│   │   ├── sign_preset.dart
│   │   └── export_settings.dart
│   ├── rendering/
│   │   ├── sign_painter.dart
│   │   ├── renderers/
│   │   │   ├── minecraft_renderer.dart
│   │   │   ├── modern_renderer.dart
│   │   │   ├── pattern_renderer.dart
│   │   │   └── text_renderer.dart
│   │   └── export_engine.dart
│   ├── widgets/
│   │   ├── canvas/
│   │   │   ├── sign_canvas.dart
│   │   │   └── canvas_overlay.dart
│   │   ├── editor/
│   │   │   ├── editor_panel.dart
│   │   │   ├── text_line_card.dart
│   │   │   ├── format_toolbar.dart
│   │   │   ├── color_button.dart
│   │   │   ├── align_picker.dart
│   │   │   ├── numeric_spinner.dart
│   │   │   ├── pattern_selector.dart
│   │   │   └── preset_selector.dart
│   │   ├── panels/
│   │   │   ├── layer_panel.dart
│   │   │   ├── property_inspector.dart
│   │   │   └── template_browser.dart
│   │   └── dialogs/
│   │       ├── custom_color_dialog.dart
│   │       ├── export_dialog.dart
│   │       └── about_dialog.dart
│   ├── providers/
│   │   ├── editor_state.dart
│   │   ├── project_state.dart
│   │   └── export_service.dart
│   └── utils/
│       ├── color_utils.dart
│       ├── json_text_parser.dart
│       ├── export_utils.dart
│       ├── keyboard_shortcuts.dart
│       └── file_utils.dart
├── docs/
│   ├── README.md
│   ├── CLAUDE.md
│   ├── AGENTS.md
│   ├── STYLE_GUIDE.md
│   └── PRD.md
├── assets/
│   └── fonts/
│       └── minecraft_font.ttf
├── test/
└── pubspec.yaml
```

## Quick Links

- [CLAUDE.md](./CLAUDE.md) — AI 行为指南（AI 协作者必读）
- [AGENTS.md](./AGENTS.md) — 协作者工作流（构建/导出/测试）
- [STYLE_GUIDE.md](./STYLE_GUIDE.md) — 代码与设计标准手册
- [PRD.md](./PRD.md) — 完整产品需求规范
