# Migrating to v2

v2 makes the proxy routes secure by default and removes a few unsafe or unusable APIs. Go through the list below.

## Routes are secure by default

Without a `proxyToken`, `routes.readOnly` or `unsafeAllowPublic`, the module now registers only the read-only routes and logs a warning (before, every route was public and used the admin key).

```ts
// before: all routes, public
typesense: { url, apiKey }

// after: choose one
typesense: { url, apiKey, proxyToken: process.env.NUXT_TYPESENSE_PROXY_TOKEN } // all routes, bearer token
typesense: { url, apiKey, routes: { readOnly: true } } // search only
typesense: { url, apiKey, unsafeAllowPublic: true } // all routes; only with a typesense:authorize hook or gateway
```

## readOnly allowlist is much smaller

`readOnly` (and the fallback when there is no `proxyToken`) keeps only `GET /api/typesense/status` plus the `search` and `multi-search` POST routes. The proxy uses the admin key and anonymous callers can reach these routes, so only search-level data stays.

Removed from the allowlist (now require `proxyToken` or an authorize hook):

- `analytics/events` (raw user activity) and `documents/:collection/id/:id` (bypasses search-time rules)
- `collections` and `collections/:name` (schemas, embedding config)
- `alias`, `alias/:alias`
- `analytics/rules`, `analytics/rules/:ruleName`, `analytics/status`
- `curation_sets` and its items
- `presets`, `presets/:presetId`
- `stemming/dictionaries`, `stemming/dictionaries/:dictionaryId`
- `stopwords`, `stopwords/:setId`
- `synonym_sets` and its items
- `operations/schema_changes`

If a public app needs one of them, serve it from your own server route.

## /status no longer returns `url`

`GET /api/typesense/status` returns `{ name, version, healthy }`. Remove any use of `status.url`.

## Snapshot path

The snapshot route ignores a body path and writes only to the configured directory.

```ts
// before
await $fetch('/api/typesense/operations/snapshot', { method: 'POST', body: { snapshot_path: '/tmp/snap' } })

// after: nuxt.config.ts
typesense: { snapshotPath: '/var/lib/typesense/snapshots' }
await $fetch('/api/typesense/operations/snapshot', { method: 'POST' })
```

Without `snapshotPath` the route responds `400`.

## Scoped keys

`POST /api/typesense/key/scoped/:key` is removed (the parent key travelled in the URL). Set a search-only parent key and build keys in your own server route.

```ts
// before
await $fetch('/api/typesense/key/scoped/PARENT_KEY', { method: 'POST', body: { filter_by: 'user_id:=42' } })

// after: nuxt.config.ts (or NUXT_TYPESENSE_SCOPED_KEY_PARENT)
typesense: { scopedKeyParent: process.env.TYPESENSE_SEARCH_KEY }

// server/api/my-key.get.ts
export default defineEventHandler(event =>
  generateScopedKey(event, { filterBy: 'user_id:=42', expiresAt: Math.floor(Date.now() / 1000) + 3600 }))
```

## useTypesenseCollections removed

It always threw in client mode (a search-only key cannot list collections). Use server mode and `GET /api/typesense/collections` (needs `proxyToken` or an authorize hook).

```ts
// before
const { collectionInfos } = useTypesenseCollections()

// after
const { data } = await useFetch('/api/typesense/collections', { headers: { Authorization: `Bearer ${token}` } })
```

## typesense:authorize gets route metadata

The hook receives a second argument `{ route, method, params }`, so you can allow some routes and reject others.

```ts
nitroApp.hooks.hook('typesense:authorize', async (event, { route, method }) => {
  if (route.endsWith('/search') && method === 'POST') return
  if (!(await getUserSession(event)).user) throw createError({ statusCode: 401 })
})
```

## Environment variables

Runtime overrides use the `NUXT_TYPESENSE_*` names: `NUXT_TYPESENSE_URL`, `NUXT_TYPESENSE_API_KEY`, `NUXT_TYPESENSE_PROXY_TOKEN`, `NUXT_TYPESENSE_SCOPED_KEY_PARENT` (client mode: `NUXT_PUBLIC_TYPESENSE_URL`, `NUXT_PUBLIC_TYPESENSE_API_KEY`). See [Environment Variables](/guide/environment-variables).
