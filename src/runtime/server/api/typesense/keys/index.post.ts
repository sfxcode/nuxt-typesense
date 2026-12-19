import type { ApiKeySchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { keysApi }) => {
  const apiKeySchema = await readModelBody<ApiKeySchema>(event)

  return await keysApi.createKey({
    apiKeySchema,
  })
})
