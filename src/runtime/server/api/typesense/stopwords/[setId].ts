import { useRuntimeConfig } from '#imports'
import { createError, getMethod, getRouterParam } from 'h3'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { stopwordsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  const setId = getRouterParam(event, 'setId')
  if (!setId) {
    throw createError({ statusCode: 400, message: 'Stopwords set ID is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await stopwordsApi.retrieveStopwordsSet({ setId })
    case 'PUT': {
      const stopwordsSetUpsertSchema = await readModelBody(event)
      return await stopwordsApi.upsertStopwordsSet({ setId, stopwordsSetUpsertSchema })
    }
    case 'DELETE':
      return await stopwordsApi.deleteStopwordsSet({ setId })
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
