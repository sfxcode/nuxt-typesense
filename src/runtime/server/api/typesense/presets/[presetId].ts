import { createError, getMethod, getRouterParam } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { presetsApi }) => {
  const presetId = getRouterParam(event, 'presetId')
  if (!presetId) {
    throw createError({ statusCode: 400, message: 'Preset ID is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await presetsApi.retrievePreset({ presetId })
    case 'PUT': {
      const presetUpsertSchema = await readModelBody(event)
      return await presetsApi.upsertPreset({ presetId, presetUpsertSchema })
    }
    case 'DELETE':
      return await presetsApi.deletePreset({ presetId })
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})
