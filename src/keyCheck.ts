import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

// A collection name nobody uses, so write probes never touch real data
const PROBE_COLLECTION = '__nuxt_typesense_key_probe__'

interface Probe {
  /** What a key able to do this could do, for the error message. */
  action: string
  path: string
  method?: 'GET' | 'POST'
  /** Read probes are privileged when they succeed; write probes when the key is let through to validation. */
  kind: 'read' | 'write'
}

/**
 * Non-destructive probes: reads of admin endpoints, and writes that cannot succeed. A write with an invalid body
 * (or against a collection that does not exist) is rejected with 400/404 only after the key passed the permission
 * check, while a search-only key is stopped earlier with 401/403.
 */
const PROBES: Probe[] = [
  { action: 'read /keys', path: '/keys', kind: 'read' },
  { action: 'read /collections', path: '/collections', kind: 'read' },
  { action: 'create collections', path: '/collections', method: 'POST', kind: 'write' },
  { action: 'write documents', path: `/collections/${PROBE_COLLECTION}/documents`, method: 'POST', kind: 'write' },
]

const isPrivileged = (probe: Probe, status: number) =>
  probe.kind === 'read' ? status >= 200 && status < 300 : status !== 401 && status !== 403 && status < 500

/**
 * Probes the Typesense server with the given key. A search-only key is rejected (401/403) on every probe;
 * any other answer means the key can do more than search and must not be shipped to the browser.
 */
export async function probeClientKey(url: string, apiKey: string, fetcher: typeof fetch = fetch) {
  const warnings: string[] = []
  const errors: string[] = []
  const base = url.replace(/\/+$/, '')

  for (const probe of PROBES) {
    try {
      const response = await fetcher(`${base}${probe.path}`, {
        method: probe.method ?? 'GET',
        headers: { 'X-TYPESENSE-API-KEY': apiKey, ...(probe.method === 'POST' && { 'Content-Type': 'application/json' }) },
        ...(probe.method === 'POST' && { body: '{}' }),
        signal: AbortSignal.timeout(5000),
      })
      if (isPrivileged(probe, response.status)) {
        errors.push(`Client mode key is not search-only: it can ${probe.action}. Create a key limited to the documents:search action.`)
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

const DEFAULT_TTL_MS = 60 * 60 * 1000

/**
 * Runs `probeClientKey`, but remembers a clean result for a while so dev server restarts do not probe again.
 * The cache only stores a hash of the url and key, and only successes: warnings and errors are always re-checked.
 */
export async function verifyClientKey(
  url: string,
  apiKey: string,
  options: { cacheFile?: string, ttlMs?: number, now?: () => number, fetcher?: typeof fetch } = {},
) {
  const { cacheFile, ttlMs = DEFAULT_TTL_MS, now = Date.now, fetcher } = options
  const fingerprint = createHash('sha256').update(`${url}\n${apiKey}`).digest('hex')

  if (cacheFile && existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(readFileSync(cacheFile, 'utf8')) as { fingerprint?: string, checkedAt?: number }
      if (cached.fingerprint === fingerprint && typeof cached.checkedAt === 'number' && now() - cached.checkedAt < ttlMs)
        return { warnings: [] as string[], errors: [] as string[], cached: true }
    }
    catch {
      // unreadable cache: probe again
    }
  }

  const result = await probeClientKey(url, apiKey, fetcher)

  if (cacheFile && !result.errors.length && !result.warnings.length) {
    try {
      mkdirSync(dirname(cacheFile), { recursive: true })
      writeFileSync(cacheFile, JSON.stringify({ fingerprint, checkedAt: now() }))
    }
    catch {
      // a read-only filesystem only costs the cache
    }
  }

  return { ...result, cached: false }
}
