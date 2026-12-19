import { createError, getRouterParam, readBody } from 'h3'
import type { MultiSearchParameters, MultiSearchSearchesParameter } from '../../../../../api/models'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { forceCollection, normalizeMultiSearchSearches, normalizeSearchParameters } from '../../../../../utils/search'

export default defineTypesenseHandler(async (event, { documentsApi }) => {
  const body = await readBody<{
    multiSearchParameters: MultiSearchParameters
    multiSearchSearchesParameter?: MultiSearchSearchesParameter
  }>(event)

  if (!body.multiSearchParameters) {
    throw createError({ statusCode: 400, message: 'multiSearchParameters is required' })
  }

  const searches = forceCollection(normalizeMultiSearchSearches(body.multiSearchSearchesParameter), getRouterParam(event, 'collection'))

  return await documentsApi.multiSearch({
    multiSearchParameters: normalizeSearchParameters(body.multiSearchParameters),
    multiSearchSearchesParameter: searches,
  })
})
