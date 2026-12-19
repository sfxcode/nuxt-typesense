import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// '#app' only exists inside a Nuxt app, so fake the pieces the browser composables use
const asyncDataCalls: Array<{ key: () => string, handler: () => Promise<unknown>, options: Record<string, unknown> }> = []

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({ public: { typesense: { url: 'http://ts.test:8108', apiKey: 'search-key' } } }),
  useAsyncData: (key: () => string, handler: () => Promise<unknown>, options: Record<string, unknown>) => {
    asyncDataCalls.push({ key, handler, options })
    return { key, handler, options }
  },
}))

const { useTypesenseDocuments } = await import('../src/runtime/composables/typesenseDocuments')
const { useTypesenseSearch } = await import('../src/runtime/composables/typesenseSearch')

const fetchMock = vi.fn()
const requested = () => new URL(String(fetchMock.mock.calls.at(-1)![0]))

beforeEach(() => {
  asyncDataCalls.length = 0
  fetchMock.mockReset()
  fetchMock.mockImplementation(async () => new Response(JSON.stringify({ hits: [], results: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useTypesenseSearch', () => {
  it('adds no explicit watch with the default key because the key already tracks the inputs', () => {
    useTypesenseSearch('products', { q: '*', queryBy: 'name' })
    expect(asyncDataCalls[0]!.options).not.toHaveProperty('watch')
  })

  it('derives a different default key when collection or parameters change', () => {
    const collection = { value: 'a' }
    const params = { value: { q: 'x', queryBy: 'name' } }
    useTypesenseSearch(() => collection.value, () => params.value)
    const { key } = asyncDataCalls[0]!
    const first = key()
    params.value = { q: 'y', queryBy: 'name' }
    expect(key()).not.toBe(first)
    const second = key()
    collection.value = 'b'
    expect(key()).not.toBe(second)
  })

  it('uses the custom key as-is and watches collection and parameters so a static key still refetches', () => {
    const collection = { value: 'products' }
    const params = { value: { q: 'x', queryBy: 'name' } }
    useTypesenseSearch(() => collection.value, () => params.value, { key: 'static-key' })
    const { key, options } = asyncDataCalls[0]!
    expect(key()).toBe('static-key')

    const watch = options.watch as Array<() => unknown>
    expect(watch).toHaveLength(2)
    expect(watch[0]!()).toBe('products')
    expect(watch[1]!()).toEqual({ q: 'x', queryBy: 'name' })

    collection.value = 'books'
    params.value = { q: 'y', queryBy: 'title' }
    expect(watch[0]!()).toBe('books')
    expect(watch[1]!()).toEqual({ q: 'y', queryBy: 'title' })
  })

  it('passes immediate through and sends the search with query_by to Typesense', async () => {
    useTypesenseSearch('products', { q: 'x', query_by: 'name' } as never, { immediate: false })
    const { handler, options } = asyncDataCalls[0]!
    expect(options.immediate).toBe(false)
    await handler()
    expect(requested().pathname).toBe('/collections/products/documents/search')
    expect(requested().searchParams.get('query_by')).toBe('name')
  })
})

describe('useTypesenseDocuments search normalization', () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ['camelCase', { q: 'x', queryBy: 'name' }],
    ['snake_case', { q: 'x', query_by: 'name' }],
  ]

  for (const [label, params] of cases) {
    it(`searchCollection sends query_by for ${label} input`, async () => {
      await useTypesenseDocuments().searchCollection('products', params as never)
      expect(requested().pathname).toBe('/collections/products/documents/search')
      expect(requested().searchParams.get('query_by')).toBe('name')
      expect(requested().searchParams.get('q')).toBe('x')
    })

    it(`searchDocuments sends query_by for ${label} input`, async () => {
      await useTypesenseDocuments().searchDocuments('products', params as never)
      expect(requested().searchParams.get('query_by')).toBe('name')
    })

    it(`multiSearch sends query_by for ${label} input in params and searches`, async () => {
      await useTypesenseDocuments().multiSearch(params as never, { searches: [{ collection: 'products', ...params }] } as never)
      const url = requested()
      expect(url.pathname).toBe('/multi_search')
      expect(url.searchParams.get('query_by')).toBe('name')
      const body = JSON.parse(String(fetchMock.mock.calls.at(-1)![1].body))
      expect(body.searches[0].collection).toBe('products')
      expect(body.searches[0].query_by).toBe('name')
      expect(body.searches[0]).not.toHaveProperty('queryBy')
    })
  }

  it('semanticSearch goes through searchDocuments and keeps query_by', async () => {
    await useTypesenseDocuments().semanticSearch('products', 'shoes', ['name', 'embedding'])
    expect(requested().pathname).toBe('/collections/products/documents/search')
    expect(requested().searchParams.get('query_by')).toBe('name,embedding')
  })

  it('vectorSearch goes through searchDocuments and sends vector_query', async () => {
    await useTypesenseDocuments().vectorSearch('products', 'embedding', [0.1, 0.2])
    expect(requested().pathname).toBe('/collections/products/documents/search')
    expect(requested().searchParams.get('vector_query')).toContain('embedding:([0.1,0.2]')
  })

  it('conversationalSearch goes through searchDocuments and sends query_by and conversation_model_id', async () => {
    await useTypesenseDocuments().conversationalSearch('products', 'help', 'name', { modelId: 'm1' })
    expect(requested().searchParams.get('query_by')).toBe('name')
    expect(requested().searchParams.get('conversation_model_id')).toBe('m1')
  })
})
