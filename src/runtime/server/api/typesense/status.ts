import type { TypesenseStatus } from '../../../../types'
import { defineTypesenseHandler } from '../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { healthApi, debugApi }) => {
  const health = await healthApi.health()

  // /debug needs an admin key: with a search-only key the status still reports health, just without the version
  const version = await debugApi.debug().then(debug => debug.version).catch(() => undefined)

  return {
    name: 'TYPESENSE',
    version,
    healthy: health.ok,
  } as TypesenseStatus
})
