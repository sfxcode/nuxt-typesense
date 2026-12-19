import { getRouterParam, createError } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { keysApi }) => {
  const keyIdParam = getRouterParam(event, 'id')

  if (!keyIdParam) {
    throw createError({
      statusCode: 400,
      message: 'Key ID is required',
    })
  }

  const keyId = Number.parseInt(keyIdParam, 10)

  if (Number.isNaN(keyId)) {
    throw createError({
      statusCode: 400,
      message: 'Key ID must be a valid number',
    })
  }

  return await keysApi.deleteKey({
    keyId,
  })
})
