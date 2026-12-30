export async function apply(ctx, require, descriptors) {
  const React = require('react')
  const h = React.createElement
  const useState = React.useState
  const useEffect = React.useEffect
  const useCallback = React.useCallback
  const useRef = React.useRef

  const NS = 'xieWarehouse'
  const SERVICE = 'xieWarehouse'
  const PACKAGE = '@xie/xie-warehouse'

  const zh = {
    'title': 'Xie 插件仓库',
    'subtitle': '从 GitHub 仓库清单读取插件源，查看软件信息、平台兼容性与更新日志，安装或更新 DSH 插件。',
    'sources': 'GitHub 源',
    'addSource': '绑定仓库',
    'sourcePlaceholder': 'https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse',
    'remove': '删除',
    'refresh': '刷新检查',
    'refreshing': '正在检查…',
    'updateAll': '全部更新',
    'install': '安装',
    'update': '更新',
    'installing': '安装中…',
    'upToDate': '已是最新',
    'notInstalled': '未安装',
    'compatible': '兼容',
    'incompatible': '不兼容',
    'localVersion': '本地',
    'remoteVersion': '远端',
    'platform': '平台',
    'arch': '架构',
    'dsh': 'DSH',
    'features': '功能',
    'notes': '更新日志',
    'openRelease': '打开 Release',
    'noNotes': '该 Release 没有更新日志',
    'runtime': '当前环境',
    'cacheNote': '结果缓存于 Host；“刷新检查”强制重新读取。',
    'autoCheck': '定时自动检查',
    'autoInstall': '自动安装兼容更新',
    'autoInterval': '检查间隔（分钟）',
    'settings': '源设置',
    'save': '保存设置',
    'saving': '保存中…',
    'saved': '设置已保存',
    'saveFailed': '保存失败',
    'checkFailed': '检查失败',
    'installFailed': '安装失败',
    'installedOk': '已安装/更新到 {version}',
    'restartRequired': '重启 DSH 后生效',
    'checkedAt': '上次检查：{time}',
    'empty': '仓库清单为空，请在 https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse 的 sources.json 中配置源。',
    'noCompatible': '没有适配当前环境的资产',
    'metadataSource': '信息来源',
  }
  const en = {
    'title': 'Xie Plugin Warehouse',
    'subtitle': 'Read the source list from the GitHub registry repository, inspect software metadata and compatibility, read release notes, and install or update DSH plugins.',
    'sources': 'GitHub sources',
    'addSource': 'Bind repository',
    'sourcePlaceholder': 'https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse',
    'remove': 'Remove',
    'refresh': 'Check now',
    'refreshing': 'Checking…',
    'updateAll': 'Update all',
    'install': 'Install',
    'update': 'Update',
    'installing': 'Installing…',
    'upToDate': 'Up to date',
    'notInstalled': 'Not installed',
    'compatible': 'Compatible',
    'incompatible': 'Incompatible',
    'localVersion': 'Local',
    'remoteVersion': 'Remote',
    'platform': 'Platform',
    'arch': 'Arch',
    'dsh': 'DSH',
    'features': 'Features',
    'notes': 'Release notes',
    'openRelease': 'Open Release',
    'noNotes': 'No release notes for this Release',
    'runtime': 'Runtime',
    'cacheNote': 'Cached on Host; Check now forces a fresh read.',
    'autoCheck': 'Check automatically',
    'autoInstall': 'Install compatible updates automatically',
    'autoInterval': 'Check interval (minutes)',
    'settings': 'Source settings',
    'save': 'Save settings',
    'saving': 'Saving…',
    'saved': 'Settings saved',
    'saveFailed': 'Failed to save settings',
    'checkFailed': 'Check failed',
    'installFailed': 'Install failed',
    'installedOk': 'Installed/updated to {version}',
    'restartRequired': 'Restart DSH to activate',
    'checkedAt': 'Last check: {time}',
    'empty': 'Registry is empty. Configure sources.json in https://github.com/LoveMyDeepSeek/dsh-plugin-xie-warehouse.',
    'noCompatible': 'No asset matches this runtime',
    'metadataSource': 'Metadata from',
  }

  function createStylesheet() {
    const style = document.createElement('style')
    style.setAttribute('data-xie-warehouse', 'true')
    style.textContent = `
.xie-wh-root { width: 100%; box-sizing: border-box; padding: 14px 16px 18px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.xie-wh-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
.xie-wh-title { margin: 0; font-size: 17px; font-weight: 600; }
.xie-wh-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.xie-wh-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.xie-wh-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 30px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 500; cursor: pointer; }
.xie-wh-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
.xie-wh-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.xie-wh-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.xie-wh-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.xie-wh-notice { margin: 0 0 10px; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); font-size: 12px; }
.xie-wh-notice-error { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.xie-wh-notice-success { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); }
.xie-wh-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); margin-bottom: 10px; overflow: hidden; }
.xie-wh-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 11px 13px; flex-wrap: wrap; }
.xie-wh-name { font-size: 13px; font-weight: 600; word-break: break-all; }
.xie-wh-meta { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; word-break: break-word; }
.xie-wh-pill { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 11px; border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); margin-right: 6px; }
.xie-wh-pill-ok { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
.xie-wh-pill-err { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.xie-wh-pill-update { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.xie-wh-detail { border-top: 1px solid var(--dsw-alias-border-l1); padding: 10px 13px; font-size: 12px; }
.xie-wh-features { margin: 4px 0 0; padding-left: 18px; }
.xie-wh-reasons { margin: 4px 0 0; color: var(--dsw-alias-state-error-primary); }
.xie-wh-notes { margin: 8px 0 0; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); white-space: pre-wrap; word-break: break-word; font-size: 11px; max-height: 260px; overflow: auto; }
.xie-wh-link { color: var(--dsw-alias-brand-primary); text-decoration: underline; font-size: 11px; }
.xie-wh-settings { border-top: 1px solid var(--dsw-alias-border-l1); padding: 12px 13px; background: var(--dsw-alias-bg-layer-2); }
.xie-wh-input { width: 100%; box-sizing: border-box; min-height: 30px; padding: 4px 8px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 12px; }
.xie-wh-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 10px; }
.xie-wh-toggle { display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; margin-bottom: 8px; }
.xie-wh-source-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 0; font-size: 12px; }
.xie-wh-status { color: var(--dsw-alias-label-secondary); font-size: 11px; margin-top: 10px; }
`
    return style
  }

  function renderNotes(note, t) {
    if (!note) return null
    return h('div', { className: 'xie-wh-notes' },
      h('div', { style: { fontWeight: 600 } }, `${note.tag || ''}${note.title ? ' · ' + note.title : ''}${note.publishedAt ? ' · ' + note.publishedAt.slice(0, 10) : ''}`),
      note.body ? h('div', { style: { marginTop: 6, whiteSpace: 'pre-wrap' } }, note.body.slice(0, 4000)) : h('div', null, t('noNotes')),
      note.url ? h('a', { className: 'xie-wh-link', href: note.url, target: '_blank', rel: 'noopener noreferrer', style: { display: 'inline-block', marginTop: 6 } }, t('openRelease')) : null
    )
  }

  function WarehouseConfig({ view, service }) {
    const [snapshot, setSnapshot] = useState(null)
    const [busy, setBusy] = useState(false)
    const [busyKey, setBusyKey] = useState('')
    const [notice, setNotice] = useState(null)
    const [showSettings, setShowSettings] = useState(false)
    const [sourceDraft, setSourceDraft] = useState('')
    const [settingsDraft, setSettingsDraft] = useState({})
    const [saving, setSaving] = useState(false)
    const [openNotes, setOpenNotes] = useState({})
    const mounted = useRef(true)

    useEffect(() => {
      mounted.current = true
      const style = createStylesheet()
      document.head.appendChild(style)
      return () => { mounted.current = false; style.remove() }
    }, [])

    const call = useCallback(async (method, ...args) => {
      if (!service || typeof service[method] !== 'function') throw new Error(`Remote ${SERVICE}.${method} 不可用`)
      const result = await service[method](...args)
      if (result && typeof result === 'object' && 'ok' in result) {
        if (!result.ok) {
          const error = result.error
          throw new Error(error?.message || error?.code || String(error || `${method} 失败`))
        }
        return result.value
      }
      return result
    }, [service])

    const syncSettings = useCallback(config => {
      if (!config) return
      setSettingsDraft({
        autoCheckEnabled: config.autoCheckEnabled === true,
        allowAutoInstall: config.allowAutoInstall === true,
        includePrerelease: config.includePrerelease === true,
        autoCheckIntervalMs: config.autoCheckIntervalMs || 3600000,
        cacheTtlMs: config.cacheTtlMs || 600000,
      })
    }, [])

    const doCheck = useCallback(async (force, silent = false) => {
      if (busy) return
      setBusy(true)
      setBusyKey('check')
      if (!silent) setNotice(null)
      try {
        const result = await call('checkNow', { force: Boolean(force) })
        if (!mounted.current) return
        setSnapshot(result)
        syncSettings(result.config)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('checkFailed')}: ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) { setBusy(false); setBusyKey('') }
      }
    }, [busy, call, syncSettings, t])

    const bootPromise = useRef(null)
    useEffect(() => {
      let active = true
      if (!bootPromise.current) {
        bootPromise.current = call('status').catch(() => null)
      }
      bootPromise.current.then(status => {
        if (!active || !mounted.current || !status) return
        if (Array.isArray(status.items) && status.items.length) {
          setSnapshot({ ...status, config: status.config || {}, sources: status.sources || [] })
          syncSettings(status.config)
        }
      })
      return () => { active = false }
    }, [call, syncSettings])


    const doAddSource = useCallback(async () => {
      if (!sourceDraft.trim()) return
      setSaving(true)
      setNotice(null)
      try {
        await call('addSource', { repo: sourceDraft.trim() })
        if (!mounted.current) return
        setSourceDraft('')
        setNotice({ kind: 'success', text: t('saved') })
        await doCheck(true, true)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('saveFailed')}: ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) setSaving(false)
      }
    }, [call, doCheck, sourceDraft, t])

    const doRemoveSource = useCallback(async repo => {
      setSaving(true)
      setNotice(null)
      try {
        await call('removeSource', { repo })
        if (!mounted.current) return
        setNotice({ kind: 'success', text: t('saved') })
        await doCheck(true, true)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('saveFailed')}: ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) setSaving(false)
      }
    }, [call, doCheck, t])

    const doSaveSettings = useCallback(async () => {
      setSaving(true)
      setNotice(null)
      try {
        await call('saveConfig', {
          autoCheckEnabled: Boolean(settingsDraft.autoCheckEnabled),
          allowAutoInstall: Boolean(settingsDraft.allowAutoInstall),
          includePrerelease: Boolean(settingsDraft.includePrerelease),
          autoCheckIntervalMs: Math.max(1, Math.round(Number(settingsDraft.autoCheckIntervalMs) / 60)) * 60000,
          cacheTtlMs: Math.max(1000, Number(settingsDraft.cacheTtlMs)),
        })
        if (!mounted.current) return
        setNotice({ kind: 'success', text: t('saved') })
        await doCheck(true, true)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('saveFailed')}: ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) setSaving(false)
      }
    }, [call, doCheck, settingsDraft, t])

    const doInstall = useCallback(async item => {
      setBusy(true)
      setBusyKey(item.repo)
      setNotice(null)
      try {
        const result = await call('installOne', { repo: item.repo, name: item.name })
        if (!mounted.current) return
        if (result.status === 'installed') {
          setNotice({
            kind: 'success',
            text: `${t('installedOk', { version: result.version })}${result.restartRequired ? ' · ' + t('restartRequired') : ''}`,
          })
        }
        await doCheck(true, true)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('installFailed')} (${item.name}): ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) { setBusy(false); setBusyKey('') }
      }
    }, [call, doCheck, t])

    const doUpdateAll = useCallback(async () => {
      setBusy(true)
      setBusyKey('all')
      setNotice(null)
      try {
        const result = await call('updateAll')
        if (!mounted.current) return
        const failed = (result.results || []).filter(item => item.status === 'failed')
        setNotice(failed.length
          ? { kind: 'error', text: `${t('installFailed')}: ${failed.map(item => `${item.name} (${item.error})`).join('；')}` }
          : { kind: 'success', text: `${(result.results || []).length} updated` })
        await doCheck(true, true)
      } catch (error) {
        if (!mounted.current) return
        setNotice({ kind: 'error', text: `${t('installFailed')}: ${error?.message || String(error)}` })
      } finally {
        if (mounted.current) { setBusy(false); setBusyKey('') }
      }
    }, [call, doCheck, t])

    if (view === 'summary') return t('title')

    const items = snapshot?.items || []
    const sources = snapshot?.sources || []
    const runtime = snapshot?.runtime || {}
    const pending = items.filter(item => item.compatible && item.updateAvailable && item.downloadUrl).length

    return h('div', { className: 'xie-wh-root' },
      h('div', { className: 'xie-wh-head' },
        h('div', null,
          h('h2', { className: 'xie-wh-title' }, t('title')),
          h('p', { className: 'xie-wh-subtitle' }, t('subtitle'))
        ),
        h('div', { className: 'xie-wh-actions' },
          h('button', {
            type: 'button',
            className: 'xie-wh-btn xie-wh-btn-primary',
            disabled: busy,
            onClick: () => void doCheck(true),
          }, busy && busyKey === 'check' ? t('refreshing') : t('refresh')),
          h('button', {
            type: 'button',
            className: 'xie-wh-btn',
            disabled: busy || pending === 0,
            onClick: () => void doUpdateAll(),
          }, t('updateAll')),
          h('button', {
            type: 'button',
            className: 'xie-wh-btn',
            onClick: () => setShowSettings(value => !value),
          }, t('settings'))
        )
      ),
      notice ? h('div', { className: `xie-wh-notice xie-wh-notice-${notice.kind}`, role: 'status' }, notice.text) : null,
      showSettings ? h('div', { className: 'xie-wh-card' },
        h('div', { className: 'xie-wh-settings' },
          h('div', { className: 'xie-wh-field' },
            t('addSource'),
            h('div', { className: 'xie-wh-actions' },
              h('input', {
                className: 'xie-wh-input',
                style: { flex: '1 1 260px' },
                placeholder: t('sourcePlaceholder'),
                value: sourceDraft,
                onChange: event => setSourceDraft(event.target.value),
              }),
              h('button', {
                type: 'button',
                className: 'xie-wh-btn xie-wh-btn-primary',
                disabled: saving || !sourceDraft.trim(),
                onClick: () => void doAddSource(),
              }, t('addSource'))
            )
          ),
          sources.map(source => h('div', { className: 'xie-wh-source-row', key: source.repo },
            h('span', null, source.repo)
          )),
          h('label', { className: 'xie-wh-toggle' },
            h('input', {
              type: 'checkbox',
              role: 'switch',
              'aria-checked': Boolean(settingsDraft.autoCheckEnabled),
              checked: Boolean(settingsDraft.autoCheckEnabled),
              onChange: event => setSettingsDraft(prev => ({ ...prev, autoCheckEnabled: event.target.checked })),
            }),
            t('autoCheck')
          ),
          h('label', { className: 'xie-wh-toggle' },
            h('input', {
              type: 'checkbox',
              role: 'switch',
              'aria-checked': Boolean(settingsDraft.allowAutoInstall),
              checked: Boolean(settingsDraft.allowAutoInstall),
              onChange: event => setSettingsDraft(prev => ({ ...prev, allowAutoInstall: event.target.checked })),
            }),
            t('autoInstall')
          ),
          h('label', { className: 'xie-wh-toggle' },
            h('input', {
              type: 'checkbox',
              role: 'switch',
              'aria-checked': Boolean(settingsDraft.includePrerelease),
              checked: Boolean(settingsDraft.includePrerelease),
              onChange: event => setSettingsDraft(prev => ({ ...prev, includePrerelease: event.target.checked })),
            }),
            '包含预发布 Release'
          ),
          h('div', { className: 'xie-wh-field' },
            t('autoInterval'),
            h('input', {
              className: 'xie-wh-input',
              type: 'number',
              min: '1',
              value: Math.round((settingsDraft.autoCheckIntervalMs || 3600000) / 60000),
              onChange: event => setSettingsDraft(prev => ({ ...prev, autoCheckIntervalMs: Number(event.target.value) * 60000 })),
            })
          ),
          h('button', {
            type: 'button',
            className: 'xie-wh-btn xie-wh-btn-primary',
            disabled: saving,
            onClick: () => void doSaveSettings(),
          }, saving ? t('saving') : t('save'))
        )
      ) : null,
      items.length === 0 ? h('div', { className: 'xie-wh-notice' }, t('empty')) : null,
      items.map(item => {
        const noteOpen = Boolean(openNotes[item.repo])
        const actionLabel = item.updateAvailable ? t('update') : item.installed ? t('upToDate') : t('install')
        const pillClass = item.error || !item.compatible ? 'xie-wh-pill-err' : item.updateAvailable ? 'xie-wh-pill-update' : item.installed ? 'xie-wh-pill-ok' : ''
        return h('div', { className: 'xie-wh-card', key: item.repo },
          h('div', { className: 'xie-wh-row' },
            h('div', { style: { flex: '1 1 280px' } },
              h('div', { className: 'xie-wh-name' }, `${item.displayName || item.name} ${item.remoteVersion ? 'v' + item.remoteVersion : ''}`),
              h('div', { className: 'xie-wh-meta' }, `${item.name} · ${item.repo} · ${t('metadataSource')}: ${item.metadataSource || '—'}`),
              item.description ? h('div', { className: 'xie-wh-meta' }, item.description) : null,
              h('div', { className: 'xie-wh-meta' },
                `${t('localVersion')}: ${item.localVersion || '—'} · ${t('remoteVersion')}: ${item.remoteVersion || '—'}`
              ),
              h('div', { className: 'xie-wh-meta' },
                `${t('platform')}: ${(item.platforms || []).join('/') || 'any'} · ${t('arch')}: ${(item.architectures || []).join('/') || 'any'}${item.dsh ? ' · ' + t('dsh') + ': ' + item.dsh : ''}`
              ),
              item.features?.length ? h('ul', { className: 'xie-wh-features' }, item.features.map((feature, index) => h('li', { key: index }, feature))) : null,
              item.reasons?.length ? h('div', { className: 'xie-wh-reasons' }, item.reasons.join('；')) : null,
              item.error ? h('div', { className: 'xie-wh-reasons' }, item.error) : null
            ),
            h('div', { className: 'xie-wh-actions' },
              h('span', { className: `xie-wh-pill ${pillClass}` }, item.error ? t('checkFailed') : item.compatible ? (item.updateAvailable ? t('update') : t('compatible')) : t('incompatible')),
              h('button', {
                type: 'button',
                className: 'xie-wh-btn xie-wh-btn-primary',
                disabled: busy || !item.compatible || !item.downloadUrl || (item.installed && !item.updateAvailable),
                onClick: () => void doInstall(item),
              }, busy && busyKey === item.repo ? t('installing') : actionLabel),
              h('button', {
                type: 'button',
                className: 'xie-wh-btn',
                onClick: () => setOpenNotes(prev => ({ ...prev, [item.repo]: !prev[item.repo] })),
              }, t('notes'))
            )
          ),
          noteOpen ? renderNotes(item.releaseNotes, t) : null
        )
      }),
      h('div', { className: 'xie-wh-status' },
        `${t('runtime')}: ${runtime.platform || '—'} / ${runtime.arch || '—'}${runtime.libc && runtime.libc !== 'unknown' ? ' / ' + runtime.libc : ''}`,
        '  ·  ',
        snapshot?.checkedAt ? t('checkedAt', { time: snapshot.checkedAt.slice(0, 19).replace('T', ' ') }) : '',
        '  ·  ',
        t('cacheNote')
      )
    )
  }

  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'xie-warehouse: locale')
  const t = ctx.locale.bind(NS)
  const contribution = { package: PACKAGE, descriptors }
  const unmountRemote = await ctx.remote.$mount(contribution)
  const handle = await ctx.inject(
    ['remote:xieWarehouse', 'slots', 'locale'],
    scope => {
      scope.slots.inject('plugins.bundle.config', () => scope.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE,
        locale: NS,
      }, props => h(WarehouseConfig, { ...props, service: scope.remote.xieWarehouse })))
    },
  )
  return async () => {
    await handle?.dispose?.()
    await unmountRemote?.()
  }
}
