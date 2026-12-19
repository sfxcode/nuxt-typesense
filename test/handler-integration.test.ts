import { describe, it, expect, vi, afterEach } from 'vitest'

// Nitro provides h3 and #imports at runtime; stand-ins keep real handlers runnable under plain vitest
const runtime = vi.hoisted(() => ({ typesense: { url: 'http://typesense.test', apiKey: 'key', snapshotPath: '' } }))
vi.mock('#imports', () => ({
  useRuntimeConfig: () => runtime,
}))
vi.mock('nitropack/runtime', () => ({
  useNitroApp: () => ({ hooks: { callHook: async () => {} } }),
}))

vi.mock('h3', () => {
  class HTTPError extends Error {
    statusCode: number
    constructor(input: { statusCode: number, message: string }) {
      super(input.message)
      this.statusCode = input.statusCode
    }
  }
  return {
    createError: (input: { statusCode: number, message: string }) => new HTTPError(input),
    isError: (e: unknown) => e instanceof HTTPError,
    defineEventHandler: <T>(fn: T) => fn,
    getHeader: () => undefined,
    getQuery: (event: { query?: Record<string, string> }) => event.query ?? {},
    getRouterParam: (event: { params: Record<string, string> }, name: string) => event.params[name],
    getMethod: (event: { method: string }) => event.method,
    readBody: async (event: { body: unknown }) => event.body,
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
  runtime.typesense.snapshotPath = ''
})

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('server handlers end to end', () => {
  it('snapshot route ignores body paths and uses only the configured snapshotPath', async () => {
    runtime.typesense.snapshotPath = '/var/snapshots'
    const fetchMock = vi.fn(async (..._args: unknown[]) => jsonResponse(200, { success: true }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/operations/snapshot.post')

    await handler({ body: { snapshotPath: '/etc/evil', snapshot_path: '/etc/evil2' } } as never)
    const url = String(fetchMock.mock.calls[0]![0])
    expect(decodeURIComponent(url)).toContain('snapshot_path=/var/snapshots')
    expect(url).not.toContain('evil')
  })

  it('snapshot route responds 400 when no snapshotPath is configured', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/operations/snapshot.post')

    await expect(handler({ body: { snapshot_path: '/etc/evil' } } as never)).rejects.toMatchObject({ statusCode: 400 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns the upstream result on success', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { name: 'products', num_documents: 3, fields: [], created_at: 1 })))
    const { default: handler } = await import('../src/runtime/server/api/typesense/collections/[name].get')

    const result = await handler({ params: { name: 'products' } } as never)
    expect(result).toMatchObject({ name: 'products' })
  })

  it('maps an upstream 404 to a 404 with the Typesense message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(404, { message: 'No collection with name `nope` found.' })))
    const { default: handler } = await import('../src/runtime/server/api/typesense/collections/[name].get')

    await expect(handler({ params: { name: 'nope' } } as never)).rejects.toMatchObject({
      statusCode: 404,
      message: 'No collection with name `nope` found.',
    })
  })

  it('maps an unreachable server to 502', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('fetch failed')
    }))
    const { default: handler } = await import('../src/runtime/server/api/typesense/collections/[name].get')

    await expect(handler({ params: { name: 'products' } } as never)).rejects.toMatchObject({ statusCode: 502 })
  })

  it('lists aliases through GET /alias', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { aliases: [{ name: 'products_live', collection_name: 'products_v2' }] }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/alias/index.get')

    const result = await handler({} as never)
    expect(new URL((fetchMock.mock.calls[0] as unknown as [string])[0]).pathname).toBe('/aliases')
    expect(result).toMatchObject({ aliases: [{ name: 'products_live', collectionName: 'products_v2' }] })
  })

  it('maps alias list failures to the upstream status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, { message: 'Forbidden - a valid `x-typesense-api-key` header must be sent.' })))
    const { default: handler } = await import('../src/runtime/server/api/typesense/alias/index.get')

    await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 401 })
  })

  it('status reports health without a version when the key may not call /debug', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) =>
      String(input).includes('/debug')
        ? jsonResponse(401, { message: 'Forbidden - a valid `x-typesense-api-key` header must be sent.' })
        : jsonResponse(200, { ok: true })))
    const { default: handler } = await import('../src/runtime/server/api/typesense/status')

    await expect(handler({} as never)).resolves.toMatchObject({ name: 'TYPESENSE', healthy: true, version: undefined })
  })

  it('status includes the version when /debug is allowed', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) =>
      String(input).includes('/debug') ? jsonResponse(200, { version: '29.0' }) : jsonResponse(200, { ok: true })))
    const { default: handler } = await import('../src/runtime/server/api/typesense/status')

    await expect(handler({} as never)).resolves.toMatchObject({ healthy: true, version: '29.0' })
  })

  it('rejects a missing collection name with 400', async () => {
    const { default: handler } = await import('../src/runtime/server/api/typesense/documents/[collection]/search.post')

    await expect(handler({ params: {}, context: {}, body: {} } as never)).rejects.toMatchObject({ statusCode: 400 })
  })

  it('forwards snake_case search parameters such as vector_query', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { found: 0, hits: [] }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/documents/[collection]/search.post')

    await handler({ context: { params: { collection: 'products' } }, body: { q: '*', query_by: 'name', vector_query: 'e:([0.1], k:2)' } } as never)
    const url = String((fetchMock.mock.calls[0] as unknown[])[0])
    expect(url).toContain('vector_query=')
    expect(url).toContain('query_by=name')
  })

  it('sends snake_case collection schemas to Typesense instead of dropping them', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { name: 'products', num_documents: 0, fields: [], created_at: 1 }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/collections/index.post')

    await handler({ body: { name: 'products', enable_nested_fields: true, fields: [{ name: 'e', type: 'float[]', num_dim: 3, vec_dist: 'cosine' }] } } as never)
    const sent = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body))
    expect(sent).toMatchObject({ enable_nested_fields: true, fields: [{ num_dim: 3, vec_dist: 'cosine' }] })
  })

  describe('document parameters reach Typesense as query parameters', () => {
    const urlOf = (mock: ReturnType<typeof vi.fn>) => new URL(String((mock.mock.calls[0] as unknown[])[0]))

    it('export', async () => {
      const fetchMock = vi.fn(async () => new Response('{}\n', { status: 200 }))
      vi.stubGlobal('fetch', fetchMock)
      const { default: handler } = await import('../src/runtime/server/api/typesense/documents/[collection]/export.get')
      await handler({ params: { collection: 'products' }, query: { filter_by: 'price:>10', include_fields: 'name' } } as never)
      expect(urlOf(fetchMock).searchParams.get('filter_by')).toBe('price:>10')
      expect(urlOf(fetchMock).searchParams.get('include_fields')).toBe('name')
      expect(urlOf(fetchMock).search).not.toContain('exportDocumentsParameters')
    })

    it('delete by filter', async () => {
      const fetchMock = vi.fn(async () => jsonResponse(200, { num_deleted: 1 }))
      vi.stubGlobal('fetch', fetchMock)
      const { default: handler } = await import('../src/runtime/server/api/typesense/documents/[collection]/delete.post')
      await handler({ params: { collection: 'products' }, body: { filter_by: 'price:>10', batch_size: 50 } } as never)
      expect(urlOf(fetchMock).searchParams.get('filter_by')).toBe('price:>10')
      expect(urlOf(fetchMock).searchParams.get('batch_size')).toBe('50')
    })

    it('update by filter and import, with snake_case or camelCase', async () => {
      const fetchMock = vi.fn(async () => jsonResponse(200, { num_updated: 1 }))
      vi.stubGlobal('fetch', fetchMock)
      const { default: update } = await import('../src/runtime/server/api/typesense/documents/[collection]/update.post')
      await update({ params: { collection: 'products' }, body: { documents: { price: 1 }, parameters: { filter_by: 'id:1' } } } as never)
      expect(urlOf(fetchMock).searchParams.get('filter_by')).toBe('id:1')

      const importMock = vi.fn(async () => new Response('{"success":true}', { status: 200 }))
      vi.stubGlobal('fetch', importMock)
      const { default: importer } = await import('../src/runtime/server/api/typesense/documents/[collection]/import.post')
      await importer({ params: { collection: 'products' }, body: { documents: '{"id":"1"}', parameters: { action: 'upsert', batchSize: 10 } } } as never)
      expect(urlOf(importMock).searchParams.get('action')).toBe('upsert')
      expect(urlOf(importMock).searchParams.get('batch_size')).toBe('10')
    })

    it('collection list pagination', async () => {
      const fetchMock = vi.fn(async () => jsonResponse(200, []))
      vi.stubGlobal('fetch', fetchMock)
      const { default: handler } = await import('../src/runtime/server/api/typesense/collections/index.get')
      await handler({ query: { limit: '5', exclude_fields: 'fields' } } as never)
      expect(urlOf(fetchMock).searchParams.get('limit')).toBe('5')
      expect(urlOf(fetchMock).searchParams.get('exclude_fields')).toBe('fields')
    })
  })

  it('sends analytics event data fields to Typesense in snake_case', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/analytics/events.post')

    await handler({ body: { event_type: 'click', name: 'products_click', data: { user_id: 'u1', doc_id: 'd1', analyticsTag: 't' } } } as never)
    const sent = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body))
    expect(sent).toMatchObject({ event_type: 'click', data: { user_id: 'u1', doc_id: 'd1', analytics_tag: 't' } })
  })

  it('accepts the slow request log setting under any spelling and requires a number', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { success: true }))
    vi.stubGlobal('fetch', fetchMock)
    const { default: handler } = await import('../src/runtime/server/api/typesense/operations/config.post')

    for (const body of [{ 'log-slow-requests-time-ms': 100 }, { log_slow_requests_time_ms: 100 }, { logSlowRequestsTimeMs: 100 }]) {
      fetchMock.mockClear()
      await handler({ body } as never)
      expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body))).toEqual({ 'log-slow-requests-time-ms': 100 })
    }
    await expect(handler({ body: {} } as never)).rejects.toMatchObject({ statusCode: 400 })
  })

  it('treats a null list answer from Typesense as an empty list', async () => {
    // Typesense returns `null` from /operations/schema_changes when no schema change is running
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, null)))
    const { default: handler } = await import('../src/runtime/server/api/typesense/operations/schema_changes.get')
    expect(await handler({} as never)).toEqual([])
  })

  it('answers a request body without its required list with 400, not 500', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { default: createCollection } = await import('../src/runtime/server/api/typesense/collections/index.post')
    await expect(createCollection({ body: { name: 'products' } } as never)).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('fields') })

    const { default: synonymSet } = await import('../src/runtime/server/api/typesense/synonyms/[synonymSetName]')
    await expect(synonymSet({ params: { synonymSetName: 'set' }, method: 'PUT', body: {} } as never)).rejects.toMatchObject({ statusCode: 400 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requires an id when upserting synonym items', async () => {
    const { default: handler } = await import('../src/runtime/server/api/typesense/synonyms/[synonymSetName]/items/index')

    await expect(handler({ params: { synonymSetName: 'set' }, method: 'POST', body: { synonyms: ['a', 'b'] } } as never))
      .rejects.toMatchObject({ statusCode: 400 })
  })
})
