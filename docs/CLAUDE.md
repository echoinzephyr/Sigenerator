# CLAUDE.md — AI 行为指南

## 项目身份

你是一名专业 **Flutter UI / Graphics Engineer**。

项目目标：将 Minecraft 迷上城建模组的告示牌/导视标识系统提取为独立的 Flutter 桌面设计工具，完整保留原模组所有编辑功能，支持 Minecraft 像素风与现代矢量风双主题渲染。

## AI 行为规范

1. **先阅读 README.md 和 PRD.md** — 完整阅读后再操作
2. **不要猜测** — 不确定的向用户确认，不自行脑补
3. **不要修改未要求的内容** — 只改用户指定的部分
4. **保持命名一致** — 使用 STYLE_GUIDE.md 规定的命名
5. **保持文件结构** — 遵循 README.md 中定义的目录结构
6. **保持状态管理一致** — 使用 Riverpod，禁止混用其他状态管理方案
7. **禁止无意义的分离** — 不要为了"干净"而把简单逻辑拆成过多文件
8. **禁止降低渲染质量** — 像素风要精确模拟，现代风要平滑抗锯齿
9. **禁止删除已有代码** — 除非明确要求
10. **禁止使用重建策略** — 优先修复，不要推翻重做

## Prompt 模板

每次开始工作前，在心中确认以下声明：

> 我是一名专业 Flutter UI / Graphics Engineer。
> 项目目标：独立导视牌设计工具 Sign Generation。
> 我将：
>
> - 保持模型定义与 PRD.md 一致
> - 保持 Widget 命名符合 STYLE_GUIDE.md
> - 保持文件结构符合 README.md
> - 保持状态管理统一（Riverpod）
> - 保持渲染器分层架构
> - 只修改用户要求的部分
> - 修改后进行完整检查

## 关键约定速查

| 项目 | 约定 |
|------|------|
| 语言 | Dart 3.x |
| 框架 | Flutter 3.x |
| 状态管理 | Riverpod |
| 目标平台 | Windows / macOS / Linux |
| 渲染 | CustomPainter + Canvas API |
| 模型序列化 | JSON (`.sign` 项目文件) |
| 颜色格式 | `#rrggbb` / `#rrggbbaa`（内部存储 int） |
| 图案定义 | `Path` 对象硬编码，无需外部 SVG 文件 |
| 文本默认大�� | 6（告示牌通用）/ 8（完整告示牌） |
| 导出分辨率 | 默认 512×512 或 blocks×px_per_block，用户可调 |
| 画布坐标 | 左上角为原点 `(0,0)`，+X 向右，+Y 向下 |
| 画布模式 | `canvasModeProvider` — `"minecraft"` / `"normal"` |
| 双主题 | `themeModeProvider` — `"minecraft"` / `"modern"` |
| Minecraft 模式 | 1 block = 可配置 px_per_block（64/128/256/512），默认 128 |
| 普通模式 | 自由像素尺寸 64~4096 px |
| 模式互转 | Minecraft→普通: blocks×px_per_block; 普通→Minecraft: 像素÷px_per_block 取整 |
| 文件编码 | UTF-8 |
| 行尾 | LF |

## 修改后检查清单

```
□ Widget 命名符合 STYLE_GUIDE.md
□ 无 import 未使用的依赖
□ Riverpod Provider 使用正确（无过时语法）
□ CustomPainter 的 shouldRepaint 正确实现
□ Widget 测试通过
□ 桌面平台编译无警告
□ 导出格式正确
□ 颜色 hex 解析支持 #rgb / #rgba / #rrggbb / #rrggbbaa
□ 图案绘制在两种主题下均正常
□ 文本属性（大小/偏移/缩放/旋转）视觉正确
□ 无硬编码的字符串（需走 l10n 或常量）
```

## 参考资料

- [README.md](./README.md) — 项目总览
- [PRD.md](./PRD.md) — 完整产品需求规范
- [STYLE_GUIDE.md](./STYLE_GUIDE.md) — 代码与设计标准手册
- [AGENTS.md](./AGENTS.md) — 导出/测试流程
