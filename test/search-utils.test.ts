import { describe, it, expect, vi } from 'vitest'
import {
  buildVectorQuery,
  camelizeKeys,
  conversationalSearchParameters,
  normalizeMultiSearchSearches,
  normalizeSearchParameters,
  semanticSearchParameters,
  vectorSearchParameters,
} from '../src/runtime/utils/search'

describe('normalizeSearchParameters', () => {
  it('converts snake_case keys to camelCase and keeps camelCase keys', () => {
    expect(normalizeSearchParameters({ q: 'x', query_by: 'name', vector_query: 'e:([1])', perPage: 5 }))
      .toEqual({ q: 'x', queryBy: 'name', vectorQuery: 'e:([1])', perPage: 5 })
  })

  it('normalizes every entry of a multi-search body', () => {
    expect(normalizeMultiSearchSearches({ union: true, searches: [{ collection: 'a', query_by: 'n' }] } as never))
      .toEqual({ union: true, searches: [{ collection: 'a', queryBy: 'n' }] })
    expect(normalizeMultiSearchSearches(undefined)).toBeUndefined()
  })
})

describe('camelizeKeys', () => {
  it('converts nested snake_case keys, arrays included, and keeps free-form objects', () => {
    expect(camelizeKeys({
      name: 'c',
      default_sorting_field: 'x',
      fields: [{ name: 'a', num_dim: 3, embed: { model_config: { model_name: 'm' } } }],
      metadata: { my_key: 1 },
    })).toEqual({
      name: 'c',
      defaultSortingField: 'x',
      fields: [{ name: 'a', numDim: 3, embed: { modelConfig: { modelName: 'm' } } }],
      metadata: { my_key: 1 },
    })
    expect(camelizeKeys(null)).toBeNull()
    expect(camelizeKeys('a_b')).toBe('a_b')
  })
})

describe('buildVectorQuery', () => {
  it('builds vector queries with options', () => {
    expect(buildVectorQuery('embedding', [0.1, 0.2])).toBe('embedding:([0.1,0.2])')
    expect(buildVectorQuery('embedding', [0.1], { k: 10, distanceThreshold: 0.5, alpha: 0.3, ef: 20 }))
      .toBe('embedding:([0.1], k:10, distance_threshold:0.5, alpha:0.3, ef:20)')
  })

  it('supports querying by document id and validates input', () => {
    expect(buildVectorQuery('embedding', undefined, { id: 'abc', k: 3 })).toBe('embedding:(id:abc, k:3)')
    expect(() => buildVectorQuery('embedding', [])).toThrow(/vector or a document id/)
    expect(() => buildVectorQuery('', [1])).toThrow(/field name/)
  })
})

describe('search parameter builders', () => {
  it('builds vector, semantic and conversational parameters', () => {
    expect(vectorSearchParameters('e', [1, 2], { k: 5 }, { perPage: 3 } as never))
      .toEqual({ q: '*', perPage: 3, vectorQuery: 'e:([1,2], k:5)' })
    expect(semanticSearchParameters('shoes', ['name', 'embedding'])).toEqual({ q: 'shoes', queryBy: 'name,embedding' })
    expect(conversationalSearchParameters('why?', 'embedding', { modelId: 'm1', conversationId: 'c1' }))
      .toEqual({ q: 'why?', queryBy: 'embedding', conversation: true, conversationModelId: 'm1', conversationId: 'c1' })
    expect(conversationalSearchParameters('why?', 'embedding', { modelId: 'm1' })).not.toHaveProperty('conversationId')
  })
})

const mocks = vi.hoisted(() => ({
  searchCollection: vi.fn(async () => ({ found: 1, hits: [{ document: { name: 'a' } }] })),
  useAsyncData: vi.fn((key: () => string, handler: () => unknown) => ({ key: key(), run: handler })),
  config: { public: { typesense: { url: 'http://ts.test', apiKey: 'k' } } as Record<string, unknown> },
}))
vi.mock('#app', () => ({
  useRuntimeConfig: () => mocks.config,
  useAsyncData: mocks.useAsyncData,
}))
vi.mock('vue', () => ({ toValue: (v: unknown) => (typeof v === 'function' ? (v as () => unknown)() : (v as { value?: unknown })?.value ?? v) }))

describe('browser composables', () => {
  it('fails with a clear error when client mode is not configured', async () => {
    const { useTypesenseUrl } = await import('../src/runtime/composables/typesenseUrl')
    const { useTypesenseApiKey } = await import('../src/runtime/composables/typesenseApiKey')
    expect(useTypesenseUrl()).toBe('http://ts.test')
    expect(useTypesenseApiKey()).toBe('k')

    mocks.config.public = {}
    expect(() => useTypesenseUrl()).toThrow(/clientMode/)
    expect(() => useTypesenseApiKey()).toThrow(/clientMode/)
    mocks.config.public = { typesense: { url: 'http://ts.test', apiKey: 'k' } }
  })

  it('useTypesenseSearch derives a reactive key and runs a typed search', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ found: 1, hits: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })))
    const { useTypesenseSearch } = await import('../src/runtime/composables/typesenseSearch')
    const result = useTypesenseSearch('products', () => ({ q: 'a', queryBy: 'name' })) as unknown as { key: string, run: () => Promise<{ found: number }> }
    expect(result.key).toBe('typesense-search:products:{"q":"a","queryBy":"name"}')
    expect((await result.run()).found).toBe(1)
    expect(vi.mocked(fetch).mock.calls[0]![0]).toContain('http://ts.test/collections/products/documents/search')
    vi.unstubAllGlobals()
  })
})
