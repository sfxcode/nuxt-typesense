# Server Routes

The module automatically registers server API routes that proxy requests to your Typesense instance. These routes are available in both SSR and client-side contexts.

::: warning Security Note
Server routes use the API key configured in your `nuxt.config.ts` server runtime config, keeping your credentials secure. Never expose your admin API key to the client. The routes are only registered in server mode: with `clientMode: true` there is no server key, so none of them exist.
:::

## Access control

Without protection, only the read-only routes are registered. The routes use the server key, so unless you set `proxyToken` or `routes.readOnly`, the module registers just the read-only allowlist and logs a warning. Set `proxyToken` to register every route, or `unsafeAllowPublic: true` if a `typesense:authorize` hook (or a gateway) protects them. This is a breaking change from earlier versions, which registered every route openly. Protect the routes:

- `proxyToken` (or the `NUXT_TYPESENSE_PROXY_TOKEN` environment variable): every request, including the OpenAPI route, must send `Authorization: Bearer <token>`. A missing or wrong token is a `401`.
- The `typesense:authorize` Nitro hook runs before every route. Throw to reject the request, for example for session checks.
- `routes.readOnly` and `routes.exclude` limit which routes exist at all.

See [Module Options](/guide/configuration#proxytoken-and-the-typesense-authorize-hook) for examples.

## Request bodies

Request bodies use Typesense's own snake_case names (`default_sorting_field`, `query_by`, `filter_by`); camelCase (`queryBy`) is accepted as well. Free-form objects, such as a collection's `metadata` or your documents, are passed through unchanged. A body that leaves out a required list, such as `fields` when creating a collection, is a `400` that names the field.

Parameters that Typesense takes in the query string for `export`, `import`, `delete`, `update` and the collection list are sent as query parameters on `GET` routes and in the JSON body on `POST` routes, as described below.

## OpenAPI description

With `openAPI: true` the module also serves `GET /api/typesense/openapi.json`, an OpenAPI 3.1 document of every route on this page that is registered. See [Module Options](/guide/configuration#openapi).

## Error responses

Errors from Typesense are passed through with their original status code and message, so clients can handle them normally:

| Situation | Status | Message |
|-----------|--------|---------|
| Typesense returns an error (not found, invalid schema, bad key, ...) | Typesense's status | Typesense's own message |
| Typesense is unreachable | `502` | `Typesense server is unreachable` |
| Required parameter missing from the request | `400` | Describes the missing parameter |
| Rejected by `proxyToken` or the `typesense:authorize` hook | `401` or the hook's status | `Unauthorized` or the hook's message |
| Typesense url or key not configured | `500` | Says which setting is missing |
| Anything unexpected | `500` | `Internal server error` (details go to the server log only) |

```typescript
try {
  await $fetch('/api/typesense/collections/missing')
}
catch (error) {
  // error.statusCode === 404, error.data.message === 'No collection with name `missing` found.'
}
```

## Status & Health

### GET `/api/typesense/status`

Get the status and health information of your Typesense server.

**Response:**
```typescript
{
  name: 'TYPESENSE',
  version: string,
  healthy: boolean
}
```

**Example:**
```typescript
// In a component or page
const { data: status } = await useFetch('/api/typesense/status')
console.log(status.value) // { name: 'TYPESENSE', version: '...', healthy: true }
```

## Collections

### GET `/api/typesense/collections`

Retrieve all collections from your Typesense instance.

**Response:** Array of collection schemas

**Example:**
```typescript
const { data: collections } = await useFetch('/api/typesense/collections')
```

### POST `/api/typesense/collections`

Create a new collection.

**Request Body:**
```typescript
{
  name: string
  fields: Array<{
    name: string
    type: string
    facet?: boolean
    optional?: boolean
    index?: boolean
  }>
  default_sorting_field?: string
}
```

**Example:**
```typescript
const { data: collection } = await useFetch('/api/typesense/collections', {
  method: 'POST',
  body: {
    name: 'products',
    fields: [
      { name: 'id', type: 'string' },
      { name: 'name', type: 'string' },
      { name: 'price', type: 'float' },
      { name: 'category', type: 'string', facet: true }
    ],
    default_sorting_field: 'price'
  }
})
```

### GET `/api/typesense/collections/:name`

Get details of a specific collection.

**Parameters:**
- `name` - Collection name

**Example:**
```typescript
const { data: collection } = await useFetch('/api/typesense/collections/products')
```

### PATCH `/api/typesense/collections/:name`

Update a collection's schema.

**Parameters:**
- `name` - Collection name

**Request Body:** Collection schema updates

**Example:**
```typescript
const { data } = await useFetch('/api/typesense/collections/products', {
  method: 'PATCH',
  body: {
    fields: [
      { name: 'rating', type: 'float', drop: false }
    ]
  }
})
```

### DELETE `/api/typesense/collections/:name`

Delete a collection and all its documents.

**Parameters:**
- `name` - Collection name

**Example:**
```typescript
await $fetch('/api/typesense/collections/old_products', {
  method: 'DELETE'
})
```

## Collection Aliases

Collection aliases allow you to reference a collection by an alternative name, making it easier to switch between collections without changing your application code.

### GET `/api/typesense/alias`

List all collection aliases.

```typescript
const { aliases } = await $fetch('/api/typesense/alias')
```

### GET `/api/typesense/alias/:alias`

Get the collection associated with an alias.

**Parameters:**
- `alias` - Alias name

**Example:**
```typescript
const { data: aliasInfo } = await useFetch('/api/typesense/alias/current_products')
```

### PUT `/api/typesense/alias/:alias`

Create or update an alias to point to a collection.

**Parameters:**
- `alias` - Alias name

**Request Body:**
```typescript
{
  collection_name: string
}
```

**Example:**
```typescript
await $fetch('/api/typesense/alias/current_products', {
  method: 'PUT',
  body: {
    collection_name: 'products_v2'
  }
})
```

### DELETE `/api/typesense/alias/:alias`

Delete an alias.

**Parameters:**
- `alias` - Alias name

**Example:**
```typescript
await $fetch('/api/typesense/alias/old_alias', {
  method: 'DELETE'
})
```

## Documents

### POST `/api/typesense/documents/:collection`

Create or index a single document in a collection.

**Parameters:**
- `collection` - Collection name

**Request Body:** Document object matching the collection schema

**Example:**
```typescript
const { data: document } = await useFetch('/api/typesense/documents/products', {
  method: 'POST',
  body: {
    id: '1',
    name: 'Laptop',
    price: 999.99,
    category: 'Electronics'
  }
})
```

### POST `/api/typesense/documents/:collection/search`

Search for documents in a collection.

**Parameters:**
- `collection` - Collection name

**Request Body:** Search parameters
```typescript
{
  q: string              // Query text
  query_by: string       // Fields to query against
  filter_by?: string     // Filter conditions
  sort_by?: string       // Sort order
  facet_by?: string      // Fields to facet
  max_facet_values?: number
  per_page?: number      // Results per page (default: 10)
  page?: number          // Page number (default: 1)
  // ... and many more search parameters
}
```

**Example:**
```typescript
const { data: results } = await useFetch('/api/typesense/documents/products/search', {
  method: 'POST',
  body: {
    q: 'laptop',
    query_by: 'name,description',
    filter_by: 'price:<1000',
    sort_by: 'price:asc',
    per_page: 20
  }
})
```

### POST `/api/typesense/documents/:collection/multi-search`

Perform multiple searches in a single HTTP request for better performance.

**Parameters:**
- `collection` - Collection name

**Request Body:**

The `collection` of every search entry is forced to the route parameter, so `authorize` hooks and `routes.exclude` rules that look at the route cannot be bypassed by naming another collection in the body.

```typescript
{
  searches: Array<{
    q: string
    query_by: string
    // ... other search parameters
  }>
}
```

**Example:**
```typescript
const { data: results } = await useFetch('/api/typesense/documents/products/multi-search', {
  method: 'POST',
  body: {
    searches: [
      { q: 'laptop', query_by: 'name' },
      { q: 'phone', query_by: 'name' }
    ]
  }
})
```

### GET `/api/typesense/documents/:collection/export`

Export all documents from a collection as JSONL.

**Parameters:**
- `collection` - Collection name

**Example:**
```typescript
const { data: documents } = await useFetch('/api/typesense/documents/products/export')
```

### POST `/api/typesense/documents/:collection/import`

Import multiple documents at once using JSONL format.

**Parameters:**
- `collection` - Collection name

**Request Body:**
```typescript
{
  documents: string      // JSONL string (one JSON object per line)
  parameters?: {
    action?: 'create' | 'update' | 'upsert' | 'emplace'
    batch_size?: number
    dirty_values?: 'coerce_or_reject' | 'coerce_or_drop' | 'drop' | 'reject'
  }
}
```

**Example:**
```typescript
const documentsJsonl = `{"id":"1","name":"Product 1","price":10}
{"id":"2","name":"Product 2","price":20}`

const { data: result } = await useFetch('/api/typesense/documents/products/import', {
  method: 'POST',
  body: {
    documents: documentsJsonl,
    parameters: {
      action: 'upsert',
      batch_size: 100
    }
  }
})
```

### POST `/api/typesense/documents/:collection/delete`

Delete documents matching a filter query.

**Parameters:**
- `collection` - Collection name

**Request Body:**
```typescript
{
  filter_by: string      // Filter expression
}
```

**Example:**
```typescript
await $fetch('/api/typesense/documents/products/delete', {
  method: 'POST',
  body: {
    filter_by: 'price:>1000'
  }
})
```

### POST `/api/typesense/documents/:collection/update`

Update documents matching a filter query.

**Parameters:**
- `collection` - Collection name

**Request Body:**
```typescript
{
  filter_by: string      // Filter expression
  updates: object        // Fields to update
}
```

**Example:**
```typescript
await $fetch('/api/typesense/documents/products/update', {
  method: 'POST',
  body: {
    filter_by: 'category:=Electronics',
    updates: {
      discount: 10
    }
  }
})
```

### GET `/api/typesense/documents/:collection/id/:id`

Retrieve a specific document by its ID.

**Parameters:**
- `collection` - Collection name
- `id` - Document ID

**Example:**
```typescript
const { data: document } = await useFetch('/api/typesense/documents/products/id/123')
```

### PATCH `/api/typesense/documents/:collection/id/:id`

Update specific fields of a document.

**Parameters:**
- `collection` - Collection name
- `id` - Document ID

**Request Body:** Partial document with fields to update

**Example:**
```typescript
await $fetch('/api/typesense/documents/products/id/123', {
  method: 'PATCH',
  body: {
    price: 899.99,
    inStock: true
  }
})
```

### DELETE `/api/typesense/documents/:collection/id/:id`

Delete a specific document.

**Parameters:**
- `collection` - Collection name
- `id` - Document ID

**Example:**
```typescript
await $fetch('/api/typesense/documents/products/id/123', {
  method: 'DELETE'
})
```

## API Keys

::: danger Admin API Key Required
Key management endpoints require an admin API key. Use these carefully and only in server-side code.
:::

### GET `/api/typesense/keys`

Retrieve all API keys.

**Example:**
```typescript
const { data: keys } = await useFetch('/api/typesense/keys')
```

### POST `/api/typesense/keys`

Create a new API key.

**Request Body:**
```typescript
{
  description: string
  actions: string[]        // e.g., ['documents:search', 'documents:get']
  collections: string[]    // Collections this key can access
  expires_at?: number      // Unix timestamp
  value?: string           // Custom key value (optional)
}
```

**Example:**
```typescript
const { data: key } = await useFetch('/api/typesense/keys', {
  method: 'POST',
  body: {
    description: 'Search-only key',
    actions: ['documents:search'],
    collections: ['products'],
    expires_at: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 30) // 30 days
  }
})
```

### GET `/api/typesense/keys/:id`

Get details of a specific API key.

**Parameters:**
- `id` - Key ID

**Example:**
```typescript
const { data: key } = await useFetch('/api/typesense/keys/123')
```

### DELETE `/api/typesense/keys/:id`

Delete an API key.

**Parameters:**
- `id` - Key ID

**Example:**
```typescript
await $fetch('/api/typesense/keys/123', {
  method: 'DELETE'
})
```

## Scoped API Keys

### POST `/api/typesense/key/scoped/:key`

::: warning Deprecated
The parent key travels in the URL (and ends up in logs), and anyone who holds it can build keys without this route. Build scoped keys on the server instead with the auto-imported helper `generateScopedKey(event, params)`, which reads a search-only parent key from private runtime config (`scopedKeyParent` option or `NUXT_TYPESENSE_SCOPED_KEY_PARENT`). The route keeps working. camelCase parameters such as `filterBy` are now converted to snake_case before embedding; earlier versions embedded them as sent, and Typesense ignored them.
:::

```typescript
// server/api/my-key.get.ts
export default defineEventHandler((event) => {
  return generateScopedKey(event, { filterBy: 'user_id:=42', expiresAt: Math.floor(Date.now() / 1000) + 3600 })
})
```

Generate a scoped search key that restricts a parent search key with additional search parameters. This is useful for implementing row-level security or user-specific search restrictions.

**Parameters:**
- `key` - Parent search API key

**Request Body:** Search parameters to embed in the scoped key
```typescript
{
  filter_by?: string
  expires_at?: number
  // ... other search parameters
}
```

**Response:** Base64-encoded scoped key string

**Example:**
```typescript
// Generate a scoped key that only allows searching products in a specific category
const { data: scopedKey } = await useFetch('/api/typesense/key/scoped/xyz123abc', {
  method: 'POST',
  body: {
    filter_by: 'category:=Electronics AND user_id:=42',
    expires_at: Math.floor(Date.now() / 1000) + 3600 // 1 hour
  }
})

// Use the scoped key in client-side searches
// This key can only search Electronics where user_id = 42
```

::: tip Use Case
Scoped keys are perfect for multi-tenant applications where you need to ensure users can only search their own data without revealing the filtering logic to the client.
:::

## Stemming Dictionaries

### GET `/api/typesense/stemming/dictionaries`

Returns `{ dictionaries: string[] }`.

### GET `/api/typesense/stemming/dictionaries/:dictionaryId`

Returns `{ id, words: [{ word, root }] }`.

### POST `/api/typesense/stemming/dictionaries/import`

Creates or replaces a dictionary. `body` is JSON Lines text with one `word` and `root` pair per line.

```typescript
await $fetch('/api/typesense/stemming/dictionaries/import', {
  method: 'POST',
  body: {
    id: 'my_stems',
    body: '{"word":"people","root":"person"}\n{"word":"mice","root":"mouse"}',
  },
})
```

Typesense has no endpoint to delete a dictionary once it is imported.

## Search Tuning

All of these take and return the Typesense JSON shapes. Writing a set that already exists replaces it.

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `GET` | `/api/typesense/synonym_sets` | | List synonym sets |
| `GET` / `PUT` / `DELETE` | `/api/typesense/synonym_sets/:synonymSetName` | `PUT`: `{ items: [{ id, synonyms, root? }] }` | Get, create or replace, delete a set |
| `GET` / `POST` | `/api/typesense/synonym_sets/:synonymSetName/items` | `POST`: `{ id, synonyms }` (`id` required) | List items, add or update one item |
| `GET` / `PUT` / `DELETE` | `/api/typesense/synonym_sets/:synonymSetName/items/:itemId` | `PUT`: `{ synonyms, root?, locale?, symbols_to_index? }` | One item |
| `GET` | `/api/typesense/stopwords` | | List stopword sets |
| `GET` / `PUT` / `DELETE` | `/api/typesense/stopwords/:setId` | `PUT`: `{ stopwords: string[], locale? }` | Get, create or replace, delete a set |
| `GET` | `/api/typesense/curation_sets` | | List curation sets |
| `GET` / `PUT` / `DELETE` | `/api/typesense/curation_sets/:curationSetName` | `PUT`: `{ items: [{ id, rule, includes?, excludes? }] }` | Get, create or replace, delete a set |
| `GET` / `POST` | `/api/typesense/curation_sets/:curationSetName/items` | `POST`: one item with an `id` | List items, add or update one item |
| `GET` / `PUT` / `DELETE` | `/api/typesense/curation_sets/:curationSetName/items/:itemId` | `PUT`: one item | One item |
| `GET` | `/api/typesense/presets` | | List presets |
| `GET` / `PUT` / `DELETE` | `/api/typesense/presets/:presetId` | `PUT`: `{ value: <search parameters> }` | Get, create or replace, delete a preset |

Link sets to a collection with `PATCH /api/typesense/collections/:name` and `{ synonym_sets: [...], curation_sets: [...] }`.

```typescript
await $fetch('/api/typesense/synonym_sets/shoes', {
  method: 'PUT',
  body: { items: [{ id: 'sneakers', synonyms: ['sneakers', 'trainers'] }] },
})
```

## Analytics

| Method | Path | Body or query | Description |
|--------|------|---------------|-------------|
| `GET` / `POST` | `/api/typesense/analytics/rules` | `POST`: one rule or an array of rules | List or create rules |
| `GET` / `PUT` / `DELETE` | `/api/typesense/analytics/rules/:ruleName` | `PUT`: the rule changes | One rule |
| `POST` | `/api/typesense/analytics/events` | `{ name, event_type, data: { user_id, doc_id, doc_ids, q, analytics_tag } }` (all three top-level fields required) | Record an event |
| `GET` | `/api/typesense/analytics/events` | query: `user_id`, `name`, `n` (default `10`) | Read recent events of a user |
| `POST` | `/api/typesense/analytics/flush` | none | Flush pending analytics to disk |
| `GET` | `/api/typesense/analytics/status` | | Analytics counters |

## Conversation and NL Search Models

Both groups have the same five routes: `GET` and `POST` on the collection path, `GET`, `PUT` and `DELETE` on `/:modelId`. Conversation models require `model_name`, `max_bytes` and `history_collection`; most providers also need an `api_key`, which the proxy forwards to Typesense. NL search models take `model_name` plus provider fields such as `api_key`.

| Group | Collection path | Item path |
|-------|-----------------|-----------|
| Conversation models (RAG) | `/api/typesense/conversations/models` | `/api/typesense/conversations/models/:modelId` |
| Natural language search models | `/api/typesense/nl_search_models` | `/api/typesense/nl_search_models/:modelId` |

## Operations and Diagnostics

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `GET` | `/api/typesense/debug` | | Typesense version and state |
| `GET` | `/api/typesense/metrics.json` | | System and Typesense metrics |
| `GET` | `/api/typesense/stats.json` | | Per-endpoint request statistics |
| `GET` | `/api/typesense/operations/schema_changes` | | Running schema changes (`[]` when there are none) |
| `POST` | `/api/typesense/config` | `{ "log-slow-requests-time-ms": 500 }` | Log requests slower than this many milliseconds (`-1` disables) |
| `POST` | `/api/typesense/operations/snapshot` | none | Write a snapshot to the directory configured with the `snapshotPath` module option. A body path is ignored; without `snapshotPath` the route responds `400` |
| `POST` | `/api/typesense/operations/vote` | none | Trigger a leader election |
| `POST` | `/api/typesense/operations/cache/clear` | none | Clear the search cache |
| `POST` | `/api/typesense/operations/db/compact` | none | Compact the database |

`debug`, `metrics.json` and `stats.json` expose server internals, so `readOnly` leaves them out.

## Error Handling

All routes may return errors with the following structure:

```typescript
{
  statusCode: number,
  message: string
}
```

Common error codes:
- `400` - Bad Request (missing parameters)
- `401` - Unauthorized (invalid API key)
- `404` - Not Found (collection/document doesn't exist)
- `409` - Conflict (collection already exists)
- `500` - Server Error

**Example with error handling:**
```typescript
try {
  const { data, error } = await useFetch('/api/typesense/collections', {
    method: 'POST',
    body: newCollection
  })
  
  if (error.value) {
    console.error('Failed to create collection:', error.value.message)
  }
} catch (err) {
  console.error('Network error:', err)
}
```

## Usage Tips

### Using $fetch vs useFetch

- Use `useFetch` for data fetching in components (provides reactivity and SSR support)
- Use `$fetch` for imperative operations like create, update, delete

```typescript
// Good for data fetching
const { data, pending, refresh } = await useFetch('/api/typesense/collections')

// Good for mutations
await $fetch('/api/typesense/collections', {
  method: 'POST',
  body: newCollection
})
```

### Server-Side Usage

You can also use these routes in server-side code:

```typescript
// In a server route or API handler
export default defineEventHandler(async (event) => {
  // This works in server context too
  const collections = await $fetch('/api/typesense/collections')
  return collections
})
```

### Type Safety

All routes work with the TypeScript types exported by the module:

```typescript
import type { CollectionSchema, SearchParameters } from '#nuxt-typesense'

const schema: CollectionSchema = {
  name: 'products',
  fields: [
    { name: 'id', type: 'string' },
    { name: 'name', type: 'string' }
  ]
}

await $fetch('/api/typesense/collections', {
  method: 'POST',
  body: schema
})
```

## See Also

- [Composables](/api/composables) - Client-side composables for working with these routes
- [Search Guide](/guide/search) - Detailed guide on search functionality
- [Collections Guide](/guide/collections) - Working with collections
- [Documents Guide](/guide/documents) - Managing documents
