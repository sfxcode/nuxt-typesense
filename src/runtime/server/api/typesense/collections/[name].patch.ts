import { getRouterParam, createError } from 'h3'
import type { CollectionUpdateSchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  const collectionName = getRouterParam(event, 'name')

  if (!collectionName) {
    throw createError({
      statusCode: 400,
      message: 'Collection name is required',
    })
  }

  const collectionUpdateSchema = await readModelBody<CollectionUpdateSchema>(event)

  return await collectionsApi.updateCollection({
    collectionName,
    collectionUpdateSchema,
  })
})
