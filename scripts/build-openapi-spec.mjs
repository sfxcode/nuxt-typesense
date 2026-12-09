// Extracts the parts of the Typesense OpenAPI spec the proxy documentation needs into src/openapi-spec.json.
// Usage: node scripts/build-openapi-spec.mjs [path-or-url]   (default: the upstream master spec)
import { readFileSync, writeFileSync } from 'node:fs'
import YAML from 'yaml'

const source = process.argv[2] ?? 'https://raw.githubusercontent.com/typesense/typesense-api-spec/master/openapi.yml'
const text = /^https?:/.test(source) ? await (await fetch(source)).text() : readFileSync(source, 'utf8')
const spec = YAML.parse(text)

// OpenAPI 3.0 -> 3.1: `nullable: true` becomes a type union
function upgrade(node) {
  if (Array.isArray(node))
    return node.map(upgrade)
  if (!node || typeof node !== 'object')
    return node
  const out = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, upgrade(v)]))
  if (out.nullable === true && typeof out.type === 'string')
    out.type = [out.type, 'null']
  delete out.nullable
  return out
}

const jsonSchema = content => content?.['application/json']?.schema ?? Object.values(content ?? {})[0]?.schema

const operations = {}
for (const [path, item] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(item)) {
    if (!op?.operationId)
      continue
    const params = [...(item.parameters ?? []), ...(op.parameters ?? [])]
    operations[op.operationId] = {
      method,
      path,
      summary: op.summary,
      description: op.description,
      query: params.filter(p => p.in === 'query').map(p => upgrade({ name: p.name, required: !!p.required, description: p.description, schema: p.schema })),
      requestBody: op.requestBody
        ? upgrade({ required: !!op.requestBody.required, contentType: Object.keys(op.requestBody.content ?? {})[0], schema: jsonSchema(op.requestBody.content) })
        : undefined,
      responses: Object.fromEntries(Object.entries(op.responses ?? {}).map(([code, r]) => [code, upgrade({ description: r.description, schema: jsonSchema(r.content) })])),
    }
  }
}

const out = { version: spec.info.version, operations, schemas: upgrade(spec.components.schemas) }
writeFileSync(new URL('../src/openapi-spec.json', import.meta.url), `${JSON.stringify(out)}\n`)
console.log(`typesense ${out.version}: ${Object.keys(operations).length} operations, ${Object.keys(out.schemas).length} schemas`)
