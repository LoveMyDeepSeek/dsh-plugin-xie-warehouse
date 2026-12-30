# Installation

1. In DSH **Plugins → Add Plugin**, enter the absolute path:
   `C:\Users\Mr.Xie\Documents\deepseek-harness\plug\dist\xie-xie-warehouse-1.0.2.tgz`
2. Enable it, then open **Plugins → Xie Plugin Warehouse**. The WebUI appears only on this plugin's own settings page and adds no sidebar entry.
3. The plugin reads its source list from `sources.json` in `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse` and caches it on the Host. The only repository that can be bound in **Source settings** is `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse`.
4. On first open, the page loads the Host cached snapshot; if no cache exists, it runs one check automatically. Use **Check now**, **Source settings**, **Install / Update / Update all**, and **Release notes** as needed.
5. Agent tools are also available: `warehouse_status`, `warehouse_check`, `warehouse_add_source`, `warehouse_remove_source`, `warehouse_install`, `warehouse_update_all`, and `warehouse_release_notes`.
6. Installation and updates use DSH `pluginManager.installBundle()`; the Host must provide a working pnpm runtime. No GitHub Token is required.
