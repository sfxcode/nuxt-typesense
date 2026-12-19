import { getRouterParam, readBody, createError } from 'h3'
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

  const body = await readBody(event)

  return await documentsApi.updateDocuments({
    collectionName,
    body: body.documents || body,
    updateDocumentsParameters: camelizeKeys(body.parameters),
  })
})
