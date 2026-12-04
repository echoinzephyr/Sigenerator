# Sign Generation v2 — 架构重构与专业导视引擎实施计划

## 目标概述

彻底重构 `SignGeneration` 项目，摒弃不适合 2D 矢量/导视设计工具的 Flutter Desktop 架构与残缺渲染器，升级为基于 **Tauri 2 + React + TypeScript + Vite + Tailwind CSS** 的轻量级原生桌面导视牌设计工作台。

核心解决以下两大痛点：
1. **技术栈与交互体验**：1:1 落地 `UI_Reference` 中的 **Precision Engineering System** 专业深色 CAD 风格界面（多标签工作区、动态标尺、8 向变换手柄、智能吸附、原生文件对话框与本机字体扫描），实现预览与导出 100% 同源的“所见即所得”管线。
2. **图形资产与标准导视还原度**：建立**参数化规范构件引擎 + 标准化 SVG 象形符号资产库 + 本机/开源字体管线**，开箱即可高质量生成 **中国国标路牌（GB 5768）、上海地铁/国内城市轨交、MTR 港铁、JR 日本铁道、Minecraft 城建（迷上城建 / MTR Mod）** 五大体系的标准导视牌，并支持**结构化表单秒出成品 + 画布自由微调/拆解图层**的双模式编辑。

---

## 需要用户审阅的事项

> [!IMPORTANT]
> **旧 Flutter 代码目录处理策略**
> 为避免文件冲突同时保留历史代码与已有贴图资源，计划将现有的 `Application/` 目录归档重命名为 `_legacy_flutter/`，并在根目录创建全新工程目录 `Application/`（或 `studio/`），同时将 `_legacy_flutter/assets/textures/` 中的真实 Minecraft 贴图迁移至新工程中。如果你希望直接删除旧目录或使用其他目录名，请在反馈中告知。

> [!NOTE]
> **版权与品牌资产边界**
> 1. 交通/轨交的**规范版式、色值体系、标准几何箭头、GB/JIS/ISO 公共信息象形符号**将内置为高精度参数化 SVG 资产，开箱即用。
> 2. 各城市地铁/铁道官方注册商标（如特定企业 Logo）不硬编码私有版权素材，而是提供**自定义资产库（支持拖拽导入 `.svg` / `.png` 并持久化保存）**，同时内置通用轨道交通符号与可自由配置的线路/站号徽章。
> 3. 字体方面：默认内置/配置高质量开源替代字体栈（思源黑体/宋体、DIN/Overpass、Noto Sans JP、开源像素字体），并通过 **Tauri Rust 原生字体扫描**直接调用你电脑上已安装的本地商业/专用字体（如交通标志专用字体、Myriad Pro、新ゴ、汉仪/方正等）。

---

## 系统架构设计

```mermaid
flowchart TD
    subgraph UI["UI Layer (React 19 + Tailwind CSS v4 — Precision Engineering Dark)"]
        Hub["项目中心 (Home Hub)"]
        Tabs["多标签编辑器工作区"]
        LeftDrawer["左侧抽屉: 模板库 / 构件库 / SVG图标库 / 图层树"]
        Canvas["交互画布: 标尺 / 吸附参考线 / 8向缩放与旋转手柄"]
        RightPanel["右侧面板: 结构化模板表单 <-> 自由元素属性检查器"]
        ExportModal["导出弹窗: PNG / SVG / PDF / MC方块切片"]
    end

    subgraph Core["State & Scene Graph (Zustand + Immer + Undo/Redo)"]
        DocStore["Multi-Tab Document Store (.sign v2)"]
        SceneGraph["统一场景图 (Template Node + Free Layer Nodes)"]
        History["50步历史栈 (Undo/Redo)"]
    end

    subgraph Standards["五大导视标准与参数化构件引擎 (src/standards/)"]
        GB["GB 5768 国标道路标志"]
        SH["上海地铁 / 国内轨交"]
        MTR["MTR 港铁导视"]
        JR["JR 日本铁道导视"]
        MC["Minecraft 迷上城建 / 像素风"]
    end

    subgraph Assets["三层资产管线"]
        ParamSVG["L1: 参数化 SVG 构件 (边框/箭头/徽章/站名条)"]
        Pictograms["L2: 60+ 内置标准象形符号 + 自定义 SVG 导入"]
        Fonts["L3: 开源字体栈 + Rust 本机字体扫描"]
    end

    subgraph Engine["同源渲染与导出引擎"]
        SVGRender["SVG Scene Renderer (矢量所见即所得)"]
        PixelPass["Canvas 2D Pixelizer (关闭抗锯齿 / 方块网格 / 贴图平铺)"]
        Exporters["导出器: PNG / SVG 1.1 / jsPDF+svg2pdf / MC Tile Slicer"]
    end

    subgraph Native["Tauri 2 Rust Backend (src-tauri/)"]
        FontScan["list_system_fonts (font-kit)"]
        FileIO["原生文件读写 / .sign 关联 / 自定义资产持久化"]
        Clipboard["系统剪贴板图像写入"]
    end

    UI --> Core
    Core --> Standards
    Standards --> Assets
    Core --> SVGRender
    SVGRender --> PixelPass
    SVGRender --> Exporters
    PixelPass --> Exporters
    Assets --> FontScan
    UI --> FileIO
    Exporters --> Clipboard
```

---

## 技术栈与核心依赖清单

| 层级 | 技术 / 依赖包 | 选型理由 |
|------|--------------|---------|
| **桌面容器** | `Tauri 2` (`@tauri-apps/api`, `@tauri-apps/cli`, `tauri-plugin-dialog`, `tauri-plugin-fs`) | 体积 ~10MB、原生性能、支持 Windows 原生文件对话框与 `.sign` 文件读写 |
| **Rust 后端能力** | `font-kit` + `serde` + `serde_json` + `base64` | 零外部进程依赖直接扫描本机已安装字体（含中文字体/交通标志字体/Myriad Pro/新ゴ等）与自定义资产读写 |
| **前端框架** | `React 19` + `TypeScript 5.8` + `Vite 6` | 秒级 HMR、强类型场景图校验、生态最成熟 |
| **UI 与样式** | `Tailwind CSS v4` + `lucide-react` | 1:1 复现 `UI_Reference` 的 Precision Engineering 深色 CAD 视觉系统 |
| **状态与历史** | `zustand` + `immer` | 细粒度订阅避免画布卡顿，配合 50 步快照中间件支持拖拽静默更新与合并撤销 |
| **导出引擎** | 原生 `SVG 1.1` + `Canvas 2D` + `jspdf` + `svg2pdf.js` | 同源 `<svg>` 驱动预览、高清 PNG、纯净 SVG、真矢量 PDF 及 MC 方块切片 |
| **自动化测试** | `vitest` + `jsdom` | 验证几何引擎、五大标准模板生成、40 种 MC 图案解析、`.sign` v1/v2 读写与 SVG 输出 |

### Tauri Rust IPC 接口契约（`src-tauri/src/lib.rs`）

```rust
// 1. 扫描本机全部可用字体族（去重排序，标记中文字体/等宽字体）
#[tauri::command]
fn list_system_fonts() -> Result<Vec<SystemFontInfo>, String>;

// 2. 自定义 SVG/PNG 资产持久化管理（存储于 AppData/SignGeneration/assets/）
#[tauri::command]
fn list_custom_assets(app: AppHandle) -> Result<Vec<CustomAssetMeta>, String>;

#[tauri::command]
fn import_custom_asset(app: AppHandle, name: String, mime: String, data_base64: String) -> Result<CustomAssetMeta, String>;

#[tauri::command]
fn delete_custom_asset(app: AppHandle, id: String) -> Result<(), String>;

// 3. 批量导出 MC 方块切片 PNG 到指定目录
#[tauri::command]
fn write_tile_batch(dir: String, tiles: Vec<TilePayload>) -> Result<usize, String>;
```

---

## 五大导视标准精确视觉与几何规范表

| 导视体系 | 标准色值体系 | 典型底板与边框 | 专用字体栈（优先本机，自动开源回退） | 参数化核心构件 |
|---------|------------|--------------|----------------------------------|--------------|
| **中国国标 GB 5768** | 高速绿 `#006B44`、城市蓝 `#005BAC`、旅游棕 `#6B4226`、警告黄 `#F5C400`、禁令红 `#D6000F`、白 `#FFFFFF` | 外圆角矩形 + 内缩双层白色衬边（线宽按牌高比例自动计算） | 优先本机交通标志专用字体 / 汉仪中黑 → 回退 `Noto Sans SC` + `DIN / Arial` | `G` 国家高速红顶绿底、`S` 省级高速黄顶绿底、国道红/省道黄/县道白编号框、出口小牌、国标比例直/弯/斜/分流/环岛/车道箭头、限速/禁令/警告 |
| **上海地铁 / 城市轨交** | 内置上海地铁 1~18 号线 + 浦江/市域线官方 HEX（如 1号线 `#E4002B`、2号线 `#97D700`、10号线 `#C1A7E2` 等）+ 出口黄 `#FFD100` + 牌面深灰 `#2B2E34` / 白底 | 顶部/底部主题色条 + 极简无边框或细分割线模块分区 | 优先本机思源黑体 / 微软雅黑 / 汉仪旗黑 → 回退 `Noto Sans SC` + `Inter / Arial` | 圆角矩形线路编号徽章、黑框黄底出口牌（`1`/`2号口`）、换乘色块矩阵、现代无衬线箭头、屏蔽门站点进度条 |
| **MTR 港铁** | 观塘绿 `#00AB4E`、荃湾红 `#E2231A`、港岛蓝 `#0071CE`、将军澳紫 `#7D499D`、东涌橙 `#F7943E`、东铁浅蓝 `#53B7E8`、屯马棕 `#923011`、机场快线青 `#00888A` | 标志性矢量马赛克瓷砖底纹（可调明暗起伏与砖缝）或深海军蓝 `#00204A` / 白底吊牌 | 中文优先 `MTR Song` / `Noto Serif TC` / `SimSun`；英文优先 `Myriad Pro` → `Source Sans 3` / `Segoe UI` | MTR 特征切角箭头、圆形站点节点 + 线路色横条、经典黄框/黑底出口牌（`A`/`B1`）、大字中文+英文黄金比例站名牌 |
| **JR 日本铁道** | JR 东日本绿 `#008C3C`、山手线 `#9ACD32`、中央线 `#F15A22`、京滨东北 `#00B2E5`、总武 `#FFD400`、JR 出口黄 `#F7D117`、JR 西日本蓝 `#0072BC` | 白底 + 横贯双色/单色线路带（两端带方向箭头）或黑底 `#1A1A1A` 番线吊牌 | 优先 `ShinGo` / `BIZ UDPGothic` / `Yu Gothic` → `Noto Sans JP` + `Roboto / DIN` | 双行带边框车站编号（如 `JY 17`）、带平假名振假名（Ruby）的三段式站名排版、色底大号番线牌、JR 粗体几何箭头、黄色出口牌 |
| **Minecraft 城建** | 16 标准 MC 色 + 任意 Hex + `auto` 自动反色描边 | 真实 16×16 方块材质平铺（木板/石砖/混凝土/钢板/沥青）+ 像素边框与方块网格 | 优先开源中日英像素字体（`Fusion Pixel` / `Unifont`）+ `imageSmoothingEnabled = false` | 1:1 移植 `_ref_mishanguc` 全部 40 个 7×7 像素矩形图案、`-json/-rect/-pattern/-texture` 解析、四边增减方块、N×M 切片导出 |

### 内置 60+ 标准化 SVG 象形符号目录（`src/assets/pictograms.ts`）
所有图标统一采用 `viewBox="0 0 100 100"` 纯净矢量路径，支持一键填色、方框/圆框背景容器与无损缩放：
- **交通方式（14）**：地铁、高铁/动车、国铁/火车、轻轨/电车、公交车、BRT、出租车、机场/出发、机场/到达、轮渡、长途客运、停车场 `P`、自行车/共享单车、网约车
- **站内设施（16）**：直梯、向上扶梯、向下扶梯、楼梯、卫生间（男女综合）、男厕、女厕、无障碍卫生间、母婴室、售票/自助购票、检票闸机、服务中心/问询 `i`、寄存处、候车室、饮水处、Wi-Fi
- **换乘与出入口（10）**：站内换乘、出站/出口、进站/入口、紧急出口、安全门/屏蔽门、人行天桥、地下通道、斑马线、安检、行李托运
- **无障碍与优先（8）**：轮椅无障碍、盲道/视障辅助、听障感应线圈、孕妇/母婴优先、老年人优先、婴儿车、无障碍坡道、盲文提示
- **安全警示与禁令（14）**：禁止吸烟、禁止饮食、禁止拍照、禁止通行、禁止携带宠物、禁止倚靠、注意台阶、注意间隙、小心夹手、高压危险、灭火器、急救 `AED`/红十字、监控区域、紧急电话

---

## 核心数据模型与双模式编辑机制

旧架构失败的根源在于只有扁平的 `TextLineData`。新架构采用 **统一场景图（Scene Graph）**，同时支持**参数化模板（表单驱动）**与**自由画布图层（Figma 式交互）**：

```ts
export type StandardId = 'gb5768' | 'shanghai-metro' | 'mtr' | 'jr' | 'minecraft' | 'custom';
export type RenderTheme = 'modern' | 'minecraft';
export type CanvasUnit = 'px' | 'block';

export interface SignDocument {
  version: 2;
  id: string;
  name: string;
  standard: StandardId;
  canvasMode: 'normal' | 'minecraft';
  renderTheme: RenderTheme;
  width: number;           // 像素宽度
  height: number;          // 像素高度
  blocksWidth: number;     // MC 模式方块宽 (1~16)
  blocksHeight: number;    // MC 模式方块高 (1~16)
  pixelsPerBlock: 64 | 128 | 256 | 512;
  boardStyle: BoardStyle;  // 底板颜色、圆角、双层白边、马赛克底纹、MC木板/石砖贴图
  // 模式 1：可选绑定的结构化模板参数（填写表单自动实时重排子节点）
  templateBinding?: {
    templateId: string;
    params: Record<string, unknown>;
    lockedLayout: boolean; // true=表单驱动自动布局；一键“拆解为自由图层”后解除绑定
  };
  // 模式 2：场景图节点（支持模板生成节点 + 用户自由添加的叠加图层）
  nodes: SceneNode[];
}
```

### 支持的节点类型（`SceneNode`）
| 节点类型 | 用途与核心属性 |
|---------|---------------|
| `text` | 支持单语 / **中英双语堆叠** / **日文振假名（Ruby）**，支持描边、阴影、字距、行高、粗斜下划线删除线、本机字体选择，以及 MC `-json` 富文本解析 |
| `arrow` | 参数化标准箭头：风格（`gb5768` / `shanghai-metro` / `mtr` / `jr` / `mc-pixel`）× 方向变体（直/左/右/45°斜/双向/U-turn/转向/分流合流/环岛/多车道组合） |
| `badge` | 规范徽章生成器：`gb-expressway`（红顶绿底 `G2` / 黄顶绿底 `S20`）、`gb-road`（国道/省道/县道）、`gb-exit`（出口小牌）、`metro-line`（圆角/胶囊线路号+官方色库）、`exit-sign`（黄底黑字出口号）、`jr-station-code`（双行色框 `JY 17` / 圆环站号）、`gb-limit`（限速/禁令/警告） |
| `station-strip` | 轨交站名进度条：自动绘制线路横条、当前站高亮节点、前后邻站及方向箭头、换乘圆点 |
| `pictogram` | 标准化 SVG 象形符号（来自内置 60+ 公共/交通图标库或用户导入 SVG），支持一键换色与外框样式 |
| `shape` | 矩形、圆角矩形、分割线、双层国标边框、圆/椭圆（兼容 `-rect`） |
| `image` | 用户导入的自定义 PNG/SVG Logo 或贴图（兼容 `-texture`） |
| `mc-pattern` | 精确移植 `_ref_mishanguc` `PatternSpecialDrawable.java` 的 40 个 7×7 像素矩阵图案 |

---

## 分模块详细变更计划

### 1. 工程结构与旧目录整理

#### [MOVE] `Application/` → `_legacy_flutter/`
保留原 Flutter 实现以供查阅，迁移其中的 `assets/textures/`（箭头、道路、背景方块贴图）至新工程 `Application/public/textures/`。

#### [NEW] `Application/`（Tauri 2 + React + TypeScript + Vite 工程）
```text
Application/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
├── public/
│   ├── textures/                 # 从旧工程迁移的 MC 真实贴图
│   └── fonts/                    # 内置轻量像素字体 / 开源基础字体
├── src-tauri/
│   ├── Cargo.toml                # tauri v2, tauri-plugin-dialog, tauri-plugin-fs, font-kit
│   ├── tauri.conf.json           # 窗口 1280x800 (min 960x640), 标题 Sign Generation
│   └── src/
│       ├── main.rs
│       └── lib.rs                # IPC 命令: list_system_fonts, save/load custom assets
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   └── theme.css             # Precision Engineering Design Tokens (Tailwind v4)
    ├── types/
    │   ├── document.ts           # SignDocument / SceneNode / BoardStyle 类型定义
    │   └── standards.ts          # 五大标准色板、模板元信息类型
    ├── store/
    │   ├── workspaceStore.ts     # 多标签、视图模式(Home/Editor/Templates)、选中态、工具态
    │   ├── historyMiddleware.ts  # 50步快照撤销/重做 + 拖拽静默更新合并
    │   └── assetStore.ts         # 内置图标检索 + 用户导入 SVG/PNG 持久化管理
    ├── standards/
    │   ├── registry.ts           # 模板注册表与一键实例化/参数重算引擎
    │   ├── gb5768/               # 国标路牌色彩、双白边底板、国标箭头、G/S徽章、4+模板
    │   ├── shanghaiMetro/        # 上海地铁1~18号线色库、出口牌、换乘、4+模板
    │   ├── mtr/                  # 港铁线路色库、马赛克底纹、切角箭头、站名牌/吊牌模板
    │   ├── jr/                   # JR东日本色库、振假名站名标、站号方框、番线案内模板
    │   └── minecraft/            # 移植 PatternSpecialDrawable 40种7x7像素图案 + 6种迷上城建模板
    ├── assets/
    │   ├── pictograms.ts         # 60+ ISO 7001 / JIS Z 8210 / GB 10001 / AIGA 矢量图标定义
    │   └── fonts.ts              # 开源回退字体栈 + Tauri 系统字体加载器
    ├── renderer/
    │   ├── SignSvgRenderer.tsx   # 核心同源 SVG 渲染器（驱动预览与矢量导出）
    │   ├── PixelCanvasOverlay.tsx# Minecraft 像素化渲染（关闭抗锯齿 + 方块网格 + 材质平铺）
    │   ├── nodes/                # 各节点专用 SVG 渲染子组件
    │   └── exportEngine.ts       # PNG / SVG 1.1 / PDF(jsPDF+svg2pdf) / 剪贴板 / MC方块切片
    ├── utils/
    │   ├── signFileFormat.ts     # .sign v2 序列化 + v1 旧版兼容导入
    │   ├── mcTextParser.ts       # -json / -nbt / -rect / -pattern / -texture 兼容解析
    │   └── snapEngine.ts         # 智能对齐吸附与参考线计算
    └── components/
        ├── layout/               # TopTabBar, LeftToolRail, StatusBar
        ├── hub/                  # HomeHubView, TemplateLibraryView
        ├── canvas/               # EditorCanvas, Rulers, TransformGizmo, BlockResizeHandles
        ├── panels/               # LeftDrawer (Templates/Components/Icons/Layers), RightInspector
        └── modals/               # ExportModal, CustomAssetModal, ColorPickerPopover
```

---

### 2. 五大导视标准与内置开箱模板（18+ 专业模板）

每个模板均严格依据真实视觉比例建模，打开即有精致成品，右侧表单改字/换线/调方向即时重排，并支持随时点击「**拆解为自由图层**」进行任意精细排版：

1. **中国国标道路标志（`src/standards/gb5768/`）**
   - **高速出口预告牌**：标准高速绿 `#006B44` + 双层圆角白边 + 顶部「出口 23」小牌 + 红顶绿底 `G2` 国家高速徽章 + 中英文地名 + 距离（`500m`）+ GB 5768 标准斜向/直行箭头。
   - **城市主干道十字路口指路牌**：标准道路蓝 `#005BAC` + 双层白边 + 上（直行）/左（左转）/右（右转）三方向标准国标箭头与路名中英双语布局。
   - **龙门架分车道指示牌**：多车道纵向虚线分隔 + 国标车道箭头 + 上方编号牌（`G` / `S`）。
   - **禁令/限速/警告标志**：红圈限速（如 `80`）、禁止通行/禁停、黄底黑边三角警告牌。
2. **上海地铁 / 国内城市轨交（`src/standards/shanghaiMetro/`）**
   - **站厅吊挂综合导向牌**：顶部深灰/白底 + 左侧/右侧换乘线路圆角徽章（内置 1~18 号线+市域机场线官方 HEX 色值）+ 黄色黑字出口编号牌（`1`、`2`）+ 中英双语目的地 + 卫生间/无障碍/电梯象形图标 + 现代无衬线箭头。
   - **出入口出口总览牌**：大号黄底黑字出口编号 + 周边道路/地标中英双语列表。
   - **站台屏蔽门上方站点进度条**：当前站高亮 + 线路色横条 + 前后站点与方向指示。
   - **换乘通道指向牌**：大号箭头 + 多条换乘线路色块组合 + 英文 `Transfer to Line X`。
3. **MTR 港铁导视（`src/standards/mtr/`）**
   - **经典马赛克站名牌**：可切换马赛克瓷砖底纹（内置港铁主要线路主题色）+ 标志性超大中文（明体/宋体风）+ 英文无衬线居中排版。
   - **站台方向吊牌**：深蓝/白底 + 顶部线路色带 + 圆形站点节点 + 方向切角箭头 + `往 中環 To Central`。
   - **大堂出入口指示牌**：经典黄框/黑底出口徽章（`A` / `B1`）+ 港铁特征切角箭头 + 双语目的地 + ISO 设施图标。
4. **JR 日本铁道导视（`src/standards/jr/`）**
   - **JR 东日本标准站名标（駅名標）**：白底 + 中部横贯双色/单色线路带（带前后邻站方向箭头）+ 左侧双行车站编号方框（如 `JY 17` 绿框）+ 大号汉字站名 + 上方平假名振假名 + 下方罗马音与韩/中多语标注。
   - **站台番线案内吊牌**：黑底/深灰底 + 左侧大号色底番线数字（`1` / `2`）+ 线路色条 + 列车方向/主要停靠站 + JR 粗体几何箭头。
   - **JR 出口案内牌（黄牌）**：标志性 JR 亮黄底 `#F7D117` + 黑字出口名称（如 `南口 South Exit`）+ 箭头 + JIS 设施象形图标。
5. **Minecraft 城建联动（`src/standards/minecraft/`）**
   - 完整移植 `_ref_mishanguc` [PatternSpecialDrawable.java](file:///d:/Projects/SignGeneration/_ref_mishanguc/src/main/java/pers/solid/mishang/uc/text/PatternSpecialDrawable.java) 的全部 40 个 7×7 像素矩形图案及别名映射。
   - 内置 6 种迷上城建预设模板（左箭头+单/双行、单/双行、右箭头+单/双行）+ 橡木/白桦/石砖/混凝土/沥青方块底纹。
   - **跨界联动能力**：任意 GB / 上海地铁 / MTR / JR 导视牌都可一键切换至 **Minecraft 像素风模式**，实时按方块网格（如 `4×1 blocks @ 128px`）像素化预览，并一键导出单图或**按方块切片的 PNG 序列**（适配 MC 地图画、资源包、MTR Mod、迷上城建）。

---

### 3. 三层图形与字体资产管线

1. **参数化矢量构件（L1）**：所有国标/轨交箭头、道路编号徽章、地铁线路标、出口牌、双层圆角边框均用精确几何算法生成纯矢量 SVG，任意放大不失真、参数修改零延迟。
2. **标准象形符号库 + 自定义 SVG 导入（L2）**：
   - 内置 **60+ 标准交通与公共信息 SVG 符号**（参照 ISO 7001 / JIS Z 8210 / GB/T 10001 / AIGA 公有领域图形），按「交通方式 / 站内设施 / 无障碍 / 安全警示 / 方向符号」分类，支持中英文关键词搜索、一键改色、点击或拖入画布。
   - 支持点击「导入自定义资产」或直接将本地 `.svg` / `.png`（如各城市地铁官方 Logo、自创虚拟城建徽标）拖入资产面板，自动持久化至本地数据目录并复用。
3. **字体管理（L3）**：
   - Rust 后端利用 `font-kit` 枚举本机已安装字体，前端按名称搜索并实时渲染（若本机已安装交通标志专用字体、Myriad Pro、新ゴ、汉仪旗黑等可即选即用）。
   - 同时为五大标准配置开箱即用的高质量开源/系统默认字体栈，并内置像素风回退字体以确保 Minecraft 模式下中日英字符锐利清晰。

---

### 4. 同源渲染与多格式导出引擎（`src/renderer/exportEngine.ts`）

| 导出格式 | 实现机制 | 关键特性 |
|---------|---------|---------|
| **PNG** | 将同源 `<svg>` 序列化并绘制到离屏 HTML5 Canvas | 支持 `1x / 2x / 4x` 或自定义分辨率、透明/纯色背景、MC 模式下自动 `imageSmoothingEnabled = false` 保证像素边缘锐利 |
| **MC 方块切片** | 按 `blocksWidth × blocksHeight` 将渲染结果切割为 `N×M` 张标准方块贴图 | 每格输出 `64/128/256/512px` PNG，自动按 `sign_r{row}_c{col}.png` 命名批量写入所选文件夹 |
| **SVG** | 直接输出规范化的独立 SVG 1.1 文档 | 100% 纯矢量路径与文本，无栅格化，可在 Illustrator / Figma / Inkscape 中二次编辑 |
| **PDF** | `jsPDF` + `svg2pdf.js` 直接将 SVG 树转为 PDF 矢量指令 | 保留纯矢量文字与图形，支持 A4 / 自适应牌面尺寸 / 自定义边距（mm） |
| **剪贴板 & `.sign`** | Tauri 原生剪贴板 API + 文件对话框 | 一键复制 PNG 到系统剪贴板；支持保存/打开 `.sign` v2 文件并兼容读取旧版 `.sign` v1 文件 |

---

### 5. UI 界面与画布交互体验（对标 `UI_Reference`）

严格遵循 [DESIGN.md](file:///d:/Projects/SignGeneration/UI_Reference/stitch_custom_requirement_design/precision_engineering_system/DESIGN.md) 与 4 张参考设计稿：
- **视觉规范**：深色 Precision Engineering 配色（`#0e0e0e` 画布底、`#131313`~`#2a2a2a` 分层容器、`#0066ff`/`#b3c5ff` 电光蓝选中态、`#4edea3` 精密青状态灯、`Inter` + `JetBrains Mono` 技术数值）。
- **核心视图**：
  - **Home Hub（项目中心）**：新建空白/标准项目、快速启动模板卡片、最近打开项目列表、导入 `.sign` 文件。
  - **Multi-Tab Editor（多标签编辑工作区）**：顶部标签栏 + 模式/主题切换 + 撤销/重做 + 导出按钮；左侧 48px 工具 rail + 260px 可折叠抽屉（模板库 / 构件库 / 象形符号与自定义资产 / 图层树）；右侧 280px 属性面板（结构化模板表单与自由图层属性无缝切换）。
  - **专业画布交互**：顶部/左侧动态标尺（自动切换 `px` / `block` 刻度）、以鼠标为中心的滚轮缩放（10%~1600%）、空格+拖拽或中键/右键平移、框选多选、8 向缩放与旋转手柄、智能中心/边缘吸附参考线、键盘方向键微调（Shift 10x）、完整快捷键支持（`Ctrl+Z/Shift+Z`, `Ctrl+C/V/D`, `Ctrl+S`, `Ctrl+E`, `Delete`, `Ctrl+G`, `Ctrl+M`）。

---

## 分阶段执行里程碑

1. **阶段 1 — 脚手架与底层引擎**：归档旧 `Application/` 为 `_legacy_flutter/`，搭建 Tauri 2 + React + TS + Vite + Tailwind v4 项目，迁移 MC 贴图，实现 Rust 本机字体扫描与文件 IPC，建立 Scene Graph、Zustand 状态与 50 步 Undo/Redo。
2. **阶段 2 — Precision Engineering 编辑器 UI 与专业交互画布**：完成深色 CAD 风格外壳、多标签栏、左侧抽屉、右侧属性面板、动态标尺、缩放平移、8 向变换手柄与智能吸附。
3. **阶段 3 — 五大标准导视引擎与 18+ 参数化模板**：逐一实现 GB 5768、上海地铁、MTR 港铁、JR 日本铁道、Minecraft 迷上城建全套规范构件（箭头/徽章/站名条/底板/7×7 图案）及结构化表单↔自由图层双模式。
4. **阶段 4 — 象形符号资产库、自定义资产与字体管线**：内置 60+ 公共/交通标准 SVG 图标（搜索/分类/改色/拖放）、本地自定义 SVG/PNG 导入持久化、系统字体实时预览。
5. **阶段 5 — 同源多格式导出与 MC 像素切片联动**：完成导出弹窗，打通 PNG（多倍率）、SVG 1.1、真矢量 PDF、剪贴板、`.sign` 读写与 MC 方块切片导出。
6. **阶段 6 — 自动化测试与桌面端实机验证**：运行 Vitest 单元测试、TypeScript 类型检查、Vite 生产构建、Rust/Tauri 构建并启动桌面应用逐项实测五大标准生成效果。

---

## 验证计划

### 自动化测试
```powershell
# 在 Application/ 目录下执行
npm run typecheck          # TypeScript 严格类型检查 (tsc --noEmit)
npm run test               # Vitest 单元测试：
                           # - GB/上海地铁/MTR/JR/MC 模板参数生成与几何校验
                           # - 40 个 MC 7x7 图案别名解析 & -json/-rect/-pattern 解析
                           # - .sign v2 序列化与 v1 兼容反序列化
                           # - SVG 导出结构完整性校验
npm run build              # 前端生产打包验证
cd src-tauri && cargo check # Rust 后端与原生字体/文件插件编译校验
```

### 手动与视觉验收清单
1. 启动 Tauri 2 桌面应用（`npm run tauri dev`），验证窗口尺寸、深色 Precision Engineering UI 还原度与本机字体列表是否正常读取。
2. 依次在工作区新建 **GB 5768 高速出口牌、上海地铁综合导向牌、MTR 马赛克站名牌与吊牌、JR 东日本带振假名站名标与番线牌、Minecraft 迷上城建告示牌**，测试右侧表单改字/改线路号/改方向时版式自动对齐是否精准美观。
3. 点击「拆解为自由图层」，测试画布拖拽、8 向缩放、旋转、智能吸附、拖入内置象形符号与导入本地自定义 SVG、撤销/重做（`Ctrl+Z`）。
4. 将一张上海地铁/国标导视牌切换为 **Minecraft 像素风模式**，确认像素边缘锐利无模糊、方块网格准确。
5. 测试导出 **PNG（2x/透明底）、SVG（在浏览器打开确认矢量锐利）、PDF（确认矢量非糊图）、MC 方块切片 PNG、以及 `.sign` 文件保存并重新打开**。
