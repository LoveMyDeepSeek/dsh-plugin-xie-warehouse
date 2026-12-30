# 安装说明

1. 在 DSH **插件 → 添加插件** 输入绝对路径：
   `C:\Users\Mr.Xie\Documents\deepseek-harness\plug\dist\xie-xie-warehouse-1.0.0.tgz`
2. 选择启用，然后打开 **插件 → Xie 插件仓库**。WebUI 仅出现在该插件自身设置页，不新增侧栏。
3. 首次打开会读取 Host 缓存快照；若没有缓存会自动检查一次。可使用“刷新检查”“源设置”“安装/更新/全部更新”与“更新日志”。
4. 也可通过 Agent 工具 `warehouse_status`、`warehouse_check`、`warehouse_add_source`、`warehouse_remove_source`、`warehouse_install`、`warehouse_update_all`、`warehouse_release_notes` 使用。
5. 安装/更新通过 DSH `pluginManager.installBundle()` 执行，宿主需提供可用的 pnpm 运行时；无需 GitHub Token。
