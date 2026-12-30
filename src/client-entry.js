window.__ModuleLoader__.load({
  id: '@xie/xie-warehouse',
  factory(require) {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const { apply } = require('@xie/xie-warehouse/client-app')
    const { TYPERT } = require('@xie/xie-warehouse/typert')
    return {
      inject: ['slots', 'locale', 'remote'],
      async apply(ctx) {
        return await apply(ctx, require, TYPERT.invocations)
      },
    }
  },
})
