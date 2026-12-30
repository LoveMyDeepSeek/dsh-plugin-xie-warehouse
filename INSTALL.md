# Installation

1. In DSH **Plugins → Add Plugin**, enter the absolute path:
   `C:\Users\Mr.Xie\Documents\deepseek-harness\plug\dist\xie-xie-warehouse-1.0.0.tgz`
2. Enable it, then open **Plugins → Xie Plugin Warehouse**. The WebUI appears only on this plugin's own settings page and adds no sidebar entry.
3. On first open, the page loads the Host cached snapshot; if no cache exists, it runs one check automatically. Use **Refresh Check**, **Sources**, **Install / Update / Update All**, and **Release Notes** as needed.
4. Agent tools are also available: `warehouse_status`, `warehouse_check`, `warehouse_add_source`, `warehouse_remove_source`, `warehouse_install`, `warehouse_update_all`, and `warehouse_release_notes`.
5. Installation and updates use DSH `pluginManager.installBundle()`; the Host must provide a working pnpm runtime. No GitHub Token is required.
