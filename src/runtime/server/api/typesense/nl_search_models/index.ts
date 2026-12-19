import { createError, getMethod } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { searchModelsApi }) => {
  switch (getMethod(event)) {
    case 'GET':
      return await searchModelsApi.retrieveAllNLSearchModels()
    case 'POST': {
      const nLSearchModelCreateSchema = await readModelBody(event)
      return await searchModelsApi.createNLSearchModel({ nLSearchModelCreateSchema })
    }
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
