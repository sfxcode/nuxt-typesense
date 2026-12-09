import { describe, it, expect, vi } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { probeClientKey, verifyClientKey } from '../src/keyCheck'

const reply = (status: number) => new Response('{}', { status })

describe('probeClientKey', () => {
  it('accepts a key rejected on admin endpoints', async () => {
    const fetcher = vi.fn(async () => reply(401))
    expect(await probeClientKey('http://ts.test/', 'k', fetcher as never)).toEqual({ warnings: [], errors: [] })
    expect(fetcher).toHaveBeenCalledWith('http://ts.test/keys', expect.objectContaining({ headers: { 'X-TYPESENSE-API-KEY': 'k' } }))
  })

  it('rejects a key that can read /keys or /collections', async () => {
    expect((await probeClientKey('http://ts.test', 'k', (async () => reply(200)) as never)).errors[0]).toMatch(/not search-only.*\/keys/)
    const onlyCollections = vi.fn(async (url: string) => reply(url.endsWith('/collections') ? 200 : 403))
    expect((await probeClientKey('http://ts.test', 'k', onlyCollections as never)).errors[0]).toMatch(/\/collections/)
  })

  it('only warns when the server is unreachable', async () => {
    const result = await probeClientKey('http://ts.test', 'k', vi.fn().mockRejectedValue(new Error('down')) as never)
    expect(result.errors).toEqual([])
    expect(result.warnings[0]).toMatch(/Could not reach/)
  })
})

describe('probeClientKey write probes', () => {
  // a search-only key is stopped with 401 before validation; anything else means it was let through
  const answers = (answer: (method: string, path: string) => number) =>
    vi.fn(async (url: string, init: RequestInit) => reply(answer(init.method ?? 'GET', new URL(url).pathname)))

  it('rejects a key that passes the permission check on collection creation', async () => {
    const fetcher = answers((method, path) => (method === 'POST' && path === '/collections' ? 400 : 401))
    const result = await probeClientKey('http://ts.test', 'k', fetcher as never)
    expect(result.errors[0]).toMatch(/create collections/)
    expect(fetcher).toHaveBeenCalledWith('http://ts.test/collections', expect.objectContaining({ method: 'POST', body: '{}' }))
  })

  it('rejects a key that can write documents but cannot list anything', async () => {
    const fetcher = answers((method, path) => (path.endsWith('/documents') ? 404 : 403))
    expect((await probeClientKey('http://ts.test', 'k', fetcher as never)).errors[0]).toMatch(/write documents/)
  })

  it('treats server errors on write probes as inconclusive and never writes real data', async () => {
    const fetcher = answers(() => 503)
    expect((await probeClientKey('http://ts.test', 'k', fetcher as never)).errors).toEqual([])
    for (const [url] of fetcher.mock.calls)
      expect(String(url)).not.toMatch(/\/collections\/(?!__nuxt_typesense_key_probe__)/)
  })
})

describe('verifyClientKey', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ts-key-'))
  const cacheFile = join(dir, 'cache', 'key.json')
  const searchOnly = () => vi.fn(async () => reply(401))

  it('skips the probe for a recent clean result and stores only a hash', async () => {
    const first = searchOnly()
    expect((await verifyClientKey('http://ts.test', 'secret-key', { cacheFile, fetcher: first as never, now: () => 1000 })).cached).toBe(false)
    expect(first).toHaveBeenCalled()
    expect(readFileSync(cacheFile, 'utf8')).not.toContain('secret-key')

    const second = searchOnly()
    expect((await verifyClientKey('http://ts.test', 'secret-key', { cacheFile, fetcher: second as never, now: () => 2000 })).cached).toBe(true)
    expect(second).not.toHaveBeenCalled()
  })

  it('probes again after the ttl or when the key changes', async () => {
    await verifyClientKey('http://ts.test', 'secret-key', { cacheFile, fetcher: searchOnly() as never, now: () => 0 })
    const expired = searchOnly()
    await verifyClientKey('http://ts.test', 'secret-key', { cacheFile, fetcher: expired as never, now: () => 2 * 60 * 60 * 1000 })
    expect(expired).toHaveBeenCalled()

    const other = searchOnly()
    await verifyClientKey('http://ts.test', 'other-key', { cacheFile, fetcher: other as never, now: () => 2 * 60 * 60 * 1000 + 1 })
    expect(other).toHaveBeenCalled()
  })

  it('never caches errors or warnings', async () => {
    const file = join(dir, 'failing.json')
    const admin = vi.fn(async () => reply(200))
    expect((await verifyClientKey('http://ts.test', 'admin', { cacheFile: file, fetcher: admin as never })).errors).toHaveLength(1)
    const again = vi.fn(async () => reply(200))
    await verifyClientKey('http://ts.test', 'admin', { cacheFile: file, fetcher: again as never })
    expect(again).toHaveBeenCalled()
    rmSync(dir, { recursive: true, force: true })
  })
})
