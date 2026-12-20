import type { TypesenseStatus } from '../../../../types'
import { ResponseError } from '../../../api/runtime'
import { defineTypesenseHandler } from '../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { healthApi, debugApi }) => {
  // a server or gateway that answers 401/403 is up, it just does not let this key call /health (e.g. a search-only key)
  let restricted = false
  const health = await healthApi.health().catch((error) => {
    if (error instanceof ResponseError && [401, 403].includes(error.response.status)) {
      restricted = true
      return { ok: true }
    }
    throw error
  })

  // /debug needs an admin key: with a search-only key the status still reports health, just without the version
  const version = await debugApi.debug().then(debug => debug.version).catch(() => undefined)

  return {
    name: 'TYPESENSE',
    version,
    healthy: health.ok,
    restricted: restricted || undefined,
  } as TypesenseStatus
})
