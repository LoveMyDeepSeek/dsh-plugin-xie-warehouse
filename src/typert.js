/** Plain strict Typert contribution: no runtime imports, compatible with typert-loader and Client $mount. */
const PACKAGE = '@xie/xie-warehouse'
const SERVICE = 'xieWarehouse'
const METHODS = ['status', 'listSources', 'addSource', 'removeSource', 'checkNow', 'installOne', 'updateAll', 'getReleaseNotes', 'saveConfig']
const PARAMETERS = {
  status: [],
  listSources: [],
  addSource: ['input'],
  removeSource: ['input'],
  checkNow: ['options'],
  installOne: ['input'],
  updateAll: [],
  getReleaseNotes: ['input'],
  saveConfig: ['patch'],
}

function createCodec() {
  return {
    mode: 'strict',
    typeSymbol: `${PACKAGE}#json`,
    create: () => ({
      parse: value => {
        if (value === undefined || value === null) return value
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
        if (Array.isArray(value)) return value
        if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) return value
        throw new TypeError('expected JSON value')
      },
    }),
    jsonSchema: {},
  }
}

export function createDescriptors() {
  return METHODS.map(method => {
    const codec = createCodec()
    const names = PARAMETERS[method]
    return {
      service: SERVICE,
      invocation: { kind: 'direct' },
      parameters: names.map(name => ({
        name,
        wire: name,
        source: 'json',
        codec,
        strictCodec: codec,
      })),
      result: codec,
      id: `${PACKAGE}#${SERVICE}/${method}`,
      namespace: SERVICE,
      method,
    }
  })
}

export const TYPERT = {
  package: PACKAGE,
  face: 'host',
  schemas: [],
  invocations: createDescriptors(),
  model: {
    services: [{
      description: 'GitHub-source DSH plugin warehouse with platform-aware install and release notes.',
      summary: 'GitHub-source DSH plugin warehouse.',
      tags: [],
      jsDoc: '',
      key: SERVICE,
      exportName: 'XieWarehouse',
      members: METHODS.map(name => ({ kind: 'method', name, signature: `${name}(): unknown` })),
      types: [],
    }],
    events: [],
    objects: [],
  },
}

