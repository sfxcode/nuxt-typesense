import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { probeClientKey } from '../src/keyCheck'

// Runs the real proxy handlers against a real Typesense server. Skipped unless both variables are set:
//   docker run -d -p 8108:8108 typesense/typesense:30.2 --data-dir /tmp --api-key=xyz
//   TYPESENSE_LIVE_URL=http://localhost:8108 TYPESENSE_LIVE_KEY=xyz pnpm test live-typesense
const url = process.env.TYPESENSE_LIVE_URL
const apiKey = process.env.TYPESENSE_LIVE_KEY

// Nitro provides h3 and #imports at runtime; stand-ins keep real handlers runnable under plain vitest
vi.mock('#imports', () => ({
  useRuntimeConfig: () => ({ typesense: { url: process.env.TYPESENSE_LIVE_URL, apiKey: process.env.TYPESENSE_LIVE_KEY } }),
}))
vi.mock('nitropack/runtime', () => ({ useNitroApp: () => ({ hooks: { callHook: async () => {} } }) }))
vi.mock('h3', () => {
  class HTTPError extends Error {
    statusCode: number
    constructor(input: { statusCode: number, message: string }) {
      super(input.message)
      this.statusCode = input.statusCode
    }
  }
  type Ev = { params?: Record<string, string>, query?: Record<string, string>, body?: unknown }
  return {
    createError: (input: { statusCode: number, message: string }) => new HTTPError(input),
    isError: (e: unknown) => e instanceof HTTPError,
    defineEventHandler: <T>(fn: T) => fn,
    getHeader: () => undefined,
    getQuery: (event: Ev) => event.query ?? {},
    getRouterParam: (event: Ev, name: string) => event.params?.[name],
    readBody: async (event: Ev) => event.body,
  }
})

const NAME = 'nuxt_typesense_live_test'
const api = '../src/runtime/server/api/typesense/'
const call = async (file: string, event: Record<string, unknown>) => {
  const { default: handler } = await import(/* @vite-ignore */ `${api}${file}`)
  const params = { collection: NAME, name: NAME, ...(event.params as object) }
  return await (handler as (e: unknown) => Promise<any>)({ ...event, params, context: { params } }) // eslint-disable-line @typescript-eslint/no-explicit-any
}

describe.skipIf(!url || !apiKey)('proxy handlers against a live Typesense server', () => {
  const cleanup = () => call('collections/[name].delete', {}).catch(() => {})
  beforeAll(cleanup)
  afterAll(cleanup)

  it('creates a collection from a snake_case schema and keeps every field', async () => {
    await call('collections/index.post', {
      body: {
        name: NAME,
        enable_nested_fields: true,
        default_sorting_field: 'price',
        fields: [
          { name: 'title', type: 'string' },
          { name: 'price', type: 'float' },
          { name: 'embedding', type: 'float[]', num_dim: 3 },
        ],
      },
    })
    const collection = await call('collections/[name].get', {})
    expect(collection.enableNestedFields).toBe(true)
    expect(collection.defaultSortingField).toBe('price')
    expect(collection.fields.find((f: { name: string }) => f.name === 'embedding').numDim).toBe(3)
  })

  it('imports with an action, searches by vector with snake_case parameters, exports with a filter', async () => {
    const jsonl = [
      { id: '1', title: 'cheap', price: 5, embedding: [0.1, 0.2, 0.3] },
      { id: '2', title: 'mid', price: 15, embedding: [0.9, 0.8, 0.7] },
      { id: '3', title: 'pricey', price: 50, embedding: [0.5, 0.5, 0.5] },
    ].map(d => JSON.stringify(d)).join('\n')
    const imported = await call('documents/[collection]/import.post', { body: { documents: jsonl, parameters: { action: 'upsert', batch_size: 2 } } })
    expect(String(imported)).not.toContain('"success":false')

    const search = await call('documents/[collection]/search.post', {
      body: { q: '*', query_by: 'title', vector_query: 'embedding:([0.1,0.2,0.3], k:1)' },
    })
    expect(search.hits[0].document.id).toBe('1')

    const exported = String(await call('documents/[collection]/export.get', { query: { filter_by: 'price:>10', include_fields: 'id' } }))
    expect(exported.trim().split('\n').map(l => JSON.parse(l).id).sort()).toEqual(['2', '3'])
  })

  it('updates and deletes by filter', async () => {
    const updated = await call('documents/[collection]/update.post', { body: { documents: { price: 6 }, parameters: { filter_by: 'price:<10' } } })
    expect(updated.numUpdated).toBe(1)
    const deleted = await call('documents/[collection]/delete.post', { body: { filter_by: 'price:>10' } })
    expect(deleted.numDeleted).toBe(2)
  })

  it('answers schema changes with an empty list when none is running', async () => {
    expect(await call('operations/schema_changes.get', {})).toEqual([])
  })

  it('lists collections with pagination parameters', async () => {
    const list = await call('collections/index.get', { query: { limit: '1' } })
    expect(list.length).toBeLessThanOrEqual(1)
  })

  describe('client key probe', () => {
    const createKey = async (actions: string[]) =>
      (await call('keys/index.post', { body: { description: 'live test', actions, collections: ['*'] } })).value as string
    const keyIds: number[] = []
    afterAll(async () => {
      const { keys } = await call('keys/index.get', {})
      for (const key of keys.filter((k: { description?: string }) => k.description === 'live test'))
        keyIds.push(key.id)
      for (const id of keyIds)
        await call('keys/[id].delete', { params: { id: String(id) } }).catch(() => {})
    })

    it('accepts a search-only key and rejects keys that can read keys, write documents or create collections', async () => {
      expect(await probeClientKey(url!, await createKey(['documents:search']))).toEqual({ warnings: [], errors: [] })
      expect((await probeClientKey(url!, apiKey!)).errors).toHaveLength(1)
      expect((await probeClientKey(url!, await createKey(['documents:create']))).errors[0]).toMatch(/write documents/)
      expect((await probeClientKey(url!, await createKey(['collections:create']))).errors[0]).toMatch(/create collections/)
    })

    it('leaves no trace on the server', async () => {
      const names = (await call('collections/index.get', {})).map((c: { name: string }) => c.name)
      expect(names).not.toContain('__nuxt_typesense_key_probe__')
      expect(names.filter((n: string) => n !== NAME)).toEqual([])
    })
  })
})
