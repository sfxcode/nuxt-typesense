# Configuration

Learn how to configure the Nuxt Typesense module to suit your needs.

## Module Options

The module accepts the following configuration options:

```typescript
interface ModuleOptions {
  url?: string      // Typesense server URL
  apiKey?: string   // Typesense API key
  clientMode?: boolean // Client-side mode (default: false)
}
```

### `url`

- **Type:** `string`
- **Default:** `undefined`
- **Required:** Yes

The URL of your Typesense server, including the protocol and port.

**Examples:**

```typescript
// Local development
url: 'http://localhost:8108'

// Production server
url: 'https://typesense.example.com'

// Typesense Cloud
url: 'https://xxx.a1.typesense.net'
```

### `apiKey`

- **Type:** `string`
- **Default:** `undefined`
- **Required:** Yes

The API key for authenticating with Typesense.

::: danger Security Warning
**Never expose admin API keys in client-side code!**

For production applications:
- Use **search-only API keys** in your frontend
- Keep admin keys on the server side only
:::

### `clientMode`

- **Type:** `boolean`
- **Default:** `false`

When set to `true`, the module switches from server-side runtime config to public runtime config and exposes the browser composables. This mode is intended for search-only usage and should never be used with admin keys.

The module validates this at startup. If `clientMode` is enabled and the configured API key matches a `TYPESENSE_ADMIN_KEY`/`NUXT_TYPESENSE_ADMIN_KEY`, it throws an error to prevent shipping a write-capable key to the browser.

### `routes`

- **Type:** `{ readOnly?: boolean, exclude?: string[] }`
- **Default:** all routes registered

In server mode the module registers `/api/typesense/*` proxy routes that call Typesense with the server API key. Routes are **secure by default**: without a `proxyToken`, `routes.readOnly` or `unsafeAllowPublic`, only the read-only allowlist is registered (see [`unsafeAllowPublic`](#unsafeallowpublic)). Every registered route is callable by anyone who can reach your app unless you protect it, and write routes could delete collections or create keys. Restrict what is exposed:

```typescript
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  typesense: {
    url: process.env.TYPESENSE_URL,
    apiKey: process.env.TYPESENSE_API_KEY,
    routes: {
      // only GET routes plus search and multi-search
      readOnly: true,
      // additionally drop route groups by prefix (matched on path segments)
      exclude: ['/api/typesense/keys', '/api/typesense/operations'],
    },
  },
})
```

- `readOnly` keeps only `GET /api/typesense/status` (health and server version) and the `search` and `multi-search` POST routes. The proxy calls Typesense with the admin key and anonymous callers can reach these routes, so only search-level data qualifies. Left out on purpose: collection schemas and lists (field names, embedding config), aliases, analytics rules, status and events, curation sets, presets (may carry hidden filters), stopwords, synonym sets, stemming dictionaries, schema changes, keys, `debug`, `metrics.json`, `stats.json`, the conversation and NL model lists, document `export` and lookup by id (they bypass search-time rules). Use `proxyToken` or the `typesense:authorize` hook to expose them.
- `exclude` removes a route and everything beneath it, so `/api/typesense/key` does not match `/api/typesense/keys`.
- `readOnly` is an allowlist: a route added in a future version stays hidden from read-only apps until it is reviewed and listed.
- An `exclude` entry that matches no route logs a warning at startup, since a typo would leave the route exposed.

For public sites, combine `readOnly` with your own Nitro middleware (for example session or token checks on `/api/typesense/**`), or use [`clientMode`](#clientmode) with a search-only key.

### `proxyToken` and the `typesense:authorize` hook

Two ways to protect the proxy routes (server mode). Setting `proxyToken` also registers the full route set:

- `proxyToken` (or the `NUXT_TYPESENSE_PROXY_TOKEN` environment variable, which works even when the option is not set): every request must send `Authorization: Bearer <proxyToken>`. Suited to server-to-server callers; do not ship it to the browser.
- The `typesense:authorize` Nitro hook runs before every proxy handler. Throw to reject, for example for session checks:

```ts
// server/plugins/typesense-auth.ts
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('typesense:authorize', async (event, { route, method, params }) => {
    if (!(await getUserSession(event)).user)
      throw createError({ statusCode: 401 })
    // route is the matched pattern, e.g. /api/typesense/collections/:collectionName
    if (method !== 'GET' && route.includes('/keys'))
      throw createError({ statusCode: 403 })
  })
})
```

The second argument carries the route metadata `{ route, method, params }`. Path parameters that are `.` or `..` are rejected with `400` before the hook runs.

Handlers can receive ready-made clients: `defineTypesenseHandler((event, { collectionsApi }) => ...)`. Existing one-argument handlers keep working.

### `unsafeAllowPublic`

- **Type:** `boolean`
- **Default:** `false`

**Breaking change.** If `routes.readOnly` is off and there is no `proxyToken` (option or `NUXT_TYPESENSE_PROXY_TOKEN` at build time), the module registers only the read-only routes and logs a warning. Set `proxyToken` to get all routes, or `unsafeAllowPublic: true` to register them anyway when a `typesense:authorize` hook or gateway protects them. With `unsafeAllowPublic` and no token, a warning is still logged.

### `snapshotPath`

- **Type:** `string`
- **Default:** none

Directory on the Typesense server used by `POST /api/typesense/operations/snapshot`. It lives in private runtime config (`NUXT_TYPESENSE_SNAPSHOT_PATH` overrides it). The request body cannot choose the path (earlier versions accepted `snapshotPath` / `snapshot_path`, which let callers write anywhere the server could); without a configured path the route responds `400`.

### `validateClientKey`

In `clientMode` the module checks at build time that the key is search-only, with requests that cannot change data:

- reads of `/keys` and `/collections`
- a `POST /collections` with an empty body and a `POST` of an empty document to a collection that does not exist. A search-only key is stopped with 401/403 before validation; a key that can create collections or write documents gets through to a 400/404, and the build fails.

An unreachable server only warns. In dev, a clean result is remembered for an hour (as a hash of url and key in the build directory) so restarts do not probe again; builds always probe. Set `validateClientKey: false` to skip it (for example for offline builds).

### `openAPI`

- **Type:** `boolean | { path?: string, title?: string, version?: string, description?: string }`
- **Default:** `false`

Serves an [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) description of the registered proxy routes, at `/api/typesense/openapi.json` or the `path` you set. Server mode only.

```typescript
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  typesense: {
    url: process.env.TYPESENSE_URL,
    apiKey: process.env.TYPESENSE_API_KEY,
    openAPI: true, // or { path: '/docs/typesense.json', title: 'Search API' }
  },
})
```

- The document is generated from the routes that are actually registered, so [`routes.readOnly` and `routes.exclude`](#routes) shrink it too.
- Operations are grouped by tag, with their path parameters and an `Error` response schema. Request and response bodies are the plain Typesense JSON shapes and are described as generic objects. See the [Typesense API reference](https://typesense.org/docs/latest/api/) for the fields.
- Nuxt's own `nitro.experimental.openAPI` cannot describe these routes in detail, because Nitro only reads metadata written inside each handler file.
- The endpoint itself is unauthenticated like the other proxy routes. Turn it off in production, or protect it with your own middleware, if you do not want to publish your route layout.

Import the file into Postman, Insomnia, or a client generator.

The document uses the real Typesense request and response schemas (copied from the Typesense OpenAPI spec, so generated SDKs and Swagger UI know every field), documents the 400, 401, 404 and 502 responses, and declares the `proxyToken` bearer scheme. When `proxyToken` is set, every operation requires it. Only schemas used by registered routes are included, so `routes.readOnly` and `routes.exclude` shrink the document too.

Request bodies use Typesense's snake_case names (`default_sorting_field`, `num_dim`); camelCase is accepted as well. Free-form objects such as `metadata` and documents are passed through unchanged.

To refresh the schemas for a newer Typesense version, run `pnpm openapi-spec` (optionally with a path or URL to an `openapi.yml`).

### Runtime config behavior

The module stores credentials in different Nuxt runtime config locations depending on `clientMode`:

| Mode | Runtime config location | Intended use |
|------|-------------------------|--------------|
| `clientMode: false` | `runtimeConfig.typesense` | Private server-side access and proxy routes |
| `clientMode: true` | `runtimeConfig.public.typesense` | Browser-based searching with a search-only key |

This means the module keeps the key out of the client bundle by default. If you need to perform privileged actions (creating collections, managing keys, writing documents), prefer the server-side proxy routes or `useTypesenseServerApi()` instead of exposing the key in public runtime config.

## Configuration Examples

### Basic Configuration

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  
  typesense: {
    url: 'http://localhost:8108',
    apiKey: 'xyz'
  }
})
```

### Environment-based Configuration

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  
  typesense: {
    url: process.env.TYPESENSE_URL,
    apiKey: process.env.TYPESENSE_API_KEY,
  }
})
```

### Production Configuration

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  
  typesense: {
    url: process.env.TYPESENSE_URL || 'https://typesense.example.com',
    apiKey: process.env.TYPESENSE_SEARCH_ONLY_KEY,
    clientMode: false,
  }
})
```

### Multiple Environments

Use different configurations for development and production:

```typescript
// nuxt.config.ts
const isDev = process.env.NODE_ENV === 'development'

export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  
  typesense: {
    url: isDev 
      ? 'http://localhost:8108'
      : process.env.TYPESENSE_URL,
    apiKey: isDev
      ? 'xyz'
      : process.env.TYPESENSE_API_KEY,
  }
})
```

## Runtime Configuration

You can also access Typesense configuration at runtime using composables:

```vue
<script setup lang="ts">
// Get the Typesense URL
const url = useTypesenseUrl()
console.log('Typesense URL:', url)

// Get the API key
const apiKey = useTypesenseApiKey()
console.log('API Key:', apiKey.substring(0, 5) + '...')
</script>
```


## Best Practices

### 1. Use Environment Variables

Always use environment variables for sensitive configuration:

```bash
# .env
TYPESENSE_URL=https://xxx.a1.typesense.net
TYPESENSE_SEARCH_ONLY_KEY=xyz123
TYPESENSE_ADMIN_KEY=keep-this-secret
```

### 2. Separate Keys by Environment

Use different API keys for different environments:

```bash
# .env.development
TYPESENSE_URL=http://localhost:8108
TYPESENSE_API_KEY=development-key

# .env.production
TYPESENSE_URL=https://xxx.a1.typesense.net
TYPESENSE_API_KEY=search-only-key
```

### 3. Never Commit Secrets

Add sensitive files to `.gitignore`:

```bash
# .gitignore
.env
.env.local
.env.*.local
```

### 4. Use Search-Only Keys in Frontend

Create separate keys for different purposes:

- **Admin Key**: Server-side operations only
- **Search-Only Key**: Client-side searches

### 5. Document Required Variables

Create a `.env.example` file:

```bash
# .env.example
# Typesense Configuration
TYPESENSE_URL=your-typesense-url
TYPESENSE_API_KEY=your-api-key

# Optional: Admin key for server operations
TYPESENSE_ADMIN_KEY=your-admin-key
```

## Validation

The module validates configuration on startup. If required options are missing, you'll see a warning in the console:

```
[nuxt-typesense] Missing required option: url
[nuxt-typesense] Missing required option: apiKey
```

## Next Steps

- Learn about [Environment Variables](/guide/environment-variables)
- Explore [Collections](/guide/collections)
- Check out [API Composables](/api/composables)
