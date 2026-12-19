import type { SearchParameters } from '../api/models'

const toCamel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())

/**
 * Typesense documents its parameters in snake_case (`vector_query`, `query_by`), while the generated client
 * models use camelCase and silently drop unknown keys. Accept both so proxy callers can send either.
 */
export function normalizeSearchParameters<T extends object>(params: T): T {
  if (!params || typeof params !== 'object')
    return params
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [toCamel(key), value])) as T
}

const toSnake = (key: string) => key.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`)

/**
 * The reverse of `normalizeSearchParameters`: Typesense reads snake_case, so a camelCase `filterBy` embedded in a
 * scoped key would be ignored and leave the key unrestricted.
 */
export function snakeCaseSearchParameters<T extends object>(params: T): Record<string, unknown> {
  if (!params || typeof params !== 'object')
    return params
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [toSnake(key), value]))
}

/** Normalizes every entry of a multi-search `searches` body, leaving `union` and other fields untouched. */
export function normalizeMultiSearchSearches<T extends { searches?: object[] }>(body: T | undefined): T | undefined {
  if (!body || !Array.isArray(body.searches))
    return body
  return { ...body, searches: body.searches.map(normalizeSearchParameters) }
}

/**
 * Pins every search entry to the collection of the route, so `authorize` hooks and `routes.exclude` rules that
 * look at the route param cannot be bypassed by naming another collection in the body.
 */
export function forceCollection<T extends { searches?: object[] }>(body: T | undefined, collection: string | undefined): T | undefined {
  if (!body || !Array.isArray(body.searches) || !collection)
    return body
  return { ...body, searches: body.searches.map(search => ({ ...search, collection })) }
}

export interface VectorQueryOptions {
  /** Number of nearest neighbours to return (`k`). */
  k?: number
  /** Only consider vectors within this distance. */
  distanceThreshold?: number
  /** Weight of the vector score in hybrid search (0-1). */
  alpha?: number
  /** Find documents similar to this document id instead of passing a vector. */
  id?: string
  /** `ef` search parameter of the HNSW index. */
  ef?: number
}

/** Builds Typesense's `vector_query` string, e.g. `embedding:([0.1, 0.2], k:10)`. */
export function buildVectorQuery(field: string, vector: number[] | undefined, options: VectorQueryOptions = {}) {
  if (!field)
    throw new Error('A vector field name is required')
  if (!vector?.length && !options.id)
    throw new Error('Either a vector or a document id is required')

  const parts: string[] = []
  parts.push(vector?.length ? `[${vector.join(',')}]` : '')
  if (options.id)
    parts.push(`id:${options.id}`)
  if (options.k != null)
    parts.push(`k:${options.k}`)
  if (options.distanceThreshold != null)
    parts.push(`distance_threshold:${options.distanceThreshold}`)
  if (options.alpha != null)
    parts.push(`alpha:${options.alpha}`)
  if (options.ef != null)
    parts.push(`ef:${options.ef}`)

  return `${field}:(${parts.filter(Boolean).join(', ')})`
}

type Extra = Partial<SearchParameters>

/** Pure vector search: no text query, nearest neighbours of `vector`. */
export function vectorSearchParameters(field: string, vector: number[], options: VectorQueryOptions = {}, extra: Extra = {}): SearchParameters {
  return { q: '*', ...extra, vectorQuery: buildVectorQuery(field, vector, options) } as SearchParameters
}

/** Semantic search: Typesense embeds `q` itself using the auto-embedding field(s). Add text fields to `queryBy` for hybrid search. */
export function semanticSearchParameters(q: string, queryBy: string | string[], extra: Extra = {}): SearchParameters {
  return { ...extra, q, queryBy: Array.isArray(queryBy) ? queryBy.join(',') : queryBy } as SearchParameters
}

/** Conversational search (RAG): answers `q` with the configured conversation model; pass `conversationId` to continue a chat. */
export function conversationalSearchParameters(q: string, queryBy: string | string[], conversation: { modelId: string, conversationId?: string }, extra: Extra = {}): SearchParameters {
  return {
    ...semanticSearchParameters(q, queryBy, extra),
    conversation: true,
    conversationModelId: conversation.modelId,
    ...(conversation.conversationId && { conversationId: conversation.conversationId }),
  } as SearchParameters
}

// Free-form user data: keys inside these objects are never renamed
const FREE_FORM_KEYS = new Set(['metadata', 'document', 'documents'])

/**
 * Deeply converts snake_case keys to camelCase, the form the generated client models read. Typesense's own
 * wire format is snake_case, so request bodies may use either. Free-form objects such as `metadata` are kept as sent.
 */
export function camelizeKeys<T>(value: T): T {
  if (Array.isArray(value))
    return value.map(camelizeKeys) as T
  if (!value || typeof value !== 'object')
    return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [toCamel(key), FREE_FORM_KEYS.has(key) ? item : camelizeKeys(item)])) as T
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value))
    return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`
  return JSON.stringify(value) ?? 'null'
}

// cyrb53: a small, well-distributed 53-bit string hash (not cryptographic, only used for cache keys)
function hash53(text: string) {
  let h1 = 0xDEADBEEF
  let h2 = 0x41C6CE57
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** A short, order-independent `useAsyncData` key for a search, so large parameters (vectors) do not become huge keys. */
export function searchCacheKey(collection: string, parameters: unknown) {
  return `typesense-search:${collection}:${hash53(stableStringify(parameters))}`
}
