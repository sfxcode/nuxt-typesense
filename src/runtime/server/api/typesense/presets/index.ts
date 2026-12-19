import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { presetsApi }) => {
  return await presetsApi.retrieveAllPresets()
})
