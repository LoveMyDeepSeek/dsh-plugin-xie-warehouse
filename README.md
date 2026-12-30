# @xie/xie-warehouse — Xie Plugin Warehouse v1.0.1

Install and update DSH plugins from GitHub sources, inspect software metadata, platform/architecture compatibility, and GitHub Release notes. The WebUI appears only on this plugin's own settings page (**Plugins → Xie Plugin Warehouse**), with no sidebar entry and no changes to other plugin pages. No GitHub Token is required.

## Installation

Add the absolute path of `dist/xie-xie-warehouse-1.0.1.tgz` in **Plugins → Add Plugin**, enable it, then open **Plugins → Xie Plugin Warehouse** to use the settings page.

Agent tools are also available:

- `warehouse_status`: cached snapshot, sources, runtime, local plugin versions, and auto-check settings
- `warehouse_check`: cached or forced refresh, returning software metadata, compatibility, remote versions, and Release summaries
- `warehouse_add_source` / `warehouse_remove_source`: add or remove GitHub sources
- `warehouse_install`: install or update one compatible plugin
- `warehouse_update_all`: update all compatible plugins
- `warehouse_release_notes`: read recent Release notes for a source

Default sources: new-session, session-chat-bridge, and xie-warehouse.

## WebUI

- Opening the settings page loads the Host cached snapshot immediately; if no cache exists, it runs one check automatically. No manual refresh is required on every open.
- Displays local version, remote version, platform/architecture compatibility, update availability, and Release notes.
- Add or remove GitHub sources and save settings for auto-check, auto-install, prerelease inclusion, and cache interval.
- Install, update, and update-all actions show button status and success/failure notices directly on the page.

## Source Metadata

A source repository should place `dsh-warehouse.json` at its root with fields such as `name`, `id`, `version`, `displayName`, `description`, `features`, `platforms`, `architectures`, `dsh`, and `assetPrefix`. The Host reads raw GitHub content first, falls back to the GitHub API, then to `package.json` / `README.md`.

## Configuration

`sources`, `apiBase`, `cacheTtlMs`, `autoCheckIntervalMs`, `fetchTimeoutMs`, `installTimeoutMs`, `autoCheckEnabled`, `allowAutoInstall`, `includePrerelease`. There is no Token field.

## Platform and Runtime

- Metadata and Release assets match `win32`, `darwin`, `linux` (and Android accepts Linux-targeted JavaScript bundles) and `x64`, `arm64`.
- Installation and updates go through DSH's official `pluginManager.installBundle()`; the Host must provide a working pnpm runtime.
