import type { CollectionSchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  const collectionSchema = await readModelBody<CollectionSchema>(event)

  return await collectionsApi.createCollection({
    collectionSchema,
  })
})
