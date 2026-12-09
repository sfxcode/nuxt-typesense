import { describe, it, expect, vi } from 'vitest'
import { probeClientKey } from '../src/keyCheck'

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
