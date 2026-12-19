import { getRouterParam, createError } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  const aliasName = getRouterParam(event, 'alias')

  if (!aliasName) {
    throw createError({
      statusCode: 400,
      message: 'Alias name is required',
    })
  }

  return await collectionsApi.deleteAlias({
    aliasName,
  })
})
