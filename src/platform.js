/** Multi-source platform and architecture matching for DSH plugin releases. */

const PLATFORM_ALIASES = {
  win32: ['win32', 'windows', 'win', 'win64', 'windows-x64', 'windows-amd64', 'win-x64', 'win-amd64', 'win-arm64', 'windows-arm64'],
  darwin: ['darwin', 'macos', 'mac', 'osx', 'macosx', 'darwin-arm64', 'darwin-x64', 'mac-arm64', 'mac-x64'],
  linux: ['linux', 'linux-x64', 'linux-amd64', 'linux-arm64', 'linux-aarch64', 'linux-gnu', 'linux-musl'],
  android: ['android', 'android-arm64', 'android-x64', 'android-aarch64', 'android-x86_64'],
}

/** Node reports process.platform === 'android' on Android; Android accepts Linux-targeted JS bundles. */
const RUNTIME_PLATFORM_FAMILIES = {
  android: ['android', 'linux'],
}

const ARCH_ALIASES = {
  x64: ['x64', 'amd64', 'x86_64', 'x86-64', 'win64'],
  arm64: ['arm64', 'aarch64', 'armv8', 'armv8l'],
  x86: ['x86', 'ia32', 'i386', 'i686'],
}

const UNIVERSAL_TOKENS = ['universal', 'noarch', 'any', 'all', 'anyarch', 'fat']

export function detectRuntime(env = process.env) {
  const platform = env.DSH_WAREHOUSE_PLATFORM || process.platform
  const arch = env.DSH_WAREHOUSE_ARCH || process.arch
  let libc = 'unknown'
  if (platform === 'linux') {
    try {
      const report = process.report?.getReport?.()
      const glibc = report?.header?.glibcVersionRuntime
      libc = glibc ? 'glibc' : 'musl-or-unknown'
    } catch {}
  }
  return { platform, arch, libc, node: process.version }
}

function splitTokens(name) {
  return String(name || '')
    .toLowerCase()
    .split(/[^a-z0-9_.-]+|[._-]+/)
    .filter(Boolean)
}

function includesAlias(tokens, aliases) {
  return tokens.some(token => aliases.includes(token))
}

function scoreTokenMatch(tokens, aliases) {
  let score = 0
  for (const token of tokens) {
    if (aliases.includes(token)) score += token.length >= 6 ? 3 : 2
  }
  return score
}

export function parseAssetTarget(name) {
  const tokens = splitTokens(name)
  const platforms = []
  for (const [key, aliases] of Object.entries(PLATFORM_ALIASES)) {
    if (includesAlias(tokens, aliases)) platforms.push(key)
  }
  const arches = []
  for (const [key, aliases] of Object.entries(ARCH_ALIASES)) {
    if (includesAlias(tokens, aliases)) arches.push(key)
  }
  const universal = includesAlias(tokens, UNIVERSAL_TOKENS)
  return { tokens, platforms, arches, universal }
}

function normalizeList(value) {
  if (value === undefined || value === null || value === '') return []
  const list = Array.isArray(value) ? value : String(value).split(/[\s,]+/)
  return list.map(item => String(item || '').trim().toLowerCase()).filter(Boolean)
}

function runtimePlatforms(actual) {
  return RUNTIME_PLATFORM_FAMILIES[actual] || [actual]
}

function matchAliases(expected, actual, aliases) {
  const normalized = expected.map(item => aliases[item] || [item]).flat()
  return runtimePlatforms(actual).some(platform => normalized.includes(platform))
}

export function checkMetadataCompatibility(metadata, runtime = detectRuntime()) {
  const platforms = normalizeList(metadata?.platforms || metadata?.os)
  const architectures = normalizeList(metadata?.architectures || metadata?.arch || metadata?.cpu)
  const reasons = []
  if (platforms.length > 0 && !matchAliases(platforms, runtime.platform, PLATFORM_ALIASES)) {
    reasons.push(`平台不匹配：要求 ${platforms.join('/')}，当前 ${runtime.platform}`)
  }
  if (architectures.length > 0 && !matchAliases(architectures, runtime.arch, ARCH_ALIASES)) {
    reasons.push(`架构不匹配：要求 ${architectures.join('/')}，当前 ${runtime.arch}`)
  }
  return {
    compatible: reasons.length === 0,
    reasons,
    expectedPlatforms: platforms,
    expectedArchitectures: architectures,
    runtime,
  }
}

export function scoreAsset(assetName, runtime = detectRuntime(), metadata = {}) {
  const target = parseAssetTarget(assetName)
  const allowedPlatforms = normalizeList(metadata.platforms || metadata.os)
  const allowedArches = normalizeList(metadata.architectures || metadata.arch || metadata.cpu)
  const reasons = []

  let platformScore = 0
  if (target.platforms.length > 0) {
    const runtimePlatformsForAsset = runtimePlatforms(runtime.platform)
    const matchedRuntimePlatform = runtimePlatformsForAsset.find(platform => target.platforms.includes(platform))
    if (!matchedRuntimePlatform) {
      reasons.push(`资产平台 ${target.platforms.join('/')} 与当前 ${runtime.platform} 不匹配`)
    } else {
      platformScore = 10 - target.platforms.length + scoreTokenMatch(target.tokens, PLATFORM_ALIASES[matchedRuntimePlatform] || [])
    }
  } else if (allowedPlatforms.length > 0) {
    if (!matchAliases(allowedPlatforms, runtime.platform, PLATFORM_ALIASES)) {
      reasons.push(`元数据平台 ${allowedPlatforms.join('/')} 与当前 ${runtime.platform} 不匹配`)
    } else {
      platformScore = 3
    }
  } else {
    platformScore = 1
  }

  let archScore = 0
  if (target.arches.length > 0) {
    if (!target.arches.includes(runtime.arch)) {
      if (!(target.universal && target.arches.includes('x64') && runtime.arch === 'arm64')) {
        reasons.push(`资产架构 ${target.arches.join('/')} 与当前 ${runtime.arch} 不匹配`)
      } else {
        archScore = 3
      }
    } else {
      archScore = 8 + scoreTokenMatch(target.tokens, ARCH_ALIASES[runtime.arch])
    }
  } else if (target.universal) {
    archScore = 6
  } else if (allowedArches.length > 0) {
    if (!matchAliases(allowedArches, runtime.arch, ARCH_ALIASES)) {
      reasons.push(`元数据架构 ${allowedArches.join('/')} 与当前 ${runtime.arch} 不匹配`)
    } else {
      archScore = 3
    }
  } else {
    archScore = 1
  }

  const score = platformScore + archScore + (target.universal ? 2 : 0)
  return {
    assetName,
    compatible: reasons.length === 0,
    reasons,
    score,
    platforms: target.platforms,
    architectures: target.arches,
    universal: target.universal,
  }
}

export function rankAssets(assets, runtime = detectRuntime(), metadata = {}) {
  const results = (Array.isArray(assets) ? assets : [])
    .filter(asset => asset && typeof asset.name === 'string' && asset.name.endsWith('.tgz')
      && typeof asset.browser_download_url === 'string' && /^https:\/\//.test(asset.browser_download_url))
    .map(asset => ({ asset, match: scoreAsset(asset.name, runtime, metadata) }))
  const compatible = results.filter(item => item.match.compatible)
  compatible.sort((a, b) => b.match.score - a.match.score || a.asset.name.localeCompare(b.asset.name))
  return {
    best: compatible[0] || null,
    compatible,
    rejected: results.filter(item => !item.match.compatible),
  }
}
