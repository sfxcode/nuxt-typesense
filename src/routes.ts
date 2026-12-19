import type { ModuleOptions } from './options'

export type TypesenseRoute = {
  route: string
  method?: 'get' | 'post' | 'patch' | 'delete' | 'put' | 'head' | 'options' | 'trace' | 'connect'
  handler: string
}

export const typesenseServerRoutes: TypesenseRoute[] = [
  { route: '/api/typesense/status', method: 'get', handler: './runtime/server/api/typesense/status' },

  { route: '/api/typesense/collections', method: 'get', handler: './runtime/server/api/typesense/collections/index.get' },
  { route: '/api/typesense/collections', method: 'post', handler: './runtime/server/api/typesense/collections/index.post' },
  { route: '/api/typesense/collections/:name', method: 'get', handler: './runtime/server/api/typesense/collections/[name].get' },
  { route: '/api/typesense/collections/:name', method: 'patch', handler: './runtime/server/api/typesense/collections/[name].patch' },
  { route: '/api/typesense/collections/:name', method: 'delete', handler: './runtime/server/api/typesense/collections/[name].delete' },

  { route: '/api/typesense/alias', method: 'get', handler: './runtime/server/api/typesense/alias/index.get' },
  { route: '/api/typesense/alias/:alias', method: 'get', handler: './runtime/server/api/typesense/alias/[alias].get' },
  { route: '/api/typesense/alias/:alias', method: 'put', handler: './runtime/server/api/typesense/alias/[alias].put' },
  { route: '/api/typesense/alias/:alias', method: 'delete', handler: './runtime/server/api/typesense/alias/[alias].delete' },

  { route: '/api/typesense/analytics/events', method: 'get', handler: './runtime/server/api/typesense/analytics/events.get' },
  { route: '/api/typesense/analytics/events', method: 'post', handler: './runtime/server/api/typesense/analytics/events.post' },
  { route: '/api/typesense/analytics/flush', method: 'post', handler: './runtime/server/api/typesense/analytics/flush.post' },
  { route: '/api/typesense/analytics/rules', method: 'get', handler: './runtime/server/api/typesense/analytics/rules/index' },
  { route: '/api/typesense/analytics/rules', method: 'post', handler: './runtime/server/api/typesense/analytics/rules/index' },
  { route: '/api/typesense/analytics/rules/:ruleName', method: 'get', handler: './runtime/server/api/typesense/analytics/rules/[ruleName]' },
  { route: '/api/typesense/analytics/rules/:ruleName', method: 'put', handler: './runtime/server/api/typesense/analytics/rules/[ruleName]' },
  { route: '/api/typesense/analytics/rules/:ruleName', method: 'delete', handler: './runtime/server/api/typesense/analytics/rules/[ruleName]' },
  { route: '/api/typesense/analytics/status', method: 'get', handler: './runtime/server/api/typesense/analytics/status.get' },

  { route: '/api/typesense/conversations/models', method: 'get', handler: './runtime/server/api/typesense/conversations/models/index' },
  { route: '/api/typesense/conversations/models', method: 'post', handler: './runtime/server/api/typesense/conversations/models/index' },
  { route: '/api/typesense/conversations/models/:modelId', method: 'get', handler: './runtime/server/api/typesense/conversations/models/[modelId]' },
  { route: '/api/typesense/conversations/models/:modelId', method: 'put', handler: './runtime/server/api/typesense/conversations/models/[modelId]' },
  { route: '/api/typesense/conversations/models/:modelId', method: 'delete', handler: './runtime/server/api/typesense/conversations/models/[modelId]' },

  { route: '/api/typesense/curation_sets', method: 'get', handler: './runtime/server/api/typesense/curation_sets/index' },
  { route: '/api/typesense/curation_sets/:curationSetName', method: 'get', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]' },
  { route: '/api/typesense/curation_sets/:curationSetName', method: 'put', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]' },
  { route: '/api/typesense/curation_sets/:curationSetName', method: 'delete', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]' },
  { route: '/api/typesense/curation_sets/:curationSetName/items', method: 'get', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]/items/index' },
  { route: '/api/typesense/curation_sets/:curationSetName/items', method: 'post', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]/items/index' },
  { route: '/api/typesense/curation_sets/:curationSetName/items/:itemId', method: 'get', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]/items/[itemId]' },
  { route: '/api/typesense/curation_sets/:curationSetName/items/:itemId', method: 'put', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]/items/[itemId]' },
  { route: '/api/typesense/curation_sets/:curationSetName/items/:itemId', method: 'delete', handler: './runtime/server/api/typesense/curation_sets/[curationSetName]/items/[itemId]' },

  { route: '/api/typesense/debug', method: 'get', handler: './runtime/server/api/typesense/debug.get' },

  { route: '/api/typesense/nl_search_models', method: 'get', handler: './runtime/server/api/typesense/nl_search_models/index' },
  { route: '/api/typesense/nl_search_models', method: 'post', handler: './runtime/server/api/typesense/nl_search_models/index' },
  { route: '/api/typesense/nl_search_models/:modelId', method: 'get', handler: './runtime/server/api/typesense/nl_search_models/[modelId]' },
  { route: '/api/typesense/nl_search_models/:modelId', method: 'put', handler: './runtime/server/api/typesense/nl_search_models/[modelId]' },
  { route: '/api/typesense/nl_search_models/:modelId', method: 'delete', handler: './runtime/server/api/typesense/nl_search_models/[modelId]' },

  { route: '/api/typesense/config', method: 'post', handler: './runtime/server/api/typesense/operations/config.post' },
  { route: '/api/typesense/metrics.json', method: 'get', handler: './runtime/server/api/typesense/operations/metrics.json.get' },
  { route: '/api/typesense/operations/cache/clear', method: 'post', handler: './runtime/server/api/typesense/operations/cache/clear.post' },
  { route: '/api/typesense/operations/db/compact', method: 'post', handler: './runtime/server/api/typesense/operations/db/compact.post' },
  { route: '/api/typesense/operations/schema_changes', method: 'get', handler: './runtime/server/api/typesense/operations/schema_changes.get' },
  { route: '/api/typesense/operations/snapshot', method: 'post', handler: './runtime/server/api/typesense/operations/snapshot.post' },
  { route: '/api/typesense/operations/vote', method: 'post', handler: './runtime/server/api/typesense/operations/vote.post' },
  { route: '/api/typesense/stats.json', method: 'get', handler: './runtime/server/api/typesense/operations/stats.json.get' },

  { route: '/api/typesense/presets', method: 'get', handler: './runtime/server/api/typesense/presets/index' },
  { route: '/api/typesense/presets/:presetId', method: 'get', handler: './runtime/server/api/typesense/presets/[presetId]' },
  { route: '/api/typesense/presets/:presetId', method: 'put', handler: './runtime/server/api/typesense/presets/[presetId]' },
  { route: '/api/typesense/presets/:presetId', method: 'delete', handler: './runtime/server/api/typesense/presets/[presetId]' },

  { route: '/api/typesense/stemming/dictionaries', method: 'get', handler: './runtime/server/api/typesense/stemming/dictionaries/index' },
  { route: '/api/typesense/stemming/dictionaries/import', method: 'post', handler: './runtime/server/api/typesense/stemming/dictionaries/import.post' },
  { route: '/api/typesense/stemming/dictionaries/:dictionaryId', method: 'get', handler: './runtime/server/api/typesense/stemming/dictionaries/[dictionaryId]' },

  { route: '/api/typesense/stopwords', method: 'get', handler: './runtime/server/api/typesense/stopwords/index' },
  { route: '/api/typesense/stopwords/:setId', method: 'get', handler: './runtime/server/api/typesense/stopwords/[setId]' },
  { route: '/api/typesense/stopwords/:setId', method: 'put', handler: './runtime/server/api/typesense/stopwords/[setId]' },
  { route: '/api/typesense/stopwords/:setId', method: 'delete', handler: './runtime/server/api/typesense/stopwords/[setId]' },

  { route: '/api/typesense/synonym_sets', method: 'get', handler: './runtime/server/api/typesense/synonyms/index' },
  { route: '/api/typesense/synonym_sets/:synonymSetName', method: 'get', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]' },
  { route: '/api/typesense/synonym_sets/:synonymSetName', method: 'put', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]' },
  { route: '/api/typesense/synonym_sets/:synonymSetName', method: 'delete', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]' },
  { route: '/api/typesense/synonym_sets/:synonymSetName/items', method: 'get', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]/items/index' },
  { route: '/api/typesense/synonym_sets/:synonymSetName/items', method: 'post', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]/items/index' },
  { route: '/api/typesense/synonym_sets/:synonymSetName/items/:itemId', method: 'get', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]/items/[itemId]' },
  { route: '/api/typesense/synonym_sets/:synonymSetName/items/:itemId', method: 'put', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]/items/[itemId]' },
  { route: '/api/typesense/synonym_sets/:synonymSetName/items/:itemId', method: 'delete', handler: './runtime/server/api/typesense/synonyms/[synonymSetName]/items/[itemId]' },

  { route: '/api/typesense/documents/:collection', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/index.post' },
  { route: '/api/typesense/documents/:collection/search', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/search.post' },
  { route: '/api/typesense/documents/:collection/multi-search', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/multi-search.post' },
  { route: '/api/typesense/documents/:collection/export', method: 'get', handler: './runtime/server/api/typesense/documents/[collection]/export.get' },
  { route: '/api/typesense/documents/:collection/import', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/import.post' },
  { route: '/api/typesense/documents/:collection/delete', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/delete.post' },
  { route: '/api/typesense/documents/:collection/update', method: 'post', handler: './runtime/server/api/typesense/documents/[collection]/update.post' },
  { route: '/api/typesense/documents/:collection/id/:id', method: 'get', handler: './runtime/server/api/typesense/documents/[collection]/id/[id].get' },
  { route: '/api/typesense/documents/:collection/id/:id', method: 'patch', handler: './runtime/server/api/typesense/documents/[collection]/id/[id].patch' },
  { route: '/api/typesense/documents/:collection/id/:id', method: 'delete', handler: './runtime/server/api/typesense/documents/[collection]/id/[id].delete' },

  { route: '/api/typesense/keys', method: 'get', handler: './runtime/server/api/typesense/keys/index.get' },
  { route: '/api/typesense/keys', method: 'post', handler: './runtime/server/api/typesense/keys/index.post' },
  { route: '/api/typesense/keys/:id', method: 'get', handler: './runtime/server/api/typesense/keys/[id].get' },
  { route: '/api/typesense/keys/:id', method: 'delete', handler: './runtime/server/api/typesense/keys/[id].delete' },

  { route: '/api/typesense/key/scoped/:key', method: 'post', handler: './runtime/server/api/typesense/key/scoped/[key].post' },
]

const readOnlyPostRoutes = new Set([
  '/api/typesense/documents/:collection/search',
  '/api/typesense/documents/:collection/multi-search',
])

// readOnly is an allowlist: a GET route is only kept when its path is listed here, so a route added to the
// table later stays hidden from read-only apps until someone reviews it. Keys, debug info, server metrics and stats,
// conversation and NL model lists, and document export and lookup by id (they bypass search-time rules), and analytics events (raw user activity) are deliberately absent.
const readOnlyAllowedPrefixes = [
  '/api/typesense/status',
  '/api/typesense/collections',
  '/api/typesense/alias',
  '/api/typesense/analytics/rules',
  '/api/typesense/analytics/status',
  '/api/typesense/curation_sets',
  '/api/typesense/operations/schema_changes',
  '/api/typesense/presets',
  '/api/typesense/stemming',
  '/api/typesense/stopwords',
  '/api/typesense/synonym_sets',
]

const matchesPrefix = (route: string, prefix: string) => route === prefix || route.startsWith(`${prefix}/`)

export function filterTypesenseRoutes(routes: TypesenseRoute[], options: ModuleOptions['routes'] = {}) {
  const exclude = (options.exclude ?? []).map(prefix => prefix.replace(/\/+$/, ''))

  return routes.filter(({ route, method }) => {
    if (exclude.some(prefix => matchesPrefix(route, prefix)))
      return false
    if (!options.readOnly)
      return true
    if (method && method !== 'get')
      return method === 'post' && readOnlyPostRoutes.has(route)
    return readOnlyAllowedPrefixes.some(prefix => matchesPrefix(route, prefix))
  })
}

/** `exclude` entries that match no route, usually a typo that would leave the route exposed. */
export function unmatchedExcludes(routes: TypesenseRoute[], exclude: string[] = []) {
  return exclude
    .map(prefix => prefix.replace(/\/+$/, ''))
    .filter(prefix => !routes.some(({ route }) => matchesPrefix(route, prefix)))
}
