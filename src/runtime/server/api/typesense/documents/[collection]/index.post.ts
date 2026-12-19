import { getRouterParam, readBody, createError } from 'h3'
import type { DirtyValues, IndexAction } from '../../../../../api/models'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { documentsApi }) => {
  const collectionName = getRouterParam(event, 'collection')

  if (!collectionName) {
    throw createError({
      statusCode: 400,
      message: 'Collection name is required',
    })
  }

  const body = await readBody<{
    document?: object
    action?: IndexAction
    dirtyValues?: DirtyValues
    dirty_values?: DirtyValues
  }>(event)

  return await documentsApi.indexDocument({
    collectionName,
    body: body.document || body,
    action: body.action,
    dirtyValues: body.dirtyValues ?? (body.document ? body.dirty_values : undefined),
  })
})
