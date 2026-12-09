import { useRuntimeConfig } from '#imports'
import { createError, getMethod, getRouterParam } from 'h3'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { synonymsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  const synonymSetName = getRouterParam(event, 'synonymSetName')
  if (!synonymSetName) {
    throw createError({ statusCode: 400, message: 'Synonym set name is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await synonymsApi.retrieveSynonymSet({ synonymSetName })
    case 'PUT': {
      const synonymSetCreateSchema = await readModelBody(event)
      return await synonymsApi.upsertSynonymSet({ synonymSetName, synonymSetCreateSchema })
    }
    case 'DELETE':
      return await synonymsApi.deleteSynonymSet({ synonymSetName })
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
