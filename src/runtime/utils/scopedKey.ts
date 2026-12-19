import { createHmac } from 'node:crypto'
import { snakeCaseSearchParameters } from './search'

/** Builds a Typesense scoped search key: embeds `params` (snake_case) in a key signed with the parent search key. */
export function buildScopedKey(parentKey: string, params: object = {}) {
  const paramsString = JSON.stringify(snakeCaseSearchParameters(params))
  const digest = createHmac('sha256', parentKey).update(paramsString).digest('base64')
  return Buffer.from(`${digest}${parentKey.slice(0, 4)}${paramsString}`).toString('base64')
}
