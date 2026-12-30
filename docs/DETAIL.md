# Xie Plugin Warehouse v1.0.2

Install and update DSH plugins from GitHub sources, inspect software metadata, platform/architecture compatibility, and GitHub Release notes. The WebUI appears only on this plugin's own settings page (`plugins.bundle.config`, key `@xie/xie-warehouse`), with no sidebar entry and no changes to other plugin pages.

## Source Registry

The plugin does not persist plugin sources in its local configuration. `sources.json` in `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse` is the single source of truth, cached on the Host for `cacheTtlMs`.

Only `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse` may be bound via **Source settings** or `warehouse_add_source`. Removing registry sources from the plugin UI or `warehouse_remove_source` is disabled; update `sources.json` in the registry repository to change the catalog.

## Entry Points

### WebUI

Open **Plugins → Xie Plugin Warehouse**:

- On mount, the page calls `status` to load the Host cached snapshot; if no cache exists, it runs one check automatically. No manual refresh is required on every open.
- **Check now** forces a fresh read of the registry `sources.json` and all enabled source repositories.
- **Source settings** shows the registry sources and allows binding the registry repository. Local source editing/removal is not available.
- Cards show local version, remote version, platform/architecture compatibility, update availability, and Release notes. Install, update, and update-all actions are available directly on the page.

### Agent Tools

- `warehouse_status`: cached snapshot, registry sources, runtime platform/architecture, local plugin versions, and auto-check settings
- `warehouse_check`: refresh the registry and GitHub sources and read software metadata, Release notes, and platform compatibility
- `warehouse_add_source`: bind `https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse`
- `warehouse_remove_source`: disabled; registry sources are managed in `sources.json`
- `warehouse_install` / `warehouse_update_all`: install or update compatible plugins
- `warehouse_release_notes`: read recent Release notes

## Architecture and Communication

- The Host service exposes `xieWarehouse` through `bindTypertRemote(service, 'xieWarehouse')` and prototype Remote method markers for the Typert Gateway.
- In the Client `apply` phase, the plugin first calls `ctx.remote.$mount(contribution)`, then `ctx.inject(['remote:xieWarehouse', 'slots', 'locale'], ...)` to register the settings page.
- The Client unwraps Typert `{ok, value}` envelopes and throws `error.message` on failure.
- The Host reads local plugin versions asynchronously via `pluginManager.listBundles()` and falls back to scanning `node_modules/@xie/*/package.json` under `profileContext.dir`, recomputing `installed` and `updateAvailable`.

## Source Metadata and Platform Matching

The Host prefers `raw.githubusercontent.com` for root `dsh-warehouse.json`, falls back to the GitHub API, and finally to `package.json` and `README.md`. It combines the runtime platform/architecture, metadata `platforms/architectures/dsh`, and Release `.tgz` asset name scoring to avoid installing incompatible packages. On Android (`process.platform === 'android'`), Linux-targeted JavaScript bundles are accepted as compatible.

## Auto Check

`autoCheckEnabled` defaults to `false`. When enabled, checks are delayed by at least 60 seconds and use an `unref()` timer so startup is not blocked. `allowAutoInstall` defaults to `false` and must be explicitly enabled to install updates automatically.

No GitHub Token is configured; Release notes are returned as raw `body` through the WebUI or `warehouse_release_notes`. Installation and updates go through DSH `pluginManager.installBundle()`; the Host must provide a working pnpm runtime.
