import type { TypesenseStatus } from '../../../../types'
import { defineTypesenseHandler } from '../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { healthApi, debugApi }) => {
  const health = await healthApi.health()
  const debug = await debugApi.debug()

  return {
    name: 'TYPESENSE',
    version: debug.version,
    healthy: health.ok,

  } as TypesenseStatus
})
