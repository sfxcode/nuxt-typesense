/** Endpoints a search-only key must not be able to read. */
const PRIVILEGED_PATHS = ['/keys', '/collections']

/**
 * Probes the Typesense server with the given key. A search-only key is rejected (401/403) on admin
 * endpoints; any 2xx means the key can do more than search and must not be shipped to the browser.
 */
export async function probeClientKey(url: string, apiKey: string, fetcher: typeof fetch = fetch) {
  const warnings: string[] = []
  const errors: string[] = []
  const base = url.replace(/\/+$/, '')

  for (const path of PRIVILEGED_PATHS) {
    try {
      const response = await fetcher(`${base}${path}`, {
        headers: { 'X-TYPESENSE-API-KEY': apiKey },
        signal: AbortSignal.timeout(5000),
      })
      if (response.ok) {
        errors.push(`Client mode key is not search-only: it can read ${path}. Create a key limited to the documents:search action.`)
        break
      }
    }
    catch {
      warnings.push(`Could not reach ${base} to verify that the client mode key is search-only; skipped the check.`)
      break
    }
  }

  return { warnings, errors }
}
