# Sign Generation（Sign Studio 3.0）

[![Code License: GPL v3](https://img.shields.io/badge/Code-GPLv3-3b82f6.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![Assets License: CC BY-NC-SA 4.0](https://img.shields.io/badge/Assets%20%26%20Docs-CC%20BY--NC--SA%204.0-f59e0b.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)
[![Tauri 2](https://img.shields.io/badge/Tauri-2.x-24C8DB.svg)](https://v2.tauri.app/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6.svg)](https://www.typescriptlang.org/)

**Sign Generation** 是一款基于 Tauri 2、React 19 与纯矢量 SVG 引擎构建的离线桌面导视牌设计工作站，面向城市轨道交通导视设计、国标道路交通标志制作以及 Minecraft 交通模组贴图生成。

支持 **上海地铁、港铁 MTR、JR 东日本、北京地铁、国标 GB 5768.2-2022 与 Minecraft** 体系，所有内置模板与图形资产均为 100% 纯矢量可编辑结构，无低清位图拼凑。

---

## 核心功能

### 四大专用设计器
- **导向标志设计器（MainSign）**
  - 水平积木流式排版引擎，支持元素间 `+ / −` 动态合并与拆分分组、整组 4 种对齐（左对齐 / 居中 / 等距 / 右对齐）。
  - 支持从左侧素材栏直接拖入画板、画板内直接拖拽重排，提供 5 种线路标变体、4 种双语/振假名文本布局、纵向双栏分栏、缩放容器、5 套底色配色与双面板正背面设计。
  - 内置自定义文字线路标生成器、四城官方线路色板与本地 SVG 矢量导入。
- **墙面标志设计器（WallSign）**
  - 固定「顶部方向箭头 / 中部主信息 / 底部出口与设施」三模块垂向结构，左侧素材栏随当前模块自动过滤。
  - 支持长标志牌（`360×880`）、短牌白底（`360×540`）与短牌彩底（`360×540`）一键切换。
- **站名站牌设计器（StationSign）**
  - 3 步向导式界面（`1 起步` / `2 本站` / `3 导向`，支持展开全部步骤），内置 15 座四城典型车站数据库一键导入。
  - 提供 6 套纯矢量规范模板：北京地铁站名站牌（支持普通站、终点站与**多交路双色带站台**）、北京双面屋顶地徽、上海地铁屏蔽门站名牌、港铁纸皮石马赛克站名牌、JR 东日本横版駅名標与竖版柱式站名牌。
- **国标与自由画布（Freeboard）**
  - 内置 **60 套纯矢量可编辑模板**（含 32 套 GB 5768.2-2022 道路标志与 28 套轨交/MC 模板）及 **104 枚实心剪影标准象形符号**。
  - 支持自由拖拽缩放、智能对齐吸附、像素/方块画布切换与 Minecraft 批量方块切片导出；其余三大设计器均支持一键将成品作为无损矢量底图转入自由画布继续精修。

### 桌面体验与导出
- **暗房主题与字体系统**：提供 4 档暗房工作区底色、8 套预设动态强调色（支持自定义 HEX 与 Windows 系统主题色同步）、5 档全局界面缩放；默认内置 **思源黑体（Noto Sans SC）** 并支持自由切换本机已安装中文字体与各体系独立字体覆盖。
- **多格式无损导出**：支持 **PNG（1× / 2× / 4× / 自定义像素）**、**透明底 PNG / SVG**、**独立 SVG 1.1**、**矢量 PDF（适应画板 / A4）**、双面板分面导出、剪贴板复制与 Minecraft `sign_r{行}_c{列}.png` 切片批量写入。
- **工程持久化**：`.sign` v3 格式无损保存四大设计器文档，同时完全向下兼容 v2 与早期 Flutter v1 项目文件。

---

## 快速开始

### 环境要求（Windows）
- Node.js 20+
- Rust 1.91+ 与 MSVC C++ 构建工具
- WebView2 运行时（Windows 10/11 通常已预装）

### 启动开发模式

```powershell
cd Application
npm ci
npm run tauri -- dev
```

若仅需在浏览器中预览前端界面（不含系统字体扫描、Windows 主题色读取与本地切片写入）：

```powershell
cd Application
npm run dev
```

### 校验与生产构建

```powershell
cd Application
npm run typecheck
npm test
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```

---

## 目录结构

```text
SignGeneration/
├── Application/              # Sign Studio 3.0 桌面端源码 (Tauri 2 + React 19 + TS)
│   ├── src/studio/           # 导向 / 墙面 / 站牌三大专用设计器与四城车站库
│   ├── src/standards/        # GB 5768.2 / 轨交 / Minecraft 矢量模板与箭头几何
│   ├── src/assets/           # 104 枚实心矢量象形符号与字体配置
│   ├── src/components/       # 标题栏、首页、自由画布、导出与偏好设置弹窗
│   ├── src-tauri/            # Rust 原生命令（文件写入、字体扫描、Windows 主题色）
│   └── public/fonts/         # 内置开源字体（Noto Sans SC / Fusion Pixel）
├── _legacy_flutter/          # 早期 Flutter 版本归档源码
└── docs/                     # 历史设计文档与规范参考
```

---

## 开源协议（推荐：代码 GPLv3 + 素材 CC BY-NC-SA 4.0）

本项目包含**桌面端软件源代码**与**导视矢量图形资产/模板/文档**两部分。相比允许任意闭源套壳的 MIT 协议，本项目推荐采用 **代码与内容分离的双协议模式**：

- **软件源代码**（`Application/src/`、`Application/src-tauri/`）：采用 **[GNU General Public License v3.0 (GPLv3)](LICENSE)**
  - 允许自由学习、使用、修改与分发源码；
  - 任何基于本项目代码的二次修改或衍生软件在分发时，**必须同样以 GPLv3 开源并保留原作者署名**，防止闭源套壳。
- **原创模板、矢量图标、车站数据与文档**（图形与设计资产）：采用 **[知识共享 署名-非商业性使用-相同方式共享 4.0 国际许可协议 (CC BY-NC-SA 4.0)](LICENSE-ASSETS)**

<p align="left">
  <a rel="license" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans">
    <img alt="知识共享许可协议 CC BY-NC-SA 4.0" src="https://mirrors.creativecommons.org/presskit/buttons/88x31/svg/by-nc-sa.svg" height="31" />
  </a>
</p>

### CC 协议图标含义说明

| 图标 | 代号 | 含义 | 说明 |
| :---: | :---: | --- | --- |
| <img src="https://mirrors.creativecommons.org/presskit/icons/cc.svg" alt="CC" width="24" height="24" /> | **CC** | **知识共享** (Creative Commons) | 表明作品遵循知识共享系列公开授权条款。 |
| <img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="BY" width="24" height="24" /> | **BY** | **署名** (Attribution) | 转载、改编或使用本项目素材时，必须给出适当署名、提供协议链接并说明是否作了修改。 |
| <img src="https://mirrors.creativecommons.org/presskit/icons/nc.svg" alt="NC" width="24" height="24" /> | **NC** | **非商业性使用** (NonCommercial) | 不可将本项目内置的原创模板与矢量资产直接用于商业售卖或付费素材包盈利。 |
| <img src="https://mirrors.creativecommons.org/presskit/icons/sa.svg" alt="SA" width="24" height="24" /> | **SA** | **相同方式共享** (ShareAlike) | 若基于本项目素材进行二次创作并公开分享，须采用与原协议相同的许可方式发布。 |

> **注**：用户使用本工具自行输入文本并导出生成的个人作品归用户自行支配，但若涉及现实中城市轨道交通运营方或国家标准标识，请遵守相关商标法与行业规范。

---

## 第三方资源与免责声明

- **内置开源字体**：思源黑体（Noto Sans SC）、Inter、JetBrains Mono、Fusion Pixel 均遵循 SIL Open Font License 1.1（详见 `Application/public/fonts/`）。
- **Minecraft 兼容图案**：原版 7×7 图案坐标参考自 Mishang Urban Construction 的 `PatternSpecialDrawable.java`。
- **规范与商标声明**：本项目内置的上海地铁、港铁 MTR、JR 东日本、北京地铁及 GB 5768 导视风格模板仅用于设计学习、虚拟创作与游戏模组制作，与上述轨交运营机构无官方隶属关系；实际工程制牌请以最新官方规范图纸为准。
