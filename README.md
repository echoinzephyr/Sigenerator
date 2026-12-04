# Sign Generation

Sign Generation 是基于 Tauri 2 和 React 的桌面导视牌编辑器，支持 GB 5768 道路标志、上海地铁、港铁 MTR、JR 日本铁道和 Minecraft 风格模板。

## 启动 v2

在 Windows 上安装 Node.js、Rust 1.91 或更新版本、MSVC C++ 构建工具和 WebView2，然后在项目根目录运行以下命令。

```powershell
cd Application
npm ci
npm run tauri -- dev
```

详见 [v2 使用和验证说明](Application/README.md)。

`_legacy_flutter/` 保留旧版 Flutter 源码。`docs/` 中的 Flutter 开发说明和早期需求为历史资料。
