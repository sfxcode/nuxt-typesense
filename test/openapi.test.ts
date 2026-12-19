import { describe, it, expect, vi } from 'vitest'
import { buildOpenApiDocument } from '../src/openapi'
import { filterTypesenseRoutes, typesenseServerRoutes } from '../src/routes'
import { routeOperations } from '../src/openapi-operations'
import spec from '../src/openapi-spec.json'

const httpMethods = ['get', 'post', 'put', 'patch', 'delete']

const operations = (doc: ReturnType<typeof buildOpenApiDocument>) =>
  Object.entries(doc.paths).flatMap(([path, item]) =>
    Object.entries(item).map(([method, operation]) => ({ path, method, operation: operation as Record<string, any> })), // eslint-disable-line @typescript-eslint/no-explicit-any
  )

describe('buildOpenApiDocument', () => {
  const doc = buildOpenApiDocument(typesenseServerRoutes)

  it('describes an OpenAPI 3.1 document', () => {
    expect(doc.openapi).toBe('3.1.0')
    expect(doc.info.title).toBeTruthy()
    expect(doc.components.schemas.Error).toBeDefined()
    expect(doc.servers).toEqual([{ url: '/' }])
  })

  it('has one operation for every registered route', () => {
    expect(operations(doc)).toHaveLength(typesenseServerRoutes.length)
  })

  it('only uses http methods and OpenAPI path templates', () => {
    for (const { path, method } of operations(doc)) {
      expect(httpMethods).toContain(method)
      expect(path).not.toMatch(/:\w/)
      expect(path.startsWith('/api/typesense/')).toBe(true)
    }
  })

  it('declares every path parameter as required', () => {
    for (const { path, operation } of operations(doc)) {
      const names = [...path.matchAll(/\{(\w+)\}/g)].map(m => m[1])
      const pathParams = operation.parameters.filter((p: { in: string }) => p.in === 'path')
      expect(pathParams.map((p: { name: string }) => p.name)).toEqual(names)
      expect(pathParams.every((p: { required: boolean }) => p.required)).toBe(true)
    }
  })

  it('gives every operation a unique id, a tag from the declared tags and a summary', () => {
    const ops = operations(doc)
    const ids = ops.map(o => o.operation.operationId)
    expect(new Set(ids).size).toBe(ids.length)

    const declared = doc.tags.map(t => t.name)
    for (const { operation } of ops) {
      expect(operation.summary).toBeTruthy()
      expect(declared).toContain(operation.tags[0])
      expect(operation.tags[0]).not.toBe('Other')
    }
  })

  it('marks the path-key scoped route deprecated and hides the url in status', () => {
    expect(doc.paths['/api/typesense/key/scoped/{key}'].post.deprecated).toBe(true)
    expect(doc.components.schemas.TypesenseStatus.properties).not.toHaveProperty('url')
  })

  it('treats the method-less status route as a GET', () => {
    expect(doc.paths['/api/typesense/status']).toHaveProperty('get')
  })

  it('merges methods on the same path and documents error responses', () => {
    expect(Object.keys(doc.paths['/api/typesense/collections/{name}'])).toEqual(['get', 'patch', 'delete'])
    const search = doc.paths['/api/typesense/documents/{collection}/search'].post as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(search.summary).toBe('Search a collection')
    expect(search.requestBody.required).toBe(true)
    expect(search.responses.default.content['application/json'].schema.$ref).toBe('#/components/schemas/Error')
  })

  it('marks body-less write routes as not requiring a body and never gives reads a body', () => {
    const clear = doc.paths['/api/typesense/operations/cache/clear'].post as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(clear.requestBody.required).toBe(false)
    for (const { method, operation } of operations(doc)) {
      if (method === 'get' || method === 'delete')
        expect(operation).not.toHaveProperty('requestBody')
    }
  })

  it('only describes the routes that were passed in', () => {
    const readOnly = buildOpenApiDocument(filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true }))
    const methods = operations(readOnly).map(o => o.method)
    expect(methods.filter(m => m !== 'get')).toEqual(['post', 'post'])
    expect(readOnly.paths).not.toHaveProperty('/api/typesense/keys')
    expect(readOnly.tags.map(t => t.name)).not.toContain('API Keys')

    const withoutOps = buildOpenApiDocument(filterTypesenseRoutes(typesenseServerRoutes, { exclude: ['/api/typesense/operations'] }))
    expect(Object.keys(withoutOps.paths).some(p => p.startsWith('/api/typesense/operations'))).toBe(false)
  })

  it('applies custom info', () => {
    const custom = buildOpenApiDocument([], { title: 'My search', version: '2.0.0', description: 'Docs' })
    expect(custom.info).toEqual({ title: 'My search', version: '2.0.0', description: 'Docs' })
    expect(custom.paths).toEqual({})
  })
})

const handlerConfig = vi.hoisted(() => ({ typesense: {} as { proxyToken?: string } }))

describe('openapi route handler', () => {
  const generated = buildOpenApiDocument(typesenseServerRoutes)

  const load = async () => {
    vi.resetModules()
    vi.doMock('#typesense/openapi', () => ({ default: generated }))
    vi.doMock('#imports', () => ({ useRuntimeConfig: () => handlerConfig }))
    vi.doMock('nitropack/runtime', () => ({ useNitroApp: () => ({ hooks: { callHook: async () => {} } }) }))
    vi.doMock('h3', () => {
      class HTTPError extends Error {
        constructor(public statusCode: number, message: string) {
          super(message)
        }
      }
      return {
        createError: (i: { statusCode: number, message: string }) => new HTTPError(i.statusCode, i.message),
        isError: (e: unknown) => e instanceof HTTPError,
        defineEventHandler: <T>(fn: T) => fn,
        getHeader: (event: { headers?: Record<string, string> }, name: string) => event.headers?.[name],
      }
    })
    const { default: handler } = await import('../src/runtime/server/openapi.get')
    return handler as unknown as (event: unknown) => Promise<unknown>
  }

  it('serves the generated document', async () => {
    handlerConfig.typesense = {}
    expect(await (await load())({})).toBe(generated)
  })

  it('is protected by proxyToken like the other routes', async () => {
    handlerConfig.typesense = { proxyToken: 'secret' }
    const handler = await load()
    await expect(handler({ headers: {} })).rejects.toMatchObject({ statusCode: 401 })
    expect(await handler({ headers: { authorization: 'Bearer secret' } })).toBe(generated)
  })
})

describe('openapi schemas', () => {
  const doc = buildOpenApiDocument(typesenseServerRoutes) as any // eslint-disable-line @typescript-eslint/no-explicit-any
  const routeKeys = typesenseServerRoutes.map(r => `${r.method ?? 'get'} ${r.route}`)

  it('maps only known routes to operations that exist in the Typesense spec', () => {
    for (const [key, { id }] of Object.entries(routeOperations)) {
      expect(routeKeys, key).toContain(key)
      expect(Object.keys(spec.operations), key).toContain(id)
    }
  })

  it('describes every route that calls Typesense with a real response schema', () => {
    for (const { path, method, operation } of operations(doc)) {
      const schema = operation.responses[200].content[Object.keys(operation.responses[200].content)[0]!].schema
      const key = `${method} ${path.replace(/\{(\w+)\}/g, ':$1')}`
      if (routeOperations[key] && !/^(?:delete|post) /.test(key))
        expect(Object.keys(schema).length, key).toBeGreaterThan(0)
    }
  })

  it('resolves every $ref against the included schemas', () => {
    const refs = [...JSON.stringify(doc).matchAll(/#\/components\/schemas\/(\w+)/g)].map(m => m[1]!)
    expect(refs.length).toBeGreaterThan(0)
    for (const name of refs)
      expect(Object.keys(doc.components.schemas), name).toContain(name)
  })

  it('uses the Typesense schemas for bodies and responses', () => {
    expect(doc.paths['/api/typesense/collections'].post.requestBody.content['application/json'].schema).toEqual({ $ref: '#/components/schemas/CollectionSchema' })
    expect(doc.paths['/api/typesense/collections/{name}'].get.responses[200].content['application/json'].schema).toEqual({ $ref: '#/components/schemas/CollectionResponse' })
    expect(doc.paths['/api/typesense/documents/{collection}/search'].post.requestBody.content['application/json'].schema).toEqual({ $ref: '#/components/schemas/SearchParameters' })
    expect(doc.components.schemas.CollectionSchema.properties.default_sorting_field).toBeDefined()
  })

  it('documents the proxy-specific bodies and the status route', () => {
    const importBody = doc.paths['/api/typesense/documents/{collection}/import'].post.requestBody.content['application/json'].schema
    expect(importBody.required).toEqual(['documents'])
    expect(doc.paths['/api/typesense/status'].get.responses[200].content['application/json'].schema).toEqual({ $ref: '#/components/schemas/TypesenseStatus' })
    expect(Object.keys(doc.components.schemas)).toContain('TypesenseStatus')
  })

  it('only keeps override and custom entries that match a registered route', () => {
    const sample = buildOpenApiDocument(typesenseServerRoutes.filter(r => r.route === '/api/typesense/collections')) as any // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(Object.keys(sample.components.schemas)).not.toContain('SearchParameters')
  })

  it('documents forwarded query parameters', () => {
    const params = doc.paths['/api/typesense/documents/{collection}/export'].get.parameters.filter((p: { in: string }) => p.in === 'query')
    expect(params.length).toBeGreaterThan(0)
  })

  it('declares bearer auth and the 401 response, and requires it only when secured', () => {
    expect(doc.components.securitySchemes.bearerAuth).toMatchObject({ type: 'http', scheme: 'bearer' })
    expect(doc.security).toBeUndefined()
    expect(buildOpenApiDocument(typesenseServerRoutes, { secured: true }).security).toEqual([{ bearerAuth: [] }])
    for (const { operation } of operations(doc))
      expect(operation.responses[401]).toBeDefined()
  })
})
