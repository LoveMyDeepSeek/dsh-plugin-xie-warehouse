# @xie/xie-warehouse — Xie 插件仓库 v1.0.0

从 GitHub 源安装与更新 DSH 插件，展示软件信息、平台/架构兼容性与 GitHub Release 更新日志。WebUI 仅出现在 **插件 → Xie 插件仓库** 自身设置页，不新增侧栏、不改动其他插件页面；无需 GitHub Token。

## 安装

将 `dist/xie-xie-warehouse-1.0.0.tgz` 的绝对路径填入 **插件 → 添加插件**，启用后打开 **插件 → Xie 插件仓库** 即可使用设置页。

也可通过 Agent 工具调用：

- `warehouse_status`：读取缓存快照、源列表、当前环境、本地插件版本与自动检查设置
- `warehouse_check`：强制/缓存刷新检查，返回软件信息、兼容性、远端版本、Release 摘要
- `warehouse_add_source` / `warehouse_remove_source`：增删 GitHub 源
- `warehouse_install`：安装/更新一个兼容插件
- `warehouse_update_all`：更新全部兼容插件
- `warehouse_release_notes`：查看某源最近 Release 更新日志

默认 3 个源：新会话、桥接、xie-warehouse。

## WebUI 功能

- 打开插件设置页时直接读取 Host 缓存快照，无需每次手动刷新；无缓存时自动检查一次。
- 显示本地版本、远端版本、平台/架构兼容性、是否可更新与 Release 更新日志。
- 可添加/删除 GitHub 源，保存自动检查、自动安装、包含预发布与缓存间隔等设置。
- 支持安装、更新、全部更新；按钮状态、成功/失败提示直接显示在页面内。

## 原始清单/软件信息

源仓库根目录建议放 `dsh-warehouse.json`，字段：`name`、`id`、`version`、`displayName`、`description`、`features`、`platforms`、`architectures`、`dsh`、`assetPrefix`。优先 raw 读取，失败回退 API，再回退 `package.json`/`README.md`。

## 配置字段

`sources`、`apiBase`、`cacheTtlMs`、`autoCheckIntervalMs`、`fetchTimeoutMs`、`installTimeoutMs`、`autoCheckEnabled`、`allowAutoInstall`、`includePrerelease`。无 Token 字段。

## 平台与运行时

- 元数据与 Release 资产匹配 `win32`、`darwin`、`linux` 与 `x64`、`arm64`。
- 安装/更新通过 DSH 官方 `pluginManager.installBundle()` 执行；宿主需提供可用的 pnpm 运行时。
