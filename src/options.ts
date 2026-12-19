export interface ModuleOptions {
  url?: string
  apiKey?: string
  clientMode?: boolean
  /**
   * In client mode, probe the Typesense server at build time and fail if the key can read
   * `/keys` or `/collections` (i.e. is not search-only). Defaults to `true`; unreachable servers only warn.
   */
  validateClientKey?: boolean
  /**
   * Shared secret for the proxy routes (server mode). When set, every request needs
   * `Authorization: Bearer <proxyToken>`. Prefer `NUXT_TYPESENSE_PROXY_TOKEN` over committing it.
   * For per-user auth, use the `typesense:authorize` Nitro hook instead.
   */
  proxyToken?: string
  /**
   * A search-only key used as the parent of scoped keys built by the server helper `generateScopedKey(event, params)` (server mode).
   * Kept in private runtime config; prefer `NUXT_TYPESENSE_SCOPED_KEY_PARENT`. Never use the admin key here.
   */
  scopedKeyParent?: string
  /**
   * Allow every proxy route without a `proxyToken` and without `routes.readOnly` (server mode). Defaults to `false`:
   * in that situation only the read-only routes are registered, because the proxy uses the server API key and
   * would otherwise expose admin routes to anyone. Enable it only when a `typesense:authorize` hook (or a gateway) protects the routes.
   */
  unsafeAllowPublic?: boolean
  /**
   * Directory on the Typesense server where `POST /api/typesense/operations/snapshot` writes snapshots (server mode).
   * Kept in private runtime config; request bodies cannot override it. Without it the snapshot route responds with 400.
   */
  snapshotPath?: string
  /**
   * Limit which `/api/typesense/*` proxy routes are registered. The proxy uses the
   * server API key, so every registered route is callable by anyone who can reach the app.
   */
  routes?: {
    /** Only register read routes: GET requests plus search and multi-search. Key listing and debug info are dropped too. */
    readOnly?: boolean
    /** Route prefixes to skip, e.g. `['/api/typesense/keys', '/api/typesense/operations']`. */
    exclude?: string[]
  }
  /**
   * Serve an OpenAPI 3.1 description of the registered proxy routes (server mode).
   * `true` serves it at `/api/typesense/openapi.json`; pass an object to change the path or info.
   */
  openAPI?: boolean | {
    path?: string
    title?: string
    version?: string
    description?: string
  }
}

export function validateTypesenseConfig(options: ModuleOptions, env: Record<string, string | undefined> = process.env) {
  const warnings: string[] = []
  const errors: string[] = []

  if (!options.url)
    warnings.push('Missing Typesense Base Url!')

  if (!options.apiKey)
    warnings.push('Missing Typesense Api Key!')

  if (options.clientMode && options.apiKey) {
    const adminKeys = [env.TYPESENSE_ADMIN_KEY, env.NUXT_TYPESENSE_ADMIN_KEY].filter(Boolean)
    if (adminKeys.includes(options.apiKey))
      errors.push('Client mode cannot use an admin key. Use only a search-only API key in browser code.')
  }

  return { warnings, errors }
}
