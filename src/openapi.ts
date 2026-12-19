import type { TypesenseRoute } from './routes'
import { routeOperations } from './openapi-operations'
import spec from './openapi-spec.json'

const prefix = '/api/typesense/'

// Route groups, keyed by the first path segment after /api/typesense/
const groups: Record<string, { tag: string, description: string }> = {
  'status': { tag: 'Status', description: 'Server status and version.' },
  'collections': { tag: 'Collections', description: 'Create, inspect, update and delete collections.' },
  'alias': { tag: 'Aliases', description: 'Stable names that point at a collection.' },
  'documents': { tag: 'Documents', description: 'Index, search, export, import and delete documents.' },
  'keys': { tag: 'API Keys', description: 'Manage API keys.' },
  'key': { tag: 'API Keys', description: 'Manage API keys.' },
  'analytics': { tag: 'Analytics', description: 'Analytics rules and events.' },
  'conversations': { tag: 'Conversations', description: 'Conversational search models.' },
  'curation_sets': { tag: 'Curation', description: 'Pin or hide results for a query.' },
  'nl_search_models': { tag: 'NL Search', description: 'Natural language search models.' },
  'presets': { tag: 'Presets', description: 'Stored search parameters.' },
  'stemming': { tag: 'Stemming', description: 'Word form dictionaries.' },
  'stopwords': { tag: 'Stopwords', description: 'Words removed from queries.' },
  'synonym_sets': { tag: 'Synonyms', description: 'Query synonym sets and their items.' },
  'operations': { tag: 'Operations', description: 'Snapshots, cache, compaction and leader election.' },
  'debug': { tag: 'Operations', description: 'Snapshots, cache, compaction and leader election.' },
  'config': { tag: 'Operations', description: 'Snapshots, cache, compaction and leader election.' },
  'metrics.json': { tag: 'Operations', description: 'Snapshots, cache, compaction and leader election.' },
  'stats.json': { tag: 'Operations', description: 'Snapshots, cache, compaction and leader election.' },
}

const summaries: Record<string, string> = {
  'get /api/typesense/status': 'Server status and version',
  'post /api/typesense/documents/:collection/search': 'Search a collection',
  'post /api/typesense/documents/:collection/multi-search': 'Run several searches in one request',
  'get /api/typesense/documents/:collection/export': 'Export documents as JSON Lines',
  'post /api/typesense/documents/:collection/import': 'Import documents from JSON Lines',
  'post /api/typesense/documents/:collection/delete': 'Delete documents matching a filter',
  'post /api/typesense/documents/:collection/update': 'Update documents matching a filter',
  'post /api/typesense/key/scoped/:key': 'Generate a scoped search key (deprecated)',
  'get /api/typesense/alias': 'List aliases',
  'post /api/typesense/operations/snapshot': 'Take a snapshot on the server',
  'post /api/typesense/operations/vote': 'Trigger a leader election',
  'post /api/typesense/operations/cache/clear': 'Clear the search cache',
  'post /api/typesense/operations/db/compact': 'Compact the database',
  'post /api/typesense/stemming/dictionaries/import': 'Import a stemming dictionary from JSON Lines',
}

// Routes kept for compatibility but replaced by something safer
const deprecatedRoutes = new Set(['post /api/typesense/key/scoped/:key'])

// Write routes that work without a request body
const noBody = new Set([
  'post /api/typesense/analytics/flush',
  'post /api/typesense/operations/cache/clear',
  'post /api/typesense/operations/db/compact',
  'post /api/typesense/operations/vote',
])

const verbs: Record<string, string> = { get: 'Get', post: 'Create', put: 'Upsert', patch: 'Update', delete: 'Delete' }

const toOpenApiPath = (route: string) => route.replace(/:(\w+)/g, '{$1}')

type Schema = Record<string, unknown>

interface SpecOperation {
  summary?: string
  description?: string
  query: Array<{ name: string, required: boolean, description?: string, schema?: Schema }>
  requestBody?: { required: boolean, schema?: Schema }
  responses: Record<string, { description?: string, schema?: Schema }>
}

const operations = spec.operations as unknown as Record<string, SpecOperation>
const specSchemas = spec.schemas as unknown as Record<string, Schema>

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })

/** An object schema made of an operation's query parameters (for proxy routes that take them as a JSON body). */
function queryObject(operationId: string): Schema {
  const query = operations[operationId]?.query ?? []
  return {
    type: 'object',
    properties: Object.fromEntries(query.map(p => [p.name, { ...p.schema, ...(p.description && { description: p.description }) }])),
  }
}

// The proxy reshapes some bodies compared to Typesense (parameters travel in the JSON body, not the query string)
const bodyOverrides: Record<string, { schema: Schema, required?: boolean, description?: string }> = {
  'post /api/typesense/documents/:collection/search': { schema: ref('SearchParameters'), required: true },
  'post /api/typesense/documents/:collection/multi-search': {
    required: true,
    schema: {
      type: 'object',
      required: ['multiSearchParameters'],
      properties: {
        multiSearchParameters: ref('MultiSearchParameters'),
        multiSearchSearchesParameter: ref('MultiSearchSearchesParameter'),
      },
    },
  },
  'post /api/typesense/documents/:collection/delete': { required: true, schema: queryObject('deleteDocuments') },
  'post /api/typesense/documents/:collection/update': {
    required: true,
    schema: {
      type: 'object',
      properties: { documents: { type: 'object', description: 'Fields to set on every matching document.' }, parameters: queryObject('updateDocuments') },
    },
  },
  'post /api/typesense/documents/:collection/import': {
    required: true,
    schema: {
      type: 'object',
      required: ['documents'],
      properties: { documents: { type: 'string', description: 'Documents as JSON Lines.' }, parameters: queryObject('importDocuments') },
    },
  },
  'post /api/typesense/documents/:collection': {
    required: true,
    description: 'Send `{ document, action, dirtyValues }`, or the bare document.',
    schema: {
      type: 'object',
      properties: {
        document: { type: 'object', additionalProperties: true },
        action: { type: 'string', enum: ['create', 'upsert', 'update', 'emplace'] },
        dirtyValues: { type: 'string', enum: ['coerce_or_reject', 'coerce_or_drop', 'drop', 'reject'] },
      },
    },
  },
  'patch /api/typesense/documents/:collection/id/:id': {
    required: true,
    description: 'Send `{ document, dirtyValues }`, or the bare partial document.',
    schema: {
      type: 'object',
      properties: {
        document: { type: 'object', additionalProperties: true },
        dirtyValues: { type: 'string', enum: ['coerce_or_reject', 'coerce_or_drop', 'drop', 'reject'] },
      },
    },
  },
  'post /api/typesense/stemming/dictionaries/import': {
    required: true,
    schema: {
      type: 'object',
      required: ['id', 'body'],
      properties: { id: { type: 'string', description: 'Dictionary id.' }, body: { type: 'string', description: 'Word mappings as JSON Lines.' } },
    },
  },
  'post /api/typesense/key/scoped/:key': {
    required: true,
    description: 'Deprecated: the parent key travels in the URL and ends up in logs. Build scoped keys on the server with `generateScopedKey(event, params)` instead. Search parameters to embed in the key; camelCase names are converted to Typesense snake_case.',
    schema: ref('SearchParameters'),
  },
}

// Routes the proxy computes itself, so there is no Typesense operation to copy a response from
const customResponses: Record<string, { schema: Schema, contentType?: string, description?: string }> = {
  'get /api/typesense/status': { schema: ref('TypesenseStatus') },
  'post /api/typesense/key/scoped/:key': { schema: { type: 'string' }, contentType: 'text/plain', description: 'The scoped search key.' },
}

const customSchemas: Record<string, Schema> = {
  TypesenseStatus: {
    type: 'object',
    required: ['name', 'healthy'],
    properties: {
      name: { type: 'string', examples: ['TYPESENSE'] },
      version: { type: 'string', description: 'Typesense server version.' },
      healthy: { type: 'boolean' },
    },
  },
  Error: {
    type: 'object',
    description: 'Typesense errors keep their status code and message. An unreachable server is 502, a missing parameter is 400 and an unexpected failure is a generic 500.',
    properties: {
      statusCode: { type: 'integer' },
      statusMessage: { type: 'string' },
      message: { type: 'string' },
    },
  },
}

function pathParameters(route: string) {
  return [...route.matchAll(/:(\w+)/g)].map(([, name]) => ({
    name,
    in: 'path' as const,
    required: true,
    schema: { type: 'string' },
  }))
}

function operationId(method: string, route: string) {
  const segments = route.slice(prefix.length).split('/').map(s => s.startsWith(':') ? `by_${s.slice(1)}` : s)
  return `${method}_${segments.join('_')}`.replace(/\W/g, '_')
}

function summaryFor(method: string, route: string, upstream?: SpecOperation) {
  const known = summaries[`${method} ${route}`]
  if (known)
    return known
  if (upstream?.summary)
    return upstream.summary
  const noun = route.slice(prefix.length).split('/').filter(s => !s.startsWith(':')).join(' ').replace(/_/g, ' ')
  return `${verbs[method] ?? method} ${noun}`
}

/** Every schema name referenced, directly or through other schemas, by the given value. */
function collectSchemaRefs(value: unknown, schemas: Record<string, Schema>, found = new Set<string>()) {
  for (const [, name] of JSON.stringify(value).matchAll(/#\/components\/schemas\/(\w+)/g)) {
    if (name && !found.has(name)) {
      found.add(name)
      if (schemas[name])
        collectSchemaRefs(schemas[name], schemas, found)
    }
  }
  return found
}

const content = (schema: Schema, contentType = 'application/json') => ({ [contentType]: { schema } })
const errorResponse = (description: string) => ({ description, content: content(ref('Error')) })

export interface OpenApiInfo {
  title?: string
  version?: string
  description?: string
  /** Declare the bearer token requirement of `proxyToken` on every operation. */
  secured?: boolean
}

/**
 * Describes the registered proxy routes as an OpenAPI 3.1 document. Request and response schemas come
 * from the Typesense OpenAPI spec (src/openapi-spec.json, refreshed with scripts/build-openapi-spec.mjs).
 */
export function buildOpenApiDocument(routes: TypesenseRoute[], info: OpenApiInfo = {}) {
  const paths: Record<string, Record<string, unknown>> = {}
  const usedTags = new Map<string, string>()
  const allSchemas = { ...specSchemas, ...customSchemas }

  for (const { route, method: declared } of routes) {
    // routes registered for every method only read
    const method = declared ?? 'get'
    const key = `${method} ${route}`
    const group = groups[route.slice(prefix.length).split('/')[0] ?? ''] ?? { tag: 'Other', description: 'Other routes.' }
    usedTags.set(group.tag, group.description)

    const mapped = routeOperations[key]
    const upstream = mapped ? operations[mapped.id] : undefined
    const custom = customResponses[key]
    const override = bodyOverrides[key]
    const pathParams = pathParameters(route)

    const hasBody = ['post', 'put', 'patch'].includes(method)
    const bodySchema = override?.schema ?? upstream?.requestBody?.schema ?? { type: 'object', additionalProperties: true }
    const successEntry = Object.entries(upstream?.responses ?? {}).find(([code]) => code.startsWith('2'))
    const successSchema = custom?.schema ?? successEntry?.[1].schema
    const successType = custom?.contentType ?? (successSchema?.type === 'string' ? 'text/plain' : 'application/json')

    const operation: Record<string, unknown> = {
      tags: [group.tag],
      summary: summaryFor(method, route, upstream),
      ...((override?.description ?? upstream?.description) && { description: override?.description ?? upstream?.description }),
      operationId: operationId(method, route),
      ...(deprecatedRoutes.has(key) && { deprecated: true }),
      parameters: [
        ...pathParams,
        ...(mapped?.query ? (upstream?.query ?? []).map(p => ({ name: p.name, in: 'query', required: p.required, ...(p.description && { description: p.description }), schema: p.schema ?? { type: 'string' } })) : []),
      ],
      ...(hasBody && {
        requestBody: {
          required: override?.required ?? (!noBody.has(key) && (upstream?.requestBody?.required ?? true)),
          content: content(bodySchema),
        },
      }),
      responses: {
        200: {
          description: custom?.description ?? successEntry?.[1].description ?? 'OK',
          content: content(successSchema ?? {}, successType),
        },
        400: errorResponse('Invalid request, such as a missing parameter.'),
        401: errorResponse('Rejected by `proxyToken` or the `typesense:authorize` hook.'),
        ...(pathParams.length && { 404: errorResponse('Not found on the Typesense server.') }),
        502: errorResponse('The Typesense server is unreachable.'),
        default: errorResponse('Error'),
      },
    }

    const openApiPath = toOpenApiPath(route)
    ;(paths[openApiPath] ??= {})[method] = operation
  }

  const used = collectSchemaRefs({ paths, error: ref('Error') }, allSchemas)
  const schemas = Object.fromEntries([...used].filter(name => allSchemas[name]).sort().map(name => [name, allSchemas[name]]))

  return {
    openapi: '3.1.0',
    info: {
      title: info.title ?? 'Typesense proxy routes',
      version: info.version ?? '1.0.0',
      description: info.description ?? `Routes registered by @sfxcode/nuxt-typesense. They call Typesense (${spec.version}) with the server API key. Protect them with \`proxyToken\` or the \`typesense:authorize\` hook; otherwise anyone who can reach the app can call them. Schemas follow Typesense's snake_case; camelCase keys are accepted too.`,
    },
    // relative to wherever the document is served, so it works behind any host or base path
    servers: [{ url: '/' }],
    ...(info.secured && { security: [{ bearerAuth: [] }] }),
    tags: [...usedTags].map(([name, description]) => ({ name, description })),
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', description: 'The `proxyToken` module option.' },
      },
      schemas,
    },
  }
}

export type OpenApiDocument = ReturnType<typeof buildOpenApiDocument>
