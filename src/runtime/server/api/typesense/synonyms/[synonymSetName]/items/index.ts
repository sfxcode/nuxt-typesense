import { useRuntimeConfig } from '#imports'
import { createError, getMethod, getRouterParam } from 'h3'
import type { SynonymItemUpsertSchema } from '../../../../../../api/models'
import { useTypesenseServerApi } from '../../../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../../../composables/typesenseHandler'
import { readModelBody } from '../../../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { synonymsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  const synonymSetName = getRouterParam(event, 'synonymSetName')
  if (!synonymSetName) {
    throw createError({ statusCode: 400, message: 'Synonym set name is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await synonymsApi.retrieveSynonymSetItems({ synonymSetName })
    case 'POST': {
      const synonymItemUpsertSchema = await readModelBody<SynonymItemUpsertSchema & { id?: string }>(event)
      if (!synonymItemUpsertSchema?.id)
        throw createError({ statusCode: 400, message: 'Synonym item id is required' })
      return await synonymsApi.upsertSynonymSetItem({
        synonymSetName,
        itemId: String(synonymItemUpsertSchema.id || ''),
        synonymItemUpsertSchema,
      })
    }
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
