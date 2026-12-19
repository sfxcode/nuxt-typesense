import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { synonymsApi }) => {
  return await synonymsApi.retrieveSynonymSets()
})
