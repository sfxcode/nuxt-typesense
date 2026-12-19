import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { filterTypesenseRoutes, typesenseServerRoutes, unmatchedExcludes } from '../src/routes'

const srcDir = resolve(__dirname, '../src')
const apiDir = join(srcDir, 'runtime/server/api/typesense')

const handlerFile = (handler: string) => `${join(srcDir, handler)}.ts`

function listHandlerFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? listHandlerFiles(full) : [full]
  })
}

describe('route table', () => {
  it('points every route at an existing handler file', () => {
    const missing = typesenseServerRoutes.filter(r => !existsSync(handlerFile(r.handler)))
    expect(missing).toEqual([])
  })

  it('has no duplicate route and method pairs', () => {
    const keys = typesenseServerRoutes.map(r => `${r.method ?? 'all'} ${r.route}`)
    expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([])
  })

  it('registers every handler file', () => {
    const registered = new Set(typesenseServerRoutes.map(r => handlerFile(r.handler)))
    const orphans = listHandlerFiles(apiDir).filter(file => !registered.has(file)).map(file => relative(srcDir, file))
    expect(orphans).toEqual([])
  })

  it('wraps every handler with defineTypesenseHandler', () => {
    const unwrapped = listHandlerFiles(apiDir)
      .filter(file => !readFileSync(file, 'utf8').includes('export default defineTypesenseHandler('))
      .map(file => relative(srcDir, file))
    expect(unwrapped).toEqual([])
  })

  it('declares route params that the handlers read', () => {
    const paramPattern = /getRouterParam\(event, '(\w+)'\)/g
    const mismatched = typesenseServerRoutes.flatMap((r) => {
      const source = readFileSync(handlerFile(r.handler), 'utf8')
      return [...source.matchAll(paramPattern)]
        .map(m => m[1])
        .filter(param => !r.route.includes(`:${param}`))
        .map(param => `${r.route} (${param})`)
    })
    expect(mismatched).toEqual([])
  })
})

describe('filterTypesenseRoutes', () => {
  const route = (path: string, method?: 'get' | 'post' | 'put' | 'delete') => ({ route: path, method, handler: './x' })
  const routes = [
    route('/api/typesense/status'),
    route('/api/typesense/collections', 'get'),
    route('/api/typesense/collections', 'post'),
    route('/api/typesense/collections/:name', 'delete'),
    route('/api/typesense/documents/:collection/search', 'post'),
    route('/api/typesense/documents/:collection/multi-search', 'post'),
    route('/api/typesense/documents/:collection/import', 'post'),
    route('/api/typesense/keys', 'get'),
    route('/api/typesense/debug', 'get'),
  ]
  const paths = (list: ReturnType<typeof route>[]) => list.map(r => `${r.method ?? 'all'} ${r.route}`)

  it('keeps everything by default', () => {
    expect(filterTypesenseRoutes(routes)).toEqual(routes)
    expect(filterTypesenseRoutes(routes, {})).toEqual(routes)
  })

  it('readOnly keeps status, search and multi-search, but drops collections, keys and debug', () => {
    expect(paths(filterTypesenseRoutes(routes, { readOnly: true }))).toEqual([
      'all /api/typesense/status',
      'post /api/typesense/documents/:collection/search',
      'post /api/typesense/documents/:collection/multi-search',
    ])
  })

  it('excludes by prefix on path segment boundaries', () => {
    const kept = paths(filterTypesenseRoutes(routes, { exclude: ['/api/typesense/key'] }))
    expect(kept).toContain('get /api/typesense/keys')
    expect(paths(filterTypesenseRoutes(routes, { exclude: ['/api/typesense/keys'] }))).not.toContain('get /api/typesense/keys')
  })

  it('ignores trailing slashes and matches exact routes', () => {
    const kept = paths(filterTypesenseRoutes(routes, { exclude: ['/api/typesense/keys/', '/api/typesense/status'] }))
    expect(kept).not.toContain('get /api/typesense/keys')
    expect(kept).not.toContain('all /api/typesense/status')
  })

  it('combines readOnly and exclude', () => {
    const kept = paths(filterTypesenseRoutes(routes, { readOnly: true, exclude: ['/api/typesense/documents/:collection/multi-search'] }))
    expect(kept).not.toContain('post /api/typesense/documents/:collection/multi-search')
    expect(kept).toContain('post /api/typesense/documents/:collection/search')
  })

  it('keeps keys and debug when readOnly is off', () => {
    const kept = paths(filterTypesenseRoutes(routes, {}))
    expect(kept).toContain('get /api/typesense/keys')
    expect(kept).toContain('get /api/typesense/debug')
  })

  it('never lets a real read-only config expose a write route', () => {
    const writes = filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true })
      .filter(r => r.method && r.method !== 'get')
      .map(r => `${r.method} ${r.route}`)
    const all = filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true }).map(r => r.route)
    expect(all.some(r => r.startsWith('/api/typesense/keys') || r === '/api/typesense/debug')).toBe(false)
    expect(writes).toEqual([
      'post /api/typesense/documents/:collection/search',
      'post /api/typesense/documents/:collection/multi-search',
    ])
  })
})

describe('route table', () => {
  it('points every route at an existing handler file', () => {
    for (const { route, method, handler } of typesenseServerRoutes) {
      const file = fileURLToPath(new URL(`../src/${handler.replace('./', '')}.ts`, import.meta.url))
      expect(existsSync(file), `${method ?? 'get'} ${route} -> ${handler}`).toBe(true)
    }
  })

  it('registers every route for a specific method', () => {
    expect(typesenseServerRoutes.filter(r => !r.method)).toEqual([])
  })

  it('has no duplicate method and route pairs', () => {
    const keys = typesenseServerRoutes.map(r => `${r.method ?? 'get'} ${r.route}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('pins the read-only surface so new routes need a conscious decision', () => {
    const kept = filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true }).map(r => `${r.method ?? 'get'} ${r.route}`)
    expect(kept).toHaveLength(3)
    expect(kept.filter(r => r.startsWith('get '))).toEqual(['get /api/typesense/status'])
    expect(kept.filter(r => !r.startsWith('get '))).toEqual([
      'post /api/typesense/documents/:collection/search',
      'post /api/typesense/documents/:collection/multi-search',
    ])
  })

  it('keeps sensitive reads out of readOnly', () => {
    const kept = filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true }).map(r => r.route)
    for (const hidden of ['/api/typesense/keys', '/api/typesense/debug', '/api/typesense/metrics.json', '/api/typesense/stats.json', '/api/typesense/conversations/models', '/api/typesense/nl_search_models', '/api/typesense/documents/:collection/export', '/api/typesense/documents/:collection/id/:id', '/api/typesense/collections', '/api/typesense/collections/:name', '/api/typesense/alias', '/api/typesense/analytics/rules', '/api/typesense/analytics/status', '/api/typesense/curation_sets', '/api/typesense/operations/schema_changes', '/api/typesense/presets', '/api/typesense/stemming/dictionaries', '/api/typesense/stopwords', '/api/typesense/synonym_sets'])
      expect(kept, hidden).not.toContain(hidden)
    const events = filterTypesenseRoutes(typesenseServerRoutes, { readOnly: true }).filter(r => r.route === '/api/typesense/analytics/events')
    expect(events).toEqual([])
    expect(kept).toContain('/api/typesense/status')
  })

  it('does not keep unlisted routes under readOnly', () => {
    const extra = [{ route: '/api/typesense/brand_new', method: 'get' as const, handler: './x' }]
    expect(filterTypesenseRoutes(extra, { readOnly: true })).toEqual([])
    expect(filterTypesenseRoutes(extra, {})).toEqual(extra)
  })

  it('reports exclude entries that match no route', () => {
    expect(unmatchedExcludes(typesenseServerRoutes, ['/api/typesense/keys', '/api/typesense/colections/', '/api/typesense/key'])).toEqual(['/api/typesense/colections', '/api/typesense/key'])
    expect(unmatchedExcludes(typesenseServerRoutes)).toEqual([])
  })
})
