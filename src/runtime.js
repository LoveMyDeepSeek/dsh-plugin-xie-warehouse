import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

function candidateAnchors() {
  const anchors = []
  if (process.env.DSH_INSTALL_DIR) {
    anchors.push(join(process.env.DSH_INSTALL_DIR, '@deepseek-ai/dsh-tools/package.json'))
    anchors.push(join(process.env.DSH_INSTALL_DIR, '../@deepseek-ai/dsh-tools/package.json'))
  }
  if (process.resourcesPath) {
    anchors.push(join(process.resourcesPath, 'app.asar/dsh/node_modules/@deepseek-ai/dsh-tools/package.json'))
  }
  const execPath = process.execPath || ''
  if (execPath.includes('resources')) {
    const resources = execPath.slice(0, execPath.indexOf('resources') + 'resources'.length).replace(/\\/g, '/')
    anchors.push(join(resources, 'app.asar/dsh/node_modules/@deepseek-ai/dsh-tools/package.json'))
  }
  anchors.push('C:/Users/Mr.Xie/AppData/Local/Programs/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-tools/package.json')
  return anchors
}

export function requireDshPackage(name) {
  try {
    return createRequire(import.meta.url)(name)
  } catch {
    for (const anchor of candidateAnchors()) {
      if (anchor && existsSync(anchor)) return createRequire(anchor)(name)
    }
    throw new Error(`cannot resolve DSH package ${name}; set DSH_INSTALL_DIR or run inside DSH`)
  }
}
