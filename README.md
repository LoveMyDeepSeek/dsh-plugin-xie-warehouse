# @xie/xie-warehouse — Xie 插件仓库

从 GitHub 源安装与更新 DSH 插件，展示软件信息、平台/架构兼容性与 GitHub Release 更新日志。WebUI 仅出现在 **插件 → Xie 插件仓库** 自身设置页，不新增侧栏、不改动其他插件页面；无需 GitHub Token。

## 插件源清单（重要）

插件本身**不在本地配置任何插件源**，只保留缓存与自动检查设置。插件源清单统一从本仓库 `sources.json` 获取并缓存在 Host：

- 插件安装/更新只读取 `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse` 的 `sources.json`。
- WebUI 与 `warehouse_add_source` 仅允许绑定 `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse`。
- 插件内不能删除源；要增删或调整插件源，直接修改本仓库的 `sources.json`。

当前 `sources.json`：
```json
[
  { "repo": "LoveMyDeepSeek/dsh-plugin-new-session", "enabled": true },
  { "repo": "LoveMyDeepSeek/dsh-plugin-session-chat-bridge", "enabled": true },
  { "repo": "LoveMyDeepSeek/dsh-plugin-xie-warehouse", "enabled": true },
  { "repo": "LoveMyDeepSeek/dsh-plugin-diy-prompts", "enabled": true }
]
```

## 安装

在 **插件 → 添加插件** 输入 Release 资产 `xie-xie-warehouse-1.0.2.tgz` 的绝对路径或 URL，启用后打开 **插件 → Xie 插件仓库**。

## 功能

- 打开页面即读取 Host 缓存快照；无缓存时自动检查一次，无需每次手动刷新。
- 显示本地版本、远端版本、平台/架构兼容性、是否可更新与 Release 更新日志。
- 支持安装、更新、全部更新；“刷新检查”强制重新读取 `sources.json` 与各源。
- 7 个 Agent 工具：`warehouse_status`、`warehouse_check`、`warehouse_add_source`、`warehouse_remove_source`（禁用）、`warehouse_install`、`warehouse_update_all`、`warehouse_release_notes`。

## 源元数据

源仓库根目录建议放 `dsh-warehouse.json`，字段：`name`、`id`、`version`、`displayName`、`description`、`features`、`platforms`、`architectures`、`dsh`、`assetPrefix`。优先 raw 读取，失败回退 GitHub API，再回退 `package.json`/`README.md`。

## 配置字段

本地配置仅保存：`apiBase`、`cacheTtlMs`、`autoCheckIntervalMs`、`fetchTimeoutMs`、`installTimeoutMs`、`autoCheckEnabled`、`allowAutoInstall`、`includePrerelease`。无源列表字段，无 Token 字段。

## 平台与运行时

- 元数据与 Release 资产匹配 `win32`、`darwin`、`linux`（Android 接受 Linux 目标的纯 JS bundle）与 `x64`、`arm64`。
- 安装/更新通过 DSH 官方 `pluginManager.installBundle()` 执行；宿主需提供可用的 pnpm 运行时。
