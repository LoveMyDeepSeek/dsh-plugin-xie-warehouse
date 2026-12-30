# Xie 插件仓库（纯 Host 稳定版）

该版本不加载 Web Client、不注册 Typert Remote、不声明 `dsh.client`，仅作为 Host 插件运行，避免桌面端 WebView 启动阶段崩溃。

## 入口

通过官方 DSH 工具调用：

- `warehouse_status`：读取缓存状态、源列表、当前平台/架构与自动检查配置
- `warehouse_check`：刷新 GitHub 源，读取软件信息、Release 更新日志与平台兼容判断
- `warehouse_add_source` / `warehouse_remove_source`：管理 GitHub 仓库源
- `warehouse_install` / `warehouse_update_all`：安装或更新兼容插件
- `warehouse_release_notes`：读取最近 Release notes

默认源：`LoveMyDeepSeek/dsh-plugin-new-session`、`LoveMyDeepSeek/dsh-plugin-session-chat-bridge`、`LoveMyDeepSeek/dsh-plugin-xie-warehouse`。

## 软件信息与平台判断

优先 `raw.githubusercontent.com` 读取仓库根目录 `dsh-warehouse.json`，失败回退 GitHub API；元数据缺失时回退 `package.json` 与 `README.md`。Host 侧综合运行时平台/架构、元数据 `platforms/architectures/dsh`、Release `.tgz` 资产名标记评分，避免安装不兼容包。

## 自动检测

`autoCheckEnabled` 默认 `false`。开启后至少延迟 60 秒检查，使用 `unref()` 定时器，不阻塞启动；`allowAutoInstall` 默认 `false`，需显式开启才自动安装。

无 GitHub Token 配置；Release 更新日志通过 `warehouse_release_notes` 返回原文 `body`。
