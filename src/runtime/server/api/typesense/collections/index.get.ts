import { useRuntimeConfig } from '#imports'
import { getQuery } from 'h3'

import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { camelizeKeys } from '../../../../utils/search'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { collectionsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  return await collectionsApi.getCollections({ getCollectionsParameters: camelizeKeys(getQuery(event)) })
})
