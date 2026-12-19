import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { operationsApi }) => {
  return await operationsApi.retrieveAPIStats()
})
