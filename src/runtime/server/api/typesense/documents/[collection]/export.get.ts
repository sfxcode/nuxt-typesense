import { getRouterParam, getQuery, createError } from 'h3'
import type { ExportDocumentsExportDocumentsParametersParameter } from '../../../../../api/models'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { camelizeKeys } from '../../../../../utils/search'

export default defineTypesenseHandler(async (event, { documentsApi }) => {
  const collectionName = getRouterParam(event, 'collection')

  if (!collectionName) {
    throw createError({
      statusCode: 400,
      message: 'Collection name is required',
    })
  }

  const query = camelizeKeys(getQuery(event)) as ExportDocumentsExportDocumentsParametersParameter

  return await documentsApi.exportDocuments({
    collectionName,
    exportDocumentsParameters: query,
  })
})
