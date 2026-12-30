# Xie Plugin Warehouse v1.0.1

Install and update DSH plugins from GitHub sources, inspect software metadata, platform/architecture compatibility, and GitHub Release notes. The WebUI appears only on this plugin's own settings page (`plugins.bundle.config`, key `@xie/xie-warehouse`), with no sidebar entry and no changes to other plugin pages.

## Entry Points

### WebUI

Open **Plugins → Xie Plugin Warehouse**:

- On mount, the page calls `status` to load the Host cached snapshot; if no cache exists, it runs one check automatically. No manual refresh is required on every open.
- **Refresh Check** forces a GitHub source refresh. **Sources** adds or removes repositories and saves settings for auto-check, auto-install, prerelease inclusion, and cache interval.
- Cards show local version, remote version, platform/architecture compatibility, update availability, and Release notes. Install, update, and update-all actions are available directly on the page.

### Agent Tools

- `warehouse_status`: cached snapshot, sources, runtime platform/architecture, local plugin versions, and auto-check settings
- `warehouse_check`: refresh GitHub sources and read software metadata, Release notes, and platform compatibility
- `warehouse_add_source` / `warehouse_remove_source`: manage GitHub repository sources
- `warehouse_install` / `warehouse_update_all`: install or update compatible plugins
- `warehouse_release_notes`: read recent Release notes

Default sources: `LoveMyDeepSeek/dsh-plugin-new-session`, `LoveMyDeepSeek/dsh-plugin-session-chat-bridge`, and `LoveMyDeepSeek/dsh-plugin-xie-warehouse`.

## Architecture and Communication

- The Host service exposes `xieWarehouse` through `bindTypertRemote(service, 'xieWarehouse')` and prototype Remote method markers for the Typert Gateway.
- In the Client `apply` phase, the plugin first calls `ctx.remote.$mount(contribution)`, then `ctx.inject(['remote:xieWarehouse', 'slots', 'locale'], ...)` to register the settings page. This avoids reading an uninjected Remote namespace.
- The Client unwraps Typert `{ok, value}` envelopes and throws `error.message` on failure.
- The Host reads local plugin versions asynchronously via `pluginManager.listBundles()` and falls back to scanning `node_modules/@xie/*/package.json` under `profileContext.dir`, recomputing `installed` and `updateAvailable`.

## Source Metadata and Platform Matching

The Host prefers `raw.githubusercontent.com` for root `dsh-warehouse.json`, falls back to the GitHub API, and finally to `package.json` and `README.md`. It combines the runtime platform/architecture, metadata `platforms/architectures/dsh`, and Release `.tgz` asset name scoring to avoid installing incompatible packages. On Android (`process.platform === 'android'`), Linux-targeted JavaScript bundles are accepted as compatible.

## Auto Check

`autoCheckEnabled` defaults to `false`. When enabled, checks are delayed by at least 60 seconds and use an `unref()` timer so startup is not blocked. `allowAutoInstall` defaults to `false` and must be explicitly enabled to install updates automatically.

No GitHub Token is configured; Release notes are returned as raw `body` through the WebUI or `warehouse_release_notes`. Installation and updates go through DSH `pluginManager.installBundle()`; the Host must provide a working pnpm runtime.
