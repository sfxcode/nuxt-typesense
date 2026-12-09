import { useRuntimeConfig } from '#imports'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import type { ApiKeySchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { keysApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  const apiKeySchema = await readModelBody<ApiKeySchema>(event)

  return await keysApi.createKey({
    apiKeySchema,
  })
})
