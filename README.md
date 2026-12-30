# @xie/xie-warehouse — Xie 插件仓库（纯 Host 稳定版）

纯 Host DSH 插件：从 GitHub 源安装/更新 DSH 插件，展示软件信息、平台/架构兼容性与 GitHub Release 更新日志。**不含 Web Client、不注册 Typert、不需要 GitHub Token**，避免桌面端 WebView 启动崩溃。

## 安装

将 `dist/xie-xie-warehouse-1.0.0.tgz` 的绝对路径填入 **插件 → 添加插件**；此版本无 Client 包，首次安装不需要重启桌面端即可加载 Host 部分。

## 工具入口

- `warehouse_status`：缓存状态、源列表、当前环境、自动检查设置
- `warehouse_check`：强制/缓存刷新检查，返回软件信息、兼容性、远端版本、Release 摘要
- `warehouse_add_source` / `warehouse_remove_source`：增删 GitHub 源
- `warehouse_install`：安装/更新一个兼容插件
- `warehouse_update_all`：更新全部兼容插件
- `warehouse_release_notes`：查看某源最近 Release 更新日志

默认 3 个源：新会话、桥接、xie-warehouse。

## 原始清单/软件信息

源仓库根目录建议放 `dsh-warehouse.json`，字段：`name`、`id`、`version`、`displayName`、`description`、`features`、`platforms`、`architectures`、`dsh`、`assetPrefix`。优先 raw 读取，失败回退 API，再回退 `package.json`/`README.md`。

## 配置字段

`sources`、`apiBase`、`cacheTtlMs`、`autoCheckIntervalMs`、`fetchTimeoutMs`、`installTimeoutMs`、`autoCheckEnabled`、`allowAutoInstall`、`includePrerelease`。无 Token 字段。
