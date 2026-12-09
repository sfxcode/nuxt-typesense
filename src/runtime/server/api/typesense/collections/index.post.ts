import { useRuntimeConfig } from '#imports'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import type { CollectionSchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { collectionsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  const collectionSchema = await readModelBody<CollectionSchema>(event)

  return await collectionsApi.createCollection({
    collectionSchema,
  })
})
