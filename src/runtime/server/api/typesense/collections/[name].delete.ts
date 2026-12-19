import { getRouterParam, createError } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  const collectionName = getRouterParam(event, 'name')

  if (!collectionName) {
    throw createError({
      statusCode: 400,
      message: 'Collection name is required',
    })
  }

  return await collectionsApi.deleteCollection({
    collectionName,
  })
})
