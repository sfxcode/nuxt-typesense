import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { collectionsApi }) => {
  return await collectionsApi.getAliases()
})
