# Xie 插件仓库 v1.0.0

从 GitHub 源安装与更新 DSH 插件，展示软件信息、平台/架构兼容性与 GitHub Release 更新日志。WebUI 仅出现在 **插件 → Xie 插件仓库** 自身设置页（`plugins.bundle.config`，key `@xie/xie-warehouse`），不新增侧栏、不改动其他插件页面。

## 入口

### WebUI

打开 **插件 → Xie 插件仓库**：

- 页面挂载时调用 `status` 读取 Host 缓存快照；无缓存时自动检查一次，无需每次手动刷新。
- “刷新检查”强制重新读取 GitHub 源；“源设置”可添加/删除源并保存自动检查、自动安装、包含预发布与缓存间隔等设置。
- 卡片显示本地版本、远端版本、平台/架构兼容性、是否可更新及 Release 更新日志；支持安装、更新、全部更新。

### Agent 工具

- `warehouse_status`：读取缓存快照、源列表、当前平台/架构、本地插件版本与自动检查配置
- `warehouse_check`：刷新 GitHub 源，读取软件信息、Release 更新日志与平台兼容判断
- `warehouse_add_source` / `warehouse_remove_source`：管理 GitHub 仓库源
- `warehouse_install` / `warehouse_update_all`：安装或更新兼容插件
- `warehouse_release_notes`：读取最近 Release notes

默认源：`LoveMyDeepSeek/dsh-plugin-new-session`、`LoveMyDeepSeek/dsh-plugin-session-chat-bridge`、`LoveMyDeepSeek/dsh-plugin-xie-warehouse`。

## 架构与通信

- Host 服务通过 `bindTypertRemote(service, 'xieWarehouse')` 与原型 Remote 方法标记暴露给 Typert Gateway。
- Client 在 `apply` 阶段先 `ctx.remote.$mount(contribution)`，再 `ctx.inject(['remote:xieWarehouse', 'slots', 'locale'], ...)` 注册设置页，避免直接读取未注入的 Remote 命名空间。
- Client 统一拆 Typert `{ok, value}` 信封并抛出 `error.message`；Host 异步读取 `pluginManager.listBundles()` 并以 `profileContext.dir` 回退扫描 profile `node_modules/@xie/*/package.json`，获取本地版本并重算 `installed` / `updateAvailable`。

## 软件信息与平台判断

优先 `raw.githubusercontent.com` 读取仓库根目录 `dsh-warehouse.json`，失败回退 GitHub API；元数据缺失时回退 `package.json` 与 `README.md`。Host 侧综合运行时平台/架构、元数据 `platforms/architectures/dsh`、Release `.tgz` 资产名标记评分，避免安装不兼容包。

## 自动检测

`autoCheckEnabled` 默认 `false`。开启后至少延迟 60 秒检查，使用 `unref()` 定时器，不阻塞启动；`allowAutoInstall` 默认 `false`，需显式开启才自动安装。

无 GitHub Token 配置；Release 更新日志通过 WebUI 或 `warehouse_release_notes` 返回原文 `body`。安装/更新通过 DSH `pluginManager.installBundle()` 执行，宿主需提供可用的 pnpm 运行时。
