import { createError, readBody } from 'h3'
import type { SearchParameters } from '../../../../../api/models'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { normalizeSearchParameters } from '../../../../../utils/search'

export default defineTypesenseHandler(async (event, { documentsApi }) => {
  const collection = event.context.params?.collection
  if (!collection) {
    throw createError({ statusCode: 400, message: 'Collection name is required' })
  }
  const searchParameters = normalizeSearchParameters(await readBody<SearchParameters>(event))

  return await documentsApi.searchCollection({
    collectionName: collection,
    searchParameters,
  })
})
