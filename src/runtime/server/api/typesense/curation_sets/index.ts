import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { curationSetsApi }) => {
  return await curationSetsApi.retrieveCurationSets()
})
