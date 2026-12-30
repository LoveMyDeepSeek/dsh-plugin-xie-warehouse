import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { checkMetadataCompatibility, detectRuntime, rankAssets } from './platform.js'
import { requireDshPackage } from './runtime.js'
import { TYPERT } from './typert.js'

const PROTOCOL = requireDshPackage('@deepseek-ai/dsh-typert-protocol')
const REMOTE_METHODS = PROTOCOL.REMOTE_METHOD_DESCRIPTOR || '@deepseek-ai/dsh-typert-protocol/remote-methods'
const REMOTE_METHOD_NAMES = [
  'status', 'listSources', 'addSource', 'removeSource',
  'checkNow', 'installOne', 'updateAll', 'getReleaseNotes', 'saveConfig',
]

const DEFAULT_API_BASE = 'https://api.github.com'
const REGISTRY_REPO = 'LoveMyDeepSeek/dsh-plugin-xie-warehouse'
const REGISTRY_SOURCES_FILE = 'sources.json'
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000
const DEFAULT_AUTO_CHECK_INTERVAL_MS = 60 * 60 * 1000
const DEFAULT_FETCH_TIMEOUT_MS = 15000
const DEFAULT_INSTALL_TIMEOUT_MS = 180000
const MAX_RELEASES = 20
const MAX_RELEASE_NOTES_CHARS = 20000

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+]([0-9A-Za-z.-]+))?$/

export const name = '@xie/xie-warehouse'
export const inject = ['pluginManager', 'configEditor']

const JSON_OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
}

function parseSemver(value) {
  if (typeof value !== 'string') return null
  const match = SEMVER_RE.exec(value.trim())
  if (!match) return null
  const prerelease = match[4] && !match[4].includes('+') ? match[4] : ''
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease,
    raw: value.trim().replace(/^v/, ''),
  }
}

function compareSemver(a, b) {
  if (!a) return b ? -1 : 0
  if (!b) return 1
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1
  }
  if (!a.prerelease && !b.prerelease) return 0
  if (!a.prerelease) return 1
  if (!b.prerelease) return -1
  const left = a.prerelease.split('.')
  const right = b.prerelease.split('.')
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = left[i]
    const y = right[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    const xn = /^\d+$/.test(x) ? Number(x) : null
    const yn = /^\d+$/.test(y) ? Number(y) : null
    if (xn !== null && yn !== null) return xn < yn ? -1 : 1
    if (xn !== null) return -1
    if (yn !== null) return 1
    return x < y ? -1 : 1
  }
  return 0
}

function isNewer(candidate, current) {
  const next = parseSemver(candidate)
  if (!next) return false
  const old = parseSemver(current)
  return compareSemver(next, old) > 0
}

function cleanReason(value, max = 400) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

function errorText(error) {
  if (error && typeof error === 'object') {
    if (typeof error.message === 'string') return error.message
    if (error.rpcError && typeof error.rpcError.message === 'string') return error.rpcError.message
  }
  return String(error)
}

function positiveInt(value, fallback, min = 1, max = 86400000) {
  const num = Number(value)
  return Number.isFinite(num) && num >= min && num <= max ? Math.floor(num) : fallback
}

function parseRepo(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/^git\+/, '')
    .replace(/^git:\/\//i, '')
    .replace(/^ssh:\/\/git@github\.com\//i, '')
    .replace(/^git@github\.com:/i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '')
  const parts = trimmed.split('/')
  if (parts.length !== 2 || !parts[0] || !parts[1] || !/^[A-Za-z0-9_.-]+$/.test(parts[0]) || !/^[A-Za-z0-9_.-]+$/.test(parts[1])) return ''
  return `${parts[0]}/${parts[1]}`
}

function normalizeSources(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const sources = []
  for (const item of raw) {
    const repo = typeof item === 'string' ? parseRepo(item) : parseRepo(item?.repo || item?.url)
    if (!repo || seen.has(repo.toLowerCase())) continue
    seen.add(repo.toLowerCase())
    sources.push({ ...(typeof item === 'object' && item ? item : {}), repo })
  }
  return sources
}

function readConfig(rawConfig) {
  const config = rawConfig && typeof rawConfig === 'object' ? rawConfig : {}
  return {
    sources: [],
    apiBase: typeof config.apiBase === 'string' && config.apiBase.trim() ? config.apiBase.trim().replace(/\/+$/, '') : DEFAULT_API_BASE,
    cacheTtlMs: positiveInt(config.cacheTtlMs, DEFAULT_CACHE_TTL_MS, 1000),
    autoCheckIntervalMs: positiveInt(config.autoCheckIntervalMs, DEFAULT_AUTO_CHECK_INTERVAL_MS, 60000),
    fetchTimeoutMs: positiveInt(config.fetchTimeoutMs, DEFAULT_FETCH_TIMEOUT_MS, 1000),
    installTimeoutMs: positiveInt(config.installTimeoutMs, DEFAULT_INSTALL_TIMEOUT_MS, 10000),
    autoCheckEnabled: config.autoCheckEnabled === true,
    allowAutoInstall: config.allowAutoInstall === true,
    includePrerelease: config.includePrerelease === true,
  }
}

function publicConfig(config) {
  return {
    sources: [],
    apiBase: config.apiBase,
    cacheTtlMs: config.cacheTtlMs,
    autoCheckIntervalMs: config.autoCheckIntervalMs,
    fetchTimeoutMs: config.fetchTimeoutMs,
    installTimeoutMs: config.installTimeoutMs,
    autoCheckEnabled: config.autoCheckEnabled,
    allowAutoInstall: config.allowAutoInstall,
    includePrerelease: config.includePrerelease,
  }
}

function cacheKey(config) {
  return JSON.stringify([
    config.apiBase,
    config.includePrerelease,
  ])
}

async function fetchJson(url, timeoutMs, headers = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': '@xie/xie-warehouse',
        ...headers,
      },
      signal: controller.signal,
    })
    if (!response.ok) {
      if ((response.status === 403 || response.status === 429) && response.headers.get('x-ratelimit-remaining') === '0') {
        throw new Error('GitHub 公共 API 已限流，请稍后手动刷新')
      }
      throw new Error(`HTTP ${response.status} ${response.statusText || ''}`.trim())
    }
    return await response.json()
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error(`请求超时 (${timeoutMs}ms)`)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

async function fetchText(url, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': '@xie/xie-warehouse', 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    })
    if (!response.ok) return ''
    return await response.text()
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
}

function parseManifestJson(text) {
  if (!text) return null
  try { return JSON.parse(text) } catch { return null }
}

function extractFeatures(readme, description) {
  const features = []
  const lines = String(readme || '').split(/\r?\n/)
  let inList = false
  for (const line of lines) {
    const trimmed = line.trim()
    if (/^##\s*(功能|features|特性)/i.test(trimmed)) { inList = true; continue }
    if (inList && /^##\s/.test(trimmed)) break
    if (inList && /^[-*]\s+/.test(trimmed)) {
      const feature = trimmed.replace(/^[-*]\s+/, '').replace(/\*\*/g, '').slice(0, 160)
      if (feature) features.push(feature)
      if (features.length >= 6) break
    }
  }
  if (features.length === 0 && description) features.push(description)
  return features
}

function buildMetadata(repo, infoJson, pkgJson, readme, release) {
  const manifest = infoJson || {}
  const pkg = pkgJson || {}
  const name = typeof manifest.name === 'string' && manifest.name ? manifest.name : typeof pkg.name === 'string' ? pkg.name : repo
  const description = typeof manifest.description === 'string' && manifest.description
    ? manifest.description
    : typeof pkg.description === 'string' ? pkg.description : ''
  const version = typeof manifest.version === 'string' && manifest.version
    ? manifest.version
    : typeof pkg.version === 'string' ? pkg.version : String(release?.tag_name || '').replace(/^v/, '')
  const platforms = manifest.platforms || manifest.os || (Array.isArray(pkg.os) ? pkg.os : undefined)
  const architectures = manifest.architectures || manifest.arch || (Array.isArray(pkg.cpu) ? pkg.cpu : undefined)
  const dsh = manifest.dsh || (typeof pkg.engines?.dsh === 'string' ? pkg.engines.dsh : '')
  const assetPrefix = typeof manifest.assetPrefix === 'string' && manifest.assetPrefix
    ? manifest.assetPrefix
    : name.includes('/') ? `${name.split('/').pop()}-` : `${name.replace(/^@/, '').replace(/\//g, '-')}-`
  return {
    name,
    id: typeof manifest.id === 'string' ? manifest.id : '',
    repo,
    displayName: typeof manifest.displayName === 'string' && manifest.displayName ? manifest.displayName : name,
    description,
    version,
    features: Array.isArray(manifest.features) && manifest.features.length
      ? manifest.features.map(item => String(item).slice(0, 160))
      : extractFeatures(readme, description),
    platforms: Array.isArray(platforms) ? platforms : platforms ? [platforms] : [],
    architectures: Array.isArray(architectures) ? architectures : architectures ? [architectures] : [],
    dsh: typeof dsh === 'string' ? dsh : '',
    assetPrefix,
    source: infoJson ? 'dsh-warehouse.json' : pkgJson ? 'package.json' : 'release',
  }
}

function releaseNotes(release) {
  if (!release) return null
  return {
    tag: typeof release.tag_name === 'string' ? release.tag_name : '',
    title: typeof release.name === 'string' ? release.name : '',
    publishedAt: typeof release.published_at === 'string' ? release.published_at : '',
    body: typeof release.body === 'string' ? release.body.slice(0, MAX_RELEASE_NOTES_CHARS) : '',
    url: typeof release.html_url === 'string' ? release.html_url : '',
  }
}

export function apply(ctx, rawConfig = {}) {
  // Typert Gateway calls the service from a derived Context that does not carry
  // the Host fiber's inject view. Capture the injected services once here.
  const pluginManager = ctx.pluginManager
  const configEditor = ctx.configEditor
  const profileContext = ctx.get('profileContext', false)

  async function readVersions() {
    const versions = new Map()
    const manager = pluginManager
    if (manager && typeof manager.listBundles === 'function') {
      try {
        const listed = await manager.listBundles()
        for (const bundle of Array.isArray(listed) ? listed : []) {
          if (!bundle || typeof bundle.name !== 'string' || bundle.installed === false) continue
          const version = typeof bundle.version === 'string' && bundle.version
            ? bundle.version
            : typeof bundle.installTarget?.version === 'string' ? bundle.installTarget.version : ''
          if (version) versions.set(bundle.name, version)
        }
      } catch {}
    }
    // Fallback: read installed package.json files directly from the active profile.
    const profileDir = profileContext?.dir || process.env.DSH_PROFILE_DIR
    if (profileDir) {
      for (const name of ['@xie/new-session', '@xie/session-chat-bridge', '@xie/xie-warehouse']) {
        try {
          const pkg = JSON.parse(readFileSync(join(profileDir, 'node_modules', name, 'package.json'), 'utf8'))
          if (typeof pkg.name === 'string' && typeof pkg.version === 'string') versions.set(pkg.name, pkg.version)
        } catch {}
      }
    }
    if (profileDir) {
      try {
        const dirs = readdirSync(join(profileDir, 'node_modules', '@xie'), { withFileTypes: true })
        for (const entry of dirs) {
          if (!entry.isDirectory()) continue
          const pkgPath = join(profileDir, 'node_modules', '@xie', entry.name, 'package.json')
          const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
          if (typeof pkg.name === 'string' && typeof pkg.version === 'string') versions.set(pkg.name, pkg.version)
        }
      } catch {}
    }
    try {
      const pkgPath = requireDshPackage('@xie/xie-warehouse/package.json')
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
      if (typeof pkg.version === 'string') versions.set(pkg.name, pkg.version)
    } catch {}
    return versions
  }

  const typert = ctx.get('typert', false)
  if (typert && typeof typert.register === 'function') {
    try {
      ctx.effect(() => typert.register(TYPERT), 'xie-warehouse: typert')
    } catch {}
  }

  let config = readConfig(rawConfig)
  let registrySources = []
  let registryCache = { key: '', expiresAt: 0, sources: [] }
  let registryInflight = null
  let cache = { key: '', expiresAt: 0, snapshot: null }
  let versionsCache = { at: 0, value: new Map() }
  let versionsInflight = null
  let inflight = null
  let timer = null
  let disposed = false
  let lastCheckedAt = ''

  function cacheKeyOf() { return cacheKey(config) }

  async function getVersions(force = false) {
    if (!force && Date.now() - versionsCache.at < 30000) return versionsCache.value
    if (versionsInflight) return versionsInflight
    versionsInflight = readVersions().then(value => {
      versionsCache = { at: Date.now(), value }
      return value
    }).finally(() => { versionsInflight = null })
    return versionsInflight
  }

  function withLocalVersions(snapshot, versions) {
    const items = (snapshot?.items || []).map(item => {
      const localVersion = versions.get(item.name) || ''
      return {
        ...item,
        localVersion,
        installed: Boolean(localVersion),
        updateAvailable: Boolean(item.compatible && item.downloadUrl && localVersion && isNewer(item.remoteVersion, localVersion)),
      }
    })
    return { ...snapshot, items }
  }

  async function getRegistrySources(force = false) {
    const key = `${config.apiBase}|${config.includePrerelease}`
    if (!force && registryCache.key === key && Date.now() < registryCache.expiresAt) {
      registrySources = registryCache.sources
      return registryCache.sources
    }
    if (registryInflight) return registryInflight
    registryInflight = (async () => {
      const rawBase = `https://raw.githubusercontent.com/${REGISTRY_REPO}/main`
      let list = null
      const direct = await fetchText(`${rawBase}/${REGISTRY_SOURCES_FILE}`, config.fetchTimeoutMs).then(parseManifestJson).catch(() => null)
      if (Array.isArray(direct)) list = direct
      else if (direct && Array.isArray(direct.sources)) list = direct.sources
      if (list === null) {
        const api = await fetchJson(`${config.apiBase}/repos/${REGISTRY_REPO}/contents/${REGISTRY_SOURCES_FILE}`, config.fetchTimeoutMs).catch(() => null)
        if (api && typeof api.content === 'string' && api.encoding === 'base64') {
          const decoded = parseManifestJson(Buffer.from(api.content, 'base64').toString('utf8'))
          if (Array.isArray(decoded)) list = decoded
          else if (decoded && Array.isArray(decoded.sources)) list = decoded.sources
        }
      }
      const sources = normalizeSources(Array.isArray(list) ? list : [])
      registrySources = sources
      registryCache = { key, expiresAt: Date.now() + config.cacheTtlMs, sources }
      return sources
    })().finally(() => { registryInflight = null })
    return registryInflight
  }

  function activeSources() {
    return registrySources
  }

  async function saveConfig(patch) {
    if (!patch || typeof patch !== 'object') throw new Error('缺少配置字段')
    if ('sources' in patch) throw new Error('插件源仅从 GitHub 仓库 sources.json 获取，不能写入插件配置')
    const entry = ctx.fiber?.entry
    const editor = configEditor
    if (entry === undefined || !editor || typeof editor.edit !== 'function') {
      throw new Error('当前配置无法保存，请手动编辑 cordis.patch.yml')
    }
    const next = { ...config, sources: [] }
    for (const key of ['apiBase', 'cacheTtlMs', 'autoCheckIntervalMs', 'fetchTimeoutMs', 'installTimeoutMs']) {
      if (patch[key] === undefined) continue
      if (key === 'apiBase') {
        if (typeof patch[key] === 'string' && patch[key].trim()) next.apiBase = patch[key].trim().replace(/\/+$/, '')
      } else {
        next[key] = positiveInt(patch[key], next[key])
      }
    }
    for (const key of ['autoCheckEnabled', 'allowAutoInstall', 'includePrerelease']) {
      if (patch[key] !== undefined) next[key] = patch[key] === true
    }
    await editor.edit(entry, current => ({ ...(current || {}), ...publicConfig(next) }))
    config = readConfig(next)
    cache = { key: '', expiresAt: 0, snapshot: null }
    registryCache = { key: '', expiresAt: 0, sources: [] }
    restartTimer()
    return { saved: true, config: publicConfig(config) }
  }

  async function addSource(input) {
    const repo = parseRepo(input?.repo || input?.url || (typeof input === 'string' ? input : ''))
    if (repo !== REGISTRY_REPO) {
      throw new Error(`只允许添加仓库源 https://github.com/${REGISTRY_REPO}`)
    }
    await getRegistrySources(true)
    await checkNow(true)
    return { saved: true, repo, sources: activeSources() }
  }

  async function removeSource(input) {
    throw new Error('插件源仅由 GitHub 仓库 sources.json 管理，不能在此删除')
  }

  async function inspectSource(source, versions, runtime) {
    const repo = source.repo
    const base = `${config.apiBase}/repos/${repo}`
    try {
      const rawBase = `https://raw.githubusercontent.com/${repo}/main`
      const releasesPromise = fetchJson(`${base}/releases?per_page=${MAX_RELEASES}`, config.fetchTimeoutMs)
      let infoJson = parseManifestJson(await fetchText(`${rawBase}/dsh-warehouse.json`, config.fetchTimeoutMs))
      if (!infoJson) {
        const info = await fetchJson(`${base}/contents/dsh-warehouse.json`, config.fetchTimeoutMs).catch(() => null)
        if (info && typeof info.content === 'string' && info.encoding === 'base64') {
          infoJson = parseManifestJson(Buffer.from(info.content, 'base64').toString('utf8'))
        }
      }
      const releases = await releasesPromise
      const usableReleases = (Array.isArray(releases) ? releases : [])
        .filter(release => release && !release.draft && (!release.prerelease || config.includePrerelease))
      const latest = usableReleases[0] || null
      let pkgJson = null
      let readme = ''
      if (!infoJson) {
        const [pkgText, readmeText] = await Promise.all([
          fetchText(`${rawBase}/package.json`, config.fetchTimeoutMs),
          fetchText(`${rawBase}/README.md`, config.fetchTimeoutMs),
        ])
        pkgJson = parseManifestJson(pkgText)
        readme = readmeText
      }
      const metadata = buildMetadata(repo, infoJson, pkgJson, readme, latest)
      const compat = checkMetadataCompatibility(metadata, runtime)
      const localVersion = versions.get(metadata.name) || ''
      let selected = null
      let rejection = ''
      if (compat.compatible) {
        for (const release of usableReleases) {
          const ranked = rankAssets(release.assets, runtime, metadata)
          if (ranked.best) {
            const version = parseSemver(metadata.version)?.raw || String(release.tag_name || '').replace(/^v/, '')
            if (version) {
              selected = {
                version,
                url: ranked.best.asset.browser_download_url,
                assetName: ranked.best.asset.name,
                score: ranked.best.match.score,
                release: releaseNotes(release),
              }
              break
            }
          } else if (ranked.rejected.length > 0 && !rejection) {
            rejection = ranked.rejected[0].match.reasons.join('；')
          }
        }
      }
      const remoteVersion = selected ? selected.version : (metadata.version || String(latest?.tag_name || '').replace(/^v/, ''))
      const updateAvailable = Boolean(selected && localVersion && isNewer(selected.version, localVersion))
      const compatible = compat.compatible && Boolean(selected)
      const reasons = [...compat.reasons]
      if (!compat.compatible) {
        if (rejection) reasons.push(rejection)
      } else if (!selected) {
        reasons.push(rejection || '没有适配当前平台与架构的 Release .tgz 资产')
      }
      return {
        repo,
        name: metadata.name,
        id: metadata.id,
        displayName: metadata.displayName,
        description: metadata.description,
        features: metadata.features,
        platforms: metadata.platforms,
        architectures: metadata.architectures,
        dsh: metadata.dsh,
        metadataSource: metadata.source,
        localVersion,
        remoteVersion,
        installed: Boolean(localVersion),
        updateAvailable,
        compatible,
        reasons,
        assetName: selected ? selected.assetName : '',
        downloadUrl: selected ? selected.url : '',
        publishedAt: selected ? selected.release.publishedAt : latest?.published_at || '',
        releaseNotes: selected ? selected.release : releaseNotes(latest),
        error: '',
      }
    } catch (error) {
      return {
        repo,
        name: repo,
        displayName: repo,
        description: '',
        features: [],
        platforms: [],
        architectures: [],
        dsh: '',
        metadataSource: '',
        localVersion: versions.get(repo) || '',
        remoteVersion: '',
        installed: false,
        updateAvailable: false,
        compatible: false,
        reasons: [],
        assetName: '',
        downloadUrl: '',
        publishedAt: '',
        releaseNotes: null,
        error: cleanReason(errorText(error)),
      }
    }
  }

  async function checkNow(options = {}) {
    if (disposed) throw new Error('插件已卸载')
    const force = options.force === true
    const key = cacheKeyOf()
    const runtime = detectRuntime()
    const versions = await getVersions(force)
    if (!force && cache.key === key && cache.snapshot && Date.now() < cache.expiresAt) {
      if (!registrySources.length) await getRegistrySources(false)
      return {
        ...withLocalVersions(cache.snapshot, versions),
        fromCache: true,
        runtime,
        config: { ...publicConfig(config), sources: registrySources },
        sources: registrySources,
      }
    }
    if (inflight) return inflight
    inflight = (async () => {
      if (!registrySources.length || force) await getRegistrySources(force)
      const enabled = activeSources().filter(source => source.enabled !== false)
      const items = await Promise.all(enabled.map(source => inspectSource(source, versions, runtime)))
      const snapshot = {
        checkedAt: new Date().toISOString(),
        items,
        runtime,
        config: { ...publicConfig(config), sources: registrySources },
        sources: registrySources,
      }
      cache = { key, expiresAt: Date.now() + config.cacheTtlMs, snapshot }
      lastCheckedAt = snapshot.checkedAt
      return { ...snapshot, fromCache: false }
    })().finally(() => { inflight = null })
    return inflight
  }

  async function installOne(input) {
    if (disposed) throw new Error('插件已卸载')
    const repo = parseRepo(input?.repo || '')
    const name = typeof input?.name === 'string' ? input.name : ''
    const snapshot = await checkNow({ force: false })
    const item = snapshot.items.find(entry =>
      (repo && entry.repo.toLowerCase() === repo.toLowerCase()) || (name && entry.name === name))
    if (!item) throw new Error('源中未找到该插件，请先刷新检查')
    if (item.error) throw new Error(item.error)
    if (!item.compatible) throw new Error(item.reasons.join('；') || '当前平台或架构不兼容')
    if (!item.downloadUrl) throw new Error('没有可安装的 Release .tgz 资产')
    const versions = await getVersions(true)
    const local = versions.get(item.name) || ''
    if (local && item.remoteVersion && !isNewer(item.remoteVersion, local) && input?.force !== true) {
      return { name: item.name, status: 'up-to-date', version: local }
    }
    const active = pluginManager
    if (!active || typeof active.installBundle !== 'function') throw new Error('pluginManager 不可用')
    const controller = new AbortController()
    let timedOut = false
    const timeout = setTimeout(() => { timedOut = true; controller.abort() }, config.installTimeoutMs)
    const requestId = `warehouse-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    try {
      const result = await active.installBundle(item.downloadUrl, { enabled: true, requestId })
      const error = result?.error
      if (error && error.code !== 'already-installed') throw new Error(cleanReason(error.diagnostic || error.code || '安装失败'))
      if (result && (result.application === 'failed' || result.application === 'cancelled')) {
        throw new Error(cleanReason(result.error?.diagnostic || `安装${result.application}`))
      }
      versionsCache = { at: 0, value: new Map() }
      cache = { key: '', expiresAt: 0, snapshot: null }
      return {
        name: item.name,
        status: 'installed',
        version: (await getVersions(true)).get(item.name) || item.remoteVersion || '',
        application: result?.application || 'applied',
        restartRequired: result?.application === 'restart-required',
        warnings: Array.isArray(result?.warnings) ? result.warnings.map(item => cleanReason(item)) : [],
      }
    } catch (error) {
      if (timedOut) {
        try { await active.cancelInstall(requestId) } catch {}
        throw new Error(`安装超时 (${config.installTimeoutMs}ms)`)
      }
      throw new Error(cleanReason(errorText(error)))
    } finally {
      clearTimeout(timeout)
    }
  }

  async function updateAll() {
    const snapshot = await checkNow({ force: true })
    const results = []
    for (const item of snapshot.items) {
      if (!item.compatible || !item.updateAvailable || !item.downloadUrl) continue
      try {
        results.push(await installOne({ repo: item.repo, name: item.name }))
      } catch (error) {
        results.push({ name: item.name, status: 'failed', error: cleanReason(errorText(error)) })
      }
    }
    return { results, items: (await checkNow({ force: true })).items }
  }

  async function getReleaseNotes(input) {
    const repo = parseRepo(input?.repo || '')
    if (!repo) throw new Error('请输入有效的 GitHub 仓库地址')
    const releases = await fetchJson(`${config.apiBase}/repos/${repo}/releases?per_page=${MAX_RELEASES}`, config.fetchTimeoutMs)
    const list = (Array.isArray(releases) ? releases : [])
      .filter(release => release && !release.draft && (!release.prerelease || config.includePrerelease))
      .slice(0, 5)
      .map(releaseNotes)
    return { repo, releases: list }
  }

  async function runAutoCycle() {
    if (disposed || !config.autoCheckEnabled) return
    try {
      const snapshot = await checkNow({ force: true })
      if (!config.autoCheckEnabled || disposed || !config.allowAutoInstall) return
      for (const item of snapshot.items) {
        if (disposed || !config.autoCheckEnabled || !config.allowAutoInstall) break
        if (!item.compatible || !item.updateAvailable || !item.downloadUrl) continue
        try {
          await installOne({ repo: item.repo, name: item.name })
        } catch {}
      }
    } catch {}
  }

  let bootTimer = null
  function restartTimer() {
    if (timer) { clearInterval(timer); timer = null }
    if (bootTimer) { clearTimeout(bootTimer); bootTimer = null }
    if (config.autoCheckEnabled) {
      bootTimer = setTimeout(() => {
        bootTimer = null
        if (!disposed && config.autoCheckEnabled) {
          void runAutoCycle()
          timer = setInterval(() => { void runAutoCycle() }, config.autoCheckIntervalMs)
          timer.unref?.()
        }
      }, Math.max(60000, config.autoCheckIntervalMs))
      bootTimer.unref?.()
    }
  }

  restartTimer()

  const { defineTool } = requireDshPackage('@deepseek-ai/dsh-tools')
  const tools = [
    defineTool({
      name: 'warehouse_status',
      description: 'Read cached GitHub source status, sources, runtime platform/architecture and auto-check settings.',
      parameters: {},
      output: JSON_OUTPUT,
      execute: async () => status(),
    }),
    defineTool({
      name: 'warehouse_check',
      description: 'Refresh GitHub sources, read software metadata and Release notes, and compare platform/architecture compatibility.',
      parameters: { force: { type: 'boolean', description: 'Bypass Host cache' } },
      output: JSON_OUTPUT,
      execute: async args => checkNow({ force: args?.force === true }),
    }),
    defineTool({
      name: 'warehouse_add_source',
      description: 'Add a GitHub repository source, such as https://github.com/owner/repo.',
      parameters: { repo: { type: 'string', description: 'GitHub owner/repo or URL' } },
      output: JSON_OUTPUT,
      execute: async args => addSource({ repo: args?.repo }),
    }),
    defineTool({
      name: 'warehouse_remove_source',
      description: 'Remove a GitHub repository source.',
      parameters: { repo: { type: 'string', description: 'GitHub owner/repo or URL' } },
      output: JSON_OUTPUT,
      execute: async args => removeSource({ repo: args?.repo }),
    }),
    defineTool({
      name: 'warehouse_install',
      description: 'Install or update one compatible plugin from its GitHub source.',
      parameters: {
        repo: { type: 'string', description: 'GitHub owner/repo' },
        name: { type: 'string', description: 'Optional package name' },
      },
      output: JSON_OUTPUT,
      execute: async args => installOne({ repo: args?.repo, name: args?.name }),
    }),
    defineTool({
      name: 'warehouse_update_all',
      description: 'Install all compatible updates from configured GitHub sources.',
      parameters: {},
      output: JSON_OUTPUT,
      execute: async () => updateAll(),
    }),
    defineTool({
      name: 'warehouse_release_notes',
      description: 'Read recent GitHub Release notes for one configured repository.',
      parameters: { repo: { type: 'string', description: 'GitHub owner/repo' } },
      output: JSON_OUTPUT,
      execute: async args => getReleaseNotes({ repo: args?.repo }),
    }),
  ]
  ctx.inject(['tools'], toolsCtx => ctx.effect(() => {
    const disposers = tools.map(tool => toolsCtx.tools.register(tool))
    return () => { for (const dispose of disposers) dispose() }
  }, 'xie-warehouse: tools'))

  ctx.on('dispose', () => {
    disposed = true
    if (timer) clearInterval(timer)
    if (bootTimer) clearTimeout(bootTimer)
    timer = null
    bootTimer = null
  })

  class XieWarehouseService {
    async status() {
      if (!cache.snapshot || !registrySources.length) {
        await checkNow(false).catch(() => {})
      }
      const versions = await getVersions(false)
      const base = cache.snapshot
        ? withLocalVersions(cache.snapshot, versions)
        : { items: [], checkedAt: lastCheckedAt }
      return {
        checkedAt: lastCheckedAt,
        items: base.items,
        runtime: detectRuntime(),
        config: { ...publicConfig(config), sources: registrySources },
        sources: registrySources,
        busy: Boolean(inflight),
      }
    }
    listSources() { return activeSources() }
    addSource(input) { return addSource(input) }
    removeSource(input) { return removeSource(input) }
    checkNow(options) { return checkNow(options) }
    installOne(input) { return installOne(input) }
    updateAll() { return updateAll() }
    getReleaseNotes(input) { return getReleaseNotes(input) }
    saveConfig(patch) { return saveConfig(patch) }
  }
  Object.defineProperty(XieWarehouseService.prototype, REMOTE_METHODS, {
    configurable: true,
    value: Object.freeze({
      version: 1,
      methods: Object.freeze(REMOTE_METHOD_NAMES.map(method => Object.freeze({
        method,
        invocation: Object.freeze({ kind: 'direct' }),
      }))),
    }),
  })

  const service = new XieWarehouseService()
  service.typertRemote = PROTOCOL.bindTypertRemote(service, 'xieWarehouse')
  ctx.effect(() => ctx.provide('xieWarehouse', service), 'xie-warehouse: service')
  return service
}
