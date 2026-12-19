import { describe, it, expect, vi, afterEach } from 'vitest'
import { validateTypesenseConfig } from '../src/options'
import { useTypesenseServerApi } from '../src/runtime/server/composables/typesenseServerApi'

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })

// h3 is provided by Nitro at runtime and is not resolvable from plain vitest
vi.mock('h3', () => ({
  createError: (input: { statusCode: number, message: string }) => Object.assign(new Error(input.message), { statusCode: input.statusCode }),
}))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('validateTypesenseConfig', () => {
  const base = { url: 'http://localhost:8108', apiKey: 'k', clientMode: true }

  it('reports an error when client mode uses an admin key', () => {
    expect(validateTypesenseConfig(base, { TYPESENSE_ADMIN_KEY: 'k' }).errors[0]).toMatch(/admin key/i)
    expect(validateTypesenseConfig(base, { NUXT_TYPESENSE_ADMIN_KEY: 'k' }).errors).toHaveLength(1)
  })

  it('accepts a different search key and ignores server mode', () => {
    expect(validateTypesenseConfig(base, { TYPESENSE_ADMIN_KEY: 'other' }).errors).toEqual([])
    expect(validateTypesenseConfig({ ...base, clientMode: false }, { TYPESENSE_ADMIN_KEY: 'k' }).errors).toEqual([])
  })

  it('warns when required values are missing', () => {
    expect(validateTypesenseConfig({ clientMode: true }, {})).toEqual({
      warnings: ['Missing Typesense Base Url!', 'Missing Typesense Api Key!'],
      errors: [],
    })
  })
})

describe('useTypesenseServerApi', () => {
  it('fails fast with a 500 when url or apiKey is missing', () => {
    expect(() => useTypesenseServerApi(undefined, 'key')).toThrowError(/not configured/i)
    expect(() => useTypesenseServerApi('http://typesense.test', '')).toThrowError(/not configured/i)
  })

  it('exposes all api clients', () => {
    const api = useTypesenseServerApi('http://typesense.test', 'key')
    expect(Object.keys(api).sort()).toEqual([
      'analyticsApi',
      'collectionsApi',
      'conversationsApi',
      'curationSetsApi',
      'debugApi',
      'documentsApi',
      'healthApi',
      'keysApi',
      'operationsApi',
      'presetsApi',
      'searchModelsApi',
      'stemmingApi',
      'stopwordsApi',
      'synonymsApi',
    ])
  })

  it('calls the configured base url with the api key header', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    const { healthApi } = useTypesenseServerApi('http://typesense.test', 'secret')
    const health = await healthApi.health()

    expect(health.ok).toBe(true)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://typesense.test/health')
    expect(new Headers(init.headers).get('X-TYPESENSE-API-KEY')).toBe('secret')
  })

  it('rejects on non-2xx responses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 401 })))

    const { collectionsApi } = useTypesenseServerApi('http://typesense.test', 'bad')
    await expect(collectionsApi.getCollections()).rejects.toThrow()
  })
})

describe('empty url or key', () => {
  it('treats empty strings as unset', () => {
    expect(() => useTypesenseServerApi('', 'key')).toThrowError(/not configured/i)
    expect(() => useTypesenseServerApi('http://x', '')).toThrowError(/not configured/i)
  })
})

describe('useTypesenseCollections', () => {
  it('throws a clear unsupported error', async () => {
    const { useTypesenseCollections } = await import('../src/runtime/composables/typeSenseCollection')
    expect(() => useTypesenseCollections()).toThrowError(/not supported in client mode/)
  })
})
