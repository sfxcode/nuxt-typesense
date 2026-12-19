# Nuxt Typesense

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![License][license-src]][license-href]

A Nuxt module for integrating [Typesense](https://typesense.org/) - a fast, typo-tolerant search engine - into your Nuxt 4 application.

> 📖 **[Read the full documentation](https://sfxcode.github.io/nuxt-typesense/)** for detailed guides, API references, and examples.

## Live Demo

Try the playground at **https://nuxt-typesense.netlify.app/**. The public demo is read-only (search, collections and examples). The write demos (tuning, curation, operations, keys, ...) are hidden there, so run the playground against your own Typesense instance to use them, see [Try the playground](#try-the-playground-with-your-own-typesense).

## Features

- 🚀 **Full Typesense API Support** - TypeScript API client generated from the Typesense OpenAPI spec
- 🔒 **Server mode by default** - API key stays on the server, the module registers `/api/typesense/*` proxy routes
- 🖥️ **Optional client mode** - auto-imported composables that talk to Typesense directly from the browser
- ⚡️ **Type Safety** - Full TypeScript support, including typed `runtimeConfig.typesense`
- 🎨 **SSR Compatible** - Works with Nuxt's SSR, including a reactive `useTypesenseSearch` built on `useAsyncData`
- 🧠 **Vector, semantic and conversational search** - typed helpers on top of the search parameters
- 🛡️ **Access control for the proxy routes** - `proxyToken`, a `typesense:authorize` Nitro hook, and a read-only allowlist
- 📄 **OpenAPI description** - the proxy routes with the real Typesense request and response schemas

## Requirements

- Nuxt `^4.x`
- Node.js `^22.22.3 || ^24.15.0` (the versions Nuxt 4.6 supports)
- A Typesense server. The client and the OpenAPI schemas are generated from the Typesense 30.2 spec, and the proxy routes were verified against live servers running 27.1 and 30.2. Newer APIs such as synonym sets and curation sets need a server that has them.

## Quick Setup

1. Add the module to your project:

```bash
pnpm add @sfxcode/nuxt-typesense
# or: yarn add @sfxcode/nuxt-typesense
# or: npm install @sfxcode/nuxt-typesense
```

2. Add it to the `modules` section of `nuxt.config.ts`:

```typescript
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],

  typesense: {
    url: process.env.TYPESENSE_URL, // e.g. http://localhost:8108
    apiKey: process.env.TYPESENSE_API_KEY,
  },
})
```

```bash
# .env
TYPESENSE_URL=http://localhost:8108
TYPESENSE_API_KEY=your-api-key-here
```

That's it ✨ The module logs a warning at startup if `url` or `apiKey` is missing. Both can also be supplied only at runtime: `NUXT_TYPESENSE_URL` / `NUXT_TYPESENSE_API_KEY` (server mode) or `NUXT_PUBLIC_TYPESENSE_URL` / `NUXT_PUBLIC_TYPESENSE_API_KEY` (client mode).

## Module Options

```typescript
interface ModuleOptions {
  url?: string // Typesense server URL
  apiKey?: string // Typesense API key
  clientMode?: boolean // default: false
  validateClientKey?: boolean // client mode: probe the server and fail if the key is not search-only (default: true)
  unsafeAllowPublic?: boolean // server mode: register all routes without a proxyToken (default false: only read-only routes then)
  snapshotPath?: string // server mode: directory used by the snapshot route (body paths are ignored)
  scopedKeyParent?: string // server mode: search-only parent key for the `generateScopedKey(event, params)` helper (NUXT_TYPESENSE_SCOPED_KEY_PARENT)
  proxyToken?: string // server mode: require `Authorization: Bearer <proxyToken>` on the proxy routes
  routes?: { readOnly?: boolean, exclude?: string[] } // limit the proxy routes (server mode)
  openAPI?: boolean | { path?: string, title?: string, version?: string, description?: string } // serve /api/typesense/openapi.json (server mode)
}
```

The two modes decide where the key lives and what is available:

| | Server mode (`clientMode: false`, default) | Client mode (`clientMode: true`) |
|---|---|---|
| Key stored in | private `runtimeConfig.typesense` | **public** `runtimeConfig.public.typesense` |
| Server routes `/api/typesense/*` | ✅ registered | ❌ not registered (there is no server key) |
| Server util `useTypesenseServerApi(url, apiKey)` | ✅ auto-imported in Nitro | ✅ auto-imported in Nitro |
| Composables (`useTypesenseApi`, …) | ❌ not available | ✅ auto-imported |

> **⚠️ Important**: `clientMode` changes where the key is exposed. In browser mode the key is shipped to every visitor, so use only a **search-only API key** there. Keep admin or write-capable keys in server mode and use the registered `/api/typesense/*` proxy routes or `useTypesenseServerApi()` for private operations.
>
> At build time the module throws if `clientMode: true` uses an `apiKey` equal to `TYPESENSE_ADMIN_KEY` or `NUXT_TYPESENSE_ADMIN_KEY`. It also probes your Typesense server with requests that cannot change data (reading `/keys` and `/collections`, and writes that are rejected before they run) and fails the build if the key can do more than search. An unreachable server only warns, and `validateClientKey: false` skips the probe.

## Usage

### Server mode: call the proxy routes

Use the registered routes from components (`useFetch`) or other server code:

```vue
<script setup lang="ts">
const { data: status } = await useFetch('/api/typesense/status')
const { data: collections } = await useFetch('/api/typesense/collections')
</script>
```

Search a collection (the body is the search parameters):

```typescript
const results = await $fetch('/api/typesense/documents/products/search', {
  method: 'POST',
  body: { q: 'laptop', query_by: 'name,description', per_page: 20 },
})
```

Request bodies use Typesense's own snake_case names; camelCase (`queryBy`) is accepted as well. Free-form objects such as `metadata` and your documents are passed through unchanged.

Routes registered by the module:

| Area | Routes |
|------|--------|
| Status | `GET /api/typesense/status` |
| Collections | `GET`/`POST /api/typesense/collections`, `GET`/`PATCH`/`DELETE /api/typesense/collections/:name` |
| Aliases | `GET`/`PUT`/`DELETE /api/typesense/alias/:alias` |
| Documents | `POST /api/typesense/documents/:collection` plus `/search`, `/multi-search`, `/export`, `/import`, `/delete`, `/update`, and `/id/:id` (`GET`/`PATCH`/`DELETE`) |
| API keys | `GET`/`POST /api/typesense/keys`, `GET`/`DELETE /api/typesense/keys/:id`, `POST /api/typesense/key/scoped/:key` |
| Search tuning | `/api/typesense/synonym_sets`, `/curation_sets`, `/stopwords`, `/presets` (list, get, `PUT`, `DELETE`; synonym and curation sets also have `/:name/items`), `/stemming/dictionaries` |
| Analytics | `/api/typesense/analytics/rules`, `/events`, `/flush`, `/status` |
| Models | `/api/typesense/conversations/models`, `/api/typesense/nl_search_models` (list, create, get, update, delete) |
| Operations | `GET /debug`, `/metrics.json`, `/stats.json`, `/operations/schema_changes`; `POST /config`, `/operations/snapshot`, `/operations/vote`, `/operations/cache/clear`, `/operations/db/compact` (all under `/api/typesense`) |

See [Server Routes](./docs/api/server-routes.md) for request and response details.

### Server mode: use the API client in your own server routes

`useTypesenseServerApi` is auto-imported in Nitro and returns all generated API clients:

```typescript
// server/api/products/search.get.ts
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { documentsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)
  const { q } = getQuery(event)

  return await documentsApi.searchCollection({
    collectionName: 'products',
    searchParameters: { q: String(q ?? '*'), queryBy: 'name,description' },
  })
})
```

### Client mode: composables

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@sfxcode/nuxt-typesense'],
  typesense: {
    url: process.env.TYPESENSE_URL,
    apiKey: process.env.TYPESENSE_SEARCH_KEY, // search-only key!
    clientMode: true,
  },
})
```

```vue
<script setup lang="ts">
const { searchDocuments, vectorSearch, semanticSearch, conversationalSearch } = useTypesenseDocuments()
const { collectionInfos } = useTypesenseCollections()

// hits are typed as Product
const results = await searchDocuments<Product>('products', { q: 'laptop', queryBy: 'name' })
const collections = await collectionInfos()

// nearest neighbours of a vector, semantic/hybrid search and RAG
await vectorSearch<Product>('products', 'embedding', [0.1, 0.2, 0.3], { k: 10 })
await semanticSearch<Product>('products', 'running shoes', ['name', 'embedding'])
await conversationalSearch<Product>('products', 'which is the lightest?', 'embedding', { modelId: 'my-model' })

// SSR-friendly and reactive: refetches when the query changes
const q = ref('')
const { data, status } = useTypesenseSearch<Product>('products', () => ({ q: q.value || '*', queryBy: 'name' }))

// Or use the full API client set
const { documentsApi, healthApi } = useTypesenseApi()

// Access configuration
const url = useTypesenseUrl()
const apiKey = useTypesenseApiKey()
</script>
```

Available composables: `useTypesenseApi`, `useTypesenseDocuments`, `useTypesenseSearch`, `useTypesenseUrl`, `useTypesenseApiKey`. `useTypesenseCollections` is deprecated and throws: it needs `GET /collections`, which a search-only key cannot call (use the server route `/api/typesense/collections`). The others throw a clear error when `clientMode` is not enabled or the url or key is missing. `searchCollection` still works but is deprecated in favour of `searchDocuments`.

### Available API clients

`useTypesenseApi()` (client) and `useTypesenseServerApi(url, apiKey)` (server) both return:

```typescript
{
  analyticsApi, // Analytics and event tracking
  collectionsApi, // Collection management
  conversationsApi, // Conversation models
  curationSetsApi, // Curation sets
  debugApi, // Debug operations
  documentsApi, // Document CRUD and search
  healthApi, // Health check
  keysApi, // API key management
  searchModelsApi, // NL search models
  operationsApi, // Cluster operations
  presetsApi, // Search presets
  stemmingApi, // Stemming dictionaries
  stopwordsApi, // Stopwords
  synonymsApi, // Synonyms
}
```

Note that the generated clients use camelCase parameter names (`queryBy`, `filterBy`, `perPage`), not Typesense's snake_case. The proxy routes accept both spellings in request bodies.

### Security best practices

| ✅ Do | ❌ Don't |
|-------|----------|
| Use server mode with an admin or scoped key | Put an admin key in `clientMode` |
| Use search-only keys for client mode | Hardcode API keys in source code |
| Create scoped keys per user/tenant | Share API keys between environments |
| Rotate keys regularly | Commit keys to version control |

> **🔒 Security Rule**: If it modifies data, it belongs on the server.

The proxy routes use the server key, so **anyone who can reach them can use it**. Protect them, and limit what is exposed with the `routes` option:

> **Breaking change:** routes are secure by default. Without a `proxyToken` or `routes.readOnly`, only the read-only routes are registered and a warning is logged. Set `proxyToken` for the full route set, or `unsafeAllowPublic: true` if a `typesense:authorize` hook protects them. The snapshot route now writes only to the configured `snapshotPath`; body paths are ignored.

```typescript
typesense: {
  proxyToken: process.env.NUXT_TYPESENSE_PROXY_TOKEN, // every request needs `Authorization: Bearer <token>`
  routes: {
    readOnly: true, // a reviewed allowlist of read routes plus search and multi-search
    exclude: ['/api/typesense/operations'], // drop route groups by prefix (typos log a warning)
  },
}
```

`proxyToken` suits server-to-server callers. For per-user checks, register the `typesense:authorize` Nitro hook, which runs before every proxy route (including the OpenAPI route). Throw to reject:

```typescript
// server/plugins/typesense-auth.ts
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('typesense:authorize', async (event) => {
    if (!(await getUserSession(event)).user)
      throw createError({ statusCode: 401 })
  })
})
```

`readOnly` leaves out keys, debug, analytics events, document lookup by id, metrics and stats, document export, and the conversation and NL model routes. See [Configuration](./docs/guide/configuration.md#routes) for details.

## Development

```bash
git clone https://github.com/sfxcode/nuxt-typesense.git
cd nuxt-typesense

pnpm install          # pnpm 12 (see "packageManager" in package.json)
pnpm run dev:prepare  # generate type stubs
pnpm run dev          # start the playground
```

### Try the playground with your own Typesense

The playground talks to whichever Typesense instance `TYPESENSE_URL` and `TYPESENSE_API_KEY` point to.

1. Start a Typesense server, for example with Docker (skip this if you already have one):

```bash
docker run -d --name typesense -p 8108:8108 -v typesense-data:/data \
  typesense/typesense:30.2 --data-dir /data --api-key=xyz --enable-cors
```

2. Copy the example env file and edit it:

```bash
cp playground/.env.example playground/.env
```

```bash
# playground/.env
TYPESENSE_URL=http://localhost:8108   # your server, no trailing slash
TYPESENSE_API_KEY=xyz                 # an admin key for local use
```

3. Run the playground and open http://localhost:3000:

```bash
pnpm run dev
```

Notes:

- `playground/.env` is git-ignored. Use an **admin key** locally so every page works, including tuning, curation, operations and key management. Never use an admin key on a public deploy.
- You can also set the variables inline: `TYPESENSE_URL=https://search.example.com TYPESENSE_API_KEY=... pnpm run dev`.
- A server behind a reverse proxy usually exposes plain HTTPS on port 443, so use `https://host` without `:8108`. Port 8108 speaks plain HTTP only.
- A fresh server has no collections. Create one on the **Collections** page, or via `POST /api/typesense/collections`, before using Search.
- Browser-side calls to a remote server need CORS enabled on it (`--enable-cors`). Server mode, the default, is not affected because the Nuxt server makes the requests.

### Deploying the playground publicly

The Netlify build (`netlify.toml`) sets `NITRO_PRESET=netlify`, which switches the playground into public-demo mode: only read routes are registered, the OpenAPI route and the write demo pages are removed, and security headers are added. Set `TYPESENSE_URL` and a **search-only key** (actions `documents:search`, `documents:get`, `collections:get`, `collections:list`) in the Netlify site environment.

### Available scripts

```bash
pnpm run dev          # run the playground
pnpm run dev:build    # build the playground
pnpm run prepack      # build the module
pnpm run test         # run tests (vitest)
pnpm run test:watch   # tests in watch mode
pnpm run lint         # eslint
pnpm run typecheck    # vue-tsc over the playground and the module
pnpm run api-codegen  # regenerate the API client and OpenAPI schemas from one spec, then apply patches
pnpm run openapi-spec # refresh only src/openapi-spec.json
pnpm run release      # lint, test, build, patch version, publish (also release:minor and release:major)
pnpm run docs:dev     # documentation dev server
```

Tests that talk to a real Typesense are skipped by default. To run them, start a server and set the variables:

```bash
docker run -d -p 8108:8108 typesense/typesense:30.2 --data-dir /tmp --api-key=xyz
TYPESENSE_LIVE_URL=http://localhost:8108 TYPESENSE_LIVE_KEY=xyz pnpm run test live-typesense
```

### Project structure

```
nuxt-typesense/
├── src/
│   ├── module.ts                 # Module definition and route registration
│   ├── options.ts                # Module options and validation
│   ├── routes.ts                 # Proxy route table and readOnly allowlist
│   ├── openapi.ts                # OpenAPI document builder
│   ├── openapi-operations.ts     # Route to Typesense operation mapping
│   ├── openapi-spec.json         # Typesense schemas (generated, do not edit by hand)
│   ├── keyCheck.ts               # Client mode key probe
│   ├── types.ts                  # Shared types
│   └── runtime/
│       ├── api/                  # Generated Typesense API client (do not edit by hand)
│       ├── composables/          # Client-mode composables
│       ├── server/
│       │   ├── api/typesense/    # Server route handlers
│       │   └── composables/      # useTypesenseServerApi, defineTypesenseHandler, readModelBody
│       ├── model/                # TypeScript models
│       └── utils/                # Helpers (removeUndefined, search parameter builders, error mapping)
├── scripts/
│   ├── api-codegen.mjs           # Regenerates the client and openapi-spec.json from one spec
│   ├── patch-api.mjs             # Fixes applied after api-codegen
│   └── build-openapi-spec.mjs    # Extracts the schemas into src/openapi-spec.json
├── playground/                   # Development playground app
├── docs/                         # VitePress documentation
└── test/                         # Vitest tests
```

### Regenerating the API client

```bash
pnpm run api-codegen   # needs Java for the generator
```

This downloads the latest Typesense OpenAPI spec once, regenerates `src/runtime/api`, runs `scripts/patch-api.mjs`, and rebuilds `src/openapi-spec.json` from the same file, so the client and the OpenAPI schemas never disagree (a test checks this). The generator output needs a few manual fixes, and the patch script applies them (it is safe to run repeatedly):

- `DocumentsApi` and `CollectionsApi`: send search, multi-search, delete, export, import, update and collection list parameters as real query parameters and drop `undefined` values (`removeUndefined`). The generator sends some of them as one literal `xxxParameters` key that Typesense ignores.
- All list endpoints: treat a `null` answer as an empty list (`/operations/schema_changes` returns `null` when nothing is running)
- Models: reject a request body that leaves out a required list with a `RequiredError` (a 400), not a TypeError
- A few fields the server supports but the spec lacks, such as linking curation sets to a collection
- `runtime.ts`: add the `override` modifier on `FetchError.cause`
- `CreateAnalyticsRuleRequest`: remove a duplicated import
- `CreateAnalyticsRule200ResponseOneOfInner`: re-add the missing `instanceOf…` type guard

If the generator output changes so a patch no longer matches, the script fails with the missing snippet, so you can update it. Afterwards run `pnpm run lint`, `pnpm run test` and `npx nuxi typecheck playground`.

## Documentation

Full documentation is published at **https://sfxcode.github.io/nuxt-typesense/** (source in the `docs/` directory: Getting Started, Configuration, Core Concepts, API Reference, Examples).

```bash
pnpm run docs:dev      # dev server (http://localhost:5173)
pnpm run docs:build
pnpm run docs:preview
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Resources

- 📖 [Nuxt Typesense Documentation](https://sfxcode.github.io/nuxt-typesense/)
- 📖 [Typesense Documentation](https://typesense.org/docs/)
- 🎮 [Typesense API Explorer](https://typesense.org/api/)
- 💬 [Typesense Slack Community](https://join.slack.com/t/typesense-community/shared_invite/zt-2fetvh0pw-ft5y2YQlq4l_bPhhqpjXig)
- 🐙 [GitHub Repository](https://github.com/sfxcode/nuxt-typesense)

## License

[MIT License](./LICENSE) © 2024 sfxcode

<!-- Badges -->
[npm-version-src]: https://img.shields.io/npm/v/@sfxcode/nuxt-typesense/latest.svg?style=flat&colorA=18181B&colorB=28CF8D
[npm-version-href]: https://npmjs.com/package/@sfxcode/nuxt-typesense

[npm-downloads-src]: https://img.shields.io/npm/dm/@sfxcode/nuxt-typesense.svg?style=flat&colorA=18181B&colorB=28CF8D
[npm-downloads-href]: https://npmjs.com/package/@sfxcode/nuxt-typesense

[license-src]: https://img.shields.io/npm/l/@sfxcode/nuxt-typesense.svg?style=flat&colorA=18181B&colorB=28CF8D
[license-href]: https://npmjs.com/package/@sfxcode/nuxt-typesense
