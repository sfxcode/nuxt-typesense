import { createError, getMethod, getRouterParam } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { searchModelsApi }) => {
  const modelId = getRouterParam(event, 'modelId')
  if (!modelId) {
    throw createError({ statusCode: 400, message: 'Model ID is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await searchModelsApi.retrieveNLSearchModel({ modelId })
    case 'PUT': {
      const body = await readModelBody(event)
      return await searchModelsApi.updateNLSearchModel({ modelId, body })
    }
    case 'DELETE':
      return await searchModelsApi.deleteNLSearchModel({ modelId })
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
