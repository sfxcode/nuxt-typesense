import { createError, getRouterParam } from 'h3'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { stemmingApi }) => {
  const dictionaryId = getRouterParam(event, 'dictionaryId')
  if (!dictionaryId) {
    throw createError({ statusCode: 400, message: 'Dictionary ID is required' })
  }

  return await stemmingApi.getStemmingDictionary({ dictionaryId })
})
