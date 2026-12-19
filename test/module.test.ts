import { beforeEach, describe, expect, it, vi } from 'vitest'
import { typesenseServerRoutes } from '../src/routes'

// @nuxt/kit needs a running Nuxt; stand-ins record what the module setup asks for
const kit = vi.hoisted(() => ({
  logger: { warn: vi.fn(), info: vi.fn(), success: vi.fn() },
  addServerHandler: vi.fn(),
  addImports: vi.fn(),
  addImportsDir: vi.fn(),
  addServerImportsDir: vi.fn(),
}))
vi.mock('@nuxt/kit', () => ({
  defineNuxtModule: <T>(definition: T) => definition,
  useLogger: () => kit.logger,
  createResolver: () => ({ resolve: (path: string) => path }),
  addServerHandler: kit.addServerHandler,
  addImports: kit.addImports,
  addImportsDir: kit.addImportsDir,
  addServerImportsDir: kit.addServerImportsDir,
}))

const keyCheck = vi.hoisted(() => ({ verifyClientKey: vi.fn() }))
vi.mock('../src/keyCheck', () => keyCheck)

type Options = Record<string, unknown>
interface FakeNuxt {
  options: { dev: boolean, buildDir: string, runtimeConfig: Record<string, any> } // eslint-disable-line @typescript-eslint/no-explicit-any
  hook: ReturnType<typeof vi.fn>
}

const setupModule = async (options: Options, { dev = false } = {}) => {
  const { default: mod } = await import('../src/module')
  const nuxt: FakeNuxt = { options: { dev, buildDir: '/project/.nuxt', runtimeConfig: { public: {} } }, hook: vi.fn() }
  await (mod as unknown as { setup: (o: Options, n: FakeNuxt) => Promise<void> }).setup(options, nuxt)
  return nuxt
}

const handlers = () => kit.addServerHandler.mock.calls.map(([h]) => h as { route: string, method?: string, handler: string })

beforeEach(() => {
  vi.clearAllMocks()
  keyCheck.verifyClientKey.mockResolvedValue({ warnings: [], errors: [], cached: false })
  delete process.env.TYPESENSE_ADMIN_KEY
  delete process.env.NUXT_TYPESENSE_ADMIN_KEY
})

describe('module setup in server mode', () => {
  const base = { url: 'http://ts.test', apiKey: 'admin' }

  it('stores the credentials privately, registers every proxy route and the server composables', async () => {
    const nuxt = await setupModule({ ...base, proxyToken: 'secret' })

    expect(nuxt.options.runtimeConfig.typesense).toEqual({ url: 'http://ts.test', apiKey: 'admin', proxyToken: 'secret', scopedKeyParent: '', snapshotPath: '' })
    expect(nuxt.options.runtimeConfig.public.typesense).toBeUndefined()
    expect(handlers()).toHaveLength(typesenseServerRoutes.length)
    expect(kit.addServerImportsDir).toHaveBeenCalledOnce()
    expect(kit.addImportsDir).not.toHaveBeenCalled()
    expect(kit.addImports).toHaveBeenCalledWith(expect.objectContaining({ name: 'useTypesenseProxy' }))
    expect(keyCheck.verifyClientKey).not.toHaveBeenCalled()
  })

  it('keeps an empty proxy token in the runtime config so NUXT_TYPESENSE_PROXY_TOKEN can set it later', async () => {
    const nuxt = await setupModule(base)
    expect(nuxt.options.runtimeConfig.typesense).toHaveProperty('proxyToken', '')
  })

  it('keeps url and apiKey as empty strings when unset so env vars can override them at runtime', async () => {
    const nuxt = await setupModule({})
    expect(nuxt.options.runtimeConfig.typesense).toMatchObject({ url: '', apiKey: '' })
    const client = await setupModule({ clientMode: true, validateClientKey: false })
    expect(client.options.runtimeConfig.public.typesense).toMatchObject({ url: '', apiKey: '', clientMode: true })
  })

  it('documents the bearer requirement when the token comes from the environment only', async () => {
    process.env.NUXT_TYPESENSE_PROXY_TOKEN = 'from-env'
    try {
      const nuxt = await setupModule({ ...base, openAPI: true })
      const [, callback] = nuxt.hook.mock.calls.find(([name]) => name === 'nitro:config')!
      const nitroConfig: { virtual?: Record<string, () => string> } = {}
      callback(nitroConfig)
      expect(JSON.parse(nitroConfig.virtual!['#typesense/openapi']!().replace('export default ', '')).security).toEqual([{ bearerAuth: [] }])
    }
    finally {
      delete process.env.NUXT_TYPESENSE_PROXY_TOKEN
    }
  })

  it('registers only the read-only routes and warns when there is no proxyToken, readOnly or unsafeAllowPublic', async () => {
    await setupModule(base)
    const registered = handlers()
    expect(registered.length).toBeLessThan(typesenseServerRoutes.length)
    expect(registered.some(h => h.method === 'delete')).toBe(false)
    expect(registered.some(h => h.route === '/api/typesense/operations/snapshot')).toBe(false)
    expect(kit.logger.warn).toHaveBeenCalledWith(expect.stringContaining('unsafeAllowPublic'))
  })

  it('registers every route with unsafeAllowPublic, still warning', async () => {
    await setupModule({ ...base, unsafeAllowPublic: true })
    expect(handlers()).toHaveLength(typesenseServerRoutes.length)
    expect(kit.logger.warn).toHaveBeenCalledWith(expect.stringContaining('unsafeAllowPublic'))
  })

  it('registers every route silently with a proxyToken from the environment', async () => {
    process.env.NUXT_TYPESENSE_PROXY_TOKEN = 'from-env'
    try {
      await setupModule(base)
      expect(handlers()).toHaveLength(typesenseServerRoutes.length)
      expect(kit.logger.warn).not.toHaveBeenCalled()
    }
    finally {
      delete process.env.NUXT_TYPESENSE_PROXY_TOKEN
    }
  })

  it('stores snapshotPath in the private runtime config', async () => {
    const nuxt = await setupModule({ ...base, proxyToken: 'secret', snapshotPath: '/var/snap' })
    expect(nuxt.options.runtimeConfig.typesense.snapshotPath).toBe('/var/snap')
  })

  it('applies routes.readOnly and routes.exclude', async () => {
    await setupModule({ ...base, routes: { readOnly: true, exclude: ['/api/typesense/presets'] } })
    const registered = handlers()
    expect(registered.length).toBeLessThan(typesenseServerRoutes.length)
    expect(registered.some(h => h.route.startsWith('/api/typesense/presets'))).toBe(false)
    expect(registered.some(h => h.route === '/api/typesense/documents/:collection/search')).toBe(true)
    expect(registered.some(h => h.method === 'delete')).toBe(false)
  })

  it('warns about exclude entries that match no route and keeps registering', async () => {
    await setupModule({ ...base, proxyToken: 'secret', routes: { exclude: ['/api/typesense/colections'] } })
    expect(kit.logger.warn).toHaveBeenCalledWith(expect.stringContaining('/api/typesense/colections'))
    expect(handlers()).toHaveLength(typesenseServerRoutes.length)
  })

  it('warns when url or api key is missing', async () => {
    await setupModule({})
    expect(kit.logger.warn).toHaveBeenCalledWith(expect.stringMatching(/Base Url/))
    expect(kit.logger.warn).toHaveBeenCalledWith(expect.stringMatching(/Api Key/))
  })

  describe('openAPI', () => {
    const virtualDocument = async (nuxt: FakeNuxt) => {
      const [, callback] = nuxt.hook.mock.calls.find(([name]) => name === 'nitro:config')!
      const nitroConfig: { virtual?: Record<string, () => string> } = {}
      callback(nitroConfig)
      return JSON.parse(nitroConfig.virtual!['#typesense/openapi']!().replace('export default ', ''))
    }

    it('serves the document at the default path with an unsecured spec', async () => {
      const nuxt = await setupModule({ ...base, openAPI: true })
      expect(handlers().find(h => h.handler === './runtime/server/openapi.get')).toMatchObject({ route: '/api/typesense/openapi.json', method: 'get' })
      const doc = await virtualDocument(nuxt)
      expect(doc.openapi).toBe('3.1.0')
      expect(doc.security).toBeUndefined()
    })

    it('marks every operation as secured when proxyToken is set, and honours a custom path and info', async () => {
      const nuxt = await setupModule({ ...base, proxyToken: 'secret', openAPI: { path: '/docs/ts.json', title: 'My Typesense' } })
      expect(handlers().find(h => h.handler === './runtime/server/openapi.get')).toMatchObject({ route: '/docs/ts.json' })
      const doc = await virtualDocument(nuxt)
      expect(doc.security).toEqual([{ bearerAuth: [] }])
      expect(doc.info.title).toBe('My Typesense')
    })

    it('only documents the routes that are registered', async () => {
      const nuxt = await setupModule({ ...base, openAPI: true, routes: { exclude: ['/api/typesense/presets'] } })
      const doc = await virtualDocument(nuxt)
      expect(Object.keys(doc.paths).some(p => p.startsWith('/api/typesense/presets'))).toBe(false)
    })

    it('does not register the document route unless asked', async () => {
      await setupModule(base)
      expect(handlers().some(h => h.handler === './runtime/server/openapi.get')).toBe(false)
    })
  })
})

describe('module setup in client mode', () => {
  const base = { url: 'http://ts.test', apiKey: 'search-only', clientMode: true }

  it('stores the key publicly, adds the browser composables and registers no proxy routes', async () => {
    const nuxt = await setupModule(base)

    expect(nuxt.options.runtimeConfig.public.typesense).toEqual({ url: 'http://ts.test', apiKey: 'search-only', clientMode: true })
    expect(nuxt.options.runtimeConfig.typesense).toBeUndefined()
    expect(kit.addImportsDir).toHaveBeenCalledOnce()
    expect(kit.addServerImportsDir).not.toHaveBeenCalled()
    expect(kit.addServerHandler).not.toHaveBeenCalled()
  })

  it('does not serve OpenAPI even when requested, because there are no routes', async () => {
    const nuxt = await setupModule({ ...base, openAPI: true })
    expect(kit.addServerHandler).not.toHaveBeenCalled()
    expect(nuxt.hook).not.toHaveBeenCalled()
  })

  it('verifies the key without a cache in builds and with one under the build dir in dev', async () => {
    await setupModule(base)
    expect(keyCheck.verifyClientKey).toHaveBeenLastCalledWith('http://ts.test', 'search-only', { cacheFile: undefined })

    await setupModule(base, { dev: true })
    expect(keyCheck.verifyClientKey).toHaveBeenLastCalledWith('http://ts.test', 'search-only', { cacheFile: expect.stringMatching(/^\/project\/\.nuxt\/cache\/.+\.json$/) })
  })

  it('fails the build when the key is not search-only, before storing it', async () => {
    keyCheck.verifyClientKey.mockResolvedValue({ warnings: [], errors: ['Client mode key is not search-only: it can write documents.'], cached: false })
    const nuxt = FakeNuxtFor()
    await expect((await import('../src/module')).default.setup(base, nuxt as never)).rejects.toThrow(/not search-only/)
    expect(nuxt.options.runtimeConfig.public.typesense).toBeUndefined()
  })

  it('only warns when the server cannot be reached', async () => {
    keyCheck.verifyClientKey.mockResolvedValue({ warnings: ['Could not reach http://ts.test'], errors: [], cached: false })
    const nuxt = await setupModule(base)
    expect(kit.logger.warn).toHaveBeenCalledWith('Could not reach http://ts.test')
    expect(nuxt.options.runtimeConfig.public.typesense).toBeDefined()
  })

  it('skips the probe with validateClientKey: false or without credentials', async () => {
    await setupModule({ ...base, validateClientKey: false })
    await setupModule({ clientMode: true })
    expect(keyCheck.verifyClientKey).not.toHaveBeenCalled()
  })

  it('rejects an admin key from the environment before probing', async () => {
    process.env.TYPESENSE_ADMIN_KEY = 'search-only'
    await expect(setupModule(base)).rejects.toThrow(/admin key/i)
    expect(keyCheck.verifyClientKey).not.toHaveBeenCalled()
  })
})

function FakeNuxtFor(): FakeNuxt {
  return { options: { dev: false, buildDir: '/project/.nuxt', runtimeConfig: { public: {} } }, hook: vi.fn() }
}
