import { readBody } from 'h3'
import type { H3Event } from 'h3'
import { camelizeKeys } from '../../utils/search'

/** Reads a JSON request body for a Typesense schema route, accepting snake_case (Typesense) or camelCase keys. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- like readBody, the schema type is up to the caller
export async function readModelBody<T = any>(event: H3Event): Promise<T> {
  return camelizeKeys(await readBody<T>(event))
}
