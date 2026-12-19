import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { keysApi }) => {
  return await keysApi.getKeys()
})
