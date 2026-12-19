import { getQuery } from 'h3'

import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { camelizeKeys } from '../../../../utils/search'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  return await collectionsApi.getCollections({ getCollectionsParameters: camelizeKeys(getQuery(event)) })
})
