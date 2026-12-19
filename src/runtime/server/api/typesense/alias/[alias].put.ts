import { getRouterParam, createError } from 'h3'
import type { CollectionAliasSchema } from '../../../../api'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  const aliasName = getRouterParam(event, 'alias')

  if (!aliasName) {
    throw createError({
      statusCode: 400,
      message: 'Alias name is required',
    })
  }

  const collectionAliasSchema = await readModelBody<CollectionAliasSchema>(event)

  return await collectionsApi.upsertAlias({
    aliasName,
    collectionAliasSchema,
  })
})
