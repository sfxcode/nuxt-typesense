import { useFetch } from '#app'

type FetchOptions = NonNullable<Parameters<typeof $fetch>[1]>

const BASE = '/api/typesense'

/**
 * Client for the module's server proxy (server mode). Paths are relative to `/api/typesense`.
 * Pass `headers: { Authorization: 'Bearer ...' }` only from server-side code; never ship `proxyToken` to the browser.
 *
 * @example
 * const { $fetch: proxy } = useTypesenseProxy()
 * const result = await proxy('/collections/products/documents/search', { query: { q: '*', query_by: 'name' } })
 */
export function useTypesenseProxy(baseURL: string = BASE) {
  return {
    baseURL,
    /** `$fetch` against the proxy base path. */
    $fetch: <T = unknown>(path: string, options?: FetchOptions) => $fetch<T>(path, { ...options, baseURL }),
    /** `useFetch` against the proxy base path. */
    useFetch: (path: string, options: Record<string, unknown> = {}) => useFetch(path, { ...options, baseURL }),
  }
}
