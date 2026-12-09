// Regenerates the Typesense client (src/runtime/api) and the OpenAPI schemas (src/openapi-spec.json)
// from one downloaded copy of the spec, so the two never disagree. Needs Java for the generator.
// Usage: node scripts/api-codegen.mjs [path-or-url]   (default: the upstream master spec)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const source = process.argv[2] ?? 'https://raw.githubusercontent.com/typesense/typesense-api-spec/master/openapi.yml'
const specFile = join(mkdtempSync(join(tmpdir(), 'typesense-spec-')), 'openapi.yml')
writeFileSync(specFile, /^https?:/.test(source) ? await (await fetch(source)).text() : readFileSync(source, 'utf8'))

const run = (command, args) => execFileSync(command, args, { stdio: 'inherit' })

run('npx', [
  'openapi-generator-cli', 'generate', '-i', specFile, '-g', 'typescript-fetch', '-o', 'src/runtime/api',
  '--additional-properties=typescriptThreePlus=true,supportsES6=true',
])
run('node', ['scripts/patch-api.mjs'])
run('node', ['scripts/build-openapi-spec.mjs', specFile])
