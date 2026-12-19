import { getRouterParam, readBody, createError } from 'h3'
import type { ImportDocumentsImportDocumentsParametersParameter } from '../../../../../api/models'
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

  const body = await readBody<{
    documents: string
    parameters?: ImportDocumentsImportDocumentsParametersParameter
  }>(event)

  if (!body.documents) {
    throw createError({
      statusCode: 400,
      message: 'Documents data is required',
    })
  }

  return await documentsApi.importDocuments({
    collectionName,
    body: body.documents,
    importDocumentsParameters: camelizeKeys(body.parameters),
  })
})
