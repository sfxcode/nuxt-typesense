import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import spec from '../src/openapi-spec.json'

const apiDir = new URL('../src/runtime/api/', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, apiDir), 'utf8')

// Response-only or renamed schemas the request-side check cannot see. Everything else must match.
const knownGaps = new Set(['CollectionAlias', 'ApiResponse', 'NLSearchModelUpdateSchema'])

describe('generated client and OpenAPI schemas come from the same Typesense spec', () => {
  it('has the same spec version', () => {
    expect(read('runtime.ts')).toContain(`The version of the OpenAPI document: ${spec.version}`)
  })

  it('has a client method for every spec operation', () => {
    const clients = readdirSync(new URL('apis/', apiDir)).filter(f => f.endsWith('.ts')).map(f => read(`apis/${f}`)).join('\n')
    for (const id of Object.keys(spec.operations))
      expect(clients, id).toMatch(new RegExp(`async ${id}\\(`))
  })

  it('writes every spec property of a model, so the proxy never drops a documented field', () => {
    const schemas = spec.schemas as unknown as Record<string, { properties?: Record<string, unknown> }>
    for (const [name, schema] of Object.entries(schemas)) {
      if (knownGaps.has(name) || !existsSync(new URL(`models/${name}.ts`, apiDir)))
        continue
      const code = read(`models/${name}.ts`)
      const toJson = code.slice(code.indexOf('ToJSONTyped('))
      const written = new Set([...toJson.matchAll(/'(\w+)':[^\n]*value\[/g)].map(m => m[1]))
      const missing = Object.keys(schema.properties ?? {}).filter(p => !written.has(p))
      expect(missing, `${name} drops ${missing.join(', ')}; run pnpm api-codegen`).toEqual([])
    }
  })
})
